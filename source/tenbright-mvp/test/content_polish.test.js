// The 28 "polish" findings of the content review (approved Dec 23, 2026), the ones the math engine and the word lists decide:
// L6 L7 L8 L9 grammar, R5 no speed as a reason, R7-R9 R12-R18 R20 W3 wording, R11 lesson openings ask something, R14 true for every shape it is said of.
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js'), X = require('../src/explain.js'), C = require('../src/content.js'), I = require('../src/i18n.js'), { appSource } = require('../src/assemble.js');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 30 && !bad.includes(m)) bad.push(m); };
const content = C.CONTENT || C, explain = fs.readFileSync(path.join(__dirname, '../src/explain.js'), 'utf8');
const src = fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8') + explain + appSource() + JSON.stringify(content);
[['L7', 'fewer of the '], ['L8', 'More digits means'], ['L9', 'Pip answered'], ['R7', 'music for while'], ['R8', 'skills it needs'], ['R9', 'both sides of = match'], ['R12', 'tells you the price'], ['R13', 'only make 1 row'],
 ['R14', 'no 4 equal sides'], ['R15', 'start again at 0'], ['R16', 'Two-Wood'], ['R17', 'lemonade company with your math'], ['R18', 'A bank says it first'], ['R19', "Before, you couldn't"], ['R20', 'Money smarts for real life'],
 ['W3', 'choose Save as PDF']].forEach(([f, t]) => ok(!src.includes(t), f + ': the app still says "' + t + '"'));
// R5: speed is never the reason to learn (a race time and money that grows faster are facts, not reasons)
const SPEED = /\b(fast|quick|quickly|faster)\b/i;
Object.entries(E.USE_REAL).forEach(([id, s]) => ok(!SPEED.test(s) || id === 'F504', 'R5: ' + id + ': ' + s));
Object.entries(content).forEach(([id, c]) => ok(!/\b(fast|faster)\b/i.test(c.hook || ''), 'R5: ' + id + ' opens with speed: ' + c.hook));
[].concat(Object.values(E.PROJECTS), Object.values(E.ISLAND_QUESTS)).forEach((p) => ok(!SPEED.test((p.idea || '') + (p.real || '')), 'R5: ' + p.name));
// R11: these six lessons open with a question
['GE06', 'GE10', 'GE11', 'GE12', 'GE13', 'GE14'].forEach((id) => ok(/\?$/.test(content[id].hook), 'R11: ' + id + ' does not ask anything: ' + content[id].hook));
E.SKILL_ORDER.forEach((id) => { const r = E.makeRng(id.split('').reduce((a, c) => a * 33 + c.charCodeAt(0), 7));
  for (let i = 0; i < 1000; i++) { const it = E.generate(id, r), x = X.explain ? X.explain(it) : null, said = [it.prompt, ...it.steps, ...(x ? x.meaning.concat(x.say, x.check || []) : [])];
    said.forEach((s) => ok(!/\bthere are 1 (ten|hundred|thousand) and\b/i.test(I.grammarEn(String(s))), 'L6: ' + id + ': ' + s));
    if (id === 'GE06' && it.steps.join(' ').includes('Its 4 sides are not all equal')) ok(!/rhombus|square/.test(it.answer), 'R14: said of a ' + it.answer);
    if (i < 200) { const m = E.makeMistake(id, r); if (m && / Pip wrote /.test(m.prompt)) ok(/[.?!] Pip wrote \S+\.$/.test(m.prompt), 'L9: ' + id + ' runs two sentences together: ' + m.prompt); } } });
console.log('content polish: ' + checks + ' checks');
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('All content polish checks passed');
