"""Data and graphs (Dec 1, 2026, after three expert reviews): DA01 tally charts (Grade 1), DA02 picture and bar graphs
(Grade 2) and DA03 graphs with a scale (Grade 3), in Zuri's Measurement Workshop. Every chart is drawn from the engine's
numbers and has a description built from translated pieces; a known mistake gets its clue; lessons and Fix Pip's mistake
play through; light and dark pass axe; Spanish and Arabic have no untranslated text; a phone shows no sideways scroll.
Run after build: python3 test/data_graphs_test.py"""
import pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
errors, outside = [], []
SEL = {'protractor': 'svg.mpic[role="img"]', 'ribbons': 'svg.mpic[role="img"]', 'clips': 'svg.mpic[role="img"]', 'quad': 'svg.mpic[role="img"]', 'sym': 'svg.mpic[role="img"]', 'shares': 'svg.mpic[role="img"]', 'jug': 'svg.mpic[role="img"]', 'angle1': 'svg.mpic[role="img"]', 'lines': 'svg.mpic[role="img"]', 'tally': '.dg-tally[role="img"]', 'picto': '.dg-picto[role="img"]', 'bargraph': 'svg.mpic[role="img"]', 'convtable': '.dg-conv[role="img"]', 'lineplot': 'svg.mpic[role="img"]'}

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

def show(pg, sid, kind, extra=None):
    for _ in range(200):
        pg.evaluate("(s) => window.__tbShow(s, 0)", sid)
        it = pg.evaluate("() => window.__tbSession().item")
        if it['model']['type'] == kind and (extra is None or extra(it)): return it
    raise AssertionError('no %s %s' % (sid, kind))

def expect_label(it, lab):
    m = it['model']
    if m['type'] == 'protractor':
        first = 'One side lies on 0 of the outer row.' if m['s'] == 0 else 'One side points at %d on the outer row.' % m['s']
        want = 'A protractor with an outer row and an inner row of numbers. %s The other side points at %d on the outer row.' % (first, m['e'])
        assert lab == want, (lab, want); return
    if m['type'] == 'ribbons':
        want = 'Three ribbons lined up at one end. ' + ' '.join('The %s ribbon is %d squares long.' % (x['c'], x['n']) for x in m['rib'])
        assert lab == want, (lab, want); return
    if m['type'] == 'clips':
        assert lab == 'A %s with paper clips laid end to end under it, from one end to the other.' % m['thing'], lab; return
    if m['type'] == 'quad':
        assert lab.startswith('A quadrilateral with'), lab; return
    if m['type'] == 'sym':
        assert ('dashed line' in lab) == bool(m.get('line')), lab
        if m.get('line'): assert ('down the middle' in lab) == (m['line'] == 'yes'), lab
        return
    if m['type'] == 'shares':
        want = 'A %s cut into %d parts that %s.' % (m['shape'], m['n'], 'are all the same size' if m['equal'] else 'are not the same size')
        assert lab == want, (lab, want); return
    if m['type'] == 'jug':
        want = 'A jug marked from 0 to %d liters. The water reaches the mark for %d.' % (m['max'], m['level'])
        assert lab == want, (lab, want); return
    if m['type'] == 'angle1':
        assert ('%d degrees' % m['a'] in lab) == bool(m.get('show')), lab; return
    if m['type'] == 'lines':
        assert lab.startswith('Two straight lines'), lab; return
    if m['type'] == 'convtable':
        want = 'A table of %s and %s. 1: %d. 2: %d. 3: %d. %d: not known.' % (m['big'], m['small'], m['f'], 2 * m['f'], 3 * m['f'], m['k'])
        assert lab == want, (lab, want); return
    if m['type'] == 'lineplot':
        qlab = lambda v: (('%d ' % (v // 4) if v // 4 and v % 4 else '') + ('%d/4' % (v % 4) if v % 4 else '%d' % (v // 4))) if m.get('q') else '%d' % v
        want = 'A line plot of the %s, in %s. ' % (m['t'], m['unit']) + ' '.join('Above %s: %d.' % (qlab(m['lo'] + i), c) for i, c in enumerate(m['counts']))
        assert lab == want, (lab, want); return
    cats = m['cats']
    if m['type'] == 'tally': want = 'A tally chart. ' + ' '.join('%d %s.' % (c['n'], c['t']) for c in cats)
    elif m['type'] == 'bargraph': want = ('A bar graph.' if m['scale'] == 1 else 'A bar graph. The scale counts by %d.' % m['scale']) + ' ' + ' '.join('%d %s.' % (c['n'], c['t']) for c in cats)
    else:
        k = lambda c: c['n'] if m['scale'] == 1 else c['k']
        h = lambda c: 0 if m['scale'] == 1 else c['h']
        want = 'A picture graph. Each picture stands for %d. ' % m['scale'] + ' '.join(('%d and a half pictures of %s.' if h(c) else '%d pictures of %s.') % (k(c), c['t']) for c in cats)
    assert lab == want, (lab, want)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 900}, color_scheme=scheme, reduced_motion='reduce')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        # 1. the skills sit in Zuri's Measurement Workshop, Grades 1 to 3; Zuri guides them
        info = pg.evaluate("() => ['DA01', 'DA02', 'DA03', 'MS06', 'DA04', 'DA05', 'DA06', 'DA07'].map((id) => [window.TBEngine.SKILLS[id].region, window.TBEngine.gradeOf(id)])")
        assert info == [['workshop', 1], ['workshop', 2], ['workshop', 3], ['workshop', 4], ['workshop', 2], ['workshop', 3], ['workshop', 4], ['workshop', 5]], info
        # 2. every chart kind renders, with a description that says exactly what it shows
        for sid, kind in [('DA01', 'tally'), ('DA02', 'bargraph'), ('DA02', 'picto'), ('DA03', 'bargraph'), ('DA03', 'picto'), ('MS06', 'convtable'), ('DA04', 'lineplot'), ('DA05', 'lineplot'), ('DA06', 'lineplot'), ('DA07', 'lineplot'), ('GE04', 'shares'), ('MS07', 'jug'), ('GE07', 'angle1'), ('GE07', 'lines'), ('GE05', 'quad'), ('GE08', 'sym'), ('GE06', 'quad'), ('MS09', 'ribbons'), ('MS08', 'clips'), ('GE09', 'protractor')]:
            for _ in range(4 if scheme == 'light' else 1):
                it = show(pg, sid, kind)
                expect_label(it, pg.locator(SEL[kind]).first.get_attribute('aria-label'))
            assert pg.evaluate("() => window.__tbGuide()") == 'zuri', sid
            if kind == 'picto' and sid == 'DA02': assert pg.locator('.dg-picto td .oi').count() == sum(c['n'] for c in it['model']['cats'])
            if kind == 'tally': assert pg.locator('.dg-tally tr').count() == 3
            axe(pg, '%s %s %s' % (sid, kind, scheme))
        if scheme == 'dark': ctx.close(); continue
        # 3. a half picture is drawn when the key is 2 or 10
        it = show(pg, 'DA03', 'picto', lambda it: any(c['h'] for c in it['model']['cats']))
        assert pg.locator('.dg-half').count() == sum(c['h'] for c in it['model']['cats'])
        # 4. counting the pictures instead of using the key gets its clue
        it = show(pg, 'DA03', 'picto', lambda it: it['format'] == 'number' and 'DG2' in it['predicted'])
        for ch in it['predicted']['DG2']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); fb = pg.locator('.feedback').inner_text()
        assert 'Each picture or space stands for more than 1.' in fb, fb
        # the right answer is accepted
        it = show(pg, 'DA01', 'tally')
        for ch in it['answer']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); assert pg.locator('.feedback.ok').count() == 1
        # line plot: giving the length instead of counting the marks gets its clue
        it = show(pg, 'DA04', 'lineplot', lambda it: 'DG6' in it['predicted'] and 'long?' in it['prompt'])
        for ch in it['predicted']['DG6']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); fb = pg.locator('.feedback').inner_text()
        assert 'Count the X marks above it.' in fb, fb
        # sharing: giving the total instead of each share gets its clue
        it = show(pg, 'DA07', 'lineplot', lambda it: 'DG7' in it['predicted'])
        for ch in it['predicted']['DG7']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); fb = pg.locator('.feedback').inner_text()
        assert 'Share it equally' in fb, fb
        # a choice question: the right choice is accepted
        it = show(pg, 'GE07', 'lines', lambda it: it['format'] == 'choice')
        pg.locator('button', has_text=it['answer']).first.click(); pg.locator('.checkbtn').click()
        assert pg.locator('.feedback.ok').count() == 1, it['answer']
        # reading the protractor's other row gets its clue
        it = show(pg, 'GE09', 'protractor', lambda it: 'MG3' in it['predicted'])
        for ch in it['predicted']['MG3']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); assert 'read that row of numbers' in pg.locator('.feedback').inner_text()
        # 5. lessons, Fix Pip's mistake and Where will I use this? play through
        for sid in ['DA01', 'DA02', 'DA03', 'MS06', 'DA04', 'DA05', 'DA06', 'DA07', 'GE04', 'MS07', 'GE07', 'GE05', 'GE08', 'GE06', 'MS09', 'MS08', 'GE09', 'MS10']:
            n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
            for f in range(n):
                pg.evaluate("(f) => window.__tbFrame(f)", f); t = pg.locator('main').inner_text()
                assert not re.search(r'undefined|NaN|\[object', t), (sid, f)
            for _ in range(5):
                # mostly-choice skills sometimes have no Fix Pip's mistake question; the app then asks a plain one
                if not pg.evaluate("(s) => { try { window.__tbShowMistake(s); return true; } catch (e) { return false; } }", sid): continue
                t = pg.locator('main').inner_text()
                assert 'Pip' in t and not re.search(r'undefined|NaN', t), sid
            pg.evaluate("(s) => window.__tbUseIt(s)", sid); assert 'Where will I use this?' in pg.locator('main').inner_text()
        # 6. every sentence Zuri can say about these skills has a recorded clip
        miss = pg.evaluate("() => window.__tbSpeechMisses ? window.__tbSpeechMisses('zuri') : []")
        dm = [m for m in (miss or []) if re.search(r'tally|graph|picture|key|scale|nature walk|collect|museum|line plot|X marks|table shows|feet|inches|centimeters|grams|minutes|seconds|longest|measured|quarter|jars|liter|end to end|equal shares|halves|thirds|fourths|jug|mass|angle|parallel|perpendicular|quadrilateral|symmetry|rhombus|trapezoid|parallelogram|exact name|ribbon|paper clip|protractor|degrees', m, re.I)]
        assert not dm, dm[:5]
        # 7. Spanish and Arabic: nothing left in English
        for lang in ['es', 'ar']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            for sid, kind in [('DA01', 'tally'), ('DA02', 'bargraph'), ('DA02', 'picto'), ('DA03', 'bargraph'), ('DA03', 'picto'), ('MS06', 'convtable'), ('DA04', 'lineplot'), ('DA05', 'lineplot'), ('DA06', 'lineplot'), ('DA07', 'lineplot'), ('GE04', 'shares'), ('MS07', 'jug'), ('GE07', 'angle1'), ('GE07', 'lines'), ('GE05', 'quad'), ('GE08', 'sym'), ('GE06', 'quad'), ('MS09', 'ribbons'), ('MS08', 'clips'), ('GE09', 'protractor')]:
                for _ in range(6): show(pg, sid, kind)
            for sid in ['DA01', 'DA02', 'DA03', 'MS06', 'DA04', 'DA05', 'DA06', 'DA07', 'GE04', 'MS07', 'GE07', 'GE05', 'GE08', 'GE06', 'MS09', 'MS08', 'GE09', 'MS10']:
                n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
                for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f)
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        ctx.close()
    # 8. a phone: charts fit, no sideways scroll
    ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
    setup(ph, '1')
    for sid, kind in [('DA01', 'tally'), ('DA02', 'bargraph'), ('DA03', 'picto'), ('MS06', 'convtable'), ('DA04', 'lineplot'), ('DA05', 'lineplot'), ('DA06', 'lineplot'), ('DA07', 'lineplot'), ('GE04', 'shares'), ('MS07', 'jug'), ('GE07', 'angle1'), ('GE07', 'lines'), ('GE05', 'quad'), ('GE08', 'sym'), ('GE06', 'quad'), ('MS09', 'ribbons'), ('MS08', 'clips'), ('GE09', 'protractor')]:
        show(ph, sid, kind); ph.wait_for_timeout(100)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', sid, kind)
    b.close()
assert not errors, errors
assert not outside, outside[:3]
print('All data and graph checks passed')
