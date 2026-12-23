"""Growth Lab and Prices Then and Now (Real-World Math plan, step 3, Nov 28, 2026).
The Growth Lab sits in Money Adventures, shown only when a grown-up turns on investing stories and open once Growth year by
year is lit. The child taps what to compare, the start, the growth (tenths) and the years; the chart, the table and Pip's
summary follow the engine to the cent, with a note when amounts are rounded. Nothing the child picks is kept. The
questions use the child's own settings. Prices Then and Now is an ordinary money adventure. Run: python3 test/growthlab_test.py"""
import pathlib, subprocess, sys, time, socket, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
errors, outside = [], []

def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '5'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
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
        setup(pg)
        # 1. hidden while investing stories are off; closed until Growth year by year is lit
        pg.evaluate("() => window.__tbView('adventures')"); pg.wait_for_timeout(100)
        assert pg.locator('.gl-card').count() == 0, 'Growth Lab shown with investing stories off'
        assert not pg.evaluate("() => window.__tbGrowthLab()"), 'Growth Lab opened with investing off'
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(150); pg.locator('#invest-on').check(); pg.wait_for_timeout(100)
        pg.evaluate("() => window.__tbView('adventures')"); pg.wait_for_timeout(100)
        assert pg.locator('.gl-card.locked').count() == 1 and pg.locator('.gl-card [data-act="glOpen"]').count() == 0
        pg.evaluate("() => { const c = window.__tbChild(); ['FN07', 'FN03', 'FN02'].forEach((s) => { c.skills[s].status = 'mastered'; }); }")
        pg.evaluate("() => window.__tbView('adventures')"); pg.wait_for_timeout(100)
        before = json.dumps(pg.evaluate("() => { const c = window.__tbChild(); const { sessions, skills, ...rest } = c; return rest; }"), sort_keys=True)
        pg.locator('.gl-card [data-act="glOpen"]').click(); pg.wait_for_timeout(200)
        # 2. every control, every setting: the table and the summary match the engine to the cent
        for mode in ['compound', 'early', 'each']:
            pg.locator('[data-act="glSet"][data-k="mode"][data-v="%s"]' % mode).click(); pg.wait_for_timeout(40)
            for start in [100, 500, 1000]:
                pg.locator('[data-act="glSet"][data-k="start"][data-v="%d"]' % start).click(); pg.wait_for_timeout(20)
                for t in [1, 2]:
                    pg.locator('[data-act="glSet"][data-k="t"][data-v="%d"]' % t).click(); pg.wait_for_timeout(20)
                    for y in ([5] if mode == 'each' else [2, 3, 5]):
                        if mode != 'each':
                            pg.locator('[data-act="glSet"][data-k="years"][data-v="%d"]' % y).click(); pg.wait_for_timeout(20)
                        else:
                            assert pg.locator('[data-act="glSet"][data-k="years"]').count() == 0
                        sim = pg.evaluate("([m, s, t, y]) => window.TBEngine.growthSim(m, s, t, y)", [mode, start, t, y])
                        rows = pg.locator('.gl-table tbody tr')
                        assert rows.count() == len(sim['rows']), (mode, start, t, y)
                        for i, r in enumerate(sim['rows']):
                            cells = rows.nth(i).locator('td').all_inner_texts()
                            pair = [usd(r['a']['cents']), usd(r['b']['cents'])]
                            assert cells == (pair[::-1] if mode == 'compound' else pair), (mode, start, t, y, cells)
                        if mode == 'compound':  # V14 (Dec 23, 2026): Jar A first in the table, the key and the words; the lab starts at 2 years
                            assert pg.locator('.gl-table thead th').all_inner_texts()[1:] == ['Jar A', 'Jar B'] and pg.locator('.gl-key').inner_text().startswith('Jar A') and pg.locator('.speech').inner_text().index('Jar A') < pg.locator('.speech').inner_text().index('Jar B')
                            assert pg.locator('[data-act="glSet"][data-k="years"][data-v="1"]').count() == 0
                        last = sim['rows'][-1]
                        assert usd(last['a']['cents']) in pg.locator('.speech').inner_text() and usd(last['b']['cents']) in pg.locator('.speech').inner_text()
                        rounded = any(not r['a']['exact'] or not r['b']['exact'] for r in sim['rows'])
                        assert (pg.get_by_text('Amounts are rounded to the nearest cent.').count() == 1) == rounded, (mode, start, t, y)
                        pressed = pg.evaluate("() => [...document.querySelectorAll('[data-act=\"glSet\"][aria-pressed=\"true\"]')].map((x) => x.dataset.k + '=' + x.dataset.v).sort()")
                        assert 'mode=' + mode in pressed and 'start=%d' % start in pressed and 't=%d' % t in pressed, pressed
                        assert len(pg.locator('.gl-bar').all()) == 2 * len(sim['rows'])
        assert 'pretend' in pg.locator('.gl-panel').inner_text() and 'It can change' in pg.locator('.gl-panel').inner_text()
        plan = pg.evaluate("() => window.__tbSpeakPlan('Jar A adds the same amount each year. Jar B grows by a part of what is in it, so its growth grows too.')")
        assert plan, 'no recorded clip for the Growth Lab explanation'
        # 3. the questions use the child's own settings; the end goes back to the same settings
        pg.locator('[data-act="glSet"][data-k="mode"][data-v="compound"]').click(); pg.locator('[data-act="glSet"][data-k="start"][data-v="500"]').click(); pg.locator('[data-act="glSet"][data-k="t"][data-v="2"]').click(); pg.wait_for_timeout(60)
        pg.locator('[data-act="glQuiz"]').click(); pg.wait_for_timeout(150)
        q = pg.evaluate("() => window.TBEngine.growthQuiz('compound', 500, 2)")
        n = pg.evaluate("() => window.__tbSession().rounds.length"); assert n == len(q['steps'])
        for i in range(n):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            assert rd['prompt'] == q['steps'][i]['prompt'] and rd['answer'] == q['steps'][i]['answer']
            assert plan and pg.evaluate("(s) => !!window.__tbSpeakPlan(s)", rd['prompt']), ('no clip', rd['prompt'])
            enter(pg, rd, rd['answer']); assert pg.locator('.feedback.ok').count() == 1
            pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(100)
        assert 'You worked out how money grows' in pg.locator('.end').inner_text()
        pg.get_by_role('button', name='Back to the Growth Lab').click(); pg.wait_for_timeout(150)
        pressed = pg.evaluate("() => [...document.querySelectorAll('[data-act=\"glSet\"][aria-pressed=\"true\"]')].map((x) => x.dataset.k + '=' + x.dataset.v).sort()")
        assert 'start=500' in pressed and 't=2' in pressed, pressed
        after = json.dumps(pg.evaluate("() => { const c = window.__tbChild(); const { sessions, skills, ...rest } = c; return rest; }"), sort_keys=True)
        assert after == before, 'the Growth Lab kept something new about the child'
        assert pg.evaluate("() => window.__tbChild().skills.FN07.attempts.some((a) => a.kind === 'transfer')"), 'first answers are not story evidence'
        # 4. Prices Then and Now: a money adventure with decimal answers and a clue
        n = pg.evaluate("() => window.__tbAdventure('prices')"); assert n == 5
        for i in range(n):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            if i == 1:
                assert pg.locator('[data-act="gdigit"][data-d="."]').count() == 1, 'no decimal key'
                enter(pg, rd, '9'); assert pg.locator('.feedback.clue').count() == 1
                pg.locator('[data-act="gdel"]').click()
            enter(pg, rd, rd['answer']); assert pg.locator('.feedback.ok').count() == 1, (i, rd)
            pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(80)
        end = pg.locator('.end').inner_text()
        assert 'Prices Then and Now' in end and 'pretend' in end
        assert len(pg.evaluate("() => window.__tbChild().adventures.prices")) == 1
        # 5. the Lemonade Company end screen leads to the Growth Lab when it is open
        pg.evaluate("() => { const c = window.__tbChild(); c.skills.FN02.status = 'mastered'; }")
        n = pg.evaluate("() => window.__tbProject('company')")
        for i in range(n):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            enter(pg, rd, rd['answer']); pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(60)
        assert pg.get_by_role('button', name='Grow the profit in the Growth Lab').count() == 1
        # 6. other languages: nothing left in English
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            for mode in ['compound', 'early', 'each']:
                pg.evaluate("(m) => window.__tbGrowthLab({ mode: m, start: 1000, t: 1, years: 5 })", mode); pg.wait_for_timeout(60)
            miss = pg.evaluate("() => [...window.TBi18n.misses]")
            assert not miss, (lang, miss[:5])
            assert 'Growth Lab' not in pg.locator('h1').first.inner_text()
        pg.evaluate("() => window.__tbSetLang('en')")
        # 7. a phone: no sideways scrolling, every control keeps 64 px
        ph = b.new_page(viewport={'width': 360, 'height': 740})
        ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        ph.evaluate("() => window.__tbView('dashboard')"); ph.wait_for_timeout(150); ph.locator('#invest-on').check()
        ph.evaluate("() => { const c = window.__tbChild(); c.skills.FN07.status = 'mastered'; }")
        for mode in ['compound', 'early', 'each']:
            ph.evaluate("(m) => window.__tbGrowthLab({ mode: m, start: 1000, t: 2, years: 5 })", mode); ph.wait_for_timeout(120)
            assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', mode)
            small = ph.evaluate("() => [...document.querySelectorAll('[data-act=\"glSet\"], [data-act=\"glQuiz\"]')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 63.5 || r.width < 63.5; }).length")
            assert small == 0, ('control under 64 px', mode)
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All Growth Lab checks passed')
finally:
    server.terminate()
