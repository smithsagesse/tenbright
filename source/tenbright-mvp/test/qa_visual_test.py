"""QA visual regression (TENBRIGHT_QUALITY_STANDARDS.md, section 4, discipline 8).
Key screens at phone (390 x 844) and desktop (1280 x 900) width, with motion off and a fixed child, are compared with the
baseline in test/visual-baseline/. A screen fails when more than 0.5% of its pixels differ by more than 24 in any colour
channel; the difference image is written to .qa-logs/visual/ for review. A deliberate design change is accepted by
re-recording the baseline (review the new pictures before committing them):
  python3 test/qa_visual_test.py --update
Baselines depend on the fonts and Chromium build of the machine that records them; the cloud test machine records them.
Run after build: python3 test/qa_visual_test.py"""
import pathlib, sys, io
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
BASE = ROOT / 'test' / 'visual-baseline'
OUT = ROOT.parent.parent / '.qa-logs' / 'visual'
UPDATE = '--update' in sys.argv
SCREENS = ['welcome', 'gate', 'map', 'journeypath', 'shapelab', 'games', 'island', 'dashboard', 'privacy']
SIZES = {'phone': (390, 844), 'desktop': (1280, 900)}
LIMIT, TOL = 0.005, 24
STATE = """() => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
  E.SKILL_ORDER.slice(0, 40).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = 1764000000000; });
  E.refreshUnlocks(c.skills); window.__tbSave(); }"""
def shot(pg):
    pg.wait_for_timeout(350)
    return Image.open(io.BytesIO(pg.screenshot(animations='disabled', caret='hide'))).convert('RGB')
results, fails = [], []
BASE.mkdir(exist_ok=True); OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--font-render-hinting=none'])
    for size, (w, h) in SIZES.items():
        ctx = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce', device_scale_factor=1)
        pg = ctx.new_page()
        pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
        caps = {'welcome': shot(pg)}
        pg.get_by_text('Set up as a parent').click(); caps['gate'] = shot(pg)
        pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
        pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
        pg.evaluate(STATE)
        for v in SCREENS[2:]:
            pg.evaluate("(v) => window.__tbView(v)", v); caps[v] = shot(pg)
        ctx.close()
        for v in SCREENS:
            f = BASE / ('%s-%s.png' % (v, size)); img = caps[v]
            if UPDATE or not f.exists():
                img.save(f, optimize=True); results.append('%s %s: baseline recorded' % (v, size)); continue
            stored = Image.open(f); ref = stored.convert('RGB')
            if ref.size != img.size: fails.append('%s %s: size %s, baseline %s' % (v, size, img.size, ref.size)); continue
            # an older baseline has 256 colours: compare against the same reduction of the new picture. A full-colour baseline is
            # compared as it is (reducing colours can reshuffle the palette of a screen that has not changed)
            cur = img.quantize(colors=256).convert('RGB') if stored.mode == 'P' else img
            diff = ImageChops.difference(ref, cur)
            mask = diff.point(lambda x: 255 if x > TOL else 0).convert('L').point(lambda x: 255 if x else 0)
            share = 1 - mask.histogram()[0] / (img.size[0] * img.size[1])
            results.append('%s %s: %.3f%% of pixels differ' % (v, size, share * 100))
            if share > LIMIT:
                fails.append('%s %s: %.2f%% of pixels differ (limit %.1f%%)' % (v, size, share * 100, LIMIT * 100))
                Image.merge('RGB', (mask, Image.new('L', img.size), Image.new('L', img.size))).save(OUT / ('%s-%s-diff.png' % (v, size)))
                img.save(OUT / ('%s-%s-now.png' % (v, size)))
    b.close()
print('\n'.join(results))
assert not fails, 'visual differences to review (pictures in .qa-logs/visual/):\n' + '\n'.join(fails)
print('All QA visual checks passed (%d screens)' % len(results))
