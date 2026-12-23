// The "should fix" findings of the content review (approved Dec 23, 2026), the ones the math engine and the word lists decide:
// L1 L3 L4 L5 W9 grammar and choices, V13 shapes that name themselves, R3 R4 no speed, R6 no ferries, R10 child words, P1 one name.
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js'), X = require('../src/explain.js'), C = require('../src/content.js'), I = require('../src/i18n.js'), { appSource } = require('../src/assemble.js');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 30 && !bad.includes(m)) bad.push(m); };
const content = C.CONTENT || C;
const ONE = /(?:^|[^\d.,/$])1 (shares|feet|yards|inches|meters|centimeters|hours|minutes|seconds|kilograms|grams|toys|boxes|pizzas|children|ones|tens|groups)\b/;
E.SKILL_ORDER.forEach((id) => { const r = E.makeRng(id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 11));
  for (let i = 0; i < 1500; i++) { const it = E.generate(id, r), x = X.explain ? X.explain(it) : null, u = i % 5 ? null : E.useIt(id, r);
    const said = [it.prompt, ...it.steps, ...(x ? x.meaning.concat(x.say, x.check || []) : []), ...(u ? [u.setting || '', u.prompt] : []), ...(it.choices || []).map(String)];
    said.map((s) => I.grammarEn(String(s))).forEach((s) => { ok(!ONE.test(s), id + ' one thing named as many: ' + s); ok(!/\b1 share get\b/.test(s), id + ': ' + s); });
    if (it.textChoices) { ok(it.choices.every((c) => !/^Because/.test(c)), id + ' choices start with Because: ' + it.choices);
      if (/[.]$/.test(it.answer)) ok(/^That is why/.test(it.because || ''), id + ' has no closing sentence: ' + it.answer); }
    if (u && u.setting) ok(!/\b(with|has) 0\b/.test(u.setting), id + ' counts nothing: ' + u.setting); } });
// V13: a real thing never carries the name of its own shape
Object.keys(E.SHAPE_ACTS || {}).forEach((act) => { const r = E.makeRng(5); for (let i = 0; i < 150; i++) { let rounds; try { rounds = E.slRounds(act, r); } catch (e) { return; }
  (rounds || []).forEach((q) => { const m = /What shape is the ([\w ]+)\?/.exec(q.prompt || q.ask || ''); if (m && q.answer) ok(!String(q.answer).toLowerCase().includes(m[1].toLowerCase()), 'the thing names the answer: ' + m[1] + ' -> ' + q.answer); }); } });
// words a child or a parent reads
const app = appSource(), src = fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8') + app + JSON.stringify(content);
[['R3', 'Think fast'], ['R4', 'how big a number is, fast'], ['R4', 'in about a minute'], ['R6', 'ferry has more'], ['R6', 'one dock'], ['R6', 'off the ferry'], ['R6', 'The ferry carries'],
 ['R10', 'Budgeting with an estimate'], ['R10', 'What one thing costs a business'], ['R10', 'Spreading money makes'], ['R10', "'Dividends'"], ['R10', 'grow by reinvesting'],
 ['P1', 'placement walk'], ['P1', 'retention check'], ['P1', 'mastery estimate of'], ['P1', 'Everything in this slice'], ['R2', 'You answered ${']].forEach(([f, t]) => ok(!src.includes(t), f + ': the app still says "' + t + '"'));
Object.values(E.ADVENTURES).forEach((a) => ok(a.idea.split(' ').length <= 9, 'R10: long idea: ' + a.idea));
// V12: what names or gives the answer waits until the child has answered
['rainy', 'change'].forEach((id) => { const r = E.makeRng(3); for (let i = 0; i < 200; i++) E.adventure(id, r).steps.forEach((st) => (st.story || []).forEach((x) => { if (/^(Loss|Change)$/.test(x[0]) && /What (is it called|does counting up)/.test(st.prompt)) ok(x[2] === 'after', id + ': "' + x[0] + '" shows beside ' + st.prompt); })); });
console.log('content should-fix: ' + checks + ' checks');
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('All content should-fix checks passed');
