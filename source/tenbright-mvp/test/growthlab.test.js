/* Growth Lab and Prices Then and Now (Real-World Math plan, step 3, Nov 28, 2026).
 * Every amount the Growth Lab can show is checked against an independent exact calculation with BigInt fractions,
 * for every setting a child can pick: the cents shown are the exact value rounded half up, and "exact" is true only
 * when no rounding happened. Compounding never trails adding the same amount; starting early never trails starting
 * late; saving all at once never trails saving a fifth each year. Every question's answer is a whole number proved by
 * its own "here is how" sentence, and Prices Then and Now is exact to the cent. Run: node test/growthlab.test.js */
const E = require('../src/engine.js');
let fails = 0, checked = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
const B = BigInt;
// exact value in cents as a fraction num/den, then rounded half up
function cents(num, den) { const n = num * 100n, q = n / den, r = n % den; return { cents: Number(2n * r >= den ? q + 1n : q), exact: r === 0n }; }
function want(mode, start, t, y) {
  const r = B(10 + t), S = B(start), den = 10n ** B(y), grown = (n, k) => n * r ** B(k) * 10n ** B(y - k);
  const a = cents(grown(S, y), den);
  if (mode === 'compound') return { a, b: { cents: start * 100 + start * 10 * t * y, exact: true } };
  if (mode === 'early') return { a, b: cents(grown(S, y - 1), den) };
  let num = 0n; for (let k = 1; k <= y; k++) num += grown(S / 5n, k);
  return { a, b: cents(num, den) };
}
for (const mode of E.GROWTH_MODES) for (const start of E.GROWTH_STARTS) for (const t of E.GROWTH_TENTHS) for (let years = 1; years <= 5; years++) {
  const sim = E.growthSim(mode, start, t, years), Y = mode === 'each' ? 5 : years;
  if (sim.rows.length !== Y) fail(mode + ': wrong number of years');
  sim.rows.forEach((row, i) => {
    const w = want(mode, start, t, i + 1); checked++;
    if (row.a.cents !== w.a.cents || row.a.exact !== w.a.exact) fail(`${mode} ${start} ${t} year ${i + 1} A: ${JSON.stringify(row.a)} want ${JSON.stringify(w.a)}`);
    if (row.b.cents !== w.b.cents || row.b.exact !== w.b.exact) fail(`${mode} ${start} ${t} year ${i + 1} B: ${JSON.stringify(row.b)} want ${JSON.stringify(w.b)}`);
    if (row.a.cents < row.b.cents) fail(`${mode} ${start} ${t} year ${i + 1}: the first series must never trail (${row.a.cents} < ${row.b.cents})`);
  });
}
// the numbers in the plan doc, Nov 28, 2026
const c1 = E.growthSim('compound', 1000, 1, 5).rows[4], e1 = E.growthSim('each', 500, 1, 5).rows[4];
if (c1.a.cents !== 161051 || c1.b.cents !== 150000) fail('compound $1,000 at one tenth: want $1,610.51 and $1,500.00');
if (e1.a.cents !== 80526 || e1.b.cents !== 67156) fail('all at once $500 against $100 each year: want $805.26 and $671.56');
function evalHow(how) {
  const parts = how.split(/[.,] /).filter((x) => /=/.test(x)), last = parts[parts.length - 1];
  const [lhs, rhs] = last.split('=').map((x) => x.trim());
  const expr = lhs.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(expr)) return null;
  return { val: Math.round(Function('"use strict"; return (' + expr + ')')() * 100) / 100, rhs: Number(rhs) };
}
const BANNED = /\b(friend|rich|wealthy|guarantee|promise|always grows|borrow|carry)\b|;|%|percent|interest rate/i;
for (const mode of E.GROWTH_MODES) for (const start of E.GROWTH_STARTS) for (const t of E.GROWTH_TENTHS) {
  const q = E.growthQuiz(mode, start, t);
  if (!/pretend/.test(q.intro)) fail(mode + ': the intro must say the money is pretend');
  const ideas = q.steps.filter((s) => s.idea);
  if (ideas.length !== 1 || q.steps[q.steps.length - 1] !== ideas[0] || !ideas[0].choices.includes(ideas[0].answer)) fail(mode + ': one idea check, last');
  q.steps.forEach((s) => {
    if (BANNED.test(s.prompt + ' ' + (s.how || ''))) fail(mode + ': wording ' + s.prompt);
    if (s.idea) return;
    checked++;
    if (!/^\d+$/.test(s.answer)) fail(`${mode} ${start} ${t}: answer not a whole number: ${s.answer}`);
    const h = evalHow(s.how);
    if (!h || h.val !== h.rhs || h.rhs !== Number(s.answer)) fail(`${mode} ${start} ${t}: how does not prove the answer: ${s.how} => ${s.answer}`);
    // a "one tenth of X is Y" line must be true
    const m = s.how.match(/^(One|Two) tenths? of (\d+) is (\d+)/);
    if (m && Number(m[2]) * (m[1] === 'One' ? 1 : 2) / 10 !== Number(m[3])) fail('tenth of: ' + s.how);
  });
  // the quiz agrees with the chart
  const sim = E.growthSim(mode === 'each' ? 'each' : mode, start, t, 2);
  if (mode === 'compound' && Number(q.steps[2].answer) * 100 !== sim.rows[1].a.cents) fail('compound quiz and chart disagree');
  if (mode === 'early' && Number(q.steps[1].answer) * 100 !== sim.rows[1].a.cents) fail('early quiz and chart disagree');
  if (mode === 'each' && Number(q.steps[0].answer) * 100 !== sim.rows[0].a.cents) fail('each quiz and chart disagree');
}
// Prices Then and Now: every price and every bit of change is exact to the cent
const A = E.ADVENTURES.prices;
if (!A || A.investing) fail('prices: must exist and not be an investing story');
for (let seed = 0; seed < 400; seed++) {
  const a = E.adventure('prices', E.makeRng(seed)); checked++;
  const st = a.steps.filter((s) => s.skill);
  st.forEach((s) => {
    const h = evalHow(s.how);
    if (!h || h.val !== h.rhs || Math.abs(h.rhs - Number(s.answer)) > 1e-9) fail('prices: ' + s.how + ' => ' + s.answer);
    if (/\./.test(s.answer) && !s.decimal) fail('prices: a decimal answer needs the decimal key');
  });
  const p = Number(st[0].prompt.match(/at \$(\d+) each/)[1]);
  if (Number(st[1].answer) !== Math.round(110 * p) / 100 || Number(st[2].answer) !== Math.round(121 * p) / 100) fail('prices: one tenth more each year');
  if (Math.abs(Number(st[3].answer) - p / 10) > 1e-9) fail('prices: change from 10 loaves of money after 9 loaves');
  const idea = a.steps[a.steps.length - 1];
  if (!idea.idea || idea.answer !== 'Today') fail('prices: the last step is the today-or-later idea');
}
console.log(fails ? fails + ' failures' : 'All Growth Lab checks passed', '(' + checked + ' amounts and questions)');
process.exit(fails ? 1 : 0);
