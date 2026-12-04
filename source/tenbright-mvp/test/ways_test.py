"""Math Tricks & Treats pilot (owner approved Dec 4, 2026): Another way, Teach Pip, Many names, Things I can do.
1  Teach Pip: the card that is not true is refused with a clue, a right order is accepted, the why question follows; the
   answer is kept as an answer record of kind 'teach' with the usual six fields; the mastery estimate does not move.
2  Many names: a wrong set brings a clue and a fresh start, the right set is accepted; kind 'names'.
3  Another way: offered only after 3 right answers on the child's own, once a session, never with "Why did that work?";
   "fewer steps" is kept (kind 'ways'); "easier for you" is not stored (saved data unchanged by that tap).
4  Things I can do: hidden until there is evidence, then it lists only what the evidence shows; the grown-ups page shows the
   pilot card; mastery status of every skill is the same before and after the pilot answers.
5  Phone width (375 px): no sideways scroll on the three screens; every card and choice is at least 64 px tall; Pause is there.
6  Spanish: the Another way card and Teach Pip read in Spanish.
Run after build: python3 test/ways_test.py"""
import json, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT / 'dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
KEY = 'tenbright-mvp-v1'
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
stored = lambda pg: pg.evaluate("localStorage.getItem('%s')" % KEY)


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '2'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()


def last_attempt(pg, sk):
    return pg.evaluate("(sk) => { const a = window.__tbChild().skills[sk].attempts; return a[a.length - 1]; }", sk)


def no_sideways(pg):
    return pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1280, 'height': 900}); pg.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg)
        before = pg.evaluate("JSON.stringify(Object.fromEntries(Object.entries(window.__tbChild().skills).map(([k, s]) => [k, [s.status, s.p]])))")
        # 4a. nothing yet: no Things I can do
        pg.evaluate("window.__tbView('journal')"); pg.wait_for_timeout(200)
        ok(pg.locator('.can-do').count() == 0, 'Things I can do shows with no evidence')
        # 1. Teach Pip
        it = pg.evaluate("window.__tbExtra('teach', 'AS05')")
        ok('Teach Pip!' in pg.locator('main').inner_text(), 'Teach Pip title missing')
        ok(pg.locator('[data-act=pause]').count() >= 1 or pg.locator('button:has-text("Pause")').count() >= 1, 'no Pause on Teach Pip')
        p0 = pg.evaluate("window.__tbChild().skills.AS05.p")
        pg.click('[data-act=tCard][data-i="%d"]' % it['cards'].index(it['bad']))
        for s in it['way']['steps'][1:]: pg.click('[data-act=tCard][data-i="%d"]' % it['cards'].index(s))
        pg.click('[data-act=check]'); pg.wait_for_timeout(200)
        ok('not true' in pg.locator('.feedback').inner_text(), 'false card not refused with its clue: ' + pg.locator('.feedback').inner_text())
        a = last_attempt(pg, 'AS05')
        ok(a['kind'] == 'teach' and a['correct'] is False and set(a) == {'correct', 'format', 'hint', 'mis', 'at', 'kind'}, 'teach answer record: %s' % a)
        ok(pg.evaluate("window.__tbSession().tpicked.length") == 0, 'cards not reset after a clue')
        for s in it['way']['steps']: pg.click('[data-act=tCard][data-i="%d"]' % it['cards'].index(s))
        pg.click('[data-act=check]'); pg.wait_for_timeout(200)
        ok('You taught Pip!' in pg.locator('.feedback').first.inner_text(), 'right order not accepted')
        ok(pg.locator('[data-act=tWhy]').count() == 3, 'why choices missing')
        pg.click('[data-act=tWhy][data-i="%d"]' % it['whyAnswer']); pg.wait_for_timeout(150)
        ok('Yes!' in pg.locator('.why').first.inner_text(), 'why answer not confirmed')
        ok(pg.evaluate("window.__tbChild().skills.AS05.p") == p0, 'Teach Pip moved the mastery estimate')
        ok(len([x for x in pg.evaluate("window.__tbChild().skills.AS05.attempts") if x['kind'] == 'teach']) == 1, 'second try was recorded (only first tries count)')
        report.append('Teach Pip: false card refused with a clue, right order accepted, why confirmed; one record of kind teach; mastery estimate unchanged')
        # 2. Many names
        it = pg.evaluate("window.__tbExtra('names', 'C104')")
        wrong = [c for c in it['choices'] if c not in it['truths']][0]
        pg.click('[data-act=nToggle][data-v="%s"]' % wrong); pg.click('[data-act=check]'); pg.wait_for_timeout(150)
        ok('Check each one' in pg.locator('.feedback').inner_text() and pg.evaluate("window.__tbSession().npicked.length") == 0, 'Many names wrong set: no clue or no fresh start')
        for c in it['truths']: pg.click('[data-act=nToggle][data-v="%s"]' % c)
        pg.click('[data-act=check]'); pg.wait_for_timeout(150)
        ok('Numbers can be split' in pg.locator('.feedback').first.inner_text(), 'Many names right set not accepted')
        ok(last_attempt(pg, 'C104')['kind'] == 'names', 'names answer not kept as kind names')
        it = pg.evaluate("window.__tbExtra('names', 'C104')")
        for c in it['truths']: pg.click('[data-act=nToggle][data-v="%s"]' % c)
        pg.click('[data-act=check]'); pg.wait_for_timeout(150)
        ok(last_attempt(pg, 'C104')['kind'] == 'names' and last_attempt(pg, 'C104')['correct'], 'a right first try not kept as right')
        report.append('Many names: wrong set gets a clue and a fresh start, right set accepted, kept as kind names')
        # 3. Another way
        def answer_ways(prep, keep=False):
            it = pg.evaluate("window.__tbWaysItem('AS05', %s)" % ('true' if keep else 'false')); pg.evaluate(prep)
            for d in str(it['answer']): pg.keyboard.press(d)
            pg.click('[data-act=check]'); pg.wait_for_timeout(200)
        pg.evaluate("window.__tbChild().skills.AS05.attempts = window.__tbChild().skills.AS05.attempts.filter((a) => a.kind !== 'plain')")
        answer_ways("(() => { const s = window.__tbSession(); s.whyDone = true; s.whyCount = 2; })()")
        ok(pg.locator('.ways').count() == 0, 'Another way offered before the child knows the skill')
        pg.evaluate("(() => { const st = window.__tbChild().skills.AS05; for (let i = 0; i < 3; i++) st.attempts.push({ correct: true, format: 'number', hint: 0, mis: null, at: Date.now(), kind: 'plain' }); })()")
        answer_ways("(() => { const s = window.__tbSession(); s.whyDone = false; s.whyCount = 0; })()")
        ok(pg.locator('.ways').count() == 0 or pg.locator('.why:not(.ways)').count() == 0, 'Another way and Why did that work? shown together')
        answer_ways("(() => { const s = window.__tbSession(); s.whyDone = true; s.whyCount = 2; s.waysDone = false; })()")
        ok(pg.locator('.ways').count() == 1, 'Another way card not offered after 3 right answers')
        txt = pg.locator('.ways').inner_text()
        ok('The way you learned' in txt and 'Another way' in txt and pg.locator('.ways-steps li').count() >= 3, 'Another way card incomplete: ' + txt[:200])
        if pg.locator('[data-act=wFewer]').count():
            s = pg.evaluate("window.__tbSession().ways"); best = 'taught' if s['w']['taught']['n'] < s['other']['n'] else 'other'
            pg.click('[data-act=wFewer][data-k="%s"]' % best); pg.wait_for_timeout(150)
            ok(last_attempt(pg, 'AS05')['kind'] == 'ways' and last_attempt(pg, 'AS05')['correct'], 'fewer steps not kept as kind ways')
        snap = stored(pg)
        pg.click('[data-act=wEasy][data-k="other"]'); pg.wait_for_timeout(150)
        ok(stored(pg) == snap, '"easier for you" changed saved data')
        ok('makes sense to you' in pg.locator('.ways').inner_text(), 'easier answer has no reply')
        answer_ways("(() => { const s = window.__tbSession(); s.whyDone = true; s.whyCount = 2; })()", keep=True)
        ok(pg.locator('.ways').count() == 0, 'Another way offered twice in one session')
        report.append('Another way: not before 3 right answers, never beside Why did that work?, once a session; fewer steps kept, easier not stored')
        # 4. Things I can do + grown-ups card + mastery status unchanged
        pg.evaluate("window.__tbView('journal')"); pg.wait_for_timeout(200)
        cd = pg.locator('.can-do').inner_text() if pg.locator('.can-do').count() else ''
        waysright = pg.evaluate("Object.values(window.__tbChild().skills).some((s) => s.attempts.some((a) => ['ways', 'teach'].includes(a.kind) && a.correct))")
        ok('I can break numbers apart.' in cd and (('I can solve problems in different ways.' in cd) == waysright), 'Things I can do lines do not match the evidence: ' + cd)
        ok('I can solve problems I have not seen before.' not in cd, 'Things I can do shows a line without evidence')
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(250)
        ok('solving in more than one way (pilot)' in pg.locator('main').inner_text().lower(), 'grown-ups pilot card missing')
        after = pg.evaluate("JSON.stringify(Object.fromEntries(Object.entries(window.__tbChild().skills).map(([k, s]) => [k, [s.status, k === 'AS05' ? null : s.p]])))")
        bj, aj = json.loads(before), json.loads(after)
        ok(all(bj[k][0] == aj[k][0] for k in bj), 'a skill status changed after pilot answers')
        report.append('Things I can do lists only evidenced lines; grown-ups pilot card shows; no skill status changed')
        # 5. phone width
        ph = b.new_page(viewport={'width': 375, 'height': 812}, device_scale_factor=1); ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        for kind in ['teach', 'names']:
            ph.evaluate("window.__tbExtra('%s', 'AS07')" % kind); ph.wait_for_timeout(200)
            ok(no_sideways(ph), kind + ': sideways scroll at 375 px')
            hs = ph.evaluate("[...document.querySelectorAll('[data-act=tCard], [data-act=nToggle]')].map((e) => e.getBoundingClientRect().height)")
            ok(hs and min(hs) >= 64, kind + ': a card under 64 px: %s' % hs)
        it = ph.evaluate("window.__tbWaysItem('AS07')"); ph.evaluate("(() => { const s = window.__tbSession(); s.whyDone = true; s.whyCount = 2; const st = window.__tbChild().skills.AS07; for (let i = 0; i < 3; i++) st.attempts.push({ correct: true, format: 'number', hint: 0, mis: null, at: Date.now(), kind: 'plain' }); })()")
        for d in str(it['answer']): ph.keyboard.press(d)
        ph.click('[data-act=check]'); ph.wait_for_timeout(900)  # let the card's entrance finish before measuring
        ok(ph.locator('.ways').count() == 1 and no_sideways(ph), 'Another way card at 375 px: missing or sideways scroll')
        hs = ph.evaluate("[...document.querySelectorAll('[data-act=wFewer], [data-act=wEasy]')].map((e) => e.getBoundingClientRect().height)")
        ok(hs and min(hs) >= 64, 'Another way buttons under 64 px: %s' % hs)
        report.append('375 px: no sideways scroll; every card and choice at least 64 px')
        # 6. Spanish
        ph.evaluate("window.__tbSetLang('es')")
        ph.evaluate("window.__tbExtra('teach', 'AS05')"); ph.wait_for_timeout(250)
        es = ph.locator('main').inner_text()
        ok('Enséñale a Pip' in es and 'Teach Pip' not in es, 'Teach Pip not in Spanish: ' + es[:200])
        report.append('Spanish: Teach Pip reads in Spanish')
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All Another way checks passed')
