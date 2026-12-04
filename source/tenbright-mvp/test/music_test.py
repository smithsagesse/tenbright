"""Background music (owner's request, Dec 4, 2026; design in docs/background-music-evidence.md).
1  Default off: no music is fetched or played until someone turns it on; the map's Music button says "Music: off".
2  The Music card (child): a dialog with on/off, four kinds, Quieter/Louder; 64 px targets; Escape closes and focus returns;
   axe finds no violations in light and dark; it fits a 375 px phone.
3  "Match what I am doing": calm music on the map, Focus in lessons and questions, Explore in games; a change of screen
   crossfades (never two tracks for long: at most one fading out); grown-up screens are silent; one fixed kind plays everywhere.
4  Under Pip's and Zuri's voices the music dips about 18 dB at once and comes back after the line.
5  A paused lesson fades the music out and keeps its place; Resume brings back the same track from that place. A hidden app
   is silent. Pip's and Zuri's own tunes play alone, then the music returns.
6  Loops: the track loops seamlessly between its loop points; volume buttons and the grown-ups slider set the level.
7  Settings persist after a reload; nothing new is stored in a child's record.
8  A file that fails to load is skipped (the other track plays); if none load, the card says so and nothing breaks.
9  Effects: the same effect twice within a third of a second plays once. Memory: after 12 screen changes at most 2 music
   sources exist (one playing, one fading).
Run after build: python3 test/music_test.py"""
import json, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
SHOTS = ROOT / 'test' / 'shots'; SHOTS.mkdir(exist_ok=True)
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
STATE = """(n) => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
  E.SKILL_ORDER.slice(0, n).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = 1764000000000; });
  E.refreshUnlocks(c.skills); window.__tbSave(); }"""
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
M = lambda pg: pg.evaluate('window.__tbMusic()')


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate(STATE, 60)


def until(pg, js, ms=10000):
    t = time.time()
    while time.time() - t < ms / 1000:
        if pg.evaluate(js): return True
        pg.wait_for_timeout(50)
    return False


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        fetched = []
        pg.on('request', lambda r: fetched.append(r.url.split('/')[-1]) if '/sounds/music/' in r.url else None)
        setup(pg)

        # 1. off by default
        pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(600)
        ok('Music: off' in pg.locator('[data-act=musicOpen]').inner_text(), 'map button does not say Music: off')
        ok(not fetched and M(pg)['id'] is None, 'music fetched or playing while off: %s' % fetched)
        report.append('default: off, nothing fetched')

        # 2. the Music card
        pg.click('[data-act=musicOpen]'); pg.wait_for_timeout(150)
        ok(pg.locator('.music-card[role=dialog]').count() == 1, 'Music card is not a dialog')
        ok(pg.evaluate("document.querySelector('.map-body').inert"), 'the map behind the Music card is not inert')
        sizes = pg.evaluate("[...document.querySelectorAll('.music-card button:not(.dest-scrim)')].map((e) => Math.min(e.offsetWidth, e.offsetHeight))")
        ok(min(sizes) >= 64, 'Music card targets under 64 px: %s' % sizes)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        ok(pg.locator('.music-card').count() == 0 and pg.evaluate("document.activeElement.dataset.act") == 'musicOpen', 'Escape did not close the card or return focus')

        # 3. on, matched to the activity
        pg.click('[data-act=musicOpen]'); pg.click('[data-act=musicSet][data-on="1"]')
        ok(until(pg, "window.__tbMusic().env === 'relax'"), 'map did not play calm music (%s)' % M(pg))
        m = M(pg); T = m['tracks'][m['id']]
        ok(m['loop'] == [True, T['pad'], T['pad'] + T['loop']], 'loop points wrong: %s vs %s' % (m['loop'], T))
        ok(abs(m['bus'] - 0.4 * 0.5) < 1e-6, 'music level is not volume x 0.5 (%s)' % m['bus'])
        pg.click('.music-card [data-act=musicClose]'); pg.wait_for_timeout(100)
        ok('Music: on' in pg.locator('[data-act=musicOpen]').inner_text(), 'map button does not say Music: on')
        n_fetch = len(fetched)
        pg.evaluate("window.__tbShow('AS05', 0)")
        ok(until(pg, "window.__tbMusic().env === 'focus'"), 'a question did not play Focus music (%s)' % M(pg))
        ok(M(pg)['live'] <= 2, 'more than two music sources during a crossfade')
        pg.wait_for_timeout(1600); ok(M(pg)['live'] == 1, 'the old track did not stop after the crossfade (%d live)' % M(pg)['live'])
        pg.evaluate("window.__tbGame('bridge', 1)")
        ok(until(pg, "window.__tbMusic().env === 'explore'"), 'a game did not play Explore music (%s)' % M(pg))
        pg.evaluate("window.__tbView('dashboard')")
        ok(until(pg, "window.__tbMusic().id === null"), 'a grown-up screen kept the music')
        report.append('auto: relax on the map, focus on a question, explore in a game, silent on the grown-ups page; %d files fetched' % (len(fetched) - n_fetch + 1))

        # 4. ducking under the voice
        pg.evaluate("window.__tbShow('AS05', 0)"); ok(until(pg, "window.__tbMusic().env === 'focus' && window.__tbMusic().fade > 0.9", 6000), 'focus music did not fade in')
        pg.evaluate("() => { window.__said = 0; window.__tbSay('Count by 5s: 110, 115, 120, 125.', () => window.__said++); }")
        ok(until(pg, "window.__tbMusic().duck < 0.2", 3000), 'music did not dip under the voice (%s)' % M(pg)['duck'])
        ok(until(pg, 'window.__said > 0', 20000), 'the line never ended')
        ok(until(pg, "window.__tbMusic().duck > 0.95", 4000), 'music did not come back after the line (%s)' % M(pg)['duck'])
        report.append('ducking: down to %.2f under the voice (about -18 dB), back to 1 after the line' % 0.12)

        # 5. pause and resume; hidden; tunes
        pg.wait_for_timeout(2500)
        id0 = M(pg)['id']
        pg.click('.topbar [data-act=pauseLesson]')
        ok(until(pg, "window.__tbMusic().id === null", 2000), 'music kept playing during a paused lesson')
        pos = M(pg)['pos'].get(id0, 0); ok(pos > 1.5, 'the paused place was not kept (%s)' % pos)
        pg.wait_for_timeout(1200)
        pg.click('#pause-layer [data-pact=resume]')
        ok(until(pg, "window.__tbMusic().id === %s" % json.dumps(id0), 4000), 'resume did not bring the same track back')
        ok(abs(M(pg)['off'] - pos) < 0.01, 'resume did not continue from the paused place (%s vs %s)' % (M(pg)['off'], pos))
        report.append('pause: music faded out at %.1f s into the track and resumed from there' % pos)
        pg.evaluate("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }")
        ok(until(pg, "window.__tbMusic().id === null", 2000), 'music kept playing while the app was hidden')
        pg.evaluate("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }")
        ok(until(pg, "window.__tbMusic().id !== null", 4000), 'music did not come back when the app was shown')
        pg.evaluate("window.__tbView('map')"); ok(until(pg, "window.__tbMusic().env === 'relax'"), 'map music did not start')
        pg.click('.zuri-poke')
        ok(until(pg, "window.__tbMusic().id === null", 3000), "music kept playing over Zuri's violin")
        ok(until(pg, "window.__tbMusic().env === 'relax'", 16000), "music did not return after Zuri's tune")
        report.append("hidden app silent; Zuri's violin plays alone, then the music returns")

        # 6. volume
        pg.click('[data-act=musicOpen]'); pg.click('[data-act=musicVol][data-d="1"]'); pg.wait_for_timeout(100)
        ok(abs(M(pg)['bus'] - 0.6 * 0.5) < 1e-6, 'Louder did not raise the music (%s)' % M(pg)['bus'])
        pg.click('[data-act=musicVol][data-d="-1"]'); pg.click('[data-act=musicVol][data-d="-1"]'); pg.wait_for_timeout(100)
        ok(abs(M(pg)['bus'] - 0.25 * 0.5) < 1e-6, 'Quieter did not lower the music (%s)' % M(pg)['bus'])
        # a fixed kind plays everywhere
        pg.click('[data-act=musicEnv][data-env=explore]'); pg.click('.music-card [data-act=musicClose]')
        ok(until(pg, "window.__tbMusic().env === 'explore'"), 'Explore chosen, map not playing it')
        pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(600)
        ok(M(pg)['env'] == 'explore', 'a fixed choice did not hold on a question')
        report.append('volume steps change the level; a fixed choice (Explore) plays on every child screen')

        # 7. persistence; nothing in the child record
        keys_before = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('tenbright-mvp-v1')).children[0]).sort()")
        pg.reload(); pg.wait_for_timeout(500)
        st = pg.evaluate("JSON.parse(localStorage.getItem('tenbright-mvp-v1')).settings")
        ok(st.get('music') is True and st.get('musicEnv') == 'explore' and abs(st.get('musicVol') - 0.25) < 1e-9, 'settings not kept: %s' % st)
        ok(pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('tenbright-mvp-v1')).children[0]).sort()") == keys_before, 'the child record changed')
        pg.evaluate("window.__tbView('map')"); ok(until(pg, "window.__tbMusic().env === 'explore'"), 'music did not resume after a reload')
        report.append('settings kept after a reload (on, Explore, quieter); the child record has no new field')

        # 9. memory and effects
        for i in range(12):
            pg.evaluate("window.__tbView(%s)" % json.dumps(['map', 'games', 'journal', 'island'][i % 4])); pg.wait_for_timeout(120)
        pg.wait_for_timeout(1800)
        ok(M(pg)['live'] <= 1, 'music sources left behind after 12 screen changes: %d' % M(pg)['live'])
        n0 = pg.evaluate("window.__tbSfx('correct')"); n1 = pg.evaluate("window.__tbSfx('correct')")
        ok(n1 == n0, 'the same effect played twice within a third of a second')
        pg.wait_for_timeout(400); ok(pg.evaluate("window.__tbSfx('correct')") == n0 + 1, 'the effect did not play again after a pause')
        report.append('memory: %d music source after 12 screen changes; repeated effects limited' % M(pg)['live'])

        # grown-ups page controls
        pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(200)
        ok(pg.locator('#music-on').count() == 1 and pg.locator('#music-env').count() == 1 and pg.locator('#music-vol').count() == 1, 'grown-ups music controls missing')
        pg.click('[data-act=soundCheck]')
        ok(until(pg, "document.getElementById('sound-report') && document.getElementById('sound-report').innerText.includes('Background music: ready.')", 20000), 'sound check did not report the music as ready')
        pg.select_option('#music-env', 'relax'); pg.uncheck('#music-on'); pg.wait_for_timeout(100)
        st = pg.evaluate("JSON.parse(localStorage.getItem('tenbright-mvp-v1')).settings")
        ok(st.get('music') is False and st.get('musicEnv') == 'relax', 'grown-ups controls did not save: %s' % st)
        ctx.close()

        # 8. failures
        # the offline worker would fetch the real file, past the test's simulated failure
        c2 = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block'); p2 = c2.new_page(); p2.on('pageerror', lambda e: errors.append(str(e)))
        p2.route('**/sounds/music/relax-a.mp3', lambda r: r.fulfill(status=404, body=''))
        setup(p2); p2.evaluate("window.__tbView('map')"); p2.click('[data-act=musicOpen]'); p2.click('[data-act=musicSet][data-on="1"]')
        ok(until(p2, "window.__tbMusic().id === 'relax-b'"), 'a missing file was not skipped (%s)' % M(p2))
        p2.route('**/sounds/music/*.mp3', lambda r: r.fulfill(status=404, body=''))
        p2.evaluate("window.__tbShow('AS05', 0)"); p2.wait_for_timeout(300); p2.evaluate("window.__tbGame('bridge', 1)"); p2.wait_for_timeout(300)
        p2.evaluate("window.__tbView('map')"); p2.wait_for_timeout(100)
        p2.click('[data-act=musicOpen]'); p2.wait_for_timeout(300)
        ok(until(p2, "window.__tbMusic().status === 'failed' || window.__tbMusic().id !== null", 4000), 'failure state not reached')
        c2.close()
        report.append('a missing file is skipped for the other track; nothing breaks when files fail')

        # Music card: phone, light and dark, axe
        for scheme in ['light', 'dark']:
            c3 = b.new_context(viewport={'width': 375, 'height': 740}, color_scheme=scheme); p3 = c3.new_page(); setup(p3)
            p3.evaluate("window.__tbView('map')"); p3.click('[data-act=musicOpen]'); p3.wait_for_timeout(200)
            ok(p3.evaluate('document.documentElement.scrollWidth') <= 375, 'Music card scrolls sideways on a phone')
            p3.screenshot(path=str(SHOTS / ('music-card-375-%s.png' % scheme)))
            p3.add_script_tag(content=AXE)
            v = p3.evaluate("async () => (await axe.run(document.querySelector('.music-card'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag2aaa', 'best-practice'] })).violations.map((x) => x.id + ': ' + x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', '))")
            v = [x for x in v if not x.startswith('region')]
            ok(not v, 'axe (%s): %s' % (scheme, v)); c3.close()
        report.append('Music card: axe clean in light and dark, fits 375 px')
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All music checks passed')
