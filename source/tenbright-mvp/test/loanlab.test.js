/* Loan Lab and Two Shops (Real-World Math plan, step 4; owner's decisions 2 and 5, Nov 28, 2026).
 * Loan Lab: for every setting a child can pick, each year's interest is exactly one or two tenths of what is owed, rounded
 * half up to the cent (flagged when rounding happened); the payment pays the interest first; what is still owed never
 * goes up and reaches 0; the totals add up; a smaller payment never costs less interest; paying extra never costs more;
 * the plan doc's figures hold ($1,000 at one tenth: $1,207.70 over 4 years paying $400, $1,342.66 over 6 paying $250).
 * Questions: whole dollars proved by their own "here is how". Child text never says "borrow" (hard rule 5).
 * Two Shops: a fixed scenario (a rainy year, then a sunny year); owning both shops pays the same in all as one shop but
 * with no swing between years, and no step promises more money. Run: node test/loanlab.test.js */
const E = require('../src/engine.js');
let fails = 0, checked = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
const BANNED = /\b(borrow\w*|friend|rich|wealthy|guarantee|promise[sd]?|free money|easy money|carry)\b|;|%|percent/i;
for (const P of E.LOAN_AMOUNTS) for (const t of E.LOAN_TENTHS) for (let k = 0; k < E.LOAN_PAYS.length; k++) for (const extra of [0, 1]) {
  const s = E.loanSim(P, t, k, extra), pay = E.loanPay(P, k) * 100;
  let owed = P * 100, interest = 0, paid = 0, rounded = false;
  if (!Number.isInteger(pay / 100)) fail('payment not whole dollars');
  s.rows.forEach((r, i) => {
    checked++;
    const exactTenthCents = owed * t; // interest in tenths of a cent
    const want = Math.floor(exactTenthCents / 10) + (exactTenthCents % 10 >= 5 ? 1 : 0);
    if (exactTenthCents % 10) rounded = true;
    if (r.start !== owed) fail(`${P} ${t} ${k} ${extra} year ${r.y}: start ${r.start} want ${owed}`);
    if (r.interest !== want) fail(`${P} ${t} ${k} ${extra} year ${r.y}: interest ${r.interest} want ${want}`);
    const due = owed + want, wantPay = Math.min(due, pay + (i === 0 && extra ? P * 10 : 0));
    if (r.payment !== wantPay) fail(`${P} ${t} ${k} ${extra} year ${r.y}: payment ${r.payment} want ${wantPay}`);
    if (r.down !== r.payment - r.interest || r.down <= 0) fail(`${P} ${t} ${k} ${extra} year ${r.y}: the payment must pay the interest first and then some loan`);
    if (r.end !== due - r.payment || r.end > r.start) fail(`${P} ${t} ${k} ${extra} year ${r.y}: still owed must go down`);
    owed = r.end; interest += r.interest; paid += r.payment;
  });
  if (owed !== 0) fail(`${P} ${t} ${k} ${extra}: never paid off`);
  if (s.interest !== interest || s.paid !== paid || s.paid !== P * 100 + s.interest || s.years !== s.rows.length || s.rounded !== rounded) fail(`${P} ${t} ${k} ${extra}: totals`);
  if (k > 0 && E.loanSim(P, t, k - 1, extra).interest < s.interest) fail(`${P} ${t} ${k} ${extra}: a smaller payment cost less interest`);
  if (extra && E.loanSim(P, t, k, 0).interest < s.interest) fail(`${P} ${t} ${k}: paying extra cost more interest`);
}
const a = E.loanSim(1000, 1, 1, 0), b = E.loanSim(1000, 1, 0, 0);
if (a.paid !== 120770 || a.years !== 4 || b.paid !== 134266 || b.years !== 6) fail('plan doc figures: $1,207.70 over 4 years and $1,342.66 over 6');
function evalHow(how) {
  const parts = how.split(/[.,] /).filter((x) => /=/.test(x)), last = parts[parts.length - 1];
  const [lhs, rhs] = last.split('=').map((x) => x.trim());
  const expr = lhs.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(expr)) return null;
  return { val: Function('"use strict"; return (' + expr + ')')(), rhs: Number(rhs.replace(/,/g, '')) };
}
for (const P of E.LOAN_AMOUNTS) for (const t of E.LOAN_TENTHS) for (let k = 0; k < E.LOAN_PAYS.length; k++) {
  const q = E.loanQuiz(P, t, k), sim = E.loanSim(P, t, k, 0);
  if (BANNED.test(q.intro) || !/pretend/.test(q.intro)) fail('loan intro wording: ' + q.intro);
  const maths = q.steps.filter((x) => !x.idea), idea = q.steps[q.steps.length - 1];
  if (!idea.idea || idea.answer !== 'No, it costs more interest') fail('loan: the last step is the smaller-payment idea');
  q.steps.forEach((x) => { if (BANNED.test(x.prompt + ' ' + (x.how || ''))) fail('loan wording: ' + x.prompt); });
  maths.forEach((x) => {
    checked++;
    if (!/^\d+$/.test(x.answer)) fail(`loan ${P} ${t} ${k}: answer not a whole number ${x.answer}`);
    const h = evalHow(x.how);
    if (!h || h.val !== h.rhs || h.rhs !== Number(x.answer)) fail(`loan ${P} ${t} ${k}: how does not prove the answer: ${x.how} => ${x.answer}`);
  });
  // the questions agree with the lab's table
  const r1 = sim.rows[0];
  if (Number(maths[0].answer) * 100 !== r1.interest || Number(maths[1].answer) * 100 !== r1.down || Number(maths[2].answer) * 100 !== r1.end) fail(`loan ${P} ${t} ${k}: quiz and table disagree on year 1`);
  if (maths[3] && Number(maths[3].answer) * 100 !== sim.rows[1].interest) fail(`loan ${P} ${t} ${k}: quiz and table disagree on year 2 interest`);
}
const S = E.ADVENTURES.twoshops;
if (!S || !S.investing) fail('Two Shops must be an investing story (behind the parent switch)');
if (BANNED.test(S.idea + ' ' + S.real.replace('It does not promise more money.', '') + ' ' + S.home)) fail('Two Shops meta wording');
for (let seed = 0; seed < 500; seed++) {
  const adv = E.adventure('twoshops', E.makeRng(seed)); checked++;
  const st = adv.steps.filter((x) => x.skill), idea = adv.steps[adv.steps.length - 1];
  st.forEach((x) => { const h = evalHow(x.how); if (!h || h.val !== h.rhs || h.rhs !== Number(x.answer)) fail('twoshops how: ' + x.how); if (BANNED.test(x.prompt)) fail('twoshops wording: ' + x.prompt); });
  const [aRain, aSun, bRain, bAll] = st.map((x) => Number(x.answer));
  if (aRain + aSun !== bAll) fail('twoshops: both shops must pay the same in all as one shop');
  if (bAll !== 2 * bRain || aRain <= bRain || aSun >= bRain) fail('twoshops: both shops must swing less');
  if (!idea.idea || idea.answer !== 'Owning both shops' || !/does not mean more money for sure/.test(idea.how)) fail('twoshops: idea check');
  if (!/^In a rainy year/.test(st[0].prompt) || !/^In a sunny year/.test(st[1].prompt)) fail('twoshops: the written scenario order');
}
console.log(fails ? fails + ' failures' : 'All Loan Lab and Two Shops checks passed', '(' + checked + ' years, questions and stories)');
process.exit(fails ? 1 : 0);
