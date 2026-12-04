"""Children per device and saved-data room (TB-QA-022; owner, Dec 4, 2026: "Limit to 6 children per device").
1  With fewer than 6 children, Add Player (Who is playing?) and + Add child (grown-ups page) are offered; the 6th child can be
   added with the real form; then both buttons are gone, the grown-ups page explains why, and the add form itself refuses.
2  A device that already holds more than 6 (from before the limit) keeps every child; nothing is deleted.
3  Answers are stored compactly (arrays) and read back into the same records: a reload changes nothing in memory; records
   saved by an older version (objects) load as they are and are compacted at the next save.
4  Six children at the storage caps (60 answers on every skill, 200 sessions) save without error and use under 60% of the
   browser's room for this site.
Run after build: python3 test/child_limit_test.py"""
import json, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
KEY = 'tenbright-mvp-v1'
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
stored = lambda pg: pg.evaluate("JSON.parse(localStorage.getItem('%s'))" % KEY)


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg)
        # 1. up to 6
        pg.evaluate('window.__tbAddKids(4)')
        pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(150)
        ok(pg.locator('.w2-add').count() == 1, 'Add Player missing with 5 children')
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(150)
        ok(pg.locator('[data-act=addChildGuard]').count() == 1, '+ Add child missing with 5 children')
        pg.click('[data-act=addChildGuard]'); pg.wait_for_timeout(150)
        pg.fill('#nick', 'Sixth'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click(); pg.wait_for_timeout(150)
        ok(len(stored(pg)['children']) == 6, 'the 6th child was not added with the form')
        pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(150)
        ok(pg.locator('.w2-add').count() == 0, 'Add Player still offered with 6 children')
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(150)
        ok(pg.locator('[data-act=addChildGuard]').count() == 0 and 'up to 6 children' in pg.locator('main').inner_text(), 'grown-ups page still offers + Add child, or does not explain the limit')
        pg.evaluate("window.__tbView('addChild')"); pg.wait_for_timeout(150)
        ok(pg.locator('#child-form').count() == 0 and 'up to 6 children' in pg.locator('main').inner_text(), 'the add form opened past the limit')
        report.append('limit: 5 children can add; the 6th added with the real form; then Add Player and + Add child are gone and the form refuses')
        # 2. a device already over the limit keeps everyone
        pg.evaluate('window.__tbAddKids(2)'); pg.reload(); pg.wait_for_timeout(300)
        ok(len(stored(pg)['children']) == 8, 'a device with 8 children lost some')
        pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(150)
        ok(pg.locator('.w2-card').count() == 8, 'not all 8 children shown on Who is playing?')
        report.append('a device already holding 8 children keeps and shows all 8')
        # 3. compact records: round trip and older saved data
        pg2 = b.new_page(); pg2.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg2)
        for _ in range(3):  # three real answers, each on a fresh typed-number question
            pg2.evaluate("window.__tbShow('AS05', 0)"); pg2.wait_for_timeout(100)
            it = pg2.evaluate('window.__tbSession().item')
            for d in str(it['answer']): pg2.keyboard.press(d)
            pg2.click('[data-act=check]'); pg2.wait_for_timeout(80)
        mem = pg2.evaluate('JSON.stringify(window.__tbChild().skills)')
        raw = stored(pg2)['children'][0]['skills']['AS05']['attempts']
        ok(raw and all(isinstance(a, list) and len(a) == 6 for a in raw), 'answers not stored as compact arrays: %s' % raw[:2])
        pg2.reload(); pg2.wait_for_timeout(300); pg2.evaluate("window.__tbShow('AS05', 0)")  # selects the first child (a reload opens on Who is playing?)
        ok(pg2.evaluate("window.__tbChild().nickname") == 'Ana' and not pg2.evaluate("Object.keys(localStorage).some((k) => k.includes('unreadable'))"), 'the reload did not read the saved data (set aside as unreadable)')
        ok(pg2.evaluate('JSON.stringify(window.__tbChild().skills)') == mem, 'a reload changed the answer records')
        att = pg2.evaluate("window.__tbChild().skills.AS05.attempts[0]")
        ok(isinstance(att['correct'], bool) and set(att) == {'correct', 'format', 'hint', 'mis', 'at', 'kind'}, 'records not read back as objects: %s' % att)
        # older saved data: objects
        pg2.evaluate("""() => { const k = '%s', v = JSON.parse(localStorage.getItem(k)); const st = v.children[0].skills.AS05;
          st.attempts = st.attempts.map((a) => Array.isArray(a) ? { correct: !!a[0], format: a[1], hint: a[2], mis: a[3], at: a[4], kind: a[5] } : a);
          localStorage.setItem(k, JSON.stringify(v)); }""" % KEY)
        pg2.reload(); pg2.wait_for_timeout(300); pg2.evaluate("window.__tbShow('AS05', 0)")  # selects the first child (a reload opens on Who is playing?)
        ok(pg2.evaluate('JSON.stringify(window.__tbChild().skills)') == mem, 'older (object) records did not load the same')
        pg2.evaluate('window.__tbSave()')
        ok(all(isinstance(a, list) for a in stored(pg2)['children'][0]['skills']['AS05']['attempts']), 'older records not compacted at the next save')
        report.append('compact answers: stored as arrays, read back identical after a reload; older object records load and are compacted')
        # 4. six children at the caps
        pg3 = b.new_page(); setup(pg3); pg3.evaluate('window.__tbAddKids(5)')
        r = pg3.evaluate('window.__tbFillAll()')
        room = pg3.evaluate("""() => { let n = 0; const s = 'x'.repeat(65536); try { for (;;) { localStorage.setItem('probe' + n, s); n++; } } catch (e) {} for (let i = 0; i < n; i++) localStorage.removeItem('probe' + i); return n * 65536; }""")
        total = r['chars'] + room
        ok(not r['failed'], 'six children at the caps failed to save')
        ok(r['chars'] / total < 0.6, 'six children at the caps use %.0f%% of the room' % (100 * r['chars'] / total))
        report.append('six children at the caps: %s characters stored (%s in memory), %.0f%% of the room for this site' % (format(r['chars'], ','), format(r['inMemory'], ','), 100 * r['chars'] / total))
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All child-limit and storage checks passed')
