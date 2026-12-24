"""Build Lab (Real-World Math plan, step 2, Nov 28, 2026). A destination on the map (Thinking and Discovery) opens the
Build Lab: Bridge Builder and Dream House with Zuri, Lemonade Company with Pip. A project opens when its skills are lit;
each step is an engine question and every right answer (or "here is how" after two misses) adds a part to the picture,
never takes one away; the end screen says what math was used; the parent page lists finished projects; only when, the
first-try count, steps and the idea check are kept; projects never light a lantern. Voices come from recorded clips.
Run after build: python3 test/buildlab_test.py"""
import pathlib, subprocess, sys, time, socket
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
    if rd.get('choices'):
        pg.locator('[data-act="achoose"][data-v="%s"]' % value).click()
    else:
        for ch in value: pg.locator('.pad [data-act="gdigit"][data-d="%s"]' % ch).click()
    pg.locator('[data-act="gameCheck"]').click(); pg.wait_for_timeout(80)

def parts(pg):
    return pg.evaluate("() => { const p = document.querySelector('.bl-pic'); return p ? p.querySelectorAll('svg > *, .bl-stands > *, .xp-row').length : 0; }")

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 900})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg)
        # 1. the map card: in Thinking and Discovery, closed projects say what they need
        pg.evaluate("() => window.__tbView('map')"); pg.wait_for_timeout(150)
        tile = pg.locator('[data-act="dest"][data-id="lab"]')
        assert tile.count() == 1 and 'Build Lab' in tile.inner_text() and 'Light this lantern first:' in tile.inner_text()
        tile.click(); pg.wait_for_timeout(120)
        card = pg.locator('.dest-card'); assert card.count() == 1
        txt = card.inner_text()
        for name in ['Bridge Builder', 'Dream House', 'Lemonade Company', 'Garden Plot', 'Building with Math']: assert name in txt, name
        pg.locator('.dest-go').click(); pg.wait_for_timeout(150)
        assert pg.evaluate("() => document.querySelectorAll('[data-act=\"projStart\"]').length") == 0, 'projects open before their skills are lit'
        assert pg.locator('.game-card.locked').count() == 5  # the 4 projects and Pip's Path
        assert pg.evaluate("(id) => window.__tbProject(id)", 'bridge') == 0, 'a closed project started'
        # 2. light the skills they need: all three open
        pg.evaluate("() => { const c = window.__tbChild(); ['MS03', 'MS04', 'FN02', 'MU02'].forEach((s) => { c.skills[s].status = 'mastered'; }); }")
        pg.evaluate("() => window.__tbView('buildlab')"); pg.wait_for_timeout(120)
        assert pg.locator('[data-act="projStart"]').count() == 4
        before = pg.evaluate("() => { const c = window.__tbChild(); return Object.keys(c.skills).filter((s) => ['mastered', 'certified', 'placed'].includes(c.skills[s].status)).length; }")
        # 3. play each project: a miss gives a clue, two misses show how; every step adds a part and none is lost
        for pid, guide in [('bridge', 'zuri'), ('house', 'zuri'), ('company', 'pip'), ('garden', 'zuri')]:
            pg.evaluate("() => window.__tbView('buildlab')"); pg.wait_for_timeout(80)
            pg.locator('[data-act="projStart"][data-id="%s"]' % pid).click(); pg.wait_for_timeout(150)
            assert pg.evaluate("() => window.__tbGuide()") == guide, (pid, 'guide')
            assert 'Build Lab' in pg.locator('.topbar [data-act="go"]').first.inner_text()
            n = pg.evaluate("() => window.__tbSession().rounds.length")
            last = parts(pg)
            for i in range(n):
                rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
                plan = pg.evaluate("([s, w]) => window.__tbSpeakPlan(s, w)", [rd['prompt'], guide])
                assert plan, (pid, 'no recorded clip', rd['prompt'])
                if i == 1:
                    wrong = [c for c in rd['choices'] if c != rd['answer']][0] if rd.get('choices') else str(int(rd['answer']) + 1)
                    enter(pg, rd, wrong)
                    assert pg.locator('.feedback.clue').count() == 1 and 'clue' in pg.locator('.feedback.clue').inner_text().lower()
                    for k in range(5):
                        if pg.locator('[data-act="gdel"]').count(): pg.locator('[data-act="gdel"]').click()
                    enter(pg, rd, wrong)
                    assert 'Here is how' in pg.locator('.feedback').inner_text(), 'no "here is how" after two misses'
                else:
                    enter(pg, rd, rd['answer'])
                    assert pg.locator('.feedback.ok').count() == 1
                now_parts = parts(pg)
                assert now_parts >= last, (pid, i, 'a part was taken away', last, now_parts)
                if pid != 'company' or i < 6: assert now_parts > last or i == n - 1, (pid, i, 'no new part', last, now_parts)
                last = now_parts
                pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(120)
            end = pg.locator('.end').inner_text()
            assert 'What math did you use?' in end and 'The big idea' in end, pid
            assert ('pretend' in end) == (pid == 'company'), (pid, 'pretend note')
            assert pg.get_by_role('button', name='Build again').count() == 1
        # 4. what is kept, and that no lantern was lit by a project
        kept = pg.evaluate("() => window.__tbChild().projects")
        assert set(kept) == {'bridge', 'house', 'company', 'garden'}, kept
        for pid, runs in kept.items():
            assert len(runs) == 1 and set(runs[0]) == {'at', 'first', 'steps', 'idea'}, runs
        after = pg.evaluate("() => { const c = window.__tbChild(); return Object.keys(c.skills).filter((s) => ['mastered', 'certified', 'placed'].includes(c.skills[s].status)).length; }")
        assert after == before, 'a project lit a lantern'
        assert pg.evaluate("() => window.__tbChild().skills.MS04.attempts.some((a) => a.kind === 'transfer')"), 'first answers are not story evidence'
        # 5. the parent page lists finished projects
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(200)
        dash = pg.locator('main').inner_text()
        assert 'Build Lab projects' in dash and 'Bridge Builder' in dash and 'Talk about it at home' in dash
        # 6. other languages: project screens translated
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            pg.evaluate("() => window.__tbView('buildlab')"); pg.wait_for_timeout(80)
            for pid in ['bridge', 'house', 'company', 'garden']:
                n = pg.evaluate("(id) => window.__tbProject(id)", pid); pg.wait_for_timeout(60)
                for i in range(n):
                    rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
                    enter(pg, rd, rd['answer'])
                    pg.locator('[data-act="gameNext"]').click(); pg.wait_for_timeout(40)
            miss = pg.evaluate("() => [...window.TBi18n.misses]")
            assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        # 7. a phone: no sideways scrolling, controls keep their size
        ph = b.new_page(viewport={'width': 360, 'height': 740})
        ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        ph.evaluate("() => { const c = window.__tbChild(); ['MS03', 'MS04', 'FN02', 'MU02'].forEach((s) => { c.skills[s].status = 'mastered'; }); }")
        for pid in ['bridge', 'house', 'company', 'garden']:
            ph.evaluate("(id) => window.__tbProject(id)", pid); ph.wait_for_timeout(150)
            for i in range(4):
                assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', pid, i)
                small = ph.evaluate("() => [...document.querySelectorAll('.pad button, .choices button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.width < 63.5 || r.height < 63.5); }).length")
                assert small == 0, ('touch target under 64 px', pid)
                rd = ph.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
                enter(ph, rd, rd['answer']); ph.locator('[data-act="gameNext"]').click(); ph.wait_for_timeout(60)
        ph.evaluate("() => window.__tbView('buildlab')"); ph.wait_for_timeout(100)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), 'sideways scroll on the Build Lab list'
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All Build Lab checks passed')
finally:
    server.terminate()
