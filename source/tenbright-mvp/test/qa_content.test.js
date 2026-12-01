// QA: mathematical and content accuracy across every skill (TENBRIGHT_QUALITY_STANDARDS.md, sections 4 and 5).
// Adds checks the engine and lesson suites do not make: answers accepted by the checker, exactly one correct choice,
// no duplicate or equivalent choices, no predicted mistake accepted as correct, every number sentence in the engine's own
// steps true, every clue code defined, no code leaks in child text, every skill complete (lesson content, real-life line,
// guide, grade), and mastery that cannot be reached by guessing.
const assert = require('assert');
const E = require('../src/engine.js');
const C = require('../src/content.js');
const N = Number(process.env.QA_N || 1500);
let checks = 0; const defects = [];
const ok = (cond, msg) => { checks++; if (!cond && defects.length < 60) defects.push(msg); };
const norm = (v) => String(E.check({ answer: '\u0000', predicted: {} }, v) && v).trim();
const LEAK = /\bundefined\b|\bNaN\b|\[object|\bnull\b|\{[A-Z]\}|\$\{/;
// a number sentence: a op b (op c ...) = r, with the app's symbols
const evalSentence = (s) => {
  const m = /^\$?([\d,.]+)\s*([+−×÷])\s*\$?([\d,.]+)(?:\s*([+−×÷])\s*\$?([\d,.]+))?\s*=\s*\$?([\d,.]+)$/.exec(s.trim());
  if (!m) return null;
  const n = (x) => Number(String(x).replace(/,/g, ''));
  const ap = (x, op, y) => (op === '+' ? x + y : op === '−' ? x - y : op === '×' ? x * y : x / y);
  let v = ap(n(m[1]), m[2], n(m[3]));
  if (m[4]) v = (m[4] === '×' || m[4] === '÷') && (m[2] === '+' || m[2] === '−') ? ap(n(m[1]), m[2], ap(n(m[3]), m[4], n(m[5]))) : ap(v, m[4], n(m[5]));
  return Math.abs(v - n(m[6])) < 1e-9;
};
const contentOf = C.CONTENT || C.content || C;
for (const id of E.SKILL_ORDER) {
  const S = E.SKILLS[id];
  // skill completeness
  ok(S.name && S.region && S.ccss, id + ': name, region and standard');
  ok(E.gradeOf(id) >= 1 && E.gradeOf(id) <= 5, id + ': grade 1 to 5');
  ok(contentOf[id], id + ': lesson content (content.js)');
  ok(E.USE_REAL && E.USE_REAL[id], id + ': "Where will I use this?" line');
  const r = E.makeRng(9000 + E.SKILL_ORDER.indexOf(id));
  for (let i = 0; i < N; i++) {
    const it = E.generate(id, r), where = id + ' #' + i + ' "' + it.prompt + '"';
    const text = [it.prompt].concat(it.steps || [], it.choices || []).join(' | ');
    ok(!LEAK.test(text), where + ': leak in text: ' + text.slice(0, 120));
    ok(typeof it.prompt === 'string' && it.prompt.trim().length > 0, where + ': empty prompt');
    ok(E.check(it, it.answer).correct, where + ': the answer itself is not accepted: ' + it.answer);
    if (it.choices && it.choices.length) {
      const asStr = it.choices.map(String);
      ok(asStr.length >= 2, where + ': fewer than 2 choices');
      ok(new Set(asStr).size === asStr.length, where + ': duplicate choices ' + asStr.join(','));
      const correct = asStr.filter((c) => E.check(it, c).correct);
      ok(correct.length === 1, where + ': ' + correct.length + ' choices accepted as correct: ' + asStr.join(','));
      const numeric = asStr.filter((c) => /^[\d,.]+$/.test(c)).map((c) => Number(c.replace(/,/g, '')));
      ok(new Set(numeric).size === numeric.length, where + ': two choices with the same value ' + asStr.join(','));
    }
    Object.entries(it.predicted || {}).forEach(([code, v]) => {
      ok(E.MISCONCEPTIONS[code], where + ': clue code ' + code + ' is not defined');
      ok(!E.check(it, v).correct, where + ': predicted mistake ' + code + '=' + v + ' is accepted as correct');
    });
    (it.steps || []).forEach((st) => {
      // a step that is a pure number sentence must be true
      const t = st.replace(/\.$/, '');
      const v = evalSentence(t);
      if (v !== null) ok(v, where + ': false number sentence in steps: ' + st);
    });
  }
}
// mastery cannot be reached by guessing: a child who clicks at random (one of four choices, no lesson evidence) for 300
// answers never lights a lantern; one who answers right only with the top hint never does either
for (const id of ['C102', 'AS07', 'MU03', 'F302', 'GE10', 'MS04']) {
  for (const [label, pCorrect, hint] of [['random clicking', 0.25, 0], ['always with the top hint', 1, 4], ['half right', 0.5, 0]]) {
    const L = E.newLearner(), st = L.skills[id], r = E.makeRng(77);
    st.status = 'learning'; st.learned = true;
    for (let k = 0; k < 300; k++) {
      const it = E.generate(id, r);
      E.recordAttempt(L.skills, id, it, { correct: r.next() < pCorrect, misconception: null }, hint, 1e12 + k * 60000);
    }
    ok(st.status !== 'mastered', id + ': lantern lit by ' + label);
  }
}
console.log('QA content checks: ' + checks + ' over ' + E.SKILL_ORDER.length + ' skills x ' + N + ' questions; defects: ' + defects.length);
defects.slice(0, 40).forEach((d) => console.log('  DEFECT ' + d));
assert.strictEqual(defects.length, 0, defects.length + ' content defects');
console.log('All QA content checks passed');
