"""Pip's Path (Real-World plan step 5, Dec 1, 2026): a coding card in the Build Lab that opens with GE03. The child taps arrow
blocks (and a repeat in the last kind of puzzle), runs them and watches Pip move; a near miss gets a kind clue; reaching the
lantern brings one question about the child's own path, whose first answer is story evidence. Nothing else is kept. Light
and dark pass axe; Spanish and Arabic have no untranslated text; a phone keeps 64 px arrows and no sideways scroll.
Run after build: python3 test/path_test.py"""
import pathlib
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

def setup(pg, grade='3'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def solve(pg, pz):
    for d, n in pz['sol']['prog']:
        for i in range(n): pg.locator('[data-act="plArrow"][data-d="%s"]' % d).click()
    for i in range(pz['sol']['rep'] - 1): pg.locator('[data-act="plRep"]').click()
    pg.locator('[data-act="plRun"]').click()
    pg.wait_for_function("() => ['ask', 'build'].includes(window.__tbPathState().phase)", timeout=15000)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 1000}, color_scheme=scheme, reduced_motion='reduce' if scheme == 'dark' else 'no-preference')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        # 1. the Build Lab card is closed until GE03 is open
        pg.evaluate("() => window.__tbView('buildlab')"); pg.wait_for_timeout(150)
        assert pg.locator('[data-act="pathOpen"]').count() == 0 and "Pip’s Path" in pg.locator('main').inner_text()
        pg.evaluate("() => { const c = window.__tbChild(); c.skills.GE03.status = 'learning'; window.__tbView('buildlab'); }"); pg.wait_for_timeout(150)
        pg.locator('[data-act="pathOpen"]').click(); pg.wait_for_timeout(150)
        assert pg.evaluate("() => window.__tbGuide()") == 'pip'
        pg.evaluate("() => window.__tbSave()"); saved_before = pg.evaluate("() => { const c = JSON.parse(localStorage.getItem('%s')).children[0]; delete c.skills; return JSON.stringify(c); }" % KEY)
        for k, kind in enumerate(['straight', 'rocks', 'repeat']):
            pz = pg.evaluate("(k) => window.__tbPath(k)", k); assert pz['kind'] == kind
            if scheme == 'light' or k == 0: axe(pg, 'path %s %s' % (kind, scheme))
            # 2. a near miss: off the grid, then a rock or a short path, each with a kind clue
            pg.locator('[data-act="plArrow"][data-d="L"]').click(); pg.locator('[data-act="plRun"]').click()
            pg.wait_for_function("() => window.__tbPathState().phase === 'build' && window.__tbPathState().fb", timeout=8000)
            fb = pg.locator('.feedback.clue').inner_text(); assert 'edge' in fb and 'wrong' not in fb.lower(), fb
            pg.locator('[data-act="plClear"]').click()
            if kind == 'rocks':
                pg.locator('[data-act="plArrow"][data-d="R"]').click(); pg.locator('[data-act="plArrow"][data-d="R"]').click(); pg.locator('[data-act="plArrow"][data-d="R"]').click()
                pg.locator('[data-act="plRun"]').click(); pg.wait_for_function("() => window.__tbPathState().phase === 'build' && window.__tbPathState().fb", timeout=8000)
                assert 'rock' in pg.locator('.feedback.clue').inner_text()
                pg.locator('[data-act="plClear"]').click()
            if kind == 'repeat':
                assert pg.locator('[data-act="plRep"]').count() == 1
            # 3. the solution reaches the lantern; the question is about this path; the first answer is story evidence
            solve(pg, pz); st = pg.evaluate("() => window.__tbPathState()")
            assert st['phase'] == 'ask' and st['res']['end'] == pz['goal'], st['phase']
            skill = st['ask']['skill']; before = pg.evaluate("(s) => window.__tbChild().skills[s].attempts.length", skill)
            for ch in st['ask']['answer']: pg.locator('[data-act="plDigit"][data-d="%s"]' % ch).click()
            pg.locator('[data-act="plAnswer"]').click(); pg.wait_for_timeout(150)
            assert pg.locator('.feedback.ok').count() >= 1 and 'Where will I use this?' in pg.locator('main').inner_text()
            att = pg.evaluate("(s) => window.__tbChild().skills[s].attempts", skill)
            assert len(att) == before + 1 and att[-1].get('kind') == 'transfer', att[-1:]
            if scheme == 'light': axe(pg, 'path done ' + kind)
        # 4. nothing else is kept
        saved_after = pg.evaluate("() => { const c = JSON.parse(localStorage.getItem('%s')).children[0]; delete c.skills; return JSON.stringify(c); }" % KEY)
        import json as _j; A, B = _j.loads(saved_before), _j.loads(saved_after); diff = sorted(k for k in set(A) | set(B) if A.get(k) != B.get(k)); assert not diff, ('Pip’s Path kept something', diff, {k: (A.get(k), B.get(k)) for k in diff})
        if scheme == 'dark': ctx.close(); continue
        # 5. other languages
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            for k in range(3):
                pz = pg.evaluate("(k) => window.__tbPath(k)", k); solve(pg, pz)
                a = pg.evaluate("() => window.__tbPathState().ask.answer")
                for ch in a: pg.locator('[data-act="plDigit"][data-d="%s"]' % ch).click()
                pg.locator('[data-act="plAnswer"]').click(); pg.wait_for_timeout(100)
            pg.evaluate("() => window.__tbView('buildlab')"); pg.wait_for_timeout(100)
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        # 6. every line Pip says here has a recorded clip
        for t in ['Help Pip reach the lantern at 4 across and 2 up.', 'Pip stopped at 3 across and 1 up.', 'Pip bumped into a rock. Find a way around it.', 'Your path repeats 3 times. Each time Pip takes 2 steps. How many steps does he take in all?']:
            assert pg.evaluate("(t) => !!window.__tbSpeakPlan(t)", t), t
        ctx.close()
    # 7. a phone
    ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
    setup(ph, '4'); ph.evaluate("() => { window.__tbChild().skills.GE03.status = 'mastered'; window.__tbPath(2); }"); ph.wait_for_timeout(150)
    assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), 'sideways scroll'
    small = ph.evaluate("() => [...document.querySelectorAll('.pl-arrow, .pl-block, [data-act=\"plRun\"], [data-act=\"plRep\"]')].filter((x) => { const r = x.getBoundingClientRect(); return r.width < 63.5 || r.height < 63.5; }).length")
    assert small == 0, small
    b.close()
assert not errors, errors
assert not outside, outside[:3]
print("All Pip's Path checks passed")
