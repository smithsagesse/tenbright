// Another way, Teach Pip and Many names (Math Tricks & Treats pilot, Dec 4, 2026): every number a child sees is checked.
// 1  Every way of every pilot item: each step is a true number sentence, the last step ends at the engine's answer, the
//    way's own condition holds, and the taught way is the skill's lesson way whenever that way fits.
// 2  No way appears outside its condition (near doubles only 1 or 2 apart, make a ten only when it passes a ten, ...).
// 3  Teach Pip: the cards are the way's true steps plus exactly one false card; every accepted order is a correct
//    solution; the false card, a missing step or a wrong order is refused; the why answer is the way's own reason.
// 4  Many names: every true expression makes the number and every other one does not; no two true sums are the same
//    pair turned around; multiplication only when asked for.
// 5  Coverage: how often a pilot item has two or more ways (the card is offered only then).
// Run: node test/ways.test.js
const E = require('../src/engine.js');
let fails = 0; const fail = (m) => { if (fails++ < 40) console.error('FAIL ' + m); };
const N = Number(process.env.WAYS_N || 20000);
const r = E.makeRng(20261204);
// Phase 3 (Dec 11, 2026): multiplying and dividing ways too
const calc = (x, o, y) => (o === '+' ? x + y : o === '−' ? x - y : o === '×' ? x * y : x / y);
const val = (s) => { const m = /^(\d+) ([+−×÷]) (\d+) = (\d+)$/.exec(s); return m ? { l: calc(+m[1], m[2], +m[3]), r: +m[4] } : null; };
const cover = {};
let ways = 0, steps = 0;
for (const sk of E.WAYS_PILOT) {
  let tot = 0, has = 0;
  for (let i = 0; i < N; i++) {
    const it = E.generate(sk, r);
    if (!['number', 'choice'].includes(it.format)) continue;
    tot++;
    const w = E.ways(it);
    if (!w) continue;
    has++;
    if (String(w.answer) !== String(it.answer)) fail(sk + ' ' + it.prompt + ': answer ' + w.answer + ' vs ' + it.answer);
    const all = [w.taught].concat(w.others);
    if (new Set(all.map((x) => x.id)).size !== all.length) fail(sk + ' ' + it.prompt + ': a way listed twice');
    if (E.SKILL_WAY[sk] && E.WAYS[E.SKILL_WAY[sk]].op === w.op && E.WAYS[E.SKILL_WAY[sk]].ok(w.a, w.b) && w.taught.id !== E.SKILL_WAY[sk]) fail(sk + ': taught way is not the lesson way');
    for (const x of all) {
      ways++;
      const W = E.WAYS[x.id];
      if (W.op !== w.op) fail(sk + ' ' + x.id + ' used for ' + w.op);
      if (!W.ok(w.a, w.b)) fail(sk + ' ' + x.id + ' offered outside its condition: ' + it.prompt);
      if (!x.steps.length || x.n !== x.steps.length) fail(sk + ' ' + x.id + ': step count');
      x.steps.forEach((s) => { steps++; const v = val(s); if (!v || v.l !== v.r || !E.sentenceTrue(s)) fail(sk + ' ' + x.id + ' false step "' + s + '" for ' + it.prompt); if (v && (v.l < 0 || v.r < 0)) fail('negative in ' + s); });
      const last = val(x.steps[x.steps.length - 1]);
      if (!last || last.r !== Number(it.answer)) fail(sk + ' ' + x.id + ' does not end at the answer: ' + x.steps.join('; ') + ' for ' + it.prompt);
      if (/ [+−] 0 = |^0 [+−] /.test(x.steps.join('|'))) fail(sk + ' ' + x.id + ' has a step with 0: ' + x.steps.join('; '));
    }
  }
  cover[sk] = tot ? Math.round(100 * has / tot) : 0;
}
// 2. conditions, checked directly over every small pair
for (let a = 0; a <= 99; a++) for (let b = 0; b <= 99; b++) {
  const d = Math.abs(a - b);
  if (E.WAYS['near-doubles'].ok(a, b) && !(d === 1 || d === 2)) fail('near doubles at ' + a + ', ' + b);
  if (E.WAYS.doubles.ok(a, b) && a !== b) fail('doubles at ' + a + ', ' + b);
  if (E.WAYS['make-ten'].ok(a, b)) { const big = Math.max(a, b); if (big % 10 === 0 || (big % 10) + (Math.min(a, b) % 10) < 10 && Math.min(a, b) >= 10) fail('make a ten at ' + a + ', ' + b); }
  if (E.WAYS['count-back'].ok(a, b) && b > 3) fail('count back ' + b);
  for (const id of Object.keys(E.WAYS)) {
    const W = E.WAYS[id];
    if (!W.ok(a, b)) continue;
    if (W.op === '−' && a < b) fail(id + ' takes away more than there is: ' + a + ' − ' + b);
    const s = W.steps(a, b), last = val(s[s.length - 1]), want = calc(a, W.op, b);
    if (!s.every(E.sentenceTrue) || last.r !== want) fail(id + ' wrong at ' + a + ', ' + b + ': ' + s.join('; '));
  }
}
// 3. Teach Pip
let teach = 0;
for (const sk of E.WAYS_PILOT) for (let i = 0; i < N / 10; i++) {
  const t = E.makeTeach(sk, r);
  if (!t) continue;
  teach++;
  if (t.cards.length !== t.way.n + 1) fail('teach ' + sk + ': card count');
  if (t.cards.filter((c) => !E.sentenceTrue(c)).length !== 1 || E.sentenceTrue(t.bad)) fail('teach ' + sk + ': not exactly one false card ' + t.cards.join('; '));
  const idx = (seq) => seq.map((s) => t.cards.indexOf(s));
  t.orders.forEach((o) => { if (!E.teachCheck(t, idx(o)).correct) fail('teach ' + sk + ': a right order refused'); });
  if (E.teachCheck(t, idx([t.bad].concat(t.way.steps.slice(1)))).correct) fail('teach ' + sk + ': false card accepted');
  if (E.teachCheck(t, idx(t.way.steps.slice(0, -1))).correct) fail('teach ' + sk + ': missing step accepted');
  const rev = t.way.steps.slice().reverse();
  if (!t.orders.some((o) => o.join('|') === rev.join('|')) && E.teachCheck(t, idx(rev)).correct) fail('teach ' + sk + ': wrong order accepted');
  if (t.whys[t.whyAnswer] !== t.way.why || new Set(t.whys).size !== t.whys.length || t.whys.length < 3) fail('teach ' + sk + ': why choices');
  if (Number(t.answer) !== val(t.way.steps[t.way.n - 1]).r) fail('teach ' + sk + ': answer');
}
// 4. Many names
let names = 0;
for (const sk of E.WAYS_PILOT) for (let i = 0; i < N / 10; i++) {
  const mul = i % 2 === 0, it = E.makeNames(sk, r, { mul });
  if (!it) { fail('names ' + sk + ': none made'); continue; }
  names++;
  const ev = (e) => { const m = /^(\d+) ([+−×]) (\d+)$/.exec(e); return m[2] === '+' ? +m[1] + +m[3] : m[2] === '−' ? +m[1] - +m[3] : +m[1] * +m[3]; };
  it.choices.forEach((c) => { const right = ev(c) === it.n; if (right !== it.truths.includes(c)) fail('names ' + sk + ': "' + c + '" for ' + it.n); });
  if (it.truths.length < 3 || it.choices.length - it.truths.length < 2) fail('names ' + sk + ': too few');
  const pairs = it.truths.filter((e) => / \+ /.test(e)).map((e) => e.split(' + ').map(Number).sort((x, y) => x - y).join('+'));
  if (new Set(pairs).size !== pairs.length) fail('names ' + sk + ': a sum turned around ' + it.truths.join(', '));
  if (!mul && it.choices.some((c) => /×/.test(c))) fail('names ' + sk + ': multiplication without asking');
  if (!E.namesCheck(it, it.truths).correct || E.namesCheck(it, it.truths.slice(1)).correct || E.namesCheck(it, it.choices).correct) fail('names ' + sk + ': check');
  if (/^C1/.test(sk) && it.n > 20) fail('names ' + sk + ': Grade 1 number ' + it.n);
}
// 5. coverage: the card appears only where a problem has two or more ways
const strong = ['AS02', 'AS05', 'AS07', 'AS10'];
strong.forEach((sk) => { if (cover[sk] < 70) fail(sk + ' has two ways only ' + cover[sk] + '% of the time'); });
console.log('ways checked: ' + ways + ' ways, ' + steps + ' steps, ' + teach + ' Teach Pip, ' + names + ' Many names');
console.log('share of items with two or more ways: ' + JSON.stringify(cover));
if (fails) { console.error(fails + ' failures'); process.exit(1); }
console.log('All Another way checks passed');
