// QA: reading level and cognitive load of child text (TENBRIGHT_QUALITY_STANDARDS.md, sections 5 and 7).
// Syllable-based formulas mislabel math words ("centimeters", "rectangle") as hard, so the limits here are sentence and
// question length by grade, plus a list of formal words children should not meet. Measured Dec 2, 2026: every question was
// already within these limits (Grade 1 at most 12 words per sentence and 23 per question).
const assert = require('assert');
const E = require('../src/engine.js');
const C = require('../src/content.js');
const LIM = { 1: [14, 25], 2: [16, 28], 3: [18, 32], 4: [20, 36], 5: [20, 40] }; // [words per sentence, words per question]
const FORMAL = /\b(calculate|determine|therefore|thus|hence|approximately|respectively|subsequently|utilize|obtain|evaluate|compute|commence|sufficient|indicate|equivalent to the|aforementioned)\b/i;
const sentences = (t) => t.split(/(?<=[.?!])\s+/).filter(Boolean);
const wc = (t) => t.split(/\s+/).filter(Boolean).length;
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c && bad.length < 50) bad.push(m); };
for (const id of E.SKILL_ORDER) {
  const g = E.gradeOf(id), [ms, mq] = LIM[g], r = E.makeRng(31);
  for (let i = 0; i < 400; i++) {
    const it = E.generate(id, r);
    ok(wc(it.prompt) <= mq, id + ' question has ' + wc(it.prompt) + ' words (limit ' + mq + '): ' + it.prompt);
    sentences(it.prompt).forEach((s) => ok(wc(s) <= ms, id + ' sentence of ' + wc(s) + ' words (limit ' + ms + '): ' + s));
    ok(!FORMAL.test(it.prompt + ' ' + (it.steps || []).join(' ')), id + ' formal word: ' + it.prompt);
  }
  // lesson teach lines and the real-life line
  const c = C[id] || {}, lines = [].concat(Array.isArray(c) ? [c[0], ...(c[1] || []), c[2], c[3], c[4]] : [c.hook, ...(c.teach || []), c.nudge, c.strategy, c.home], E.USE_REAL[id] ? [E.USE_REAL[id]] : []).filter(Boolean);
  ok(lines.length >= 4, id + ' has lesson lines');
  lines.forEach((l) => { if (typeof l !== 'string') return; ok(!FORMAL.test(l), id + ' formal word in lesson: ' + l); sentences(l).forEach((s) => ok(wc(s) <= 20, id + ' lesson sentence of ' + wc(s) + ' words: ' + s)); });
}
console.log('QA reading checks: ' + checks + '; problems: ' + bad.length);
bad.slice(0, 40).forEach((b) => console.log('  ' + b));
assert.strictEqual(bad.length, 0);
console.log('All QA reading checks passed');
