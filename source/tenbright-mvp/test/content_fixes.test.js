// The 12 "fix first" findings of the content review (Dec 23, 2026), the ones the math engine decides:
// M1 one right answer (the asked digit appears once), M2 halfway is never called "closer", M3 the estimate check is true,
// M5 the picture does not carry the answer, M6 one bar for every whole, G1 wrong reasons fit the grade.
const E = require('../src/engine.js'), X = require('../src/explain.js');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 30) bad.push(m); };
const N = 3000;
const draw = (id, f) => { const r = E.makeRng(id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7)); for (let i = 0; i < N; i++) f(E.generate(id, r)); };
const places = new Set();
['PV04', 'F401', 'F503'].forEach((id) => draw(id, (it) => {
  const m = /value of the (\d) in ([\d,.]+)\?/.exec(it.prompt); if (!m) return;
  ok(m[2].split(m[1]).length === 2, id + ': the asked digit appears twice: ' + it.prompt);
  places.add(id + String(it.answer).length);
}));
ok(places.size >= 12, 'M1: every place is still asked: ' + [...places]);
draw('PV13', (it) => { const n = +/Round (\d+)/.exec(it.prompt)[1], s = it.steps[1]; ok(n % 10 === 5 ? /That is halfway\. We round halfway up, to \d+\.$/.test(s) && !/closer/.test(s) : /closer to/.test(s), 'PV13: ' + s); });
draw('PV14', (it) => { const n = +/Round (\d+)/.exec(it.prompt)[1], s = it.steps[1]; ok(n % 100 === 50 ? /exactly halfway\. We round halfway up, to \d+\.$/.test(s) && !/closer/.test(s) : /closer to/.test(s), 'PV14: ' + s); });
draw('AS16', (it) => { const m = /(\d+) \+ (\d+)\?/.exec(it.prompt), sum = +m[1] + +m[2]; ok(Math.abs(sum - it.answer) < 100, 'AS16: not less than 100 apart: ' + it.prompt);
  [it.steps[2], (X.explain ? X.explain(it) : { say: [] }).say.slice(-1)[0]].filter(Boolean).forEach((s) => ok(s === 'The exact answer is ' + sum + '. The estimate is ' + it.answer + '. They are less than 100 apart, so the answer makes sense.', 'AS16: ' + s)); });
// what stands beside a bar before the answer must not be the fraction that answers the question
['F301', 'F415', 'F416', 'F512', 'F514'].forEach((id) => draw(id, (it) => {
  const full = it.prompt.match(/(\S+)\/(\S+)$/); if (!full || it.model.type !== 'fracbar') return;
  const top = full[1].replace(/^.*[\s=]/, ''), bot = full[2], said = (top + '/' + bot).replace('?', it.answer);
  if (!/\?/.test(top + bot)) return;
  const given = it.prompt.slice(0, it.prompt.length - full[0].length);
  it.model.bars.forEach((b) => { const lab = b.lab || (b.ask ? '?/' + b.d : b.n + '/' + b.d); ok(lab !== said || given.includes(said), id + ': the picture says ' + lab + ' for ' + it.prompt); });
}));
draw('F514', (it) => { const m = /^(\d+) ÷ 1\/(\d+)/.exec(it.prompt); if (m) ok(it.model.bars.length === +m[1] && it.model.bars.every((b) => b.d === +m[2]), 'F514: ' + it.prompt + ' draws ' + it.model.bars.length + ' bars'); });
// the grade of each mistake is the first grade that can make it, or later on purpose (M15 and M18 name multiplying)
const first = {};
E.SKILL_ORDER.forEach((id) => { const r = E.makeRng(3); for (let i = 0; i < 400; i++) { const p = E.generate(id, r).predicted || {}; for (const k in p) if (p[k] !== null && p[k] !== undefined) first[k] = Math.min(first[k] || 9, E.gradeOf(id)); } });
Object.keys(E.PIP_DID).forEach((k) => ok(E.MIS_GRADE[k] >= 1 && (!first[k] || first[k] <= E.MIS_GRADE[k]), 'grade of ' + k + ' is ' + E.MIS_GRADE[k] + ', first made in ' + first[k]));
let kinds = 0;
E.SKILL_ORDER.forEach((id) => { let any = false; for (let i = 1; i <= 120; i++) { const m = E.makeMistake(id, E.makeRng(i * 7919)); if (!m) continue; any = true;
  ok(m.options.length === 3 && new Set(m.options.map((o) => o.k)).size === 3 && m.options.some((o) => o.k === m.mis), id + ': reasons ' + m.options.map((o) => o.k));
  m.options.forEach((o) => ok(o.k === m.mis || E.MIS_GRADE[o.k] <= E.gradeOf(id), id + ' (Grade ' + E.gradeOf(id) + '): later-grade reason ' + o.text)); } if (any) kinds++; });
ok(kinds >= 137, "Fix Pip's mistake is offered on " + kinds + ' skills');
console.log('content fixes: ' + checks + ' checks');
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('All content-fix checks passed');
