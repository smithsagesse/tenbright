"""Hack lessons (owner, Dec 24, 2026; src/app/29e-hack-lessons.js): every hack of the Grade 2 sheet opens the same seven steps.
Checks: the sheet's own examples come out word for word; thousands of fresh problems where every number sentence is true, the
answer is right, and the PICTURE after every line holds the numbers the line says (pieces are only moved, never made or lost);
each lesson played from start to end by tapping; a miss brings a clue, the second shows how; nothing stored; Still, reduced
motion and Pause; phone sizes; axe. Run after build: python3 test/hack_lessons_test.py"""
import pathlib, re
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
SK = ['AS01', 'AS02', 'AS03', 'AS04', 'AS05', 'AS06', 'AS07', 'AS08', 'AS09', 'AS10', 'AS11', 'AS12', 'AS17', 'NB02']
fails, n_ok = [], [0]
def ok(c, name):
    print(('  ok  ' if c else 'FAIL  ') + name); n_ok[0] += 1
    if not c: fails.append(name)
def page(p, w=375, h=800, scheme='light', motion='reduce'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': w, 'height': h}, color_scheme=scheme, reduced_motion=motion); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('request', lambda r: errs.append(r.url) if r.url.startswith('http') else None)
    pg.goto(URL); return b, pg, errs
MATH = r"""() => { const H = __tbHack, bad = []; let n = 0, eq = 0;
  const ev = (s) => s.replace(/−/g, '-').split(' = ').map((x) => x.split(' ').reduce((a, t, i, l) => (i % 2 ? a : i === 0 ? +t : l[i - 1] === '+' ? a + +t : a - +t), 0));
  // what a block picture shows: cubes, bars and squares that are not crossed out
  const val = (id, s) => s.p.filter((q) => !q.off).reduce((v, q) => v + (q.h === q.w ? 1 : 10), 0);
  H.skills.forEach((x) => { const S = H.script(x.s, H.sheet[x.s]);
    if (JSON.stringify(S.L) !== JSON.stringify(x.steps) || S.ask !== x.ex || (x.ans && x.ans !== String(S.ans))) bad.push(x.s + ' is not the sheet: ' + S.L.join(' '));
    for (let i = 0; i < 400; i++) { const s = i ? H.fresh(x.s, i * 7 + 1) : S, t = s.L.join(' '), a = s.n; n++;
      const want = { AS03: a[1] - a[0], NB02: a[0] - a[1], AS06: a[0] - a[1], AS07: a[0] - a[1], AS10: a[1] - a[0], AS12: a[0] - a[1] }[x.s]; const sum = a.reduce((p, q) => p + q, 0);
      if (s.ans !== (want === undefined ? sum : want) || s.ans < 1) bad.push(x.s + ' answer ' + a + ' ' + s.ans);
      (t.match(/\d+(?: [+−] \d+)+ = \d+/g) || []).forEach((e) => { eq++; const v = ev(e); if (v[0] !== v[1]) bad.push(x.s + ' ' + e); });
      (t.match(/(\d+) to (\d+) = (\d+)/g) || []).forEach((e) => { const v = e.match(/\d+/g).map(Number); if (v[1] - v[0] !== v[2]) bad.push(x.s + ' ' + e); });
      const end = /(?:together|have|hops|extra 10|Add): (\d+(?: \+ \d+)+)\.$/.exec(t) || /have (\d+ \+ \d+)\.$/.exec(t); if (end && ev(end[1])[0] !== s.ans) bad.push(x.s + ' last line ' + end[0]);
      if (/undefined|NaN|\b1 (?:ones|tens|hundreds)\b/.test(t + s.ask)) bad.push(x.s + ' words: ' + t);
      if (s.S.length !== s.L.length + 1) bad.push(x.s + ' pictures');
      const ids = (p) => p.p.map((q) => q.id).sort().join(), first = ids(s.S[0]); if (s.S.some((p) => ids(p) !== first)) bad.push(x.s + ' a piece was made or lost');
      if (new Set(s.S[0].p.map((q) => q.id)).size !== s.S[0].p.length) bad.push(x.s + ' two pieces share a name');
      s.S.forEach((p, k) => { if (p.p.some((q) => q.x < 0 || q.y < 0 || q.x + (q.w || 0) > p.w || q.y + (q.h || 0) > p.h)) bad.push(x.s + ' outside the picture ' + a);
        // no two blocks on top of each other
        if (p.p[0].w) { const at = new Set(p.p.map((q) => q.x.toFixed(1) + ',' + q.y.toFixed(1))); if (at.size !== p.p.length) bad.push(x.s + ' blocks overlap ' + a + ' line ' + k); } });
      const z = s.S[s.S.length - 1];
      if (z.p[0].w && val(x.s, z) !== s.ans) bad.push(x.s + ' the last picture shows ' + val(x.s, z) + ' not ' + s.ans + ' for ' + a);
      if (z.p[0].w && val(x.s, s.S[0]) !== ({ AS06: a[0], AS07: a[0], AS12: a[0] }[x.s] || sum)) bad.push(x.s + ' the first picture');
      if (x.s === 'AS02') { if (z.p.filter((q) => q.x < 172).length !== 10 || z.p.length !== s.ans) bad.push('AS02 the frame is not full ' + a); }
      if (x.s === 'AS01' && (s.S[1].arcs.length || z.arcs.length !== Math.min(...a) || +t.match(/\d+/)[0] !== Math.max(...a))) bad.push('AS01 hops ' + a);
      if (x.s === 'AS03' || x.s === 'NB02') { const l = z.p.filter((q) => q.c === 'da').length, r = z.p.filter((q) => q.c === 'db').length; if (r !== s.ans || l + r !== Math.max(...a)) bad.push(x.s + ' dots ' + a); }
      if (s.gap.at < s.L.length && !s.L[s.gap.at].endsWith('= ' + s.gap.v + '.')) bad.push(x.s + ' box'); }
    for (let i = 0; i < 60; i++) { const l = H.lesson(x.s, i + 5); if (new Set(l.why.opts).size !== 3 || !l.why.opts.includes(l.why.ans)) bad.push(x.s + ' reasons'); if (l.turn.choices && !l.turn.choices.includes(l.turn.ans)) bad.push(x.s + ' turn'); if (l.M.ask === l.turn.ask || (l.B.ask === l.A.ask) || (l.C.ask === l.B.ask)) bad.push(x.s + ' the same problem twice'); if (l.M.apples && l.M.apples[0] + l.M.apples[1] - 10 !== +l.M.ans) bad.push('apples'); } });
  return [n, eq, [...new Set(bad)].slice(0, 8), bad.length]; }"""
def math():
    with sync_playwright() as p:
        b, pg, errs = page(p); r = pg.evaluate(MATH); b.close()
    with sync_playwright() as p:
        b, pg, _ = page(p); q = pg.evaluate(SHORT); b.close()
    return [(q[0] > 5 and not q[1], 'short number answers keep 64 px (%d questions, %d too small %s)' % tuple(q))] + [(r[0] == 5600 and r[1] > 5000 and not r[3], 'problems, answers and pictures agree: %d problems, %d number sentences, %d wrong %s' % tuple([r[0], r[1], r[3], r[2]])), (not errs, 'no errors: %s' % errs[:2])]
RIGHT = "() => { const h = __tbHack.hk(); return h.st === 3 ? String(h.B.gap.v) : h.st === 4 ? h.turn.ans : h.st === 5 ? h.why.ans : h.M.ans; }"
def answer(pg, v):
    if pg.locator('[data-act=hkDigit]').count():
        for d in v: pg.locator('[data-act=hkDigit][data-d="%s"]' % d).click()
        pg.locator('[data-act=hkCheck]').click()
    else: pg.evaluate("(v) => [...document.querySelectorAll('[data-act=hkPick]')].find((b) => b.dataset.v === v).click()", v)
SHORT = """() => { const bad = []; let n = 0; __tbHack.open('AS17');
  for (let i = 1; i < 60; i++) { const l = __tbHack.lesson('AS17', i); if (!l.turn.choices.every((c) => c.length < 4)) continue; n++; __tbHack.show(4, 0, { turn: l.turn });
    for (const b of document.querySelectorAll('[data-act=hkPick]')) { const r = b.getBoundingClientRect(); if (r.width < 64 || r.height < 64) bad.push(b.textContent + ' ' + Math.round(r.width)); } }
  return [n, bad.length, bad.slice(0, 4)]; }"""
def play(part):
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p); st = pg.evaluate("() => JSON.stringify(localStorage)"); bad = []; seen = set(); nxt = lambda: pg.locator('[data-act=hkNext]').click()
        small = "() => [...document.querySelectorAll('main button')].map((x) => [x.textContent.trim(), x.getBoundingClientRect()]).filter(([, r]) => r.width < 64 || r.height < 64 || r.right > innerWidth + 1).map((x) => x[0]).concat(document.documentElement.scrollWidth > innerWidth ? ['page too wide'] : [], [...document.querySelectorAll('.hk-pic .hk-t')].filter((t) => t.getBoundingClientRect().height < 15).slice(0, 1).map((t) => 'small label ' + t.textContent))"
        for s in part:
            pg.evaluate("(s) => { __tbCheat('river', 2, false); document.querySelector('.cs-row [data-act=hkOpen][data-s=' + s + ']').click(); }", s)
            def look():
                t = pg.locator('.hk-title').inner_text(); seen.add(t); bad.extend((s, t, x) for x in pg.evaluate(small))
            look(); nxt(); look(); nxt(); look(); n = pg.evaluate("() => __tbHack.hk().A.L.length")
            for k in range(n): nxt(); (pg.locator('.hk-lines li').count() == k + 1) or bad.append((s, 'lines'))
            look(); nxt()
            for step in (3, 4, 5, 6):
                look()
                while pg.locator('button[data-act=hkApple]').count(): pg.locator('button[data-act=hkApple]').first.click()
                if pg.locator('[data-act=hkNext]').count(): bad.append((s, step, 'can skip the question'))
                v = pg.evaluate(RIGHT)
                if step in (3, 4):
                    wrong = pg.evaluate("(v) => { const c = [...document.querySelectorAll('[data-act=hkPick]')].map((b) => b.dataset.v).find((x) => x !== v); return c || String(+v + 1); }", v); answer(pg, wrong); t = pg.locator('.feedback').inner_text()
                    if 'Try again.' not in t or pg.locator('[data-act=hkNext]').count(): bad.append((s, step, 'no clue: ' + t))
                    if step == 4 and s in ('AS05', 'AS07', 'AS12', 'AS17'):
                        answer(pg, wrong); t = pg.locator('.feedback').inner_text()
                        if not t.startswith('Here is how.'): bad.append((s, 'second miss: ' + t))
                        nxt(); continue
                answer(pg, v); t = pg.locator('.feedback').inner_text()
                if not t.startswith('Right!'): bad.append((s, step, t))
                nxt()
            look(); (pg.locator('.hk-end button').count() >= 2) or bad.append((s, 'end'))
            pg.locator('.hk-end [data-act=hkExit]').click(); (pg.locator('.nh').count() == 1 and pg.evaluate("() => document.activeElement.dataset.s") == s) or bad.append((s, 'back to its place on the sheet'))
        out.append((not bad, 'every step of %s works by tapping, on a phone: %s' % (', '.join(part), bad[:4]))); out.append((len(seen) == 8, 'all seven steps and the end were seen'))
        out.append((pg.evaluate("() => JSON.stringify(localStorage)") == st, 'nothing is stored')); out.append((not errs, 'no errors, nothing from outside: %s' % errs[:2])); b.close()
    return out
def motion():
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p, motion='no-preference'); pg.evaluate("() => __tbHack.open('AS07')"); nx = pg.locator('[data-act=hkNext]')
        for _ in range(4): nx.click()
        q = "() => { const e = [...document.querySelectorAll('.hk-mv')]; return [e.length, Math.max(0, ...e.map((x) => { const r = x.getBoundingClientRect(), o = x.parentNode.getBoundingClientRect(); const m = new DOMMatrix(getComputedStyle(x).transform); return Math.abs(m.e) + Math.abs(m.f); }))]; }"
        a = pg.evaluate(q); pg.wait_for_timeout(1500); c = pg.evaluate(q)
        out.append((a[0] == 10 and a[1] > 5 and c[1] == 0, 'ten ones really move out of the rod, then rest: %s %s' % (a, c)))
        out.append((pg.locator('[data-act=pauseLesson]').count() == 1, 'the lesson can be paused')); pg.locator('[data-act=pauseLesson]').click(); out.append((pg.locator('#pause-layer').count() == 1, 'Pause works here')); b.close()
        b, pg, errs = page(p); pg.evaluate("() => __tbHack.open('AS07')")
        for _ in range(4): pg.locator('[data-act=hkNext]').click()
        out.append((pg.evaluate(q)[1] == 0, 'with reduced motion the finished picture shows at once'))
        for scheme in ('light', 'dark'):
            pg.emulate_media(color_scheme=scheme, reduced_motion='reduce'); pg.add_script_tag(content=AXE); v = []
            for st in range(8): pg.evaluate("(st) => __tbHack.show(st, 2)", st); v += pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map((v) => v.id + ' ' + v.nodes[0].html.slice(0, 90))")
            out.append((not v, 'accessibility of all steps in %s: %s' % (scheme, v[:3])))
        b.close()
    return out
def language(ls):
    with sync_playwright() as p:
        b, pg, errs = page(p); out = []
        for l in ls:
            r = pg.evaluate("""async (l) => { await __tbSetLang(l); await TBi18n.ensure(l); TBi18n.misses.clear(); const H = __tbHack; let wide = 0;
              for (const x of H.skills) for (let i = 0; i < 2; i++) { H.open(x.s); const h = H.hk(); for (let st = 0; st < 8; st++) { for (let k = 0; k <= (st === 2 ? h.A.L.length : 0); k++) H.show(st, k); H.show(st, 0, { fb: { ok: false, text: h.X.hack + ' Try again.' } }); if (document.documentElement.scrollWidth > innerWidth) wide++; } }
              return [[...TBi18n.misses], wide]; }""", l); out.append((not r[0] and not r[1] and not errs, '%s: no English left, fits a phone: %s %d' % (l, r[0][:3], r[1])))
        b.close()
    return out
with ThreadPoolExecutor(4) as ex:
    for f in [ex.submit(math), ex.submit(play, SK[:5]), ex.submit(play, SK[5:10]), ex.submit(play, SK[10:]), ex.submit(motion), ex.submit(language, ('es', 'fr', 'ht')), ex.submit(language, ('zh', 'ar', 'ko'))]:
        for c, name in f.result(): ok(c, name)
print('%d checks, %d failed' % (n_ok[0], len(fails)))
assert not fails, fails
print('All hack lesson checks passed')
