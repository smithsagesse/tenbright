"""Cheat sheets (owner, Dec 11, 2026: "a cheat sheet hack for each individual subject ... easily accessible and printable"):
one page per subject (the 11 places on the map) and grade with every skill's hack, a worked example from the engine and
the subject's Number Hacks. Reached from each subject's map card (children) and from the grown-ups page (all subjects);
printed through the browser's print window, or handed over as a file where the page runs inside claude.ai. Checks every
subject and grade (one row per skill, no gaps), the print layout hides the controls, the file hand-over, nothing stored,
Spanish, Arabic and Korean with no English left, axe in light and dark, and no sideways scroll on a phone.
Run after build: python3 test/cheatsheet_test.py"""
import pathlib, re, json
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
SHOTS = ROOT / '.cheatsheet-shots'
errors, outside = [], []

def axe(pg, name):
    if not pg.evaluate('!!window.axe'): pg.add_script_tag(content=AXE)
    v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map(n => n.html.slice(0, 80)).join(' | '))")
    assert not v, (name, v)

def setup(pg, grade='2'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; }")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    SHOTS.mkdir(exist_ok=True)
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 900}, color_scheme=scheme, reduced_motion='reduce')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        stored = pg.evaluate("() => localStorage.getItem('tenbright-mvp-v1')")
        # 1. children: every subject's map card has a Cheat sheet button that opens that subject at the child's grade
        pg.evaluate("() => window.__tbView('map')")
        regions = pg.evaluate("() => window.__tbRegions ? window.__tbRegions() : [...document.querySelectorAll('[data-act=dest]')].map((x) => x.dataset.id)")
        subj = [r for r in regions if r in ['meadows', 'river', 'orchard', 'falls', 'docks', 'shapes', 'workshop', 'clock', 'village', 'market', 'bridge']]
        assert len(subj) == 11, subj
        for r in subj:
            pg.locator('[data-act="dest"][data-id="%s"]' % r).click()
            btn = pg.locator('.dest-card [data-act="csOpen"]')
            assert btn.count() == 1, ('Cheat sheet button on the card', r)
            btn.click()
            assert pg.locator('.cs-page').count() == 1 and pg.locator('.dest-card').count() == 0, r
            t = pg.locator('.cs-page').inner_text()
            assert not re.search(r'undefined|NaN|\[object|null', t), (r, t[:200])
            assert 'Ask a grown-up to print this page.' in pg.locator('main').inner_text()
            pg.click('[data-act=csBack]')
        # 2. every subject and grade: one row per skill, each with a hack and (where the engine has one) an example
        total = 0
        for r in subj:
            for g in pg.evaluate("(r) => [1,2,3,4,5].filter((g) => window.TBEngine.SKILL_ORDER.some((id) => window.TBEngine.SKILLS[id].region === r && window.TBEngine.gradeOf(id) === g))", r):
                pg.evaluate("([r, g]) => window.__tbCheat(r, g, true)", [r, g])
                want = pg.evaluate("([r, g]) => window.TBEngine.SKILL_ORDER.filter((id) => window.TBEngine.SKILLS[id].region === r && window.TBEngine.gradeOf(id) === g).length", [r, g])
                rows = pg.locator('.cs-row')
                assert rows.count() == want, (r, g, rows.count(), want)
                for i in range(rows.count()):
                    assert rows.nth(i).locator('.cs-hack').inner_text().strip(), (r, g, i, 'empty hack')
                total += want
                if scheme == 'light' and g in (1, 3): pg.locator('.wb-sheets').screenshot(path=str(SHOTS / ('%s-g%d.png' % (r, g))))
            axe(pg, 'cheat ' + r + ' ' + scheme)
        assert total == pg.evaluate("() => window.TBEngine.SKILL_ORDER.filter((id) => [1,2,3,4,5].includes(window.TBEngine.gradeOf(id))).length") and total >= 150, total
        # 3. grown-ups: a card lists all subjects; the grade buttons switch the sheet; the Number Hacks box shows ways
        pg.evaluate("() => window.__tbView('dashboard')")
        card = pg.locator('.cs-card'); assert card.count() == 1 and card.locator('[data-act=csOpen]').count() == 11
        card.locator('[data-act="csOpen"][data-region="river"]').click()
        assert 'For the grown-up: print this page' in pg.locator('main').inner_text()
        pg.click('[data-act="csGrade"][data-g="1"]'); assert 'Number Hacks' in pg.locator('.cs-page').inner_text() and 'Fingers and beans are good helpers.' in pg.locator('.cs-page').inner_text()
        pg.click('[data-act="csGrade"][data-g="3"]'); assert 'Grade 3' in pg.locator('.cs-page .ws-meta').inner_text()
        # 4. print: the print window hides everything but the sheet; inside claude.ai the sheet is handed over as a file
        pg.emulate_media(media='print'); assert not pg.locator('.wb-controls').first.is_visible() and pg.locator('.cs-page').is_visible(); pg.emulate_media(media='screen')
        pg.evaluate("() => { window.__printed = 0; window.print = () => { window.__printed++; }; }")
        pg.click('[data-act=csPrint]'); assert pg.evaluate("() => window.__printed") == 1, 'print window outside claude.ai'
        pg.evaluate("() => { window.__saved = null; window.claude = { use: async (k) => k === 'downloads' ? { save: async (f) => { window.__saved = f; } } : null }; }")
        pg.click('[data-act=csPrint]'); pg.wait_for_function("() => window.__saved")
        f = pg.evaluate("() => window.__saved")
        assert f['filename'] == 'tenbright-cheat-sheet-river-grade-3.html' and '<title>Tenbright cheat sheet</title>' in f['data'] and 'cs-page' in f['data'] and not re.search(r'[^A-Za-z0-9+/]Ana[^A-Za-z0-9+/=]', f['data']), f['filename']
        assert 'saved as a file' in pg.locator('main').inner_text()
        pg.evaluate("() => { delete window.claude; }")
        assert pg.evaluate("() => localStorage.getItem('tenbright-mvp-v1')") == stored or json.loads(pg.evaluate("() => localStorage.getItem('tenbright-mvp-v1')")).keys() == json.loads(stored).keys(), 'nothing new stored'
        if scheme == 'dark': ctx.close(); continue
        # 5. other languages: nothing left in English
        for lang in ['es', 'ar', 'ko']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.wait_for_function("(l) => window.TBi18n.hasLang(l)", arg=lang, timeout=8000)
            pg.evaluate("() => window.TBi18n.misses.clear()")
            for r in subj:
                for g in pg.evaluate("(r) => [1,2,3,4,5].filter((g) => window.TBEngine.SKILL_ORDER.some((id) => window.TBEngine.SKILLS[id].region === r && window.TBEngine.gradeOf(id) === g))", r):
                    pg.evaluate("([r, g]) => window.__tbCheat(r, g, true)", [r, g])
            pg.evaluate("() => window.__tbView('dashboard')")
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        ctx.close()
    # 6. a phone: no sideways scroll, buttons big enough
    ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
    setup(ph, '1')
    for r in ['river', 'orchard', 'shapes', 'market']:
        ph.evaluate("(r) => window.__tbCheat(r, null, false)", r); ph.wait_for_timeout(80)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', r)
        h = ph.locator('[data-act=csPrint]').bounding_box()['height']; assert h >= 64, h
    b.close()
assert not errors, errors
assert not outside, outside[:3]
print('All cheat sheet checks passed')
