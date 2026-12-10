"""Loan Lab and Two Shops (Real-World Math plan, step 4; owner's decisions 2 and 5, Nov 28, 2026).
Loan Lab: hidden unless a grown-up turns on "Loan stories" (off by default); for Grades 4 and 5 only; opens once Growth year
by year is lit. The child taps the loan, the interest (tenths), the payment and an extra payment in year 1; the year-by-year
table, the bars, the summary and the payment comparison follow the engine to the cent. Nothing the child picks is kept.
Child text says "loan" and "pay back", never "borrow" (hard rule 5). Two Shops is an investing story with a fixed scenario.
Run: python3 test/loanlab_test.py"""
import pathlib, subprocess, sys, time, socket, json, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
errors, outside = [], []

def setup(pg, grade='4'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def enter(pg, rd, value):
    if rd.get('choices'): pg.locator('[data-act="achoose"][data-v="%s"]' % value).click()
    else:
        for ch in value: pg.locator('.pad [data-act="gdigit"][data-d="%s"]' % ch).click()
    pg.locator('[data-act="gameCheck"]').click(); pg.wait_for_timeout(60)

def usd(c): return '$' + '{:,}'.format(c // 100) + '.' + str(c % 100).zfill(2)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 900})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg, '3')
        pg.evaluate("() => { const c = window.__tbChild(); ['FN07', 'FN05'].forEach((s) => { c.skills[s].status = 'mastered'; }); }")
        # 1. off by default; on, a Grade 3 child sees it closed "For Grades 4 and 5."
        pg.evaluate("() => window.__tbView('adventures')"); pg.wait_for_timeout(100)
        assert pg.locator('.ll-card').count() == 0, 'Loan Lab shown with the switch off'
        assert not pg.evaluate("() => window.__tbLoanLab()")
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(150)
        assert not pg.locator('#loan-on').is_checked(), 'loan stories must be off by default'
        assert pg.evaluate('() => !JSON.parse(localStorage.getItem("tenbright-mvp-v1")).settings.loans')
        pg.locator('#loan-on').check(); pg.wait_for_timeout(100)
        assert pg.evaluate('() => JSON.parse(localStorage.getItem("tenbright-mvp-v1")).settings.loans') is True
        pg.evaluate("() => window.__tbView('adventures')"); pg.wait_for_timeout(100)
        assert pg.locator('.ll-card.locked').count() == 1 and 'For Grades 4 and 5' in pg.locator('.ll-card').inner_text()
        assert not pg.evaluate("() => window.__tbLoanLab()"), 'Loan Lab opened for Grade 3'
        # 2. Grade 4: open
        pg.evaluate("() => { window.__tbChild().grade = 4; window.__tbView('adventures'); }"); pg.wait_for_timeout(100)
        before = json.dumps(pg.evaluate("() => { const c = window.__tbChild(); const { sessions, skills, ...rest } = c; return rest; }"), sort_keys=True)
        pg.locator('.ll-card [data-act="llOpen"]').click(); pg.wait_for_timeout(200)
        # 3. every setting: table, summary and comparison match the engine to the cent; the chosen payment is marked
        for P in [100, 500, 1000]:
            pg.locator('[data-act="llSet"][data-k="P"][data-v="%d"]' % P).click(); pg.wait_for_timeout(20)
            for t in [1, 2]:
                pg.locator('[data-act="llSet"][data-k="t"][data-v="%d"]' % t).click(); pg.wait_for_timeout(20)
                for k in [0, 1, 2]:
                    pg.locator('[data-act="llSet"][data-k="k"][data-v="%d"]' % k).click(); pg.wait_for_timeout(20)
                    for x in [0, 1]:
                        pg.locator('[data-act="llSet"][data-k="extra"][data-v="%d"]' % x).click(); pg.wait_for_timeout(20)
                        sim = pg.evaluate("([P, t, k, x]) => window.TBEngine.loanSim(P, t, k, x)", [P, t, k, x])
                        rows = pg.locator('.gl-table').first.locator('tbody tr')
                        assert rows.count() == sim['years'], (P, t, k, x)
                        for i, r in enumerate(sim['rows']):
                            cells = rows.nth(i).locator('td').all_inner_texts()
                            assert cells == [usd(r['start']), usd(r['interest']), usd(r['payment']), usd(r['end'])], (P, t, k, x, cells)
                        summary = pg.locator('.speech').first.inner_text()
                        assert usd(sim['paid']) in summary and usd(sim['interest']) in summary and str(sim['years']) in summary, summary
                        assert (pg.get_by_text('Interest is rounded to the nearest cent.').count() == 1) == sim['rounded'], (P, t, k, x)
                        cmp = pg.locator('.gl-table').nth(1).locator('tbody tr')
                        assert cmp.count() == 3 and cmp.nth(k).get_attribute('class') == 'll-sel'
                        for kk in range(3):
                            s2 = pg.evaluate("([P, t, k, x]) => window.TBEngine.loanSim(P, t, k, x)", [P, t, kk, x])
                            assert cmp.nth(kk).locator('td').all_inner_texts() == [str(s2['years']), usd(s2['interest']), usd(s2['paid'])]
                        assert len(pg.locator('.ll-stack').all()) == sim['years']
        text = pg.locator('.gl-panel').inner_text()
        assert 'pretend' in text and 'A smaller payment takes more years and costs more interest.' in text
        assert not re.search(r'\bborrow', text, re.I), 'child text says "borrow"'
        assert pg.evaluate("(s) => !!window.__tbSpeakPlan(s)", 'A loan is money you get now and pay back later. Each year you pay interest on what you still owe. The rest of your payment makes the loan smaller.'), 'no recorded clip'
        # 4. the questions use the child's own settings; nothing is kept; first answers are story evidence
        pg.locator('[data-act="llSet"][data-k="P"][data-v="500"]').click(); pg.locator('[data-act="llSet"][data-k="t"][data-v="1"]').click(); pg.locator('[data-act="llSet"][data-k="k"][data-v="1"]').click(); pg.wait_for_timeout(50)
        pg.locator('[data-act="llQuiz"]').click(); pg.wait_for_timeout(150)
        q = pg.evaluate("() => window.TBEngine.loanQuiz(500, 1, 1)")
        n = pg.evaluate("() => window.__tbSession().rounds.length"); assert n == len(q['steps'])
        for i in range(n):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            assert rd['prompt'] == q['steps'][i]['prompt'] and not re.search(r'\bborrow', rd['prompt'], re.I)
            assert pg.evaluate("(s) => !!window.__tbSpeakPlan(s)", rd['prompt']), ('no clip', rd['prompt'])
            if i == 1:
                enter(pg, rd, str(int(rd['answer']) + 50)); assert pg.locator('.feedback.clue').count() == 1
                for _ in range(4): pg.locator('[data-act="gdel"]').click()
            enter(pg, rd, rd['answer']); assert pg.locator('.feedback.ok').count() == 1
            pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(100)
        assert 'You worked out how a loan is paid back' in pg.locator('.end').inner_text()
        pg.get_by_role('button', name='Back to the Loan Lab').click(); pg.wait_for_timeout(150)
        pressed = pg.evaluate("() => [...document.querySelectorAll('[data-act=\"llSet\"][aria-pressed=\"true\"]')].map((x) => x.dataset.k + '=' + x.dataset.v).sort()")
        assert 'P=500' in pressed and 'k=1' in pressed, pressed
        after = json.dumps(pg.evaluate("() => { const c = window.__tbChild(); const { sessions, skills, ...rest } = c; return rest; }"), sort_keys=True)
        assert after == before, 'the Loan Lab kept something new about the child'
        # 5. Two Shops: investing switch on; fixed scenario; ends with the ups-and-downs idea, no promise of more money
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(150); pg.locator('#invest-on').check(); pg.wait_for_timeout(80)
        n = pg.evaluate("() => window.__tbAdventure('twoshops')"); assert n == 5
        for i in range(n):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            enter(pg, rd, rd['answer']); assert pg.locator('.feedback.ok').count() == 1
            pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(80)
        end = pg.locator('.end').inner_text()
        assert 'Two Shops' in end and 'does not mean more money for sure' in end.replace('\n', ' ')
        # 6. other languages: nothing left in English
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            for P in [100, 1000]:
                pg.evaluate("(P) => window.__tbLoanLab({ P: P, t: 2, k: 0, extra: 1 })", P); pg.wait_for_timeout(60)
            miss = pg.evaluate("() => [...window.TBi18n.misses]")
            assert not miss, (lang, miss[:5])
        pg.evaluate("() => window.__tbSetLang('en')")
        # 7. a phone: no sideways scrolling, controls keep 64 px
        ph = b.new_page(viewport={'width': 360, 'height': 740})
        ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph, '5')
        ph.evaluate("() => window.__tbView('dashboard')"); ph.wait_for_timeout(150); ph.locator('#loan-on').check()
        ph.evaluate("() => { const c = window.__tbChild(); c.skills.FN07.status = 'mastered'; }")
        for P in [100, 1000]:
            ph.evaluate("(P) => window.__tbLoanLab({ P: P, t: 2, k: 0, extra: 0 })", P); ph.wait_for_timeout(120)
            assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', P)
            assert ph.evaluate("() => [...document.querySelectorAll('.ll-scroll')].every((x) => x.scrollWidth <= x.clientWidth + 1)"), ('a table is cut off on a phone', P)
            small = ph.evaluate("() => [...document.querySelectorAll('[data-act=\"llSet\"], [data-act=\"llQuiz\"]')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 63.5 || r.width < 63.5; }).length")
            assert small == 0, ('control under 64 px', P)
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All Loan Lab checks passed')
finally:
    server.terminate()
