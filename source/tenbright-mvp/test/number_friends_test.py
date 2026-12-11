"""Every Number Has a Friend, Phase 1 (owner approved Dec 11, 2026: "Approve as recommended"): number bonds as skills of
their own (NB01 bonds to 10, Grade 1; NB02 bonds to 20, Grade 2) with the bond picture, think adding as the first other
way to take away within 20, and "round number" in place of "friendly number". Checks the bond picture and its
description for all three kinds of question, the lesson revealing the hidden circle only at the last step, the clue for
adding instead of finding the part, lessons, Fix Pip's mistake and Where will I use this?, Pip's recorded clips, no English
left in Spanish, Arabic and Korean, axe in light and dark, and no sideways scroll on a phone.
Phase 2 (owner approved the pictures Dec 11, 2026): the seven Number Friends pictures appear once in their lessons, right
after the hook, with Pip's line; animated with motion on, the finished picture under Still and reduced motion; never in
other lessons; recorded clips and no English left in other languages.
Phase 3: DV01 Division facts within 100 (Grade 3, four kinds, the groups picture, a clue for taking away instead of
grouping) and ways to multiply and divide in Another way and Teach Pip (Ten groups take away one on MU10, × steps on MU08).
Phase 4: the Number Friends Challenge (games list, locked until C104 is lit, six stages, a "which way" round with choices,
a clue then "here is how", the end screen, no clock or score).
Phase 5: the worksheet Number Hack box and the grown-ups Number Friends card (built from saved data only).
Run after build: python3 test/number_friends_test.py"""
import pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
errors, outside = [], []

def axe(pg, name):
    pg.wait_for_function("() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity)", timeout=8000)
    if not pg.evaluate('!!window.axe'): pg.add_script_tag(content=AXE)
    v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(v => v.id + ':' + v.nodes.length + ' ' + v.nodes.slice(0, 2).map(n => n.html.slice(0, 80)).join(' | '))")
    assert not v, (name, v)

def setup(pg, grade='1'):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', grade); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

KINDS = {'part': lambda it: 'other part' in it['prompt'], 'whole': lambda it: 'What is the whole' in it['prompt'], 'take': lambda it: '−' in it['prompt']}

def show(pg, sid, kind, extra=None):
    for _ in range(300):
        pg.evaluate("(s) => window.__tbShow(s, 0)", sid)
        it = pg.evaluate("() => window.__tbSession().item")
        if KINDS[kind](it) and (extra is None or extra(it)): return it
    raise AssertionError('no %s %s' % (sid, kind))

def want_label(m):
    p, o = m['parts']
    if m['hide'] == 'w': return 'A number bond. The parts are %d and %d. The whole is missing.' % (p, o)
    return 'A number bond. The whole is %d. One part is %d. The other part is missing.' % (m['whole'], p)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for scheme in ['light', 'dark']:
        ctx = b.new_context(viewport={'width': 1100, 'height': 900}, color_scheme=scheme, reduced_motion='reduce')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        setup(pg)
        # 1. the skills: Addition Adventure (river), Grades 1 and 2, guided by Pip; new leaves no older skill needs
        info = pg.evaluate("() => ['NB01', 'NB02'].map((id) => [window.TBEngine.SKILLS[id].region, window.TBEngine.gradeOf(id)])")
        assert info == [['river', 1], ['river', 2]], info
        # 2. every kind of bond question draws the bond with "?" in the unknown circle and says exactly what it shows
        for sid in ['NB01', 'NB02']:
            for kind in ['part', 'whole', 'take']:
                for _ in range(3 if scheme == 'light' else 1):
                    it = show(pg, sid, kind)
                    svg = pg.locator('svg.bond-svg[role="img"]')
                    assert svg.count() == 1, (sid, kind)
                    assert svg.get_attribute('aria-label') == want_label(it['model']), (svg.get_attribute('aria-label'), it['model'])
                    txt = svg.locator('text').evaluate_all('els => els.map(e => e.textContent)')
                    assert txt.count('?') == 1, txt
                    assert pg.evaluate("() => window.__tbGuide()") == 'pip', sid
                axe(pg, '%s %s %s' % (sid, kind, scheme))
        if scheme == 'dark': ctx.close(); continue
        # 3. adding the numbers shown instead of finding the part gets the clue; the right answer is accepted
        it = show(pg, 'NB01', 'part', lambda it: it['format'] == 'number' and 'MP1' in it['predicted'])
        for ch in it['predicted']['MP1']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); fb = pg.locator('.feedback').inner_text()
        assert 'The total is already there' in fb, fb
        it = show(pg, 'NB02', 'take', lambda it: it['format'] == 'number')
        for ch in it['answer']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); assert pg.locator('.feedback.ok').count() == 1
        # 4. lessons: the hidden circle shows "?" until the last step, then the number; Fix Pip's mistake and Where will I use this?
        for sid in ['NB01', 'NB02']:
            n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
            saw_q = saw_full = False
            for f in range(n):
                pg.evaluate("(f) => window.__tbFrame(f)", f); t = pg.locator('main').inner_text()
                assert not re.search(r'undefined|NaN|\[object', t), (sid, f)
                if pg.locator('svg.bond-svg').count():
                    q = pg.locator('svg.bond-svg text').evaluate_all('els => els.map(e => e.textContent)').count('?')
                    saw_q = saw_q or q == 1
                    saw_full = saw_full or q == 0
            assert saw_q and saw_full, (sid, 'the lesson shows the bond with "?" and then complete')
            for _ in range(5):
                if not pg.evaluate("(s) => { try { window.__tbShowMistake(s); return true; } catch (e) { return false; } }", sid): continue
                t = pg.locator('main').inner_text(); assert 'Pip' in t and not re.search(r'undefined|NaN', t), sid
            pg.evaluate("(s) => window.__tbUseIt(s)", sid); assert 'Where will I use this?' in pg.locator('main').inner_text()
        # 4b. Phase 2: each Number Friends picture is frame 2 of its lessons, with Pip's line; other lessons have none
        NF = {'C104': 'ten', 'NB01': 'ten', 'NB02': 'split', 'C107': 'split', 'C103': 'take', 'AS01': 'take', 'AS03': 'take', 'AS02': 'maketen', 'AS05': 'maketen', 'C105': 'double', 'MU10': 'nines', 'MU13': 'divide'}
        for sid, kind in NF.items():
            pg.evaluate("(id) => window.__tbLesson(id)", sid); pg.evaluate("() => window.__tbFrame(1)")
            card = pg.locator('.nf-card')
            assert card.count() == 1, (sid, 'Number Friends picture on frame 2')
            assert pg.locator('svg.nf-pic[aria-hidden="true"]').count() == 1, sid
            t = pg.locator('main').inner_text()
            assert 'Every number has a friend!' in t, sid
            assert (kind == 'double') == (pg.locator('.nf-zuri').count() == 1), sid
            assert not pg.locator('svg.nf-pic.nf-anim').count(), (sid, 'reduced motion shows the finished picture')
            pg.evaluate("() => window.__tbFrame(0)"); assert pg.locator('.nf-card').count() == 0, sid
        for sid in ['PV03', 'C102', 'MU06', 'F301']:
            n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
            for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f); assert pg.locator('.nf-card').count() == 0, (sid, f)
        # 5. "round number" replaces "friendly number" in the lesson that teaches it
        n = pg.evaluate("() => window.__tbLesson('AS09')"); seen = ''
        for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f); seen += pg.locator('main').inner_text()
        assert 'round number' in seen.lower() and 'friendly' not in seen.lower(), seen[:300]
        # 5b. Phase 3: division facts and ways to multiply and divide
        assert pg.evaluate("() => [window.TBEngine.SKILLS.DV01.region, window.TBEngine.gradeOf('DV01')]") == ['orchard', 3]
        kinds = set()
        for _ in range(80):
            pg.evaluate("() => window.__tbShow('DV01', 0)"); it = pg.evaluate("() => window.__tbSession().item")
            kinds.add('share' if 'shared equally' in it['prompt'] else 'bags' if 'each bag' in it['prompt'] else 'family' if it['prompt'].startswith('If ') else 'think')
            assert not re.search(r'undefined|NaN', pg.locator('main').inner_text()), it['prompt']
        assert len(kinds) == 4, kinds
        for _ in range(100):
            pg.evaluate("() => window.__tbShow('DV01', 0)"); it = pg.evaluate("() => window.__tbSession().item")
            if 'MN4' in it['predicted']: break
        for ch in it['predicted']['MN4']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); assert 'How many groups of that number make the total?' in pg.locator('.feedback').inner_text()
        pg.evaluate("() => window.__tbShow('DV01', 0)"); it = pg.evaluate("() => window.__tbSession().item")
        for ch in it['answer']: pg.locator('.pad button[data-d="%s"]' % ch).click()
        pg.locator('.checkbtn').click(); assert pg.locator('.feedback.ok').count() == 1
        n = pg.evaluate("() => window.__tbLesson('DV01')")
        for f in range(n):
            pg.evaluate("(f) => window.__tbFrame(f)", f); assert not re.search(r'undefined|NaN|\[object', pg.locator('main').inner_text()), f
        pg.evaluate("() => window.__tbFrame(1)"); assert pg.locator('.nf-card').count() == 1, 'DV01 shows the dividing picture'
        pg.evaluate("() => window.__tbUseIt('DV01')"); assert 'Where will I use this?' in pg.locator('main').inner_text()
        # Another way on MU10: the lesson's way is Ten groups take away one, and another way to multiply is offered
        pg.evaluate("() => { window.__tbWaysItem('MU10'); const st = window.__tbChild().skills.MU10; for (let i = 0; i < 3; i++) st.attempts.push({ correct: true, format: 'number', hint: 0, mis: null, at: Date.now(), kind: 'plain' }); const s = window.__tbSession(); s.whyDone = true; s.whyCount = 2; s.waysDone = false; }")
        it = pg.evaluate("() => window.__tbSession().item")
        for d in str(it['answer']): pg.keyboard.press(d)
        pg.click('[data-act=check]'); pg.wait_for_timeout(200)
        assert pg.locator('.ways').count() == 1, 'Another way offered on a times fact'
        wtxt = pg.locator('.ways').inner_text()
        assert 'Ten groups take away one' in wtxt and '×' in wtxt, wtxt[:300]
        # Teach Pip with a times fact: the cards are multiplying steps
        t = pg.evaluate("() => window.__tbExtra('teach', 'MU08')")
        assert t and pg.evaluate("(id) => window.TBEngine.WAYS[id].op", t['way']['id']) == '×', t and t['way']
        assert all(re.match(r'^\d+ [+−×÷] \d+ = \d+$', c) for c in t['cards']), t['cards']
        assert not re.search(r'undefined|NaN', pg.locator('main').inner_text())
        # 5c. Phase 4: the Number Friends Challenge
        pg.evaluate("() => window.__tbView('games')")
        card = pg.locator('.game-card', has_text='Number Friends Challenge')
        assert card.count() == 1, 'the Challenge is in the games list'
        lit = pg.evaluate("() => ['mastered', 'certified', 'placed'].includes(window.__tbChild().skills.C104.status)")
        assert ('locked' in card.get_attribute('class')) == (not lit), 'locked until its first skill is lit'
        ses = pg.evaluate("() => window.__tbGame('friends', 6)")
        assert ses['level'] == 6 and len(ses['rounds']) == 5
        seen_choice = False
        for i in range(5):
            rd = pg.evaluate("() => { const s = window.__tbSession(); return s.rounds[s.i]; }")
            t = pg.locator('main').inner_text()
            assert not re.search(r'undefined|NaN|score|seconds|timer', t, re.I), t[:200]
            if rd.get('choices'):
                seen_choice = True
                wrong = [c for c in rd['choices'] if c != rd['answer']][0]
                pg.locator('[data-act="achoose"][data-v="%s"]' % wrong).click(); pg.click('[data-act=gameCheck]')
                assert 'A clue!' in pg.locator('.feedback').inner_text()
                pg.locator('[data-act="achoose"][data-v="%s"]' % wrong).click(); pg.click('[data-act=gameCheck]')
                assert 'Here is how.' in pg.locator('.feedback').inner_text() and 'works here' in pg.locator('.feedback').inner_text()
            else:
                for d in rd['answer']: pg.locator('[data-act="gdigit"][data-d="%s"]' % d).click()
                pg.click('[data-act=gameCheck]'); assert pg.locator('.feedback.ok').count() == 1, rd
            pg.click('[data-act=gameNext]')
        assert 'You found every number friend!' in pg.locator('main').inner_text()
        if not seen_choice:
            for _ in range(30):
                ses = pg.evaluate("() => window.__tbGame('friends', 4)")
                if any(r.get('choices') for r in ses['rounds']): seen_choice = True; break
        assert seen_choice, 'a which-way round with choices'
        # 5d. Phase 5: the grown-ups Number Friends card, from what is already kept (nothing new stored)
        before = pg.evaluate("() => Object.keys(window.__tbChild()).sort().join()")
        pg.evaluate("() => window.__tbView('dashboard')")
        nfc = pg.locator('.nf-parent')
        assert nfc.count() == 1, 'Number Friends card on the grown-ups page'
        ntxt = nfc.inner_text()
        assert 'Fingers are welcome.' in ntxt and 'Try at home' in ntxt and 'Ways your child has met' in ntxt, ntxt[:300]
        assert 'Played' in ntxt, 'the Challenge plays show after playing'
        assert pg.evaluate("() => Object.keys(window.__tbChild()).sort().join()") == before, 'opening the card stores nothing new'
        # the worksheet's Number Hack box
        pg.evaluate("() => window.__tbWorkbook('MU10', true, 'foundation', 4242)")
        wt = pg.locator('main').inner_text()
        assert 'Number Hack' in wt and 'Try the hack.' in wt and 'Fingers and beans are good helpers.' in wt, wt[:400]
        # 6. every sentence Pip can say about number bonds has a recorded clip
        miss = pg.evaluate("() => window.__tbSpeechMisses ? window.__tbSpeechMisses('pip') : []")
        dm = [m for m in (miss or []) if re.search(r'bond|friend|whole|part|round number|think adding|fingers|beans|cups|baskets|mirror|rows of|split into|needs \d+ to make|times what|divid|bag|share|halve|groups|skip-count|works here|fact you know|missing friend|makes 10', m, re.I)]
        assert not dm, dm[:5]
        # 7. Spanish, Arabic and Korean: nothing left in English
        for lang in ['es', 'ar', 'ko']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.wait_for_function("(l) => window.TBi18n.hasLang(l)", arg=lang, timeout=8000)
            pg.evaluate("() => window.TBi18n.misses.clear()")
            for sid in ['NB01', 'NB02']:
                for kind in ['part', 'whole', 'take']:
                    for _ in range(3): show(pg, sid, kind)
                n = pg.evaluate("(id) => window.__tbLesson(id)", sid)
                for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f)
            n = pg.evaluate("() => window.__tbLesson('AS09')")
            for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f)
            for _ in range(24): pg.evaluate("() => window.__tbShow('DV01', 0)")
            n = pg.evaluate("() => window.__tbLesson('DV01')")
            for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f)
            for _ in range(4): pg.evaluate("() => window.__tbExtra('teach', 'MU10')"); pg.evaluate("() => window.__tbExtra('teach', 'DV01')")
            pg.evaluate("() => window.__tbView('games')")
            for lv in range(1, 7): pg.evaluate("(l) => window.__tbGame('friends', l)", lv)
            for sid in ['C104', 'C107', 'C103', 'AS02', 'C105', 'MU10', 'MU13']:
                pg.evaluate("(id) => window.__tbLesson(id)", sid); pg.evaluate("() => window.__tbFrame(1)")
            miss = pg.evaluate("() => [...window.TBi18n.misses]"); assert not miss, (lang, miss[:6])
        pg.evaluate("() => window.__tbSetLang('en')")
        ctx.close()
    # 7b. with motion on, the picture animates (once) and ends complete
    mctx = b.new_context(viewport={'width': 1100, 'height': 900}, reduced_motion='no-preference'); mp = mctx.new_page()
    mp.on('pageerror', lambda e: errors.append(str(e))); setup(mp)
    mp.evaluate("() => { window.__tbLesson('AS02'); window.__tbFrame(1); }")
    assert mp.locator('svg.nf-pic.nf-anim').count() == 1, 'animated with motion on'
    mp.wait_for_function("() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.nf-pic')).every(a => a.playState === 'finished')", timeout=8000)
    assert mp.evaluate("() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.nf-pic')).every(a => a.effect.getComputedTiming().iterations === 1)"), 'plays once, never loops'
    mctx.close()
    # 8. a phone: the bond fits, no sideways scroll
    ph = b.new_page(viewport={'width': 360, 'height': 740}); ph.on('pageerror', lambda e: errors.append(str(e)))
    setup(ph, '1')
    for sid in ['NB01', 'NB02']:
        for kind in ['part', 'whole', 'take']:
            show(ph, sid, kind); ph.wait_for_timeout(100)
            assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', sid, kind)
            box = ph.locator('svg.bond-svg').bounding_box(); assert box and box['width'] >= 200, box
    for sid in ['C104', 'AS02', 'MU10', 'MU13', 'C105']:
        ph.evaluate("(id) => { window.__tbLesson(id); window.__tbFrame(1); }", sid); ph.wait_for_timeout(100)
        assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', sid)
    b.close()
assert not errors, errors
assert not outside, outside[:3]
print('All number friends checks passed')
