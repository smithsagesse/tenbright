"""A hint names what the child can see (quality directive, Dec 24, 2026): the soroban question's hints talk about beads and rods,
never about the block picture, in the hint box, the clue after a miss and the big idea; and the soroban's beads and the top
buttons are full-size touch targets on the narrowest phone (320 px).
Run after `node build.js`:  python3 test/hint_match_test.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright
D = str(pathlib.Path(__file__).resolve().parent.parent / 'dist')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  ' + str(info)))
    if not ok: fails.append(name)
SHOW = """(kind) => { for (let i = 0; i < 80; i++) { window.__tbShow('PV03', 0); if (!!document.querySelector('.soroban.tap') === (kind === 'soroban')) return true; } return false; }"""
BLOCK = ('square', 'cube', 'block')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h in ((320, 568), (393, 852), (820, 1180)):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/test.html#selftest')
        pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
        pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '2'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
        pg.evaluate("() => { window.__tbChild().placementDone = true; }")
        check(f'{w}px: a soroban question comes up', pg.evaluate(SHOW, 'soroban'))
        small = pg.evaluate("() => { const o = []; document.querySelectorAll('.soroban.tap .bead, .topbar button').forEach((e) => { const s = e.offsetWidth, t = e.offsetHeight; if (s < 64 || t < 64) o.push(e.className + ' ' + s + 'x' + t); }); return o; }")
        check(f'{w}px: every bead and top button is at least 64 px', not small, small[:4])
        lap = pg.evaluate("""() => { const t = document.querySelector('.topbar').children, r = [...t].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); });
          return [r[0].right - r[1].left, r[1].right - r[2].left, document.documentElement.scrollWidth - innerWidth].map((x) => Math.round(x)); }""")
        check(f'{w}px: the title does not touch the buttons', all(x <= 1 for x in lap), lap)
        texts = []
        for i in range(2):
            pg.locator('[data-act="hint"]').click(); texts.append(pg.locator('.feedback.clue').first.inner_text())
        check(f'{w}px: soroban hints name rods and beads', 'hundreds rod' in texts[0] and 'top bead' in texts[1] and not any(x in t.lower() for x in BLOCK for t in texts), texts)
        pg.evaluate(SHOW, 'soroban'); pg.locator('.soroban.tap .bead').first.click(); pg.locator('.checkbtn').click(); t = pg.locator('.feedback').first.inner_text()
        check(f'{w}px: the clue after a miss does not name the blocks', not any(x in t.lower() for x in BLOCK), t)
        pg.evaluate(SHOW, 'blocks'); pg.locator('[data-act="hint"]').click(); t = pg.locator('.feedback.clue').first.inner_text()
        check(f'{w}px: the block picture keeps its own hint', 'big squares' in t, t)
        check(f'{w}px: no errors', not errs, errs[:2]); c.close()
    b.close()
if fails: raise SystemExit('FAILED: ' + '; '.join(fails))
print('A hint names what the child sees: all checks passed')
