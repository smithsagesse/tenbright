"""The owner's 65 script edits (Dec 24, 2026): the map's words by place and grade, Pip's idea, the hello and the Number Line.
Every place at every grade: the tile and card show the words, the card shows them in full, Pip reads exactly what the card
shows, and the lines keep the child-language rules (no racing a clock, no speed, no "champion / master / smart" labels, 16
words or fewer a sentence, or 20 for a list of things). Run after build: python3 test/map_words_test.py"""
import pathlib, re, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
fails = 0
def ok(c, name, detail=''):
    global fails
    print(('PASS ' if c else 'FAIL ') + name + ('' if c else ': ' + str(detail)[:500])); fails += not c
SETUP = """(g) => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = g;
  ['C101','C102','C103','C104','PV07','AS04','MY01','MY02','MS01','GE01','F301'].forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; }); E.refreshUnlocks(c.skills); window.__tbView('map'); }"""
GRAB = """() => [...document.querySelectorAll('[data-act=dest]')].map((b) => b.dataset.id).map((id) => {
  const q = (s, r) => { const e = (r || document).querySelector(s); return e ? e.textContent.trim() : ''; };
  const t = document.querySelector('[data-act=dest][data-id=' + id + ']'), tile = { id, tag: q('.dest-subject', t), desc: q('.dest-desc', t), sub: q('.sub', t), over: t.scrollWidth > t.clientWidth + 1 };
  t.click(); const c = document.querySelector('.dest-card');
  const r = Object.assign(tile, { ctag: q('.dest-subject', c), card: q('.dest-desc', c), list: [...c.querySelectorAll('.dest-list li')].map((x) => x.textContent), name: q('h2', c), say: c.querySelector('[data-act=say]').dataset.text, wide: c.scrollWidth > c.clientWidth + 1 });
  c.querySelector('.dest-actions [data-act=destClose]').click(); return r; })"""
BAN = re.compile(r"beat the clock|race against|\bfast(er)?\b|\bquick(er|ly)\b|champion|\bmaster\b|\bsmart\b|clever|math star|genius|recommendation|teaching tip", re.I)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 375, 'height': 812}, reduced_motion='reduce').new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto((ROOT / 'dist' / 'test.html').as_uri() + '#selftest'); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    rows, corpus = {}, set(pg.evaluate("() => window.__tbSpeechCorpus(1).fixed"))
    for g in ['all', 1, 2, 3, 4, 5]:
        pg.evaluate(SETUP, g); rows[g] = {r['id']: r for r in pg.evaluate(GRAB)}
    every = [(g, r) for g, d in rows.items() for r in d.values()]
    ok(len(every) >= 6 * 16, 'every place was read at every grade', len(every))
    ok(all(r['tag'] and r['tag'] == r['ctag'] and r['card'].startswith(r['desc']) for g, r in every), 'the tile shows the first line and the card all of them', [(g, r['id']) for g, r in every if r['tag'] != r['ctag'] or not r['card'].startswith(r['desc'])])
    norm = lambda x: re.sub(r'[^a-z0-9]+', ' ', x.lower()).strip()
    bad = [(g, r['id']) for g, r in every if norm(r['say']) != norm(' '.join([r['name'], r['ctag'], r['card']] + r['list']))]
    ok(not bad, 'Pip reads exactly what the card shows', bad)
    bad = [(g, r['id'], BAN.search(r['say']).group(0)) for g, r in every if BAN.search(r['say'])]
    ok(not bad, 'no clock racing, speed, label or note to the writer', bad)
    long = [s for g, r in every for s in re.split(r'(?<=[.!?]) ', r['say']) if len(s.split()) > 16]
    ok(not long, 'every sentence is 16 words or fewer', sorted(set(long))[:6])
    ok(not [1 for g, r in every if r['over'] or r['wide']], 'nothing runs off a tile or a card on a phone')
    ok(not [r['say'] for g, r in every if r['say'] not in corpus], 'every line Pip reads is on the recording list', [r['say'] for g, r in every if r['say'] not in corpus][:2])
    # the owner's words, a sample from each group
    G = lambda g, i: rows[g][i]
    ok(G('all', 'meadows')['tag'] == 'Number Mountain' and 'Climb, count, and discover' in G('all', 'meadows')['desc'], 'owner: Number Mountain')
    ok(G(1, 'river')['tag'] == 'Adding and Taking Away', 'owner: Grade 1 adding'); ok(G(3, 'bridge')['tag'] == 'Become a Math Detective!', 'owner: Grade 3 stories')
    ok([x.split(':')[0] for x in G(3, 'workshop')['list']] == ['Length', 'Perimeter', 'Area'], 'owner: length, perimeter and area')
    ok(G(3, 'meadows')['list'] == ['Ones are single things.', 'Tens are groups of 10.', 'Hundreds are groups of 100.'], 'owner: what ones, tens and hundreds are')
    ok(len({d['river']['name'] for d in rows.values()}) == 1 and all(len({rows[g][i]['name'] for g in rows}) == 1 for i in rows['all']), 'a place keeps one name at every grade')
    ok('lanterns glowing' in G('all', 'river')['sub'] and G('all', 'games')['sub'].endswith('games unlocked!') and G('all', 'island')['sub'] == 'Start building!', 'owner: glowing, unlocked, start building')
    # a place with nothing in the grade says truthfully where its lessons are
    real = pg.evaluate("() => { const E = window.TBEngine, o = {}; E.SKILL_ORDER.forEach((x) => { const r = E.SKILLS[x].region; (o[r] = o[r] || []).push(E.gradeOf(x)); }); return o; }")
    bad = []
    for g in [1, 2, 3, 4, 5]:
        for i, gs in real.items():
            s, has = rows[g][i]['sub'], g in gs
            if has: good = 'Not part of' not in s and 'Find it in' not in s
            elif min(gs) > g: good = 'For Grade %d and up' % min(gs) in s and 'Not part of Grade %d yet.' % g in s
            else: good = s == 'Find it in Grade %d.' % max(x for x in gs if x < g)
            if not good: bad.append((g, i, s))
    ok(not bad, 'an empty grade names the real grade of the lessons', bad)
    # never promise what the grade does not teach
    ok('passed' not in G(1, 'clock')['say'] and 'grid' not in G(3, 'shapes')['say'] + G(4, 'shapes')['say'], 'no time passed in Grade 1, no grids in Grades 3 and 4')
    # categories, the Number Line, Pip's idea and the hello
    heads = pg.locator('.dest-cat h2 .cursive').all_inner_texts(); ok(heads == ['Mathematics', 'Money Smarts', 'Thinking and Exploring'], 'owner: Thinking and Exploring', heads)
    ok(G('all', 'line')['name'] == 'Number Line' and 'Lantern Line' not in pg.locator('main').inner_text(), 'owner: Number Line')
    pg.evaluate(SETUP, 2); n = pg.locator('.idea-note')
    ok(n.count() == 1 and 'Pip’s tip:' in n.inner_text(), 'Pip’s idea has its words and a tip')
    box = n.locator('button').bounding_box(); ok(box['width'] >= 64 and box['height'] >= 64, 'the Listen button is 64 px', box)
    say = n.locator('button').get_attribute('data-text'); parts = [s for s in re.split(r'(?<=[.!?]) ', say)]
    allc = {s for x in corpus for s in re.split(r'(?<=[.!?]) ', x)}; ok(all(s in allc for s in parts), 'Pip can read his idea', parts)
    ok(any(x.startswith('Hi there, Explorer!') for x in corpus) and 'Watch me do capoeira!' in corpus, 'owner: the hello and the capoeira line')
    ok('238 = 200' not in say, 'the idea never holds an answer')
    pg.evaluate("() => window.__tbShow('PV04', 4)"); t = pg.evaluate("() => { const E = window.TBEngine, X = window.TBExplain, o = []; const r = E.makeRng(1224); for (let k = 0; k < 400; k++) { const it = E.generate('PV04', r), e = X.explain(it); o.push([it.highlight && it.highlight.n, e && e.check]); } return o; }")
    good = [c for m, c in t if c]; sums = [(m, c) for m, c in t if c and '+' in c]
    ok(good and all(sum(map(int, re.findall(r'\d+', c.split('=')[0]))) == int(c.split('=')[1].strip(' .')) == m for m, c in sums) and len(sums) > 200, 'owner: 238 is shown as 200 + 30 + 8, always true', t[:3])
    ok(not errs, 'no page errors', errs); b.close()
print('%d failed' % fails if fails else 'All map words checks passed'); sys.exit(1 if fails else 0)
