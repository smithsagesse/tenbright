"""The 13 lessons that close the gaps against the Common Core list, and Draw a Shape (Dec 25, 2026): pictures say what
they show, a known mistake gets its clue, lessons and Fix Pip's mistake play through, light and dark pass axe, nothing
stays in English, a phone shows no sideways scroll, worksheets and cheat sheets print them, and Draw a Shape plays with
taps, gives a clue for a wrong shape, never changes mastery and stores only a play.
Run after build: python3 test/missing_topics_test.py"""
import json, pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
KEY = 'tenbright-mvp-v1'
IDS = {'FR01': ('falls', 3), 'FR02': ('falls', 3), 'FR03': ('falls', 5), 'FR04': ('falls', 5), 'FR05': ('falls', 5), 'EX01': ('village', 5), 'PT01': ('village', 5),
       'GE15': ('shapes', 1), 'WP06': ('bridge', 1), 'MS11': ('workshop', 2), 'MS12': ('workshop', 2), 'GE16': ('shapes', 4), 'MS13': ('workshop', 4)}
ZURI = {'GE15', 'GE16', 'MS11', 'MS12', 'MS13'}
CLUES = {'FR01': 'MF13', 'FR02': 'MF2', 'FR03': 'MF7', 'FR04': 'MF9', 'PT01': 'PT1', 'WP06': 'DG3', 'MS12': 'MM7', 'MS13': 'MN4'}
errors, outside, checks = [], [], 0

def ok(c, *msg):
    global checks; checks += 1
    assert c, msg

def axe(pg, name):
    pg.wait_for_function("() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)", timeout=8000)
    if not pg.evaluate('!!window.axe'): pg.add_script_tag(content=AXE)
    v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(v => v.id + ' ' + v.nodes.slice(0, 2).map(n => n.html.slice(0, 90)).join(' | '))")
    ok(not v, name, v)

def setup(pg, grade='5'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def show(pg, sid, want=lambda it: True):
    for _ in range(300):
        pg.evaluate("(s) => window.__tbShow(s, 0)", sid); it = pg.evaluate("() => window.__tbSession().item")
        if want(it): return it
    raise AssertionError('no question of that kind: ' + sid)

def answer(pg, it, v):
    if it['format'] == 'choice': pg.evaluate("(v) => [...document.querySelectorAll('[data-act=\"choose\"]')].find((b) => b.dataset.v === v).click()", str(v))
    else:
        for ch in str(v): pg.locator('.pad button[data-d="%s"]' % ch).click()
    pg.locator('.checkbtn').click()

fits = "() => document.documentElement.scrollWidth <= window.innerWidth + 1"
sa = lambda pg: pg.evaluate("() => window.__tbShapeLab()")

def draw(pg, dots):
    for x, y in dots: pg.locator('.dr-dot[data-i="%d"]' % (y * 5 + x)).click()

def play_draw(pg, shoot=None):
    pg.evaluate("() => window.__tbView('shapelab')"); pg.locator('[data-act="slStart"][data-id="draw"]').click()
    n = len(sa(pg)['rounds']); ex = pg.evaluate("() => window.TBEngine.SL_DRAW")
    for i in range(n):
        v = sa(pg); g = ex[v['rounds'][v['i']]['goal']]
        if i == 0:
            ok(pg.locator('[data-act="drCheck"]').is_disabled(), 'nothing to check yet')
            draw(pg, [[0, 0], [4, 0]]); pg.locator('[data-act="drCheck"]').click()
            ok('A shape needs 3 corners or more' in sa(pg)['fb']['text'], sa(pg)['fb'])
            pg.locator('[data-act="drUndo"]').click(); ok(pg.locator('.dr-dot.on').count() == 1, 'take back removes one corner')
            pg.locator('[data-act="drClear"]').click(); ok(pg.locator('.dr-dot.on').count() == 0, 'start over clears the board')
        draw(pg, g['ex']); ok(pg.locator('.dr-dot.on').count() == len(g['ex']), g)
        if shoot and i == 0: shoot()
        pg.locator('[data-act="drCheck"]').click(); v = sa(pg); ok(v['over'] and v['fb']['ok'], g['say'], v['fb'])
        pg.locator('[data-act="slNext"]').click()
    v = sa(pg); ok(v['end'] and v['first'] == n - 1, v['first'], n); ok('Where will I use this?' in pg.locator('main').inner_text(), 'real life at the end')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 900}, color_scheme=scheme, reduced_motion='reduce')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        for sid, (reg, gr) in IDS.items():
            ok(pg.evaluate("(s) => [window.TBEngine.SKILLS[s].region, window.TBEngine.gradeOf(s)]", sid) == [reg, gr], sid)
            kinds = set()
            for _ in range(40):
                it = show(pg, sid); k = (it['model']['type'], it['format'])
                if k in kinds: continue
                kinds.add(k); ok(pg.evaluate("() => window.__tbGuide()") == ('zuri' if sid in ZURI else 'pip'), sid)
                labs = pg.evaluate("() => [...document.querySelectorAll('main [role=\"img\"]')].map((x) => x.getAttribute('aria-label'))")
                if it['model']['type'] != 'paper': ok(labs and all(x and len(x) > 5 for x in labs), sid, it['model']['type'], labs)
                ok(pg.evaluate(fits), 'sideways', sid); axe(pg, '%s %s %s' % (sid, k, scheme))
            it = show(pg, sid); answer(pg, it, it['answer']); ok(pg.locator('.feedback.ok').count() == 1, sid, it['prompt'], it['answer'])
        if scheme == 'light':
            # a known mistake gets its own clue
            for sid, c in CLUES.items():
                it = show(pg, sid, lambda it: c in it['predicted'] and (it['format'] == 'number' or it['predicted'][c] in it['choices']))
                clue = pg.evaluate("(c) => (window.TBEngine.MISCONCEPTIONS || window.TBEngine.MIS)[c].clue", c)
                answer(pg, it, it['predicted'][c]); fb = pg.locator('.feedback').inner_text()
                ok(re.sub(r'\W', '', clue.split('. ')[-1])[:20] in re.sub(r'\W', '', fb), sid, c, clue, fb)
            for sid in IDS:
                n = pg.evaluate("(id) => window.__tbLesson(id)", sid); ok(n >= 3, sid)
                if sid in ('MS11', 'MS12'): ok(pg.evaluate("() => window.__tbSession().demo.model.type") != 'paper', 'the worked example shows a picture', sid)
                for f in range(n):
                    pg.evaluate("(f) => window.__tbFrame(f)", f); t = pg.locator('main').inner_text(); ok(not re.search(r'undefined|NaN|\[object', t) and pg.evaluate(fits), sid, f)
                for _ in range(4):
                    if pg.evaluate("(s) => { try { window.__tbShowMistake(s); return true; } catch (e) { return false; } }", sid): ok(not re.search(r'undefined|NaN', pg.locator('main').inner_text()), sid)
                pg.evaluate("(s) => window.__tbUseIt(s)", sid); ok('Where will I use this?' in pg.locator('main').inner_text(), sid)
                for lv in ['foundation', 'practice', 'challenge']:
                    ok(pg.evaluate("([s, l]) => { const w = window.TBEngine.worksheetPlan(s, l, 77); return !!w && !/undefined|NaN/.test(JSON.stringify(w)); }", [sid, lv]), sid, lv)
        # brackets stay together: a group never breaks over two lines
        it = show(pg, 'EX01', lambda it: '(' in it['prompt']); ok(pg.locator('main .nw').count() >= 1, it['prompt'])
        # Draw a Shape
        pg.evaluate("() => { window.__tbChild().skills.GE10.status = 'learning'; window.__tbSave(); }")
        get = lambda: pg.evaluate("(k) => { const c = JSON.parse(localStorage.getItem(k)).children[0]; return { s: JSON.stringify(c.skills), k: Object.keys(c).sort(), g: c.games || {} }; }", KEY)
        before = get(); play_draw(pg, lambda: axe(pg, 'draw ' + scheme)); after = get()
        ok(after['s'] == before['s'], 'drawing never changes mastery'); ok(set(after['k']) - set(before['k']) <= {'games'}, after['k'])
        ok(list(after['g']) == ['sl-draw'] and sorted(after['g']['sl-draw']['plays'][0]) == ['at', 'first', 'rounds'], after['g'])
        if scheme == 'light':
            # a wrong shape gets a clue about what it is; tapping the first dot again closes the shape
            pg.evaluate("() => { const E = window.TBEngine; window.__drawClue = (g, P) => E.drawClue(g, P); }")
            for g, P, w in [('square', [[0, 1], [4, 1], [4, 3], [0, 3]], 'All 4 sides of a square are the same length.'), ('five', [[0, 0], [4, 0], [4, 4], [0, 4]], 'Your shape has 4 sides. This one needs 5.'),
                            ('four', [[0, 0], [4, 4], [4, 0], [0, 4]], 'Two sides cross or touch.'), ('triangle', [[0, 0], [2, 0], [4, 0]], 'line'), ('nocorner', [[0, 0], [4, 0], [4, 4], [0, 4]], 'Your shape has a square corner.')]:
                c = pg.evaluate("([g, P]) => window.__drawClue(g, P)", [g, P]); ok(c and w in c, g, c)
            for lang in ['es', 'ar', 'ko']:
                pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.wait_for_function("(l) => document.documentElement.lang.startsWith(l)", arg=lang); pg.evaluate("() => window.TBi18n.misses.clear()")
                for sid in IDS:
                    for i in range(12): pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, i % 4])
                    n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
                    for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f)
                    if lang == 'ar' and sid == 'EX01':
                        show(pg, sid, lambda it: it['format'] == 'choice' and '×' in it['answer'])
                        ok(pg.evaluate("() => [...document.querySelectorAll('[data-act=\"choose\"]')].every((x) => x.querySelector('.mrun[dir=\"ltr\"]'))"), 'math in an Arabic answer button reads left to right')
                pg.evaluate("() => window.__tbView('shapelab')"); pg.locator('[data-act="slStart"][data-id="draw"]').click(); pg.locator('.dr-dot').nth(3).click()
                miss = pg.evaluate("() => [...window.TBi18n.misses]"); ok(not miss, lang, miss[:6])
            pg.evaluate("() => window.__tbSetLang('en')")
        ctx.close()
    # phones: nothing scrolls sideways, dots are 64 px targets
    for w in [360, 375, 414]:
        ph = b.new_page(viewport={'width': w, 'height': 760}, reduced_motion='reduce'); ph.on('pageerror', lambda e: errors.append(str(e))); setup(ph)
        for sid in IDS:
            for _ in range(8):
                show(ph, sid); ok(ph.evaluate(fits), 'sideways scroll', w, sid)
                clip = ph.evaluate("() => [...document.querySelectorAll('.stage-card, .card')].filter((x) => x.scrollWidth > x.clientWidth + 1).length"); ok(clip == 0, 'clipped', w, sid)
        ph.evaluate("() => { window.__tbChild().skills.GE10.status = 'learning'; }"); play_draw(ph)
        ph.evaluate("() => window.__tbView('shapelab')"); ph.locator('[data-act="slStart"][data-id="draw"]').click(); ok(ph.evaluate(fits), 'draw sideways', w)
        off = ph.evaluate("() => { const a = document.querySelector('.dr-board').getBoundingClientRect(); return (a.left + a.right) / 2 - innerWidth / 2; }"); ok(abs(off) < 2, 'board off center', w, off)
        small = ph.evaluate("() => [...document.querySelectorAll('.dr-dot, .sl-names .kbtn, [data-act=\"drCheck\"]')].map((x) => x.getBoundingClientRect()).filter((r) => r.width < 63.5 || r.height < 63.5).map((r) => Math.round(r.width) + 'x' + Math.round(r.height))"); ok(not small, w, small[:3])
        ph.close()
    b.close()
ok(not errors, errors); ok(not outside, outside[:3])
print('All missing-topics checks passed (%d checks)' % checks)
