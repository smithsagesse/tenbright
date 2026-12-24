// Counting on starts at the bigger number (found by the owner's cheat-sheet check, Dec 24, 2026: "8 + 11: start at 8 and count
// on 11" stood under the hack "Start with the bigger number"). Every engine step, plain-words line and way is read.
// Run: node test/count_on.test.js
const E = require('../src/engine.js'), X = require('../src/explain.js');
let n = 0, seen = 0; const bad = [];
const RE = [/[Ss]tart (?:at|with) (\d+)(?:\.| and|,)(?: Then)? ?[Cc]ount on (\d+)/g, /Put (\d+) in your head\.(?: Then)? [Cc]ount on (\d+)/g];
function read(tag, t, it) {
  n++;
  for (const re of RE) for (const m of t.matchAll(re)) { seen++; if (+m[1] < +m[2]) bad.push(tag + ': ' + m[0]); if (it.op === '+' && +m[1] + +m[2] !== Number(it.answer)) bad.push(tag + ' does not reach the answer: ' + m[0]); }
}
const say = X.explain || X.plain || X.lesson || Object.values(X).find((f) => typeof f === 'function');
for (const id of E.SKILL_ORDER) {
  const r = E.makeRng(1224);
  for (let i = 0; i < 1500; i++) {
    const it = E.generate(id, r); read(id + ' steps', (it.steps || []).join(' '), it);
    const p = say(it); if (p && p.say) {
      const t = [].concat(p.meaning || [], p.say).join(' '); read(id + ' lesson', t, it);
      // the first line never names one number to start at and the next line another
      const s = [...t.matchAll(/start (?:at|with) (\d+)\./gi)].map((m) => m[1]); if (/ount on/.test(t) && it.op === '+' && new Set(s).size > 1) bad.push(id + ' two starts: ' + t);
    }
  }
}
console.log((bad.length ? 'FAIL' : 'ok  ') + ' counting on starts at the bigger number: ' + n + ' texts, ' + seen + ' starts, ' + bad.length + ' wrong ' + JSON.stringify(bad.slice(0, 4)));
const enough = seen > 4000; console.log((enough ? 'ok  ' : 'FAIL') + ' the check really read counting-on steps and lessons');
if (bad.length || !enough) process.exit(1);
