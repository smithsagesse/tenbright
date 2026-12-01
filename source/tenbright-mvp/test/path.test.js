/* Pip's Path (Real-World plan step 5, Dec 1, 2026): every puzzle has a solution inside its block limit, the runner moves
 * exactly as the blocks say (never through a rock or off the grid), near misses get a kind clue, and the question about
 * the child's own path is proved by its own number sentence. Run: node test/path.test.js */
const E = require('../src/engine.js');
let fails = 0, n = 0;
const fail = (m) => { fails++; if (fails < 30) console.log('FAIL', m); };
for (let seed = 0; seed < 4000; seed++) for (const kind of E.PATH_KINDS) {
  const R = E.makeRng(seed * 31 + kind.length), pz = E.pathPuzzle(kind, R); n++;
  const [gx, gy] = pz.goal;
  if (gx < 1 || gy < 1 || gx >= E.PATH_SIZE || gy >= E.PATH_SIZE) fail(kind + ': goal off the grid');
  if (pz.rocks.some(([x, y]) => (x === 0 && y === 0) || (x === gx && y === gy))) fail(kind + ': a rock on the start or the lantern');
  if (pz.sol.prog.some(([, k]) => k < 1 || k > E.PATH_MAX_N)) fail(kind + ': a block moves too far');
  const c = E.pathCheck(pz, pz.sol.prog, pz.sol.rep);
  if (!c.ok) { fail(kind + ': its own solution fails: ' + c.clue); continue; }
  const how = c.ask.how.match(/^([\d +×]+) = (\d+)$/);
  if (how) { const v = Function('return ' + how[1].replace(/×/g, '*'))(); if (v !== Number(how[2]) || how[2] !== c.ask.answer) fail(kind + ': follow-up not proved ' + c.ask.how); }
  else if (!/^Pip took (\d+) steps\.$/.test(c.ask.how) || c.ask.how.match(/\d+/)[0] !== c.ask.answer) fail(kind + ': follow-up how ' + c.ask.how);
  if (!E.SKILLS[c.ask.skill]) fail('unknown follow-up skill');
  // the path the runner reports is one square at a time and ends on the lantern
  c.res.path.forEach((p, i) => { if (i && Math.abs(p[0] - c.res.path[i - 1][0]) + Math.abs(p[1] - c.res.path[i - 1][1]) !== 1) fail(kind + ': a jump in the path'); });
  // the straight route, when there are rocks, is blocked; when the puzzle wants a repeat, no plain program fits
  if (kind === 'rocks') { const straight = E.pathCheck(pz, [['R', Math.min(3, gx)]], 1); if (straight.ok) fail('rocks: no rock in the way'); }
  if (kind === 'repeat') { const flat = []; [['R', gx], ['U', gy]].forEach(([d, k]) => { while (k > 0) { flat.push([d, Math.min(3, k)]); k -= 3; } }); if (flat.length <= pz.maxBlocks) fail('repeat: solvable without a repeat'); }
  // near misses
  if (E.pathCheck(pz, [], 1).ok) fail('empty program passes');
  const short = E.pathCheck(pz, [['R', 1]], 1); if (short.ok || !/stopped at|rock|edge/.test(short.clue)) fail(kind + ': short path clue ' + short.clue);
  const off = E.pathCheck(pz, [['L', 1]], 1); if (off.ok || !/edge/.test(off.clue)) fail(kind + ': off the grid clue');
  [short, off].forEach((x) => { if (/wrong|bad|fail/i.test(x.clue)) fail('unkind clue'); });
}
const pz = { goal: [2, 1], rocks: [[1, 0]], maxBlocks: 3 };
const hit = E.pathCheck(pz, [['R', 2]], 1); if (hit.ok || !/rock/.test(hit.clue) || hit.res.end.join() !== '0,0') fail('Pip stops before a rock');
console.log(fails ? fails + ' failures' : "All Pip's Path checks passed", '(' + n + ' puzzles)');
process.exit(fails ? 1 : 0);
