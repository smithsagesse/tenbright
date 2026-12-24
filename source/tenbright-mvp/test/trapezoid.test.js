// The owner's definition (Dec 23, 2026): "A trapezoid is a four-sided shape with at least one pair of opposite sides that
// are parallel." So every parallelogram, rectangle, rhombus and square is a trapezoid too, and no screen may say otherwise.
const E = require('../src/engine.js'), X = require('../src/explain.js'), C = require('../src/content.js'), S = require('../src/shapes.js'), { appSource } = require('../src/assemble.js'), fs = require('fs'), path = require('path');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 30 && !bad.includes(m)) bad.push(m); };
const DEF = 'A trapezoid is a four-sided shape with at least one pair of opposite sides that are parallel.';
ok(JSON.stringify(C).includes(DEF), 'the lesson gives the definition word for word');
const src = ['engine', 'explain', 'content', 'shapes', 'strategies'].map((f) => fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8')).join('\n') + appSource();
['Only one pair of sides is parallel', 'exactly one pair', 'A trapezoid has one pair', 'One pair of parallel sides makes', 'Only 2 sides go'].forEach((t) => ok(!src.includes(t), 'the old definition is back: ' + t));
for (const l of ['es', 'fr', 'ht', 'zh', 'ar', 'ko']) ok(fs.readFileSync(path.join(__dirname, '../src/i18n/' + l + '.js'), 'utf8').includes(JSON.stringify(DEF)), l + ' has the definition');
// the catalog agrees with the drawings: a trapezoid is any four-sided shape with a pair of parallel sides
for (const id of Object.keys(S.SHAPES_2D)) { const D = S.SHAPES_2D[id]; if (D.irregular || D.curved) continue; ok(D.family.includes('trapezoid') === (D.sides === 4 && (D.parallel || 0) >= 1), 'family of ' + id); }
const isTrap = (n) => ((S.SHAPES_2D[n] || {}).family || []).includes('trapezoid');
const r = E.makeRng(1223); let best = 0, seen = 0;
for (let i = 0; i < 20000; i++) {
  for (const id of ['GE10', 'GE14']) { const it = E.generate(id, r); if (it.format !== 'choice') continue; if (isTrap(it.answer) && it.answer !== 'trapezoid') { seen++; ok(!it.choices.includes('trapezoid'), id + ' offers a true name as a wrong answer: ' + it.prompt + ' ' + it.answer); } ok(new Set(it.choices).size === it.choices.length && it.choices.length >= 2, id + ' choices'); if (/called|together/.test(it.prompt)) ok(it.choices.length === 4, id + ' keeps four choices'); }
  const g = E.generate('GE05', r); if (/best name/.test(g.prompt)) { best++; const x = X.explain(g); ok(x.meaning.includes('More than one name can fit. The best name is the most exact one.'), 'the best name is explained'); if (g.answer === 'trapezoid') ok(/One pair is enough/.test(g.steps[1]), 'why it is a trapezoid'); }
}
// the Shape families lesson (Grade 5) asks about trapezoids, and every yes or no agrees with the catalog
const asked = new Set(), KINDS = ['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'kite'];
const isA = (id, b) => id === b || S.SHAPES_2D[id].family.includes(b);
for (let i = 0; i < 20000; i++) {
  const it = E.generate('GE06', r), m = /^Is every (\w+) an? (\w+)\?$/.exec(it.prompt); if (!m) continue;
  asked.add(it.prompt); const all = KINDS.filter((id) => isA(id, m[1])); // every shape of the first kind
  ok(all.length && it.answer === (all.every((id) => isA(id, m[2])) ? 'Yes' : 'No'), 'Shape families: wrong answer to ' + it.prompt + ' ' + it.answer);
}
['parallelogram', 'rectangle', 'square', 'rhombus', 'quadrilateral'].forEach((s) => ok(asked.has('Is every ' + s + ' a trapezoid?'), 'not asked about every ' + s));
['parallelogram', 'rectangle'].forEach((s) => ok(asked.has('Is every trapezoid a ' + s + '?'), 'not asked: every trapezoid a ' + s));
ok(JSON.stringify(C.GE06).includes('A trapezoid needs at least one pair of parallel sides. So all of these are trapezoids too.'), 'the Shape families lesson teaches it');
ok(best > 1000 && seen > 1000, 'enough questions seen');
for (let i = 0; i < 4000; i++) for (const m of E.slRounds('match', r, 2)) ok(m.names.length === 4 && !(m.names.includes('trapezoid') && m.names.some((n) => n !== 'trapezoid' && isTrap(n))), 'Shape Match: two names fit one shape: ' + m.names);
console.log('trapezoid: ' + checks + ' checks');
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('All trapezoid checks passed');
