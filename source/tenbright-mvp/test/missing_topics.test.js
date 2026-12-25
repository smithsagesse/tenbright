// The missing topics (owner, Dec 25, 2026: "Build missing topics"): 13 skills and Draw a Shape. Every answer is worked out here
// a second way, with exact whole-number math, and compared with the engine. Run: node test/missing_topics.test.js
const assert = require('assert');
const E = require('../src/engine.js');
const X = require('../src/explain.js');
const C = require('../src/content.js');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };
const IDS = { FR01: 3, FR02: 3, FR03: 5, FR04: 5, FR05: 5, EX01: 5, PT01: 5, GE15: 1, WP06: 1, MS11: 2, MS12: 2, GE16: 4, MS13: 4 };
const N = 6000, sign = (a, b) => (a < b ? '<' : a > b ? '>' : '=');
const seen = {}, saw = (id, k) => { (seen[id] = seen[id] || {})[k] = (seen[id][k] || 0) + 1; };
const inches = { inches: 1, feet: 12, centimeters: 1 / 2.54, meters: 100 / 2.54 };
// real sizes in inches: [least, most] for each thing the child estimates
const REAL = { 'a new crayon': [3.4, 4], 'a new pencil': [7, 7.7], 'a teaspoon': [5, 7], 'a school bus': [35, 45].map((x) => x * 12), 'a bed': [72, 84], 'a car': [13, 17].map((x) => x * 12), 'a paper clip': [1, 2], 'a baseball bat': [28, 42], 'a classroom': [25, 40].map((x) => x * 12), 'your thumb': [1.3, 2.4] };
const real = {
  FR01(it) {
    const [a, b, c, d] = it.eqf;
    if (it.format === 'choice' && it.same !== undefined) { saw('FR01', 'yesno'); ok((a * d === c * b) === (it.answer === 'Yes'), it.prompt); return; }
    ok(a * d === c * b, 'equal amounts ' + it.prompt); ok([1, 2, 3, 4, 6, 8].includes(b) && [1, 2, 3, 4, 6, 8].includes(d), 'Grade 3 bottoms ' + it.prompt);
    ok(Number(it.answer) === c, it.prompt); saw('FR01', b === 1 ? 'whole' : d > b ? 'smaller parts' : 'bigger parts');
  },
  FR02(it) {
    if (it.wholes) { saw('FR02', 'wholes'); ok(it.answer === 'No', it.prompt); ok(it.model.a.r < it.model.b.r, 'the big pizza is drawn bigger'); return; }
    const [a, b] = it.fa, [c, d] = it.fb;
    ok(a === c || b === d, 'same top or same bottom'); ok([2, 3, 4, 6, 8].includes(b) && [2, 3, 4, 6, 8].includes(d), 'Grade 3 bottoms');
    const s = sign(a * d, c * b); ok(s !== '=', 'never equal ' + a + '/' + b);
    if (it.signs) { ok(it.answer === s, it.a + ' ' + it.b); saw('FR02', b === d ? 'bottom' : 'top'); } else if (/Who eats more/.test(it.prompt)) { ok(it.answer === (s === '>' ? 'Pip' : 'Zuri'), it.prompt); saw('FR02', 'who'); } else { ok(Number(it.answer) === Math.min(b, d), it.prompt); saw('FR02', 'number'); }
  },
  FR03(it) {
    if (it.est) { const [x, y] = it.est.map((f) => f.split('/').map(Number)); const s = sign(x[0] * y[1] + y[0] * x[1], x[1] * y[1]); ok(it.answer === (s === '>' ? 'more than 1 cup' : 'less than 1 cup') && s !== '=', it.prompt); saw('FR03', 'estimate'); return; }
    const [a, b, c, d, L] = it.sum, v = it.op === '+' ? a * d + c * b : a * d - c * b;
    ok(b !== d, 'unlike bottoms ' + it.prompt); ok(v > 0 && Number(it.answer) * b * d === v * L, it.prompt); saw('FR03', it.op);
  },
  FR04(it) {
    if (it.of) { const [a, b, w] = it.of; ok(w % b === 0 && Number(it.answer) * b === a * w, it.prompt); saw('FR04', 'of'); return; }
    if (it.days) { const [m, k, d] = it.days; ok(Number(it.answer) === m * k && it.prompt.endsWith('/' + d), it.prompt); saw('FR04', 'days'); return; }
    const [a, b, c, d] = it.prod; ok(Number(it.answer) === a * c && it.prompt.endsWith('?/' + b * d), it.prompt); saw('FR04', /area/.test(it.prompt) ? 'area' : 'part of a part');
  },
  FR05(it) {
    const f = it.model.bars[0], s = sign(f.n, f.d); ok(Math.sign(f.n - f.d) === it.rel, it.prompt);
    if (it.answer.match(/^\d+$/)) { ok(Number(it.answer) === f.d, it.prompt); saw('FR05', 'number'); return; }
    ok(new RegExp({ '<': '^(less|shorter)', '>': '^(more|taller)', '=': '^(equal|the same)' }[s]).test(it.answer), it.prompt + ' ' + it.answer); saw('FR05', s);
  },
  EX01(it) {
    if (it.times) { ok(Number(it.answer) === it.times, it.prompt); saw('EX01', 'times'); return; }
    const m = it.words.match(/^(Add|Take|Multiply) (\d+) (?:and|away from|by|away) ?(?:from )?(\d+)\. Then (multiply by|add|divide by) (\d+)\.$/); ok(m, it.words);
    const a = +m[2], b = +m[3], c = +m[5]; let v = m[1] === 'Add' ? a + b : m[1] === 'Take' ? b - a : a * b; v = m[4] === 'add' ? v + c : m[4] === 'divide by' ? v / c : v * c;
    ok(E.evalExpr(it.answer.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')) === v, it.words + ' ' + it.answer); ok(Number.isInteger(v) && v > 0, it.words);
    it.choices.filter((x) => x !== it.answer).forEach((x) => ok(Math.abs(eval(x.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')) - v) > 1e-9, 'a wrong choice is really wrong: ' + x + ' for ' + it.words));
    saw('EX01', m[1] + ' ' + m[4]);
  },
  PT01(it) {
    const [x, y] = it.pat; if (it.model.at) { let a = 0, b = 0; while (a < it.model.at) { a += x; b += y; } ok(a === it.model.at && Number(it.answer) === b, it.prompt); saw('PT01', 'next'); } else { ok(Number(it.answer) * x === y, it.prompt); saw('PT01', 'times'); }
  },
  GE15(it) { ok(it.model.type === 'twopies' || [2, 4].includes(it.model.n), 'halves and fourths only'); ok(!/third/.test(it.prompt + it.choices), 'no thirds in Grade 1'); if (/equal shares\?$/.test(it.prompt)) ok((it.answer === 'Yes') === it.model.equal, it.prompt); saw('GE15', it.prompt.split(' ').slice(0, 2).join(' ')); },
  WP06(it) {
    const got = it.prompt.match(/\d+/g).map(Number); ok(got.length === 3 && got.join() === it.list.join(), it.prompt); const t = got.reduce((a, b) => a + b); ok(Number(it.answer) === t && t <= 20, it.prompt); saw('WP06', /box/.test(it.prompt) ? 'box' : /they/.test(it.prompt) ? 'three children' : 'finds');
    const who = it.prompt.match(/\b[A-Z][a-z]+(?= has)/g) || []; ok(new Set(who).size === who.length, 'three different children ' + it.prompt);
  },
  MS11(it) {
    const m = /^About how long is (.+)\?$/.exec(it.prompt);
    if (m && REAL[m[1]]) { const len = (s) => { const [k, u] = s.split(' '); return k * inches[u]; }, [lo, hi] = REAL[m[1]]; it.choices.forEach((c) => ok((len(c) >= lo && len(c) <= hi) === (c === it.answer), it.prompt + ' ' + c)); saw('MS11', 'thing'); return; }
    if (it.model.type === 'estimate') { if (it.format === 'choice' && /centimeters|inches/.test(it.answer)) ok(it.answer.startsWith(it.model.a * it.model.m + ' '), it.prompt); else ok(Number(it.answer) === it.model.m, it.prompt); saw('MS11', it.format); return; }
    saw('MS11', 'unit');
  },
  MS12(it) { if (it.model.type === 'twounits') { ok(it.model.small > it.model.big && it.model.small % it.model.big === 0 && it.model.small <= 12, 'cubes'); ok(Number(it.answer) === (/cubes/.test(it.prompt) ? it.model.small : it.model.big), it.prompt); saw('MS12', 'count'); } else if (/Which number/.test(it.prompt)) { ok(/(inches|centimeters)$/.test(it.answer) === /bigger/.test(it.prompt), it.prompt + it.answer); saw('MS12', 'which'); } else { ok(it.answer === 'No', it.prompt); saw('MS12', 'same'); } },
  GE16(it) {
    const m = it.model, third = Math.sqrt(m.p * m.p + m.q * m.q - 2 * m.p * m.q * Math.cos(m.a * Math.PI / 180));
    const ang = [m.a, Math.acos((m.p * m.p + third * third - m.q * m.q) / (2 * m.p * third)) * 180 / Math.PI]; ang.push(180 - ang[0] - ang[1]);
    if (/^Is this/.test(it.prompt)) { ok((it.answer === 'Yes') === (m.a === 90), it.prompt); if (m.a !== 90) ok(ang.every((x) => Math.abs(x - 90) >= 15), 'clearly not a square corner: ' + ang.map(Math.round)); if (/Every corner/.test(it.steps[1])) ok(Math.max(...ang) < 90, 'all corners are smaller'); if (/One corner/.test(it.steps[1])) ok(m.a > 90, 'one bigger corner'); saw('GE16', it.answer); } else saw('GE16', 'fact');
  },
  MS13(it) { const [A, w] = it.side; ok(A % w === 0 && A / w < w, it.prompt); ok(Number(it.answer) === (/perimeter/.test(it.prompt) ? 2 * (w + A / w) : A / w), it.prompt); saw('MS13', /perimeter/.test(it.prompt) ? 'perimeter' : 'side'); }
};
for (const [id, g] of Object.entries(IDS)) {
  ok(E.gradeOf(id) === g && C[id] && E.USE_REAL[id], id + ' is set up');
  const R = E.makeRng(id.length * 1000 + g);
  for (let i = 0; i < N; i++) {
    const it = E.generate(id, R);
    ok(!/undefined|NaN/.test(it.prompt + it.steps.join(' ') + it.answer), it.prompt);
    if (it.textChoices) ok(new Set(it.choices).size === it.choices.length && it.choices.includes(it.answer), it.prompt + ' ' + it.choices);
    real[id](it); ok(X.explain(it), id + ' has plain words: ' + it.prompt);
    // a clue never sits on the right answer, and a clue's code has words for Fix Pip's mistake
    Object.entries(it.predicted).forEach(([k, v]) => ok(v !== it.answer && E.MIS_GRADE[k] <= g, id + ' ' + k));
  }
  Object.entries(seen[id]).forEach(([k, c]) => ok(c > N * 0.03, id + ' asks "' + k + '" often enough: ' + c));
}
ok(Object.keys(seen.FR02).length === 5 && Object.keys(seen.FR01).length === 4 && Object.keys(seen.FR04).length === 4 && Object.keys(seen.EX01).length === 5, JSON.stringify(seen));

// ---------- Draw a Shape: every kind of drawing is measured, and any shape that fits the words is right ----------
Object.entries(E.SL_DRAW).forEach(([g, d]) => ok(E.drawClue(g, d.ex) === null, g + ': its own example is right'));
const clue = (g, P) => E.drawClue(g, P) || '';
ok(/3 corners/.test(clue('triangle', [[0, 0], [1, 1]])), 'too few'); ok(/straight line/.test(clue('triangle', [[0, 0], [1, 1], [2, 2]])), 'flat');
ok(/cross/.test(clue('four', [[0, 0], [2, 2], [2, 0], [0, 2]])), 'crossed'); ok(/has 4 sides. This one needs 3/.test(clue('triangle', [[0, 0], [2, 0], [2, 2], [0, 2]])), 'count');
ok(/square corners/.test(clue('square', [[1, 0], [3, 0], [2, 2], [0, 2]])), 'slanted'); ok(/same length/.test(clue('square', [[0, 0], [3, 0], [3, 2], [0, 2]])), 'a long rectangle is not a square');
ok(clue('square', [[2, 0], [4, 2], [2, 4], [0, 2]]) === '', 'a turned square is a square'); ok(clue('rectangle', [[1, 1], [3, 1], [3, 3], [1, 3]]) === '', 'a square is a rectangle too');
ok(/square corner/.test(clue('corner', [[0, 4], [2, 0], [4, 4]])), 'no square corner'); ok(/Slant/.test(clue('nocorner', [[0, 0], [3, 0], [3, 2], [0, 2]])), 'square corners'); ok(/Parallel/.test(clue('parallel', [[0, 0], [3, 1], [4, 4], [1, 2]])), 'not parallel');
ok(clue('parallel', [[1, 1], [3, 1], [3, 3], [1, 3]]) === '', 'a square has parallel sides');
{
  // every triangle on the board against a second way of finding right angles and straight lines
  const pts = Array.from({ length: 25 }, (_, i) => [i % 5, Math.floor(i / 5)]), d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  for (const a of pts) for (const b of pts) for (const c of pts) {
    if (a === b || b === c || a === c) continue;
    const area2 = Math.abs(a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), s = [d2(a, b), d2(b, c), d2(a, c)].sort((x, y) => x - y);
    ok((E.drawClue('triangle', [a, b, c]) === null) === (area2 > 0), 'triangle ' + [a, b, c].join(' '));
    if (area2) ok((E.drawClue('corner', [a, b, c]) === null) === (s[0] + s[1] === s[2]), 'square corner ' + [a, b, c].join(' '));
  }
}
for (let s = 1; s < 200; s++) for (const lv of [1, 2, 3]) { const rs = E.slRounds('draw', E.makeRng(s), lv); ok(rs.length === 4 && new Set(rs.map((x) => x.goal)).size === 4 && rs.every((x) => E.SL_DRAW[x.goal].lv <= lv), 'four different drawings for the grade'); }
console.log('All ' + n + ' missing-topic checks passed');
