"""The Amazing Number Hacks!, Grade 2 (the owner's cheat sheet, Dec 24, 2026; src/app/29d-number-hacks.js). It takes the place of
the Grade 2 Addition Adventure sheet and of no other. Checks: the 5 superpowers, 14 adventures (the sheet's 14
skills), the friendship chart, checklist and 10 missions; EVERY number sentence recomputed here, every choice list with
exactly one right answer; taps give a clue (no red X, no score, no timer, nothing stored); answers for the grown-up only
from the grown-ups page; print; six languages with no English left; axe in light and dark; phone sizes.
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
def ev(s): return eval(s.replace('−', '-').replace(',', ''))
CHAIN = re.compile(r'\d+(?: [+−] \d+)+(?: = \d+)+|\d+(?: = \d+(?: [+−] \d+)+)+')
def page(p, w=1100, h=900, scheme='light'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme, reduced_motion='reduce'); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('request', lambda r: errs.append(r.url) if r.url.startswith('http') else None)
    pg.goto(URL); return b, pg, errs

def content():
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p); pg.evaluate("() => __tbCheat('river', 2, true)")
        t = pg.locator('.nh').inner_text(); key = pg.locator('.cs-key').inner_text()
        order = pg.evaluate("() => [...document.querySelectorAll('.nh-adv')].map((x) => x.dataset.skill)")
        want = pg.evaluate("() => TBEngine.SKILL_ORDER.filter((i) => TBEngine.SKILLS[i].region === 'river' && TBEngine.gradeOf(i) === 2)")
        out.append((sorted(order) == sorted(want) and len(order) == 14, 'the 14 adventures are the 14 Grade 2 skills of the Addition Adventure: %s' % order))
        out.append((pg.locator('.nh-power').count() == 5 and pg.locator('.nh-mission').count() == 10 and pg.locator('.nh-check li').count() == 6, '5 superpowers, 10 missions, 6 checklist questions'))
        eqs = CHAIN.findall(t) + CHAIN.findall(key); bad = [e for e in eqs if len({ev(x) for x in e.split(' = ')}) != 1]
        out.append((len(eqs) >= 40 and not bad, 'every number sentence is true (%d): %s' % (len(eqs), bad)))
        words = [(int(a), int(c), int(d)) for a, c, d in re.findall(r'(\d+) to (\d+) = (\d+)', t)]
        out.append((len(words) == 3 and all(c - a == d for a, c, d in words), 'every hop is the right size: %s' % words))
        bad = []
        for a in pg.locator('.nh-adv').all():
            x = a.inner_text(); q = re.findall(r'Example: (.+)', x); an = re.findall(r'Answer: (\d+)', x)
            for e, v in zip([y for y in q if '= ?' in y], an):
                if ev(e.replace(' = ?', '')) != int(v): bad.append((e, v))
        out.append((not bad, 'every example has its right answer: %s' % bad))
        qs = pg.evaluate("() => [...document.querySelectorAll('.nh-choices')].map((c) => [c.getAttribute('aria-label'), [...c.children].map((x) => x.textContent)])"); bad = []
        for q, c in qs:
            r = ev(q.replace(' = ?', '')) if '= ?' in q else {'What joins 8 to make 20?': 12}.get(q)
            hit = [x for x in c if (x == '10 ones' if r is None else x == str(r))]
            if len(hit) != 1 or len(set(c)) != len(c) or len(c) != 3: bad.append((q, c))
        out.append((len(qs) == 12 and not bad, 'each of the %d questions has 3 choices and one right answer: %s' % (len(qs), bad)))
        fr = pg.evaluate("() => [...document.querySelectorAll('.nh-friends')].map((t) => [...t.querySelectorAll('tr')].slice(1).map((r) => [...r.children].map((c) => +c.textContent)))")
        out.append((len(fr[0]) == 6 and len(fr[1]) == 11 and all(a + c == 10 for a, c in fr[0]) and all(a + c == 20 for a, c in fr[1]), 'every pair of friends makes 10, or 20'))
        out.append((not re.search(r'undefined|NaN|\[object|\bborrow|\bcarry|\bsmart\b|%|computer|\bAI\b', t, re.I), 'no broken text and no word the app never uses'))
        # the pictures show the numbers beside them
        pic = pg.evaluate("""() => [...document.querySelectorAll('.nh-adv')].map((a) => { const s = a.querySelector('.nh-pic svg'); return s ? [s.querySelectorAll('rect[height="60"]').length, s.querySelectorAll('rect[width="13"]').length, s.querySelectorAll('circle').length] : null; })""")
        out.append((pic[3][:2] == [7, 7] and pic[4][:2] == [6, 10] and pic[5][:2] == [6, 5] and pic[6][:2] == [11, 12] and pic[1][2] == 12, 'the blocks and counters match the numbers: %s' % pic))
        others = pg.evaluate("() => { const r = []; for (const [a, g] of [['river', 1], ['river', 3], ['meadows', 2]]) { __tbCheat(a, g, true); r.push(document.querySelectorAll('.nh').length); } return r; }")
        out.append((others == [0, 0, 0], 'the other subjects and grades keep their own sheets')); out.append((not errs, 'no errors, nothing from outside: %s' % errs[:2])); b.close()
    return out

def taps():
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p, 375, 740); st = pg.evaluate("() => JSON.stringify(localStorage)"); pg.evaluate("() => __tbCheat('river', 2, false)")
        out.append((pg.locator('.cs-key').count() == 0 and 'Answers for the grown-up' not in pg.locator('main').inner_text(), 'a child never gets the answer page'))
        out.append((pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.nh-pic svg, .nh-table')].every((x) => x.getBoundingClientRect().right <= innerWidth)"), 'fits a phone with nothing cut off'))
        sm = pg.evaluate("() => [...document.querySelectorAll('.nh button')].map((x) => x.getBoundingClientRect()).filter((r) => r.width < 64 || r.height < 64).length")
        out.append((sm == 0, 'every button is 64 px or more'))
        pick = lambda q, v: pg.locator('[data-act=csPick][data-q="%s"][data-v="%s"]' % (q, v)).click()
        pick('0-0', '14'); a = pg.locator('.nh-adv').first.inner_text(); pick('0-0', '15'); c = pg.locator('.nh-adv').first.inner_text()
        out.append(('Look again. Start at 9. Hop forward 6 times.' in a and 'Yes! That is right.' in c, 'a miss brings a clue, a right answer says so'))
        out.append((pg.evaluate("() => document.activeElement.dataset.v") == '15', 'the tapped answer keeps the keyboard focus'))
        pg.locator('[data-act=csShow]').first.click(); out.append(('10 + 3 = 13' in pg.locator('.nh-adv').nth(1).inner_text(), 'See the answer shows it'))
        pick('m0', '16'); out.append(('1 / 10 answered' in pg.locator('.nh-card').inner_text() and pg.locator('.nh-mission .nh-say').count() == 0, 'the card counts answers, and says nothing about right or wrong yet'))
        pg.locator('[data-act=csCheck]').click(); m = pg.locator('.nh-mission')
        out.append(('Take 1 from the 8 to make 10.' in m.nth(0).inner_text() and 'Pick an answer.' in m.nth(1).inner_text() and 'Look at each clue.' in pg.locator('.nh').inner_text(), 'Check My Answers gives clues'))
        out.append((m.nth(7).locator('.nh-table').count() == 1, 'Mission 8 shows both trades across the zero'))
        for i, v in enumerate(['17', '9', '63', '26', '65', '18', '300', '176', '12', '10 ones']): pick('m%d' % i, v)
        t = pg.locator('.nh').inner_text(); out.append(('10 / 10 answered' in t and 'All ten missions are done!' in t and pg.locator('.nh-mission .nh-yes').count() == 10, 'all ten right'))
        out.append((not re.search(r'[✗✘❌]|\bwrong\b|\bpoints?\b|\bseconds\b|\d+ (?:correct|right)\b', t, re.I), 'no red X, points, clock or score'))
        out.append((pg.evaluate("() => JSON.stringify(localStorage)") == st, 'nothing is stored')); out.append((not errs, 'no errors: %s' % errs[:2])); b.close()
    return out

def paper(scheme):
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p, 1100, 900, scheme); pg.evaluate("() => __tbCheat('river', 2, true)"); pg.add_script_tag(content=AXE)
        v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map((v) => v.id + ' ' + v.nodes[0].html.slice(0, 90))"); out.append((not v, 'accessibility in %s: %s' % (scheme, v)))
        pg.locator('[data-act=csCheck]').click(); pg.emulate_media(media='print')
        out.append((pg.locator('.nh-pick').first.is_visible() and not pg.locator('.nh-say').first.is_visible() and not pg.locator('[data-act=csCheck]').is_visible() and pg.locator('.cs-key').is_visible(), 'on paper: the choices to circle, no buttons or clues, the answers on their own page'))
        n = len(re.findall(rb'/Type\s*/Page\b', pg.pdf(prefer_css_page_size=True))); out.append((n <= 9, 'prints on %d pages with the answers' % n)); out.append((not errs, 'no errors: %s' % errs[:2])); b.close()
    return out

def language(l):
    with sync_playwright() as p:
        b, pg, errs = page(p, 375, 740)
        r = pg.evaluate("""async (l) => { await __tbSetLang(l); await TBi18n.ensure(l); TBi18n.misses.clear(); __tbCheat('river', 2, true); const q = (s) => [...document.querySelectorAll(s)];
          while (q('[data-act=csShow]').length) q('[data-act=csShow]')[0].click(); q('[data-act=csCheck]')[0].click();
          for (let i = 0; i < 3; i++) for (let k = 0; k < 12; k++) q('.nh-choices')[k].children[i].click();
          return [[...TBi18n.misses], document.documentElement.scrollWidth <= innerWidth, (document.querySelector('.nh').innerText.match(/\\b(the|your|and|with)\\b/g) || []), /\\{N/.test(document.querySelector('main').innerText)]; }""", l); b.close()
    return [(not r[0] and not r[2] and r[1] and not r[3] and not errs, '%s: no English left and it fits a phone: %s %s' % (l, r[0][:3], r[2][:3]))]

with ThreadPoolExecutor(4) as ex:
    for f in [ex.submit(content), ex.submit(taps), ex.submit(paper, 'light'), ex.submit(paper, 'dark')] + [ex.submit(language, l) for l in ('es', 'fr', 'ht', 'zh', 'ar', 'ko')]:
        for c, name in f.result(): ok(c, name)
print('%d checks, %d failed' % (n_ok[0], len(fails)))
assert not fails, fails
print('All number hacks checks passed')
