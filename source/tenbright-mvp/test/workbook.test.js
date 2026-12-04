// Off-screen workbook (Dec 4, 2026): every worksheet the engine can plan, for all 149 skills at all three levels.
// 1  Every printed question has an answer the engine itself marks right (E.check), and no question repeats on a sheet.
// 2  Each level has its shape: foundation (worked example, 3 with a hint, 4 on your own, no reasoning section),
//    practice (8 on your own, at most one reasoning question), challenge (4 on your own, error analysis or a missing step
//    where the skill has them, and "two ways" plus "many names" on the Math Tricks skills).
// 3  Reasoning questions are right: Pip's mistake is a real wrong answer with the right answer in the key; a missing step's
//    blank is a true result; every "two ways" example ends at the answer; every "many names" example makes the number.
// 4  The same seed makes the same sheet (so a printed sheet code reproduces it), and the grade is the skill's grade.
// 5  The suggested level follows what the child has shown: lit or understood → challenge, partly → practice, else foundation.
// Run: node test/workbook.test.js
const E = require('../src/engine.js');
let fails = 0; const fail = (m) => { if (fails++ < 30) console.error('FAIL ' + m); };
const SEEDS = Number(process.env.WB_SEEDS || 12);
let sheets = 0, questions = 0;
const sizes = { foundation: { guided: 3, own: 4 }, practice: { guided: 0, own: 8 }, challenge: { guided: 0, own: 4 } };
for (const sk of E.SKILL_ORDER) {
  for (const lv of E.WB_LEVELS) {
    for (let s = 1; s <= SEEDS; s++) {
      const seed = (s * 2654435761) >>> 0, p = E.worksheetPlan(sk, lv, seed);
      if (!p) { fail(sk + ' ' + lv + ': no sheet'); continue; }
      sheets++;
      if (p.grade !== E.gradeOf(sk) || p.grade < 1 || p.grade > 5) fail(sk + ': grade ' + p.grade);
      if (p.guided.length !== sizes[lv].guided) fail(sk + ' ' + lv + ': ' + p.guided.length + ' hint questions');
      if (p.own.length < Math.min(sizes[lv].own, 3)) fail(sk + ' ' + lv + ': only ' + p.own.length + ' on your own');
      const all = [p.example, p.draw].concat(p.guided, p.own, p.real), keys = new Set();
      for (const it of all) {
        questions++;
        if (!it || !it.prompt) { fail(sk + ' ' + lv + ': empty question'); continue; }
        if (it.format === 'build') fail(sk + ': a bead question on paper');
        if (!E.check(it, String(it.answer)).correct) fail(sk + ' ' + lv + ': key answer marked wrong: ' + it.prompt + ' = ' + it.answer);
      }
      [].concat(p.guided, p.own, p.real).forEach((it) => { const k = it.prompt + '|' + it.answer; if (keys.has(k)) fail(sk + ': repeated question ' + it.prompt); keys.add(k); });
      if (lv === 'foundation' && p.think.length) fail(sk + ': foundation has reasoning questions');
      if (lv === 'practice' && p.think.length > 1) fail(sk + ': practice has ' + p.think.length + ' reasoning questions');
      for (const x of p.think) {
        if (x.kind === 'mistake') {
          if (E.check(x.it.base, String(x.it.wrong)).correct) fail(sk + ': Pip\'s "mistake" is right');
          if (String(x.it.answer) !== String(x.it.base.answer)) fail(sk + ': mistake key answer');
          if (!E.PIP_DID[x.it.mis]) fail(sk + ': mistake without a reason');
        } else if (x.kind === 'stepfill') {
          const st = x.it.steps[x.it.blank.step], shown = st.slice(x.it.blank.at, x.it.blank.at + x.it.blank.len).replace(/,/g, '');
          if (shown !== String(x.it.answer)) fail(sk + ': missing step blank ' + shown + ' vs ' + x.it.answer);
        } else if (x.kind === 'twoways') {
          if (!E.WAYS_PILOT.includes(sk)) fail(sk + ': two ways outside the pilot');
          if (x.ways.length < 2) fail(sk + ': two ways with one way');
          x.ways.forEach((w) => { if (!w.steps.every(E.sentenceTrue) || !w.steps[w.steps.length - 1].endsWith('= ' + x.it.answer)) fail(sk + ': way ' + w.id + ' wrong'); });
        } else if (x.kind === 'names') {
          const ev = (e) => { const m = /^(\d+) ([+−×]) (\d+)$/.exec(e); return m[2] === '+' ? +m[1] + +m[3] : m[2] === '−' ? +m[1] - +m[3] : +m[1] * +m[3]; };
          if (!x.it.truths.every((e) => ev(e) === x.it.n)) fail(sk + ': many names example wrong');
        } else fail(sk + ': unknown reasoning kind ' + x.kind);
      }
      if (lv === 'challenge' && E.WAYS_PILOT.includes(sk) && !p.think.some((x) => x.kind === 'twoways')) fail(sk + ': challenge without two ways');
      if (s === 1 && JSON.stringify(E.worksheetPlan(sk, lv, seed)) !== JSON.stringify(p)) fail(sk + ' ' + lv + ': same seed, different sheet');
    }
  }
}
// challenge sheets offer reasoning wherever the skill can: count how many have it
const withThink = E.SKILL_ORDER.filter((sk) => E.worksheetPlan(sk, 'challenge', 7).think.length).length;
if (withThink < 100) fail('only ' + withThink + ' skills have a reasoning question on the challenge sheet');
// 5. suggested level
const st = (status, attempts, why) => ({ status, attempts: attempts || [], why });
const A = (n, ok, hint) => Array.from({ length: n }, () => ({ correct: ok, hint: hint || 0, kind: 'plain', format: 'number' }));
if (E.workbookLevel(st('mastered')) !== 'challenge') fail('lit skill not challenge');
if (E.workbookLevel(st('placed')) !== 'challenge') fail('placed skill not challenge');
if (E.workbookLevel(st('learning', A(6, true))) !== 'challenge') fail('understood skill not challenge');
if (E.workbookLevel(st('locked')) !== 'foundation') fail('locked skill not foundation');
if (E.workbookLevel(st('learning', A(4, false))) !== 'foundation') fail('a skill with misses not foundation');
if (E.workbookLevel(undefined) !== 'foundation') fail('no state not foundation');
const partly = st('learning', A(3, true).concat(A(3, false)));
if (!['practice', 'foundation'].includes(E.workbookLevel(partly))) fail('half right gives ' + E.workbookLevel(partly));
if (E.understanding(partly) === 'partly' && E.workbookLevel(partly) !== 'practice') fail('partly not practice');
console.log('workbook: ' + sheets + ' sheets, ' + questions + ' questions checked; ' + withThink + ' of ' + E.SKILL_ORDER.length + ' skills have reasoning on the challenge sheet');
if (fails) { console.error(fails + ' failures'); process.exit(1); }
console.log('All workbook checks passed');
