/* Tenbright Maker Island (owner, Dec 1, 2026). The island checks what the child builds, so the checks must be exact:
 * for every challenge, thousands of correct builds at random places and orientations pass, and near misses (one tile
 * short, a gap, a wrong count, a broken pattern, a missing fence side, a flower with no mirror partner) do not. Every
 * follow-up question is computed from the build and proved by its own "here is how". Saving round-trips; stacking,
 * removing and the material and badge rules hold. Run: node test/island.test.js */
const E = require('../src/engine.js');
let fails = 0, checked = 0;
const fail = (m) => { fails++; if (fails < 40) console.log('FAIL', m); };
const W = E.ISLAND_W, H = E.ISLAND_H;
const put = (g, r, c, m, h) => { g[r][c] = { m, h: h || 1 }; };
const rect = (g, r0, c0, rows, cols, m) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) put(g, r0 + r, c0 + c, m); };
function evalHow(how) {
  const [lhs, rhs] = how.split('=').map((x) => x.trim());
  return { val: Function('"use strict"; return (' + lhs.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-') + ')')(), rhs: Number(rhs) };
}
function follow(q, res) {
  const f = E.islandFollow(q, res.found);
  const h = evalHow(f.how);
  if (h.val !== h.rhs || String(h.rhs) !== f.answer || !/^\d+$/.test(f.answer)) fail(q.id + ': follow-up not proved: ' + f.how + ' => ' + f.answer);
  if (!E.SKILLS[f.skill]) fail(q.id + ': follow-up skill unknown');
  return f;
}
const pass = (q, g, why) => { checked++; const r = E.islandCheck(q, g); if (!r.ok) fail(q.id + ' should pass (' + why + '): ' + r.clue + ' ' + JSON.stringify(q.p)); else follow(q, r); return r; };
const miss = (q, g, why) => { checked++; const r = E.islandCheck(q, g); if (r.ok) fail(q.id + ' should not pass (' + why + ') ' + JSON.stringify(q.p)); else if (!r.clue || /wrong|bad|fail/i.test(r.clue)) fail(q.id + ': a miss needs a kind clue: ' + r.clue); };

for (let seed = 0; seed < 800; seed++) {
  const R = E.makeRng(seed * 7 + 3), rnd = (a, b) => R.int(a, b);
  // tower
  { const q = E.islandQuest('tower', R), g = E.islandNew(), r = rnd(0, 9), c = rnd(0, 9), m = R.pick(['wood', 'stone']);
    put(g, r, c, m, q.p.n); pass(q, g, 'exact height'); put(g, r, c, m, q.p.n - 1); miss(q, g, 'one short'); put(g, r, c, m, Math.min(5, q.p.n + 1)); if (q.p.n < 5) miss(q, g, 'one too tall'); }
  // row
  { const q = E.islandQuest('row', R), g = E.islandNew(), n = q.p.a + q.p.b, vert = R.next() < 0.5, r0 = rnd(0, vert ? H - n : H - 1), c0 = rnd(0, vert ? W - 1 : W - n);
    const kinds = Array(q.p.a).fill('wood').concat(Array(q.p.b).fill('stone')).sort(() => R.next() - 0.5);
    kinds.forEach((m, i) => put(g, r0 + (vert ? i : 0), c0 + (vert ? 0 : i), m)); pass(q, g, 'straight wall');
    const g2 = E.islandNew(); kinds.slice(1).forEach((m, i) => put(g2, r0 + (vert ? i : 0), c0 + (vert ? 0 : i), m)); miss(q, g2, 'one block short'); }
  // field
  { const q = E.islandQuest('field', R), g = E.islandNew(), flip = R.next() < 0.5, rows = flip ? q.p.cols : q.p.rows, cols = flip ? q.p.rows : q.p.cols, r0 = rnd(0, H - rows), c0 = rnd(0, W - cols);
    rect(g, r0, c0, rows, cols, 'crop'); pass(q, g, 'field' + (flip ? ' turned' : ''));
    put(g, r0 + rnd(0, rows - 1), c0 + rnd(0, cols - 1), null, 0); g.forEach((row) => row.forEach((t) => { if (!t.m) t.h = 0; })); miss(q, g, 'a gap');
    const g3 = E.islandNew(); rect(g3, 0, 0, q.p.rows, q.p.cols - 1, 'crop'); miss(q, g3, 'one plant short in each row'); }
  // floor: every rectangle shape that fits, and the area question is right for each
  { const q = E.islandQuest('floor', R);
    E.rectWays(q.p.n).forEach(([a, b]) => { [[a, b], [b, a]].forEach(([rows, cols]) => { if (rows > H || cols > W) return; const g = E.islandNew(); rect(g, rnd(0, H - rows), rnd(0, W - cols), rows, cols, 'stone'); const res = pass(q, g, rows + 'x' + cols); if (res.ok && (res.found.a !== Math.min(a, b) || res.found.b !== Math.max(a, b))) fail('floor: shape found wrong'); }); });
    const g2 = E.islandNew(); const [a, b] = E.rectWays(q.p.n)[0]; rect(g2, 0, 0, a, b, 'stone'); put(g2, 0, 0, null, 0); miss(q, g2, 'one tile short');
    if (E.rectWays(q.p.n).length < 2) fail('floor: every size needs at least 2 rectangles, so a child can find another way'); }
  // pen: garden with every side fenced (corners optional)
  { const q = E.islandQuest('pen', R), g = E.islandNew(), flip = R.next() < 0.5, rows = flip ? q.p.b : q.p.a, cols = flip ? q.p.a : q.p.b, r0 = rnd(1, H - rows - 1), c0 = rnd(1, W - cols - 1);
    rect(g, r0, c0, rows, cols, 'grass'); for (let c = c0; c < c0 + cols; c++) { put(g, r0 - 1, c, 'fence'); put(g, r0 + rows, c, 'fence'); } for (let r = r0; r < r0 + rows; r++) { put(g, r, c0 - 1, 'fence'); put(g, r, c0 + cols, 'fence'); }
    const res = pass(q, g, 'fenced'); if (res.ok && res.found.fence !== 2 * (q.p.a + q.p.b)) fail('pen: fence tiles must equal the perimeter');
    if (R.next() < 0.5) { put(g, r0 - 1, c0 - 1, 'fence'); pass(q, g, 'with a corner post'); }
    put(g, r0 - 1, c0, null, 0); miss(q, g, 'one side open'); }
  // mirror
  { const q = E.islandQuest('mirror', R), g = E.islandNew(), k = rnd(2, 6);
    for (let i = 0; i < k; i++) { const r = rnd(0, H - 1), c = rnd(0, W / 2 - 1); put(g, r, c, 'flower'); put(g, r, W - 1 - c, 'flower'); }
    const n = g.flat().filter((t) => t.m === 'flower').length;
    if (n >= 4) { const res = pass(q, g, 'mirrored'); if (res.ok && res.found.pairs * 2 !== n) fail('mirror: pairs'); }
    const free = []; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (!g[r][c].m && !g[r][W - 1 - c].m) free.push([r, c]);
    if (free.length) { const [r, c] = R.pick(free); put(g, r, c, 'flower'); miss(q, g, 'a flower with no partner'); } }
  // pattern
  { const q = E.islandQuest('pattern', R), g = E.islandNew(), r0 = rnd(0, H - 1), c0 = rnd(0, W - q.p.len), first = R.pick(['wood', 'stone']);
    for (let i = 0; i < q.p.len; i++) put(g, r0, c0 + i, (i % 2 === 0) === (first === 'wood') ? 'wood' : 'stone');
    pass(q, g, 'alternating');
    const k = rnd(1, q.p.len - 1); put(g, r0, c0 + k, g[r0][c0 + k - 1].m); miss(q, g, 'two the same next to each other'); }
}
// an empty island passes nothing
E.QUEST_ORDER.forEach((id) => { const q = E.islandQuest(id, E.makeRng(1)); miss(q, E.islandNew(), 'empty island'); if (!q.goal || /;|friend/.test(q.goal)) fail(id + ': goal wording'); if (!E.SKILLS[E.ISLAND_QUESTS[id].open]) fail(id + ': opening skill unknown'); });
// saving round-trips; junk loads as an empty island
{ const R = E.makeRng(9), g = E.islandNew(); for (let i = 0; i < 60; i++) E.islandPlace(g, R.int(0, 9), R.int(0, 9), R.pick(E.ISLAND_MATS).id);
  const s = E.islandEncode(g); if (s.length !== 200 || E.islandEncode(E.islandDecode(s)) !== s) fail('encode and decode must round-trip');
  if (E.islandEncode(E.islandDecode('<script>')) !== E.islandEncode(E.islandNew())) fail('junk must load as an empty island'); }
// stacking: wood and stone stack to 5; grass does not; the eraser takes one block at a time
{ const g = E.islandNew(); for (let i = 0; i < 8; i++) E.islandPlace(g, 0, 0, 'wood'); if (g[0][0].h !== 5) fail('stack stops at 5');
  E.islandPlace(g, 0, 1, 'grass'); E.islandPlace(g, 0, 1, 'grass'); if (g[0][1].h !== 1) fail('grass does not stack');
  E.islandPlace(g, 0, 0, 'stone'); if (g[0][0].m !== 'stone' || g[0][0].h !== 1) fail('a new material replaces the tile');
  E.islandPlace(g, 0, 0, 'stone'); E.islandRemove(g, 0, 0); if (g[0][0].h !== 1) fail('the eraser takes one block'); E.islandRemove(g, 0, 0); if (g[0][0].m !== null) fail('the eraser clears the tile'); }
// materials open with skills, never with coins; badges come only from what is kept
{ const skills = {}; E.SKILL_ORDER.forEach((id) => { skills[id] = { status: 'locked' }; });
  const open = E.ISLAND_MATS.filter((M) => E.matOpen(skills, M)).map((M) => M.id);
  if (open.includes('crop') || open.includes('fence') || open.includes('glass') || open.includes('lantern')) fail('locked skills must keep their materials closed');
  skills.MU02.status = 'learning'; skills.PV03.status = 'mastered'; if (!E.matOpen(skills, E.ISLAND_MATS.find((M) => M.id === 'crop')) || !E.matOpen(skills, E.ISLAND_MATS.find((M) => M.id === 'lantern'))) fail('materials open with their skills');
  const I = { done: {}, ways: {} }, ch = { projects: {} }, got = () => E.MAKER_BADGES.filter((b) => b.test(I, ch)).map((b) => b.id);
  if (got().length) fail('no badges at the start');
  I.done.tower = 1; if (got().join() !== 'explorer') fail('Young Explorer after 1 challenge');
  I.ways['12'] = ['2x6', '3x4']; if (!got().includes('innovator')) fail('Young Innovator after 2 rectangles');
  ch.projects.company = [{}]; if (!got().includes('entrepreneur')) fail('Young Entrepreneur after the Lemonade Company');
  E.QUEST_ORDER.forEach((q) => { I.done[q] = 1; }); if (got().length !== 5) fail('all 5 badges after every challenge'); }
console.log(fails ? fails + ' failures' : 'All Maker Island checks passed', '(' + checked + ' builds checked)');
process.exit(fails ? 1 : 0);
