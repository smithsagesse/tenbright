// The 146 shorter sentences of the content review (approved Dec 23, 2026): none of the long originals comes back,
// and the generated ones stay short, true and never tell the answer one step early.
const E = require('../src/engine.js'), X = require('../src/explain.js'), C = require('../src/content.js'), { appSource } = require('../src/assemble.js'), fs = require('fs'), path = require('path');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 30 && !bad.includes(m)) bad.push(m); };
const src = ['engine', 'explain', 'content'].map((f) => fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8')).join('\n') + appSource();
['so the answer is one off', 'added the numbers shown instead', 'instead of counting from the start', 'when the top digit was zero', 'but only the last one comes from', 'forgot there was one ten fewer', 'from the bigger one in each column', 'made a ten but', 'wrote a two-digit sum in one place instead', 'side by side instead of putting them together', 'when each jump was bigger', 'chopped off the end',
  'mixed up the rules for times', 'groups but forgot', 'top and bottom instead of multiplying', 'before making the pieces the same size', 'stuck zeros on the end', 'counted the coins instead of', 'Pip subtracted the times as if', 'to take the bottom ones away', 'and move it over', 'asks for the difference', 'lost, the group gets smaller', 'do not let them cover', 'is the next number when we count', 'that we write with', 'one place at a time, starting', 'the curved parts of the',
  'Imagine sliding more', 'How much longer is the longest one than', ' more, then gave ', 'pays 1 dollar for a', 'go on the line from', 'Plant a crop field with', 'gold line match, like a mirror', 'take on building challenges', 'calculations right on', 'in the bank go up or down', 'does the money you have go', 'If it kept going to', 'so it does not roll', 'long end to end', 'In the tomato part', 'means each number is', 'That is not enough ones, so', 'boys and girls', 'is a heptagon, 8 an octagon']
  .forEach((t) => { ok(!src.includes(t), 'an old long sentence is back: ' + t); });
const words = (s) => (s.match(/[A-Za-z0-9$][A-Za-z0-9$'’,./:-]*/g) || []).length, longest = (s) => Math.max(...String(s).split(/[.?!]["”]?(?:\s+|$)/).map(words));
// clue lines, real-life lines and ways: what a Grade 1 child hears stays at 14 words or fewer
Object.entries(E.PIP_DID).forEach(([k, s]) => ok(longest(s) <= 14, 'what Pip did, ' + k + ': ' + s));
Object.entries(E.USE_REAL).forEach(([k, s]) => ok(longest(s) <= 14, 'real life, ' + k + ': ' + s));
E.SKILL_ORDER.filter((id) => E.gradeOf(id) === 1).forEach((id) => { ok(longest(E.USE_REAL[id]) <= 10, 'Grade 1 real life, ' + id + ': ' + E.USE_REAL[id]); });
const r = E.makeRng(146);
for (let i = 0; i < 3000; i++) {
  let it = E.generate('C101', r), x = X.explain(it); ok(!new RegExp('\\b' + it.answer + '\\b').test(x.say[0]) || /9$/.test(String(it.a)), 'C101 tells the answer in step 1: ' + x.say[0]);
  it = E.generate('WP05', r); let m = /had (\d+) \w+ and got (\d+) more\. Then (\d+) were given away\./.exec(it.prompt); ok(m && +m[1] + +m[2] - +m[3] === +it.answer, 'WP05: ' + it.prompt);
  it = E.generate('MY04', r); m = /costs (\d+) cents\. \w+ pays 1 dollar\./.exec(it.prompt); ok(m && 100 - m[1] === +it.answer, 'MY04: ' + it.prompt);
  it = E.generate('TM04', r); m = /starts at (\d+):(\d+)\. It ends at (\d+):(\d+)\./.exec(it.prompt); ok(m && (m[3] - m[1]) * 60 + (m[4] - m[2]) === +it.answer, 'TM04: ' + it.prompt);
  it = E.generate('MS09', r); m = /^Look at (\w+) and (\w+)\. (\w+) is longer\./.exec(it.prompt); if (m) { const n = (c) => it.model.rib.find((z) => z.c === c).n; ok(m[3].toLowerCase() === m[1] && n(m[1]) - n(m[2]) === +it.answer && +it.answer > 0, 'MS09: ' + it.prompt); }
  for (const id of ['AS05', 'AS11', 'AS12', 'F404']) { it = E.generate(id, r); x = X.explain(it); const l = x && x.meaning.find((z) => /^Start with the ones\. Then do/.test(z)); if (l) ok(/tens/.test(l) === Math.max(it.a, it.b) < 100, id + ' names the wrong next place: ' + it.prompt + ' ' + l); }
}
for (let i = 0; i < 200; i++) { const s = E.adventure('piggy', r).steps.pop(), t = E.adventure('shelf', r).steps.pop(); ok(s.answer === 'More' && s.choices.includes('Less') && /more/.test(s.how), 'piggy: ' + s.prompt); ok(t.answer === 'Less' && t.choices.includes('More') && /less/.test(t.how), 'shelf: ' + t.prompt); }
console.log('content short: ' + checks + ' checks');
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('All shorter sentence checks passed');
