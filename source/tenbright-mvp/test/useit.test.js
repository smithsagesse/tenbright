/* "Where will I use this?" (Real-World Math plan, step 1, Nov 28, 2026).
 * Every Grade 1-5 skill has a real-life line and a question set in real life. The question is always the engine's own
 * math: its answer is the engine's answer for the same numbers, and a real-life sentence added before a question only
 * repeats numbers from that question (or the fixed facts 10 and 100). Lines are short, plain and make no outcome claims.
 * Run: node test/useit.test.js */
const E = require('../src/engine.js');
let fails = 0, checked = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
const nums = (s) => (String(s).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/,/g, ''));
const BANNED = /\b(friend|smart|genius|brain|rich|wealthy|succeed|success|guarantee|promise|always win|borrow|carry)\b|;/i;

for (const id of E.SKILL_ORDER) {
  const line = E.USE_REAL[id];
  if (!line) { fail(id + ': no real-life line'); continue; }
  if (line.split(/\s+/).length > 16) fail(id + ': line longer than 16 words: ' + line);
  if (BANNED.test(line)) fail(id + ': line breaks a wording rule: ' + line);
  if (/\bhundred\b/i.test(line)) fail(id + ': say "100", not "hundred": ' + line);
  if (!/[.!?]$/.test(line)) fail(id + ': line must end with a full stop: ' + line);
  for (let k = 0; k < 400; k++) {
    const r = E.makeRng(k * 7919 + id.length * 31 + id.charCodeAt(1));
    const it = E.useIt(id, r);
    checked++;
    if (!it) { fail(id + ': no question'); break; }
    if (!it.useit) fail(id + ': not marked as a use-it question');
    if (it.skill !== id) fail(id + ': question for the wrong skill ' + it.skill);
    if (it.format === 'build') fail(id + ': a build question cannot be set in real life');
    if (it.answer === undefined || it.answer === null || it.answer === '') fail(id + ': no answer');
    if (it.format === 'choice' && !it.choices.includes(it.answer)) fail(id + ': answer not among the choices');
    if (it.setting) {
      if (it.prompt !== it.setting + ' ' + it.from) fail(id + ': the setting must come before the engine question unchanged');
      if (BANNED.test(it.setting)) fail(id + ': setting breaks a wording rule: ' + it.setting);
      const shown = [it.a, it.b].concat(it.list || [], it.frac || []).filter((x) => x !== undefined && x !== null).map(String).join(' '); // numbers drawn on screen beside the question
      const own = new Set(nums(it.from).concat(['10', '100'], nums(shown)));
      for (const n of nums(it.setting)) if (!own.has(n)) { fail(id + ': setting adds a number that is not in the question: ' + it.setting + ' | ' + it.from); break; }
      // the engine checks the answer the same way as for the plain question
      if (!E.check(it, it.answer).correct) fail(id + ': the engine does not accept its own answer');
    }
    if (it.kind === 'transfer' && !E.check(it, it.answer).correct) fail(id + ': story answer not accepted');
  }
}
// the real-life setting must cover the abstract skills: no Grade 1-5 skill is left with a bare question and no context
const bare = E.SKILL_ORDER.filter((id) => { const it = E.useIt(id, E.makeRng(3)); return !it.setting && it.kind !== 'transfer' && !it.story && !/^(WP|MY|FN|TM04|MS0[123]|F411|F512|C114|GE02|FR0[34]|PT01)/.test(id); });
if (bare.length) fail('skills with no real-life setting: ' + bare.join(', '));
console.log(fails ? fails + ' failures' : 'All use-it checks passed', '(' + E.SKILL_ORDER.length + ' skills, ' + checked + ' questions)');
process.exit(fails ? 1 : 0);
