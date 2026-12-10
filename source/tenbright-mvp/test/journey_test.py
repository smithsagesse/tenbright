"""My Journey (Dec 1, 2026, after three expert reviews). The child journal shows what the child built and solved, newest
first, drawn only from what is already kept: Build Lab projects, money adventures and Maker Island challenges. No counts,
scores, percentages or empty slots; each entry can be heard and done again. Opening the journal stores nothing. Build Lab
results older than 13 months are deleted like every other answer record (hard rule 9). Run: python3 test/journey_test.py"""
import pathlib, subprocess, sys, time, socket, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
KEY = 'tenbright-mvp-v1'
errors, outside = [], []

def setup(pg, grade='4'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def journey(pg): return pg.locator('.journey')

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 1000})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg)
        # 1. nothing done yet: one plain sentence, no empty slots
        pg.evaluate("() => window.__tbView('journal')"); pg.wait_for_timeout(150)
        assert journey(pg).count() == 1 and 'It shows up here' in journey(pg).inner_text()
        assert pg.locator('.jy-item').count() == 0
        # 2. a project, two adventures and an island challenge, all from data already kept
        pg.evaluate("""() => { const c = window.__tbChild(), t = Date.now();
          ['MS03', 'MS04', 'FN02', 'FN01', 'MU02', 'AS03', 'MY03'].concat(window.TBEngine.ADVENTURES.piggy.needs, window.TBEngine.ADVENTURES.lemonade.needs).forEach((s) => { c.skills[s].status = 'mastered'; c.skills[s].masteredAt = t; });
          c.projects = { house: [{ at: t - 5000, first: 4, steps: 6, idea: true }] };
          c.adventures = { lemonade: [{ at: t - 9000, first: 3, steps: 4, idea: true }], piggy: [{ at: t - 1000, first: 2, steps: 3, idea: false }] };
          c.island = { g: '.0'.repeat(100), done: { field: 1 }, ways: {}, quest: null }; window.__tbSave && window.__tbSave(); }""")
        before = pg.evaluate("() => localStorage.getItem('%s')" % KEY)
        pg.evaluate("() => window.__tbView('journal')"); pg.wait_for_timeout(150)
        txt = journey(pg).inner_text()
        assert 'Things I built' in txt and 'Dream House' in txt and 'Maker Island' in txt and 'Crop Field' in txt, txt
        assert 'Stories I solved' in txt, txt
        names = journey(pg).locator('h3:has-text("Stories I solved") + ul .jy-txt > b').all_inner_texts()
        # newest first: piggy (1 s ago) before lemonade (9 s ago)
        advs = names
        A = pg.evaluate("() => [window.TBEngine.ADVENTURES.piggy.name, window.TBEngine.ADVENTURES.lemonade.name]")
        assert advs == A, (advs, A)
        # no counts, scores, percentages or dates in the child's Journey
        assert not re.search(r'\d', txt), ('a number in My Journey', txt)
        # 3. opening the journal stores nothing
        after = pg.evaluate("() => localStorage.getItem('%s')" % KEY)
        assert before == after, 'the journal changed saved data'
        # 4. Listen and do it again
        assert pg.locator('.jy-item [data-act="say"]').count() == 3
        pg.locator('.jy-item [data-act="projStart"][data-id="house"]').click(); pg.wait_for_timeout(150)
        assert pg.evaluate("() => window.__tbSession().project") == 'house'
        pg.evaluate("() => window.__tbView('journal')"); pg.wait_for_timeout(100)
        pg.locator('.jy-item [data-act="advStart"][data-id="piggy"]').click(); pg.wait_for_timeout(150)
        s = pg.evaluate("() => { const x = window.__tbSession(); return x && (x.adv || x.mode); }")
        assert s in ('piggy', 'explain'), s
        pg.evaluate("() => window.__tbView('journal')"); pg.wait_for_timeout(100)
        pg.locator('.jy-item [data-act="islandOpen"]').click(); pg.wait_for_timeout(150)
        assert pg.locator('.it-tile').count() == 100
        # 5. the grown-ups page says where to find it and that lab experiments are not saved
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(150)
        d = pg.locator('main').inner_text(); assert 'Things I made' in d and 'not saved' in d
        # 6. retention: a Build Lab result older than 13 months is deleted at load
        pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('%s')); s.children[0].projects.house[0].at = Date.now() - 400 * 86400000; localStorage.setItem('%s', JSON.stringify(s)); }""" % (KEY, KEY))
        pg.reload(); pg.wait_for_timeout(300)
        pj = pg.evaluate("() => JSON.parse(localStorage.getItem('%s')).children[0].projects" % KEY)
        assert not (pj or {}).get('house'), ('old project kept', pj)
        # 7. other languages: the Journey is translated
        pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; }")
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            pg.evaluate("() => window.__tbView('journal')"); pg.wait_for_timeout(120)
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        # 8. a phone: no sideways scroll, buttons 64 px
        ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        ph.evaluate("() => { const c = window.__tbChild(); c.skills.FN01.status = 'mastered'; c.adventures = { piggy: [{ at: Date.now(), first: 1, steps: 3, idea: true }] }; window.__tbView('journal'); }"); ph.wait_for_timeout(150)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), 'sideways page scroll'
        small = ph.evaluate("() => [...document.querySelectorAll('.jy-item .kbtn')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 63.5; }).length")
        assert small == 0, small
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All My Journey checks passed')
finally:
    server.terminate()
