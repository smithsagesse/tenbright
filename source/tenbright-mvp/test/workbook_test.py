"""Off-screen workbook (owner's specification, Dec 4, 2026).
1  The bridge: after a lesson or practice the end screen offers "Paper practice"; it opens the sheet for that skill at the
   suggested level, in child mode (no answer key; "Ask a grown-up to print"); "Practice in the app" starts practice; Back
   returns to the end screen.
2  The grown-ups page has the "Paper workbook" card; "All worksheets" lists every skill by grade and place; a sheet opened
   there offers the answer key, which adds a separate page.
3  PDF (Chrome's print to PDF, US Letter): every grade, every level: 612 x 792 pt pages, the sheet in at most 4 pages,
   Name and Date lines, the skill name, Tenbright, no child nickname, no web address; the answer key only when asked.
4  Print layout: on the sheet every text is black, nothing is wider than the page, no text under 10 pt (13.3 px).
5  Opening and changing sheets stores nothing (saved data unchanged); phone width (375 px) has no sideways scroll;
   the sheet and its controls read in Spanish.
WB_SAMPLES=1 also writes one sample PDF per grade to docs/workbook-samples/ (the deliverable samples).
Run after build: python3 test/workbook_test.py"""
import os, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(os.environ.get('WB_OUT', ROOT.parent.parent / '.qa-logs' / 'workbook')); OUT.mkdir(parents=True, exist_ok=True)
SAMPLES = ROOT.parent.parent / 'docs' / 'workbook-samples'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT / 'dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
KEY = 'tenbright-mvp-v1'
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
NICK = 'Zanzibarra'
# one skill per grade, each from a different strand
GRADE_SKILLS = {1: 'C104', 2: 'TM02', 3: 'F301', 4: 'MS06', 5: 'F515'}


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', NICK); pg.select_option('#sgrade', '2'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()


def pdf_of(pg, path):
    pg.emulate_media(media='print')
    pg.pdf(path=str(path), format='Letter', print_background=False)
    pg.emulate_media(media='screen')
    r = PdfReader(str(path))
    return r, '\n'.join(p.extract_text() or '' for p in r.pages)


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 1400}); pg.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg)
        stored = lambda: pg.evaluate("localStorage.getItem('%s')" % KEY)
        # 1. the bridge from a finished session
        pg.evaluate("window.__tbPractice('C104')"); pg.wait_for_timeout(200); pg.evaluate('window.__tbFinish()'); pg.wait_for_timeout(300)
        ok(pg.locator('[data-act=wbOpen]').count() == 1, 'no Paper practice on the end screen')
        snap = stored()
        pg.click('[data-act=wbOpen]'); pg.wait_for_timeout(300)
        main = pg.locator('main').inner_text()
        ok(pg.locator('.ws-page').count() == 1 and 'Ask a grown-up to print' in main, 'child sheet missing or no grown-up line')
        ok(pg.locator('#wb-key').count() == 0 and pg.locator('.ws-key').count() == 0, 'answer key offered to the child')
        ok(pg.evaluate("window.__tbView ? true : true") and pg.locator('.wb-levels [aria-pressed=true]').count() == 1, 'no level chosen')
        pg.click('[data-act=wbNew]'); pg.click('[data-act=wbLevel][data-l=challenge]'); pg.wait_for_timeout(200)
        ok(stored() == snap, 'opening or changing a sheet changed saved data')
        pg.click('[data-act=wbBack]'); pg.wait_for_timeout(200)
        ok(pg.get_by_text('Great work today!').count() == 1, 'Back did not return to the end screen')
        pg.click('[data-act=wbOpen]'); pg.click('[data-act=wbApp]'); pg.wait_for_timeout(300)
        ok(pg.evaluate("window.__tbSession() && window.__tbSession().mode") == 'practice', 'Practice in the app did not start practice')
        report.append('bridge: end screen offers Paper practice; child mode has no answer key; Back and Practice in the app work; nothing stored')
        # 2. grown-ups page
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(300)
        ok('paper workbook' in pg.locator('main').inner_text().lower(), 'no Paper workbook card on the grown-ups page')
        pg.click('[data-act=go][data-to=workbookLib]'); pg.wait_for_timeout(200)
        pg.click('[data-act=wbGrade][data-g="3"]'); pg.wait_for_timeout(200)
        n3 = pg.locator('[data-act=wbOpenAdult]').count()
        ok(n3 >= 3 * 30, 'Grade 3 library lists %d sheets' % n3)
        pg.locator('[data-act=wbOpenAdult][data-l=practice]').first.click(); pg.wait_for_timeout(300)
        ok(pg.locator('#wb-key').count() == 1, 'no answer-key option on the grown-ups route')
        pg.check('#wb-key'); pg.wait_for_timeout(200)
        ok(pg.locator('.ws-key').count() == 1, 'answer key page not added')
        report.append('grown-ups: Paper workbook card, All worksheets by grade (%d sheets in Grade 3), answer key on request' % n3)
        # 3 + 4. PDFs for every grade and level
        pages_seen = {}
        for g, sk in GRADE_SKILLS.items():
            for lv in ['foundation', 'practice', 'challenge']:
                plan = pg.evaluate("window.__tbWorkbook('%s', true, '%s', %d)" % (sk, lv, 1000 + g))
                pg.wait_for_timeout(250)
                # print-layout checks in print media
                pg.emulate_media(media='print')
                lay = pg.evaluate("""() => { const pg = document.querySelector('.ws-page'), W = pg.getBoundingClientRect().width; let wide = 0, small = 0, color = 0;
                  pg.querySelectorAll('*').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width > W + 2 && !e.closest('svg')) wide++;
                    if (e.closest('svg') || e.closest('.ws-pic')) return; const cs = getComputedStyle(e);
                    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) { if (parseFloat(cs.fontSize) < 13.3) small++; if (cs.color !== 'rgb(0, 0, 0)') color++; } });
                  return { wide, small, color }; }""")
                pg.emulate_media(media='screen')
                ok(lay['wide'] == 0 and lay['small'] == 0 and lay['color'] == 0, '%s %s print layout: %s' % (sk, lv, lay))
                for key in (False, True):
                    if pg.locator('#wb-key').is_checked() != key: pg.click('#wb-key'); pg.wait_for_timeout(150)
                    path = OUT / ('%s-%s%s.pdf' % (sk, lv, '-key' if key else ''))
                    r, text = pdf_of(pg, path)
                    sizes = {(round(float(x.mediabox.width)), round(float(x.mediabox.height))) for x in r.pages}
                    sheet_pages = len(r.pages) - (1 if key else 0)
                    ok(sizes == {(612, 792)}, '%s %s: page size %s' % (sk, lv, sizes))
                    ok(1 <= sheet_pages <= 4, '%s %s: sheet is %d pages' % (sk, lv, sheet_pages))
                    for want in ['Tenbright', 'Name', 'Date', plan['name']]:
                        ok(want in text.replace('\n', ' '), '%s %s: PDF lacks %r' % (sk, lv, want))
                    ok(NICK not in text and 'http' not in text, '%s %s: nickname or web address in the PDF' % (sk, lv))
                    ok(('Answer key' in text) == key, '%s %s: answer key presence %s' % (sk, lv, key))
                    pages_seen['%s-%s' % (sk, lv)] = sheet_pages
                if os.environ.get('WB_SAMPLES') and lv == 'practice':
                    SAMPLES.mkdir(parents=True, exist_ok=True)
                    if not pg.locator('#wb-key').is_checked(): pg.click('#wb-key'); pg.wait_for_timeout(150)
                    pdf_of(pg, SAMPLES / ('grade-%d-%s-practice-with-key.pdf' % (g, sk)))
        report.append('PDF, US Letter, Grades 1-5 x 3 levels x with/without key: sheet pages %s' % sorted(set(pages_seen.values())))
        # 6. save for later (privacy notice v1.5): a parent on v1.5 can save; the entry holds only skill, level, code and date;
        #    Open brings back the same sheet; Remove deletes it; at most 20; entries older than 13 months are removed on load
        notice = pg.evaluate("JSON.parse(localStorage.getItem('%s')).parent.notice" % KEY)
        ok(notice.startswith('Privacy notice v1.5'), 'new parent not on notice v1.5: ' + notice)
        plan = pg.evaluate("window.__tbWorkbook('AS05', false, 'practice', 31337)"); pg.wait_for_timeout(200)
        code = pg.locator('.ws-foot').first.inner_text()
        pg.click('[data-act=wbSave]'); pg.wait_for_timeout(200)
        saved = pg.evaluate("JSON.parse(localStorage.getItem('%s')).children[0].saved" % KEY)
        ok(saved and len(saved) == 1 and set(saved[0]) == {'s', 'l', 'seed', 'at'} and saved[0]['s'] == 'AS05' and saved[0]['seed'] == 31337, 'saved entry wrong: %s' % saved)
        ok(pg.locator('[data-act=wbSave][disabled]').count() == 1, 'Save button not shown as saved')
        pg.evaluate("window.__tbWorkbook('C104', false, 'foundation', 5)"); pg.wait_for_timeout(200)
        pg.locator('.wb-saved [data-act=wbOpenSaved]').first.click(); pg.wait_for_timeout(200)
        ok(pg.locator('.ws-foot').first.inner_text() == code, 'opening a saved sheet did not bring back the same sheet')
        pg.evaluate("(() => { const c = window.__tbChild(); for (let i = 0; i < 25; i++) { c.saved = [{ s: 'C104', l: 'practice', seed: 100 + i, at: Date.now() }].concat(c.saved || []).slice(0, 20); } window.__tbSave(); })()")
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(250)
        ok(pg.locator('.wb-saved [data-act=wbRemove]').count() == 20, 'saved list not capped at 20 on the grown-ups page')
        pg.locator('.wb-saved [data-act=wbRemove]').first.click(); pg.wait_for_timeout(200)
        ok(len(pg.evaluate("JSON.parse(localStorage.getItem('%s')).children[0].saved" % KEY)) == 19, 'Remove did not remove')
        pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('%s')); s.children[0].saved[0].at = Date.now() - 400 * 86400000; localStorage.setItem('%s', JSON.stringify(s)); }""" % (KEY, KEY))
        pg.reload(); pg.wait_for_timeout(500)
        ok(len(pg.evaluate("JSON.parse(localStorage.getItem('%s')).children[0].saved" % KEY)) == 18, 'a saved sheet older than 13 months was kept')
        # a parent still on v1.4: no saving, the update card names saved worksheets, the island stays saved
        pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('%s')); s.parent.notice = 'Privacy notice v1.4, December 1, 2026'; s.children[0].island = { g: 'x', done: {}, ways: [] }; localStorage.setItem('%s', JSON.stringify(s)); }""" % (KEY, KEY))
        pg.reload(); pg.wait_for_timeout(500); pg.evaluate("window.__tbShow('AS05', 0)")
        pg.evaluate("window.__tbWorkbook('AS05', true, 'practice', 9)"); pg.wait_for_timeout(200)
        ok(pg.locator('[data-act=wbSave]').count() == 0 and 'agree to the updated privacy notice' in pg.locator('main').inner_text(), 'saving offered before the parent agreed to v1.5')
        ok(pg.evaluate("!!window.__tbIslandState().data && window.__tbIslandState().data.g === 'x'"), 'a v1.4 parent lost the saved island')
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(250)
        dash = pg.locator('main').inner_text()
        ok('privacy notice updated' in dash.lower() and 'worksheets your child saves' in dash, 'update card does not name saved worksheets')
        pg.locator('[data-act=reconsent]').click(); pg.wait_for_timeout(200)
        ok(pg.evaluate("JSON.parse(localStorage.getItem('%s')).parent.notice" % KEY).startswith('Privacy notice v1.5'), 're-agreeing did not record v1.5')
        pg.evaluate("window.__tbView('privacy')"); ok('Saved worksheets (added in v1.5)' in pg.locator('main').inner_text(), 'privacy notice lacks the v1.5 section')
        report.append('save for later (v1.5): entry is skill, level, code and date only; reopens the same sheet; Remove; 20 at most; 13-month clean-up; v1.4 parents keep the island and are asked to agree')
        # 7. inside claude.ai (print ignored): Print hands over one HTML file through the host's downloads capability
        got = pg.evaluate("""async () => { const files = []; Object.defineProperty(window, 'claude', { configurable: true, value: { use: async (n) => n === 'downloads' ? { save: async (r) => { files.push(r); return { status: 'saved' }; } } : null } });
          window.__tbWorkbook('MY02', true, 'practice', 77); await new Promise((r) => setTimeout(r, 200));
          document.querySelector('[data-act=wbPrint]').click(); for (let i = 0; i < 50 && !files.length; i++) await new Promise((r) => setTimeout(r, 100));
          delete window.claude; return files.map((f) => ({ name: f.filename, size: f.data.length, head: f.data.slice(0, 15), sheet: f.data.includes('ws-page'), imgs: (f.data.match(/<img [^>]*src="(?!data:)/g) || []).length, http: /https?:[/][/](?!www[.]w3[.]org)/.test(f.data), nick: f.data.includes('%s'), auto: f.data.includes('print()') })); }""" % NICK)
        ok(len(got) == 1 and got[0]['name'].endswith('.html') and got[0]['head'] == '<!doctype html>' and got[0]['sheet'] and got[0]['imgs'] == 0 and not got[0]['http'] and not got[0]['nick'] and got[0]['auto'], 'host print file wrong: %s' % got)
        ok('saved as a file' in pg.locator('main').inner_text(), 'no note after the file was handed over')
        report.append('claude.ai print path: one self-contained HTML file (pictures inside, opens the print window, nothing about the child), %d KB' % (got[0]['size'] // 1024 if got else 0))
        # 5. phone width and Spanish
        ph = b.new_page(viewport={'width': 375, 'height': 812}); ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        ph.evaluate("window.__tbWorkbook('AS05', false, 'practice', 77)"); ph.wait_for_timeout(300)
        ok(ph.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'sideways scroll at 375 px')
        hs = ph.evaluate("[...document.querySelectorAll('.wb-controls button')].map((e) => e.getBoundingClientRect().height)")
        ok(hs and min(hs) >= 64, 'a workbook button under 64 px: %s' % hs)
        ph.evaluate("window.__tbSetLang('es')"); ph.wait_for_timeout(300)
        es = ph.locator('main').inner_text()
        ok('Práctica en papel' in es and 'Paper practice' not in es and 'Imprimir' in es, 'workbook not in Spanish: ' + es[:300])
        report.append('375 px: no sideways scroll, buttons at least 64 px; Spanish reads in Spanish')
        # 8. every sheet in every language: no sentence left in English (sheet and answer key, every skill and level). Until
        # Dec 10, 2026 the answer key joined steps into one sentence, Pip's mistake joined two lines, a missing step's blank
        # hid its pattern, and 54 home activities had no translation, so 226+ lines printed in English (content audit).
        # Chinese: no English full stop before Chinese text.
        for lg in ['es', 'fr', 'ht', 'zh', 'ar', 'ko']:
            ph.evaluate("(l) => window.__tbSetLang(l)", lg); ph.wait_for_timeout(300)
            res = ph.evaluate("""() => { const I = window.TBi18n, miss = {}; let n = 0, stops = [];
              for (const id of Object.keys(window.TBEngine.SKILLS)) for (const lv of ['foundation', 'practice', 'challenge']) for (const adult of [false, true]) {
                I.misses.clear(); window.__tbWorkbook(id, adult, lv, 4242); if (adult) { const k = document.getElementById('wb-key'); if (k && !k.checked) k.click(); } n++;
                for (const m of I.misses) miss[m] = id;
                if (I.getLang() === 'zh') { const t = document.querySelector('.wb-sheets').innerText; const m = t.match(/[\\d_]\\.[\\u3400-\\u9fff]/); if (m) stops.push(id + ': ' + m[0]); } }
              return { n, miss: Object.entries(miss).slice(0, 8), count: Object.keys(miss).length, stops: stops.slice(0, 5) }; }""")
            ok(res['count'] == 0, '%s: %d worksheet sentences print in English: %s' % (lg, res['count'], res['miss']))
            ok(not res['stops'], '%s: English full stop before Chinese text: %s' % (lg, res['stops']))
        report.append('every sheet and answer key (%d per language) in es, fr, ht, zh, ar, ko: no sentence left in English' % res['n'])
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All workbook checks passed')
