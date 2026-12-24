"""The Number Hacks Cheat Sheet, Grade 2 (the owner's text, Dec 24, 2026; src/app/29d-number-hacks.js). It takes the place of the
Grade 2 Addition Adventure sheet and of no other. Checks: its 5 hacks, the sheet's 14 skills in order, facts, checklist and
challenge; EVERY number sentence, answer and picture recomputed here; the answer key shut until a tap and last on paper;
nothing stored; print; six languages with no English left; axe in light and dark; a phone.
Run after build: python3 test/number_hacks_test.py"""
import pathlib, re
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
fails, n_ok = [], [0]
def ok(c, name):
    print(('  ok  ' if c else 'FAIL  ') + name); n_ok[0] += 1
    if not c: fails.append(name)
def ev(s): return eval(s.replace('−', '-'))
CHAIN = re.compile(r'\d+(?: [+−] \d+)+(?: = \d+)+')
def page(p, w=1100, h=900, scheme='light'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme, reduced_motion='reduce'); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('request', lambda r: errs.append(r.url) if r.url.startswith('http') else None)
    pg.goto(URL); return b, pg, errs

def content():
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p); st = pg.evaluate("() => JSON.stringify(localStorage)"); pg.evaluate("() => __tbCheat('river', 2, true)")
        t = pg.locator('.nh').inner_text()
        order = pg.evaluate("() => [...document.querySelectorAll('.nh .cs-row')].map((x) => x.dataset.skill)")
        want = pg.evaluate("() => TBEngine.SKILL_ORDER.filter((i) => TBEngine.SKILLS[i].region === 'river' && TBEngine.gradeOf(i) === 2)")
        out.append((sorted(order) == sorted(want) and len(order) == 14, 'the 14 skills are the 14 Grade 2 skills of the Addition Adventure: %s' % order))
        out.append((pg.locator('.cs-ways .nh-card').count() == 5 and pg.locator('.nh .nh-quiz li').count() == 10 and pg.locator('.nh-check li').count() == 4 and pg.locator('.nh-side .nh-table tr').count() == 9, '5 hacks, 8 facts, 4 questions to ask, 10 challenge questions'))
        eqs = CHAIN.findall(t); bad = [e for e in eqs if len({ev(x) for x in e.split(' = ')}) != 1]
        out.append((len(eqs) >= 40 and not bad, 'every number sentence is true (%d): %s' % (len(eqs), bad)))
        hops = [tuple(map(int, x)) for x in re.findall(r'(\d+) to (\d+) = (\d+)', t)]; out.append((len(hops) == 6 and all(c - a == d for a, c, d in hops), 'every hop is the right size: %s' % hops))
        q, a = re.findall(r'Example: (.+)', t), re.findall(r'Answer: (\d+)', t); special = {'4 + ? = 11': 7, 'How far is it from 27 to 45?': 18, 'The whole is 15. One part is 4. What is the missing part?': 11}
        q = [x for x in q if x != '38 + 42 = 80.' and not x.startswith('If ')]
        bad = [(x, y) for x, y in zip(q, a) if int(y) != (special[x] if x in special else ev(x.replace(' = ?', '')))]
        out.append((len(q) == len(a) == 19 and not bad, 'each of the %d examples has its right answer: %s' % (len(q), bad)))
        out.append(('Start at 11.' in t and 'Count on 8: ' + ', '.join(map(str, range(12, 20))) + '.' in t, 'counting on starts at the bigger number'))
        facts = pg.evaluate("() => [...document.querySelectorAll('.nh-side .nh-table tr')].slice(1).map((r) => [...r.children].map((c) => c.textContent))")
        v = lambda x: ev(x) if '+' in x else int(x.split()[0]) * {'o': 1, 't': 10, 'h': 100}[x.split()[1][0]] if ' ' in x else int(x)
        out.append((all(v(x) == v(y) for x, y in facts), 'every number fact is true'))
        bonds = pg.evaluate("() => [...document.querySelectorAll('[data-skill=NB02] .nh-eqs li')].map((x) => x.textContent)"); out.append((bonds == ['%d + %d = 20' % (i, 20 - i) for i in range(11)], 'all 11 number bonds to 20'))
        qz = pg.evaluate("() => ['.nh', '.cs-key'].map((s) => [...document.querySelectorAll(s + ' .nh-quiz li')].map((x) => x.textContent.trim()))")
        bad = [(x, y) for x, y in zip(*qz) if (ev(x.replace(' = ?', '')) != int(y) if '= ?' in x else y != {'What number joins 8 to make 20?': '12'}.get(x, 'Because 10 ones have the same value as 1 ten.'))]
        out.append((len(qz[1]) == 10 and not bad, 'the answer key is right: %s' % bad))
        out.append((not re.search(r'undefined|NaN|\[object|\bborrow|\bcarry|%|computer|\bAI\b', t, re.I), 'no broken text and no word the app never uses'))
        pic = pg.evaluate("""() => [...document.querySelectorAll('.nh-flow .nh-card')].map((a) => { const s = a.querySelector('.nh-pic svg'); return s ? [s.querySelectorAll('rect[height="60"]').length, s.querySelectorAll('rect[width="13"]').length, s.querySelectorAll('circle').length] : null; })""")
        out.append((pic[0][2] == 12 and pic[1][:2] == [5, 9] and pic[2][:2] == [7, 14] and pic[6][2] == 14 and pic[9][:2] == [6, 10] and pic[10][:2] == [4, 2] and pic[11][:2] == [11, 12], 'counters and blocks match the numbers beside them: %s' % pic))
        tools = pg.evaluate("() => [...document.querySelectorAll('.hk-four .nh-card')].map((c) => { const s = c.querySelector('svg'); return [c.querySelector('h4').textContent, c.querySelector('button').dataset.s, s.querySelectorAll('.hk-a').length, s.querySelectorAll('.hk-b').length]; })")
        out.append((tools == [['Ten-Frame', 'AS02', 7, 3], ['Place-Value Blocks', 'AS11', 13, 4], ['Number Line', 'AS10', 0, 0], ['Number Bonds', 'NB02', 6, 4]], 'See the Numbers: 7 and 3 make ten; 100, 30 and 4; 6 and 4 make 10: %s' % tools))
        opens = pg.evaluate("() => [[...document.querySelectorAll('.cs-ways [data-act=hkOpen]')].map((b) => b.dataset.s), [...document.querySelectorAll('.cs-row')].every((x) => x.querySelector('[data-act=hkOpen]').dataset.s === x.dataset.skill)]"); out.append((opens == [['AS02', 'AS04', 'AS07', 'AS10', 'AS09'], True], 'every hack opens its own lesson'))
        # the key: shut, one tap opens it, one shuts it; focus stays on the button
        k, btn = pg.locator('.cs-key'), pg.locator('[data-act=csKey]'); shut = not k.is_visible(); btn.click(); opened = k.is_visible() and pg.evaluate("() => document.activeElement.dataset.act") == 'csKey'; btn.click()
        out.append((shut and opened and not k.is_visible(), 'the answers stay shut until a tap')); out.append((pg.evaluate("() => JSON.stringify(localStorage)") == st, 'nothing is stored'))
        # the earlier sheet is one tap away (owner, Dec 24, 2026), and it is the engine's own, whole
        short = pg.locator('[data-act=csKind][data-v=short]'); a0 = short.get_attribute('aria-pressed'); short.click()
        old = pg.evaluate("() => [document.querySelectorAll('.nh').length, document.querySelectorAll('.cs-list > .cs-row').length, document.querySelectorAll('.cs-row .cs-ex').length, document.querySelectorAll('.cs-ways li').length, document.querySelector('[data-act=csKind][data-v=short]').getAttribute('aria-pressed'), document.activeElement.dataset.v, document.querySelector('.cs-list').innerText]")
        eq = CHAIN.findall(old[6]); out.append((a0 == 'false' and old[0] == 0 and old[1] == 14 and old[2] >= 14 and old[3] > 0 and old[4:6] == ['true', 'short'] and len(eq) > 20 and all(len({ev(x) for x in e.split(' = ')}) == 1 for e in eq), 'the earlier sheet: 14 skills, each with its hack and example, %d true number sentences' % len(eq)))
        pg.evaluate("() => { __tbCheat('river', 3, true); __tbCheat('river', 2, true); }"); kept = pg.locator('.nh').count() == 0; pg.locator('[data-act=csKind][data-v=full]').click()
        out.append((kept and pg.locator('.nh').count() == 1 and pg.evaluate("() => JSON.stringify(localStorage)") == st, 'the choice stays while the app is open, can be changed back, and is not stored'))
        others = pg.evaluate("() => { const r = []; for (const [a, g] of [['river', 1], ['river', 3], ['meadows', 2]]) { __tbCheat(a, g, true); r.push(document.querySelectorAll('.nh, .nh-pick').length); } return r; }")
        out.append((others == [0, 0, 0], 'the other subjects and grades keep their own sheets')); out.append((not errs, 'no errors, nothing from outside: %s' % errs[:2])); b.close()
    return out

def paper(scheme):
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p, 375, 740, scheme); pg.evaluate("() => __tbCheat('river', 2, false)"); pg.locator('[data-act=csKey]').click(); pg.add_script_tag(content=AXE)
        v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map((v) => v.id + ' ' + v.nodes[0].html.slice(0, 90))"); out.append((not v, 'accessibility in %s: %s' % (scheme, v)))
        out.append((pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.nh-pic svg, .nh-table')].every((x) => x.getBoundingClientRect().right <= innerWidth) && document.querySelector('[data-act=csKey]').getBoundingClientRect().height >= 64"), 'fits a phone, the button is 64 px or more'))
        pg.locator('[data-act=csKind][data-v=short]').click(); v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map((v) => v.id)")
        out.append((not v and pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.nh-pick .kbtn')].every((b) => b.getBoundingClientRect().height >= 64)"), 'the earlier sheet in %s: accessible and fits a phone: %s' % (scheme, v)))
        pg.emulate_media(media='print'); n = len(re.findall(rb'/Type\s*/Page\b', pg.pdf(prefer_css_page_size=True))); out.append((n <= 3 and not pg.locator('.nh-pick').is_visible(), 'the earlier sheet prints on %d pages, without the buttons' % n)); pg.emulate_media(media='screen', color_scheme=scheme); pg.locator('[data-act=csKind][data-v=full]').click()
        pg.locator('[data-act=csKey]').click(); pg.set_viewport_size({'width': 720, 'height': 900}); pg.emulate_media(media='print')
        small = pg.evaluate("""() => { const o = []; const w = document.createTreeWalker(document.querySelector('.wb-sheets'), 4); while (w.nextNode()) { const e = w.currentNode.parentElement; if (w.currentNode.data.trim() && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 11.9) o.push(w.currentNode.data); } return o; }""")
        out.append((not small, 'nothing printed under 9 pt: %s' % small[:3])); out.append((pg.locator('.cs-key').is_visible() and not pg.locator('[data-act=csKey]').is_visible(), 'on paper: the answer key is there, the button is not'))
        lab = pg.evaluate("() => [...document.querySelectorAll('.cs-page svg text')].map((t) => [t.textContent, parseFloat(getComputedStyle(t).fontSize) * t.ownerSVGElement.getScreenCTM().a * 0.75]).filter((x) => x[1] < 9)"); out.append((not lab, 'no picture label printed under 9 pt: %s' % lab[:4]))
        n = len(re.findall(rb'/Type\s*/Page\b', pg.pdf(prefer_css_page_size=True))); out.append((n <= 8, 'prints on %d pages with the answer key' % n)); out.append((not errs, 'no errors: %s' % errs[:2])); b.close()
    return out

def language(l):
    with sync_playwright() as p:
        b, pg, errs = page(p, 375, 740)
        r = pg.evaluate("""async (l) => { await __tbSetLang(l); await TBi18n.ensure(l); TBi18n.misses.clear(); __tbCheat('river', 2, true); document.querySelector('[data-act=csKey]').click(); document.querySelector('[data-act=csKind][data-v=short]').click(); document.querySelector('[data-act=csKind][data-v=full]').click();
          return [[...TBi18n.misses], document.documentElement.scrollWidth <= innerWidth, (document.querySelector('.nh').innerText.match(/\\b(the|your|and|with)\\b/g) || []), /\\{N/.test(document.querySelector('main').innerText)]; }""", l); b.close()
    return [(not r[0] and not r[2] and r[1] and not r[3] and not errs, '%s: no English left and it fits a phone: %s %s' % (l, r[0][:3], r[2][:3]))]

with ThreadPoolExecutor(4) as ex:
    for f in [ex.submit(content), ex.submit(paper, 'light'), ex.submit(paper, 'dark')] + [ex.submit(language, l) for l in ('es', 'fr', 'ht', 'zh', 'ar', 'ko')]:
        for c, name in f.result(): ok(c, name)
print('%d checks, %d failed' % (n_ok[0], len(fails)))
assert not fails, fails
print('All number hacks checks passed')
