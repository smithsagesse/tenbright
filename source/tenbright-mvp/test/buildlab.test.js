/* Build Lab projects (Real-World Math plan, step 2, Nov 28, 2026): every step is engine math that is exactly right.
 * For thousands of generated projects: each answer is a whole number that its own "here is how" number sentence
 * proves, the pictures' numbers (plan) agree with the questions, the company really breaks even on day 1 and buys
 * the second stand with saved profit, the bridge truss has 4k - 1 beams, the house stays inside its budget, and the
 * wording rules hold. Run: node test/buildlab.test.js */
const E = require('../src/engine.js');
let fails = 0, n = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
const BANNED = /\b(friend|smart|genius|brain|rich|wealthy|guarantee|promise|borrow|carry)\b|;/i;
// evaluate the left side of the last "=" in a how line, e.g. "3 + 2 + 6 = 11" or "90 − 35 = 55"
function evalHow(how) {
  const parts = how.split(/[.,] /).filter((x) => /=/.test(x)), last = parts[parts.length - 1];
  const [lhs, rhs] = last.split('=').map((x) => x.trim());
  const expr = lhs.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[\d\s+\-*/().]+$/.test(expr)) return null;
  return { val: Function('"use strict"; return (' + expr + ')')(), rhs: Number(rhs.replace(/[^\d.]/g, '')) };
}
for (const id of Object.keys(E.PROJECTS)) {
  const P = E.PROJECTS[id];
  ['name', 'idea', 'real', 'home'].forEach((k) => { if (!P[k] || BANNED.test(P[k])) fail(id + ': ' + k); });
  if (!P.needs.length || !P.skills.every((s) => E.SKILLS[s])) fail(id + ': unknown skill');
  for (let seed = 0; seed < 3000; seed++) {
    const p = E.project(id, E.makeRng(seed * 104729 + id.length)); n++;
    if (BANNED.test(p.intro)) fail(id + ': intro wording');
    const maths = p.steps.filter((s) => s.skill), ideas = p.steps.filter((s) => s.idea);
    if (ideas.length !== 1 || p.steps[p.steps.length - 1] !== ideas[0]) fail(id + ': the idea check must come last, once');
    if (!ideas[0].choices.includes(ideas[0].answer)) fail(id + ': idea answer not a choice');
    for (const s of maths) {
      if (!P.skills.includes(s.skill)) fail(id + ': step skill ' + s.skill + ' not listed');
      if (!/^\d+$/.test(s.answer) || Number(s.answer) <= 0) { fail(id + ': answer not a positive whole number: ' + s.answer + ' | ' + s.prompt); continue; }
      const h = evalHow(s.how);
      if (!h) { fail(id + ': cannot read how: ' + s.how); continue; }
      if (h.val !== h.rhs) fail(id + ': how is not true: ' + s.how);
      // the answer is the result of the how sentence (or, for division and "how many boards", its first factor)
      const ok = h.rhs === Number(s.answer) || (/so (\d+) boards/.test(s.how) && Number(s.how.match(/so (\d+) boards/)[1]) === Number(s.answer));
      if (!ok) fail(id + ': answer ' + s.answer + ' does not match how ' + s.how);
      if (BANNED.test(s.prompt)) fail(id + ': prompt wording ' + s.prompt);
      if (s.prompt.split(/(?:[.?!]) /).some((x) => x.split(/\s+/).length > 22)) fail(id + ': a sentence is too long: ' + s.prompt);
      Object.values(s.predicted).forEach((v) => { if (v === s.answer) fail(id + ': a clue answer equals the answer'); });
    }
    const A = maths.map((s) => Number(s.answer)), L = p.plan;
    if (id === 'bridge') {
      if (A[0] !== L.k || A[1] !== 3 * L.s || A[2] !== 2 * L.k || A[3] !== 4 * L.k - 1 || A[4] !== 90 - L.a) fail('bridge: plan and answers disagree ' + JSON.stringify(L) + ' ' + A);
    }
    if (id === 'house') {
      if (A[0] !== L.a * L.b || A[1] !== L.c * L.d || A[2] !== A[0] + A[1] || A[3] !== 2 * (L.e + L.f) || A[5] !== L.left) fail('house: plan and answers disagree');
      if (L.left <= 0) fail('house: over budget');
      if (L.a * 14 + L.c * 14 > 300 || L.e * 14 > 300) fail('house: plan does not fit the picture');
    }
    if (id === 'garden') {
      if (A[0] !== L.L * L.W || A[1] !== 2 * (L.L + L.W) || A[2] * L.k !== A[0] || A[3] !== L.rows * L.per) fail('garden: plan and answers disagree');
      if (Math.min(26, 260 / L.L) * L.L > 280) fail('garden: plan does not fit the picture');
    }
    if (id === 'company') {
      const [R, C, P1, m, days, two] = A;
      if (R !== L.R || C !== L.C || P1 !== L.R - L.C - L.S || two !== 2 * L.G) fail('company: plan and answers disagree');
      if (P1 <= 0) fail('company: day 1 must make a profit');
      const cups = Number(maths[0].prompt.match(/sells (\d+) cups/)[1]), u = Number(maths[3].prompt.match(/earns \$(\d+)/)[1]), S = Number(maths[3].prompt.match(/back the \$(\d+)/)[1]);
      if (S !== L.S || m * u !== S) fail('company: break-even cups do not pay back the start cost');
      if (m > cups) fail('company: break-even needs more cups than day 1 sold, but day 1 made a profit');
      if (L.G !== cups * u || L.G !== L.R - L.C) fail('company: profit a day must be revenue take away cup costs');
      const T = Number(maths[4].prompt.match(/costs \$(\d+)/)[1]);
      if (days * L.G !== T) fail('company: saved profit must buy the second stand exactly');
    }
  }
}
// a project result keeps no new kind of data (privacy notice v1.3): when, first-try count, steps, idea check
const src = require('fs').readFileSync(require('path').join(__dirname, '../src/app.html'), 'utf8');
if (!/ch\.projects\[session\.project\] = \(ch\.projects\[session\.project\] \|\| \[\]\)\.concat\(\[\{ at: now\(\), first: [^}]+, steps: maths, idea: !!session\.ideaRight \}\]\)/.test(src)) fail('a project result must keep only when, first-try count, steps and the idea check');
console.log(fails ? fails + ' failures' : 'All Build Lab checks passed', '(' + n + ' projects)');
process.exit(fails ? 1 : 0);
