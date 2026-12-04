"""Tenbright Maker Island (owner, Dec 1, 2026). A 10 x 10 island on the Discovery map (Thinking and Discovery). The child
builds with taps or the keyboard (arrow keys, Enter, Delete); materials open with skills; a challenge is checked by the
island itself, then one question about the child's own build, then "Where will I use this?"; Maker badges are earned, never
a rank. The island is kept on this device only under privacy notice v1.4: a parent on v1.3 sees the update card, and until
they agree the island is not saved. Tiles are 64 px on every screen, labelled for screen readers, in all languages.
Run: python3 test/island_test.py"""
import pathlib, subprocess, sys, time, socket, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
KEY = 'tenbright-mvp-v1'
errors, outside = [], []

def setup(pg, grade='3'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def tile(pg, r, c): return pg.locator('.it-tile[data-r="%d"][data-c="%d"]' % (r, c))
def state(pg): return pg.evaluate("() => window.__tbIslandState()")
def grid(pg): return state(pg)['data']['g']
def at(g, r, c): return g[2 * (r * 10 + c):2 * (r * 10 + c) + 2]

def answer(pg):
    f = state(pg)['v']['follow']
    for ch in f['answer']: pg.locator('[data-act="isDigit"][data-d="%s"]' % ch).click()
    pg.locator('[data-act="isAnswer"]').click(); pg.wait_for_timeout(120)
    return f

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 1000})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg)
        # 1. on the map, in Thinking and Discovery; the card opens the island
        pg.evaluate("() => window.__tbView('map')"); pg.wait_for_timeout(150)
        t = pg.locator('[data-act="dest"][data-id="island"]'); assert t.count() == 1 and 'Maker Island' in t.inner_text()
        t.click(); pg.wait_for_timeout(120); assert 'Building and Inventing' in pg.locator('.dest-card').inner_text()
        pg.locator('.dest-go').click(); pg.wait_for_timeout(200)
        assert pg.locator('.it-tile').count() == 100
        # 2. materials: locked ones say which skill opens them; they open with that skill
        assert pg.locator('[data-act="isMat"][data-m="crop"]').is_disabled() and 'Crop' in pg.locator('.it-lockhint').inner_text()
        pg.evaluate("() => { const c = window.__tbChild(); ['MU02', 'MS03', 'MS04', 'MU01', 'MU06', 'C101', 'C102'].forEach((s) => { c.skills[s].status = 'learning'; }); window.__tbIsland(); }"); pg.wait_for_timeout(150)
        assert not pg.locator('[data-act="isMat"][data-m="crop"]').is_disabled()
        # 3. building by tap: place, stack to 5, replace, erase one at a time
        pg.locator('[data-act="isMat"][data-m="wood"]').click()
        for _ in range(7): tile(pg, 0, 0).click()
        assert at(grid(pg), 0, 0) == 'w5', at(grid(pg), 0, 0)
        assert '5 high' in tile(pg, 0, 0).get_attribute('aria-label')
        pg.locator('[data-act="isErase"]').click(); tile(pg, 0, 0).click(); assert at(grid(pg), 0, 0) == 'w4'
        for _ in range(4): tile(pg, 0, 0).click()
        assert at(grid(pg), 0, 0) == '.0'
        # 4. building by keyboard: arrows move, Enter builds, Delete erases
        pg.locator('[data-act="isMat"][data-m="stone"]').click(); tile(pg, 0, 0).focus()
        pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); pg.wait_for_timeout(80)
        assert at(grid(pg), 1, 1) == 's1', 'keyboard build'
        pg.keyboard.press('Delete'); pg.wait_for_timeout(80); assert at(grid(pg), 1, 1) == '.0', 'keyboard erase'
        # 5. a challenge: the island checks the build (a near miss gets a kind clue), then a question about it
        pg.locator('[data-act="isList"]').first.click(); pg.locator('[data-act="isStart"][data-q="field"]').click(); pg.wait_for_timeout(100)
        q = state(pg)['data']['quest']; rows, cols = q['p']['rows'], q['p']['cols']
        assert pg.evaluate("() => window.__tbGuide()") == 'pip'
        pg.locator('[data-act="isMat"][data-m="crop"]').click()
        for r in range(rows):
            for c in range(cols - 1): tile(pg, 2 + r, 1 + c).click()
        pg.locator('[data-act="isCheck"]').click(); pg.wait_for_timeout(80)
        clue = pg.locator('.feedback.clue').inner_text(); assert 'needs' in clue and 'wrong' not in clue.lower(), clue
        for r in range(rows): tile(pg, 2 + r, cols).click()
        pg.locator('[data-act="isCheck"]').click(); pg.wait_for_timeout(100)
        assert state(pg)['v']['phase'] == 'ask'
        f = answer(pg); assert int(f['answer']) == rows * cols
        txt = pg.locator('.it-card').inner_text(); assert 'Where will I use this?' in txt and 'Farmers plant in rows' in txt
        assert state(pg)['data']['done'] == {'field': 1}
        assert pg.evaluate("() => window.__tbChild().skills.MU02.attempts.some((a) => a.kind === 'transfer')"), 'first answer is not story evidence'
        # 6. the floor: two different rectangles for 12 tiles earn Young Innovator; Zuri guides it
        for a, bb in [(3, 4), (2, 6)]:
            pg.evaluate("() => window.__tbIslandSet('floor', { n: 12 })"); pg.wait_for_timeout(60)
            assert pg.evaluate("() => window.__tbGuide()") == 'zuri'
            pg.locator('[data-act="isErase"]').click()
            for r in range(10):
                for c in range(10):
                    if at(grid(pg), r, c)[0] == 's': tile(pg, r, c).click()
            pg.locator('[data-act="isMat"][data-m="stone"]').click()
            for r in range(a):
                for c in range(bb): tile(pg, 6 + r, c).click()
            pg.locator('[data-act="isCheck"]').click(); pg.wait_for_timeout(80)
            f = answer(pg); assert int(f['answer']) == 12
        assert sorted(state(pg)['data']['ways']['12']) == ['2x6', '3x4'], state(pg)['data']['ways']
        assert 'got' in pg.locator('.it-badges li', has_text='Young Innovator').get_attribute('class')
        assert 'got' in pg.locator('.it-badges li', has_text='Young Explorer').get_attribute('class')
        # 7. saved on this device (notice v1.4): reload brings the island back
        saved = pg.evaluate("() => JSON.parse(localStorage.getItem('%s')).children[0].island" % KEY)
        assert saved and saved['done'].get('field') == 1 and len(saved['g']) == 200
        assert set(saved) <= {'g', 'done', 'ways', 'quest'}, saved.keys()
        pg.reload(); pg.evaluate("() => window.__tbIsland()"); pg.wait_for_timeout(150)
        assert state(pg)['data']['done'].get('field') == 1, 'island lost after reload'
        # 8. a parent still on notice v1.3 is asked again; until then nothing new is saved
        pg.evaluate("""() => { const s = JSON.parse(localStorage.getItem('%s')); s.parent.notice = 'Privacy notice v1.3, November 26, 2026'; delete s.children[0].island; localStorage.setItem('%s', JSON.stringify(s)); }""" % (KEY, KEY))
        pg.reload(); pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(150)
        dash = pg.locator('main').inner_text()
        assert 'privacy notice updated' in dash.lower() and 'Maker Island' in dash
        pg.evaluate("() => window.__tbIsland()"); pg.wait_for_timeout(120)
        assert 'not saved yet' in pg.locator('main').inner_text()
        pg.locator('[data-act="isMat"][data-m="grass"]').click(); tile(pg, 9, 9).click()
        assert not pg.evaluate("() => JSON.parse(localStorage.getItem('%s')).children[0].island" % KEY), 'saved before the parent agreed'
        pg.evaluate("() => window.__tbView('dashboard')"); pg.locator('[data-act="reconsent"]').click(); pg.wait_for_timeout(100)
        assert pg.evaluate("() => JSON.parse(localStorage.getItem('%s')).parent.notice" % KEY).startswith('Privacy notice v1.5')
        pg.evaluate("() => window.__tbView('privacy')"); assert 'Maker Island' in pg.locator('main').inner_text()
        # 9. every challenge is reachable, and its goal and real-life line have a recorded voice
        for qid in ['tower', 'row', 'field', 'floor', 'pen', 'mirror', 'pattern']:
            Q = pg.evaluate("(id) => window.TBEngine.ISLAND_QUESTS[id]", qid)
            who = 'zuri' if Q['guide'] == 'zuri' else None
            assert pg.evaluate("([t, w]) => !!window.__tbSpeakPlan(t, w || undefined)", ['Where will I use this? ' + Q['real'], who]), ('no clip', qid)
        # 10. other languages: island screens translated, tiles labelled
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            pg.evaluate("() => window.__tbIsland()"); pg.wait_for_timeout(100)
            pg.locator('[data-act="isList"]').first.click(); pg.wait_for_timeout(60)
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:5])
            assert 'Row' not in tile(pg, 0, 0).get_attribute('aria-label')
        pg.evaluate("() => window.__tbSetLang('en')")
        # 11. a phone: tiles stay 64 px (the island scrolls inside its frame), no sideways page scroll
        ph = b.new_page(viewport={'width': 360, 'height': 740})
        ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph, '1')
        ph.evaluate("() => window.__tbIsland()"); ph.wait_for_timeout(150)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), 'sideways page scroll'
        small = ph.evaluate("() => [...document.querySelectorAll('.it-tile, [data-act=\"isMat\"], [data-act=\"isErase\"], [data-act=\"isList\"]')].filter((x) => { const r = x.getBoundingClientRect(); return r.width < 63.5 || r.height < 63.5; }).length")
        assert small == 0, ('target under 64 px', small)
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All Maker Island checks passed')
finally:
    server.terminate()
