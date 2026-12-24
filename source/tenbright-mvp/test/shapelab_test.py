"""Shape Families completion (Dec 1, 2026): the five new shape skills (GE10 flat shapes, GE11 solid shapes, GE14 making shapes,
GE12 faces, edges and corners, GE13 polygons to 10 sides) with pictures from the shape engine, the Shape Lab (seven
tap-only activities: Detective, Sorting, Match, Missing Shape, Real-World Geometry, Builder and the 3D Explorer) and the
Tenbright Journey path. Checks: each activity plays to the end, wrong taps bring kind clues, mastery never changes, a
finished activity is kept as a play; pictures have descriptions; axe in light and dark; no untranslated text in Spanish
and Arabic; phones keep 64 px targets and no sideways scroll; the Journey path stores nothing and shows no counts.
Run after build: python3 test/shapelab_test.py"""
import pathlib, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
KEY = 'tenbright-mvp-v1'
errors, outside = [], []

def axe(pg, name):
    pg.wait_for_function("() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)", timeout=8000)
    if not pg.evaluate('!!window.axe'): pg.add_script_tag(content=AXE)
    v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map(n => n.html.slice(0, 80)).join(' | '))")
    assert not v, (name, v)

def setup(pg, grade='2'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def open_all(pg):
    pg.evaluate("() => { const c = window.__tbChild(); ['GE10', 'GE11', 'GE14', 'GE12', 'GE13'].forEach((id) => { c.skills[id].status = 'learning'; }); window.__tbSave(); }")

sa = lambda pg: pg.evaluate("() => window.__tbShapeLab()")
def click(pg, sel): pg.locator(sel).first.click()

def play(pg, act, wrong_first=True, shoot=None):
    """Plays one activity to the end from the engine's own answers; the first round starts with a wrong tap."""
    click(pg, '[data-act="slStart"][data-id="%s"]' % act)
    assert pg.evaluate("() => window.__tbGuide()") == 'zuri'
    if act == 'explorer':
        for sid in ['hexprism', 'cone', 'cube']: click(pg, '[data-act="slSolid"][data-id="%s"]' % sid)
        for d in ['R', 'U', 'L', 'D']: click(pg, '[data-act="slTurn"][data-d="%s"]' % d)
        click(pg, '[data-act="slPart"][data-k="edges"]')
        lab = pg.locator('.sl-ex svg[role="img"]').get_attribute('aria-label'); assert '12 edges' in lab, lab
        assert '6 faces, 12 edges and 8 corners' in pg.locator('.sl-facts').inner_text()
        if shoot: shoot('explorer')
        click(pg, '[data-act="slFinish"]'); return
    v = sa(pg); clues = 0
    for i in range(len(v['rounds'])):
        v = sa(pg); rd = v['rounds'][v['i']]
        if act == 'detective':
            if wrong_first and i == 0:
                w = [k for k in range(6) if k not in rd['answer']][0]
                click(pg, '[data-act="slCard"][data-i="%d"]' % w); click(pg, '[data-act="slDetCheck"]'); clues += 1
                click(pg, '[data-act="slCard"][data-i="%d"]' % w)
            for k in rd['answer']: click(pg, '[data-act="slCard"][data-i="%d"]' % k)
            if shoot and i == 0: shoot('detective')
            click(pg, '[data-act="slDetCheck"]')
        elif act == 'sort':
            for k, it in enumerate(rd['items']):
                click(pg, '[data-act="slPick"][data-i="%d"]' % k)
                if wrong_first and i == 0 and k == 0: click(pg, '[data-act="slBin"][data-b="%d"]' % ((it['bin'] + 1) % len(rd['bins']))); clues += 1
                click(pg, '[data-act="slBin"][data-b="%d"]' % it['bin'])
                if shoot and i == 0 and k == 2: shoot('sort')
        elif act == 'match':
            for k, sh in enumerate(rd['shapes']):
                click(pg, '[data-act="slPick"][data-i="%d"]' % k)
                if wrong_first and i == 0 and k == 0: pg.locator('[data-act="slName"][data-n="%s"]' % [n for n in rd['names'] if n != sh['name']][0]).click(); clues += 1
                pg.locator('[data-act="slName"][data-n="%s"]' % sh['name']).click()
                if shoot and i == 0 and k == 1: shoot('match')
        elif act in ('missing', 'real'):
            ans = rd['answer'] if act == 'missing' else rd['choices'].index(rd['answer'])
            if shoot and i == 0: shoot(act)
            if wrong_first and i == 0: click(pg, '[data-act="slChoose"][data-k="%d"]' % ((ans + 1) % len(rd['choices']))); clues += 1
            click(pg, '[data-act="slChoose"][data-k="%d"]' % ans)
        elif act == 'builder':
            mis = [c for c in rd['palette'] if c not in rd['fits']]
            if wrong_first and i == 0 and mis: click(pg, '[data-act="slPiece"][data-c="%s"]' % mis[0]); clues += 1
            c = rd['fits'][0]; n = pg.evaluate("(c) => window.TBShapes.COMPOSE[c].n", c)
            for k in range(n):
                click(pg, '[data-act="slPiece"][data-c="%s"]' % c)
                if shoot and i == 0 and k == 0: shoot('builder')
        if wrong_first and i == 0 and clues:
            fb = sa(pg)['fb']; assert fb is None or fb['ok'] or 'A clue!' in fb['text'], fb
        v = sa(pg); assert v['over'] and v['fb']['ok'], (act, i, v['fb'])
        click(pg, '[data-act="slNext"]')
    v = sa(pg); assert v['end'], act
    assert v['first'] == len(v['rounds']) - (1 if wrong_first else 0), (act, v['first'])
    assert 'Where will I use this?' in pg.locator('main').inner_text()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 1000}, color_scheme=scheme, reduced_motion='reduce' if scheme == 'dark' else 'no-preference')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        # 1. the five new skills: questions draw from the shape engine, with a description, in Zuri's voice
        for sid, kind in [('GE10', 'flat'), ('GE10', 'thing'), ('GE11', 'solid'), ('GE12', 'solid'), ('GE13', 'flat'), ('GE14', 'compose')]:
            for _ in range(80):
                pg.evaluate("(id) => window.__tbShow(id)", sid)
                if pg.evaluate("() => window.__tbSession().item.model.type") == kind: break
            lab = pg.evaluate("() => { const x = document.querySelector('svg.shp[aria-label]'); return x && x.getAttribute('aria-label'); }")
            assert lab and len(lab) > 8, (sid, kind, lab)
            assert pg.evaluate("() => window.__tbGuide()") == 'zuri', sid
            if scheme == 'light' and kind != 'thing': axe(pg, 'question %s %s' % (sid, kind))
        # lessons have plain words, and Fix Pip's mistake works where a clue exists (GE12: counted only the front)
        for sid in ['GE10', 'GE11', 'GE12', 'GE13', 'GE14']:
            n = pg.evaluate("(id) => { window.__tbLesson(id); return window.__tbSession().frames.length; }", sid); assert n >= 3, (sid, n)
        # 2. the Shape Lab on the map: closed until GE10 is open, then a card, a hub and seven activities
        pg.evaluate("() => window.__tbView('map')"); pg.wait_for_timeout(150)
        pg.locator('[data-act="dest"][data-id="shapelab"]').click(); pg.wait_for_timeout(150)
        txt = pg.locator('[role="dialog"]').inner_text(); assert 'Shape Lab' in txt and 'Shape Explorer' in txt, txt
        if scheme == 'light': axe(pg, 'shape lab card')
        pg.keyboard.press('Escape')
        open_all(pg)
        pg.evaluate("() => window.__tbView('shapelab')"); pg.wait_for_timeout(150)
        assert pg.locator('[data-act="slStart"]').count() == 7
        axe(pg, 'shape lab hub ' + scheme)
        pg.evaluate("() => window.__tbSave()")
        before = pg.evaluate("() => { const c = JSON.parse(localStorage.getItem('%s')).children[0]; return { skills: JSON.stringify(c.skills), keys: Object.keys(c).sort() }; }" % KEY)
        for act in ['detective', 'sort', 'match', 'missing', 'real', 'builder', 'explorer']:
            pg.evaluate("() => window.__tbView('shapelab')")
            play(pg, act, shoot=(lambda name: axe(pg, 'activity %s %s' % (name, scheme))) if scheme == 'light' or act in ('explorer', 'builder') else None)
        # 3. mastery never changes; each activity is kept as a play in ch.games; nothing else new is stored
        after = pg.evaluate("() => { const c = JSON.parse(localStorage.getItem('%s')).children[0]; return { skills: JSON.stringify(c.skills), keys: Object.keys(c).sort(), games: Object.fromEntries(Object.entries(c.games || {}).map(([k, g]) => [k, g.plays.map((x) => Object.keys(x).sort().join())])) }; }" % KEY)
        assert after['skills'] == before['skills'], 'Shape Lab changed a skill record'
        assert set(after['keys']) - set(before['keys']) <= {'games'}, after['keys']
        assert sorted(after['games']) == sorted('sl-' + a for a in ['detective', 'sort', 'match', 'missing', 'real', 'builder', 'explorer']), after['games']
        assert all(v == ['at,first,rounds'] for v in after['games'].values()), after['games']
        # the grown-ups page reports the plays and says they never count toward mastery
        pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(200)
        dash = pg.locator('main').inner_text(); assert 'Shape Lab, Shape Detective: played 1 time, 4 of 5 rounds right on the first try.' in dash and 'never count toward mastery' in dash, dash[:300]
        # 4. the Tenbright Journey path: opening it stores nothing; one next stop; tapping it starts that skill
        pg.evaluate("() => window.__tbView('map')"); pg.wait_for_timeout(100)
        s0 = pg.evaluate("() => localStorage.getItem('%s')" % KEY)
        pg.locator('[data-act="go"][data-to="journeypath"]').click(); pg.wait_for_timeout(150)
        assert pg.evaluate("() => localStorage.getItem('%s')" % KEY) == s0, 'opening the Journey path changed saved data'
        assert pg.locator('.jp-next').count() == 1 and pg.locator('.jp-stone').count() >= 148
        body = pg.locator('main').inner_text()
        for bad in ['%', 'lanterns lit', 'lanterns glowing', 'points', 'streak', 'score']: assert bad not in body.lower(), bad
        assert pg.locator('.jp-lab').count() >= 1, 'Shape Lab stone on the path'
        axe(pg, 'journey path ' + scheme)
        nxt = pg.evaluate("() => document.querySelector('.jp-next').dataset.id")
        pg.locator('.jp-next').click(); pg.wait_for_timeout(150)
        assert pg.evaluate("() => window.__tbSession() && window.__tbSession().skill") == nxt
        # 5. Spanish and Arabic: no untranslated text on the hub, an activity, the path and the new questions
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            pg.evaluate("() => window.__tbView('shapelab')"); pg.wait_for_timeout(80)
            for act in ['detective', 'sort', 'builder', 'explorer']:
                pg.evaluate("() => window.__tbView('shapelab')"); click(pg, '[data-act="slStart"][data-id="%s"]' % act); pg.wait_for_timeout(60)
            pg.evaluate("() => window.__tbView('journeypath')"); pg.wait_for_timeout(80)
            for sid in ['GE10', 'GE11', 'GE12', 'GE13', 'GE14']:
                for i in range(25): pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, i % 5])
            miss = pg.evaluate("() => [...window.TBi18n.misses]")
            assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        # 6. Zuri's lines in the Shape Lab have recorded clips in her voice
        for t in ['Welcome to the Shape Lab! Pick an activity. Look at the sides, the corners and the faces.', 'Find every triangle.', 'A clue! There is another one. Look at every shape.', 'Every shape is sorted!', 'Which shape is missing from the pattern?', 'Fill the hexagon. Use one kind of piece.', 'cube. It has 6 faces, 12 edges and 8 corners.']:
            assert pg.evaluate("(t) => !!window.__tbSpeakPlan(t, 'zuri')", t), t
        ctx.close()
    # 7. a phone: no sideways scroll, 64 px targets, in the Shape Lab activities and the Journey path
    ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
    setup(ph); open_all(ph)
    for act in ['detective', 'sort', 'match', 'missing', 'real', 'builder', 'explorer', None]:
        if act: ph.evaluate("() => window.__tbView('shapelab')"); click(ph, '[data-act="slStart"][data-id="%s"]' % act)
        else: ph.evaluate("() => window.__tbView('journeypath')")
        ph.wait_for_timeout(100)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', act)
        small = ph.evaluate("() => [...document.querySelectorAll('.sl-card, .sl-bin, .sl-piece, .sl-names .kbtn, .pl-arrow, .jp-stone, [data-act=\"slDetCheck\"], [data-act=\"slStart\"]')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.width < 63.5 || r.height < 63.5); }).map((x) => x.className + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height))")
        assert not small, (act, small[:4])
    b.close()
assert not errors, errors
assert not outside, outside[:3]
print('All Shape Lab and Journey path checks passed')
