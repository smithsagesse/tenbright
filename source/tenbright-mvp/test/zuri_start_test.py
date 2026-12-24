"""Zuri from the start (owner, Dec 24, 2026: "Add Zuri to the start"): she stands beside Pip on Who is playing? and on the
welcome screen, where she says her own recorded hello when her Hear button is tapped and Pip says his. A child coming back to
the starting walk sees both, with Pip's line only. Checked: pictures load, both stay on the screen and off the text at phone,
tablet and desktop sizes, each line plays in the right voice in English and Kreyol, Pip's mouth stays still while she
speaks, every language has the button's words, nothing is stored and nothing leaves the device.
Run after build: python3 test/zuri_start_test.py"""
import pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT / 'dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
errors, outside = [], []
# in the banner a guide's 64 px place is measured: Pip's picture has an empty edge around him that may reach past it
BOX = "(s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; }"
# the words' own boxes, so a figure beside a centred line is not counted as covering it
TEXT = "(s) => { const g = document.createRange(); g.selectNodeContents(document.querySelector(s)); return [...g.getClientRects()].map((r) => ({ x: r.x, y: r.y, r: r.right, b: r.bottom })); }"
hit = lambda a, b: a['x'] < b['r'] - 1 and b['x'] < a['r'] - 1 and a['y'] < b['b'] - 1 and b['y'] < a['b'] - 1

def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()

def show(pg, v):
    pg.evaluate("(v) => window.__tbView(v)", v); pg.wait_for_function("() => { const i = document.querySelector('.z-img'); return i && i.complete && i.naturalWidth > 0; }", timeout=8000)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg)
        # 1. both guides on both screens, every size, on the screen and off the words
        for w, h in [(320, 568), (390, 844), (820, 1180), (1280, 800), (844, 390)]:
            pg.set_viewport_size({'width': w, 'height': h})
            for v, figs, words in [('who', ['.w2-banner .w2-guide:first-child', '.w2-banner .w2-guide:last-child'], ['.w2-banner h1', '.w2-banner p']), ('intro', ['.intro-duo .pip', '.intro-duo .zuri'], ['.speech', '.intro-zuri'])]:
                show(pg, v)
                boxes = [pg.evaluate(BOX, s) for s in figs]
                for s, x in zip(figs, boxes):
                    assert x['w'] >= 30 and x['x'] >= -1 and x['r'] <= w + 1, (w, v, s, x)
                    for t in words: assert not any(hit(x, y) for y in pg.evaluate(TEXT, t)), (w, v, s, 'covers', t)
                assert boxes[0]['r'] <= boxes[1]['x'] + 1, ('Pip left, Zuri right', w, v, boxes)
                assert pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), (w, v, 'sideways scroll')
        pg.set_viewport_size({'width': 390, 'height': 844})
        # 2. each says their own hello in their own recorded voice, in English and Kreyol
        hi = pg.evaluate('() => window.__tbZuriHi()')
        for lang in ['en', 'ht']:
            if lang != 'en':
                show(pg, 'who'); pg.locator('[data-act="whoLang"]').click(); pg.locator('[data-act="lang"][data-l="%s"]' % lang).click()
                pg.wait_for_function("() => document.documentElement.lang.startsWith('ht')", timeout=8000); pg.wait_for_timeout(1200)
            show(pg, 'intro')
            before = pg.evaluate('() => JSON.stringify(localStorage)')
            for who, sel in [('zuri', '[data-act="say"][data-who="zuri"]'), ('pip', '[data-act="say"]:not([data-who])'), ('zuri', '[data-act="say"][data-who="zuri"]')]:
                n = pg.evaluate('() => window.__tbNarrLog().length'); pg.locator(sel).click()
                pg.wait_for_function('(n) => window.__tbNarrLog().length > n', arg=n, timeout=9000)
                e = pg.evaluate('() => window.__tbNarrLog().slice(-1)[0]')
                assert e['route'] == 'rec' and e['lang'] == lang and (who in (e['who'] or 'pip') or 'both' in e['who']), (lang, who, e)
                assert pg.evaluate("() => window.__tbGuide()") == who
                assert pg.evaluate("() => document.documentElement.classList.contains('pip-talking')") == (who == 'pip'), (lang, who, "Pip's mouth")
            assert pg.evaluate('() => JSON.stringify(localStorage)') == before, 'the hello stores nothing'
        # 3. the words are translated in every language, and the hello is hers
        assert hi.startswith("Hi, I'm Zuri!")
        for l in ['es', 'fr', 'ht', 'zh', 'ko', 'ar']:
            src = (ROOT / 'src' / 'i18n' / (l + '.js')).read_text(encoding='utf8')
            assert '"Hear Zuri":' in src, (l, 'Hear Zuri')
        # 4. a child coming back to the walk: both guides, Pip's line only
        pg.evaluate("() => { window.__tbChild().walk = { done: false }; }"); show(pg, 'intro')
        assert pg.locator('.intro-duo .zuri').count() == 1 and pg.locator('.intro-zuri').count() == 0 and pg.locator('[data-who="zuri"]').count() == 0
        b.close()
    assert not errors, errors[:3]
    assert not outside, outside[:3]
    print('Zuri from the start: all checks passed')
finally:
    server.terminate()
