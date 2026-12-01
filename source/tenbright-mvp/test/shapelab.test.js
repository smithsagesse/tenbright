// Shape Lab (Dec 1, 2026): every round's answer must follow from the shape catalog, and every round must be fair.
const assert = require('assert');
const E = require('../src/engine.js');
const SH = require('../src/shapes.js');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };
const area = (P) => Math.abs(P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
const angles = (P) => P.map((b, i) => { const a = P[(i - 1 + P.length) % P.length], c = P[(i + 1) % P.length]; const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; return Math.round(Math.acos((v1[0] * v2[0] + v1[1] * v2[1]) / Math.hypot(...v1) / Math.hypot(...v2)) * 180 / Math.PI); });

// activities and what opens them
E.SHAPE_ACT_ORDER.forEach((a) => ok(E.SKILLS[E.SHAPE_ACTS[a].needs], a + ' needs a real skill'));
ok(E.SHAPE_ACT_ORDER.length === 7, 'seven activities');
const learner = E.newLearner();
ok(E.SHAPE_ACT_ORDER.every((a) => E.slOpen(learner.skills, a) === (learner.skills[E.SHAPE_ACTS[a].needs].status !== 'locked')), 'open follows the needed skill');

for (let seed = 1; seed <= 400; seed++) {
  const r = E.makeRng(seed);
  // Shape Detective: the answer is exactly the cards that pass the clue's test on the catalog
  E.slRounds('detective', r).forEach((d) => {
    const C = E.SL_CLUES[d.clue];
    ok(d.board.length === 6, 'six cards');
    const want = d.board.map((c, i) => (C.test(SH.SHAPES_2D[c.id], c.id) ? i : -1)).filter((i) => i >= 0);
    ok(JSON.stringify(want) === JSON.stringify(d.answer), 'detective answer from the catalog: ' + d.prompt);
    ok(d.answer.length >= 2 && d.answer.length <= 3, 'two or three to find');
    ok(d.board.every((c) => SH.svg2d(c.id, { color: c.color, rot: c.rot }).startsWith('<svg')), 'every card draws');
    // the picture agrees: a square corner in the clue means a measured right angle in the drawing
    if (/square corner/.test(d.prompt)) d.board.forEach((c, i) => { const m = SH.measure(c.id, { rot: c.rot }); if (m) ok((m.right > 0) === d.answer.includes(i), 'square corner measured on ' + c.id); });
  });
  // Shape Sorting: each item's bin comes from the catalog and every bin is used
  E.slRounds('sort', r).forEach((s) => {
    const S = E.SL_SORTS[s.kind];
    ok(s.items.length === 6 && new Set(s.items.map((x) => x.bin)).size === s.bins.length, 'every bin used');
    s.items.forEach((x) => ok(x.bin === S.bin(x.id), 'bin from the catalog'));
    if (s.kind === 'roll') s.items.forEach((x) => ok((x.bin === 0) === !!SH.SHAPES_3D[x.id].curved, x.id + ': rolls means curved'));
    if (s.kind === 'sides') s.items.forEach((x) => { const m = SH.measure(x.id); ok(!m || (x.bin === (m.sides.length === 3 ? 0 : m.sides.length === 4 ? 1 : 2)), 'sides measured on ' + x.id); });
  });
  // Shape Match: four different names, each shape has its own name on the board
  E.slRounds('match', r).forEach((m) => {
    ok(new Set(m.names).size === 4 && m.shapes.length === 4, 'four names');
    m.shapes.forEach((x) => ok(m.names.includes(x.name) && SH.SHAPES_2D[x.id].name === x.name, 'name on the board'));
  });
  // Missing Shape: the answer continues the repeating unit; exactly one choice is right
  [1, 2].forEach((lv) => E.slRounds('missing', r, lv).forEach((m) => {
    const L = m.unitLen, full = m.seq.slice();
    const src = m.seq.findIndex((x, i) => x && i % L === m.gap % L);
    ok(src >= 0, 'the gap has a twin in the pattern');
    const want = m.seq[src], right = m.choices.filter((c) => c.id === want.id && c.color === want.color);
    ok(right.length === 1 && m.choices[m.answer] === right[0], 'one right choice');
    full[m.gap] = want;
    full.forEach((x, i) => ok(x.id === full[i % L].id && x.color === full[i % L].color, 'pattern repeats every ' + L));
    ok(new Set(m.choices.map((c) => c.id + c.color)).size === m.choices.length, 'choices differ');
    if (lv === 1) ok(['AB', 'AAB'].includes(m.kind), 'level 1 uses AB or AAB');
  }));
  // Real-World Geometry: the answer is the object's shape in the catalog
  E.slRounds('real', r).forEach((q) => {
    const O = SH.OBJECTS[q.obj], cat = O.d === 3 ? SH.SHAPES_3D : SH.SHAPES_2D;
    ok(q.answer === cat[O.shape].name && q.choices.includes(q.answer) && new Set(q.choices).size === 3, 'real-world answer: ' + q.prompt);
  });
  // Shape Builder: every piece that fits fills the outline exactly; every misfit cannot
  E.slRounds('builder', r).forEach((b) => {
    ok(b.fits.every((c) => SH.COMPOSE[c].whole === b.whole), 'fits make the target');
    ok(b.fits.every((c) => b.palette.includes(c)), 'every way to fill it is on the palette');
    b.palette.filter((c) => !b.fits.includes(c)).forEach((c) => ok(E.SL_MISFIT[b.whole].includes(c), 'misfit from the list'));
  });
}
// misfits really do not fit: the piece's area does not divide the whole, or its corners cannot make the whole's corners
Object.entries(E.SL_MISFIT).forEach(([whole, mis]) => {
  const comp = E.SL_BUILD[whole][0], C = SH.COMPOSE[comp], wholeArea = C.pieces().reduce((a, [, P]) => a + area(P), 0);
  const wholeAngles = new Set(angles(C.outline ? C.outline() : (() => { const pts = []; C.pieces().forEach(([, P]) => P.forEach((p) => pts.push(p))); return pts; })()));
  mis.forEach((m) => {
    const P = SH.COMPOSE[m].pieces()[0][1], a = area(P), q = wholeArea / a, ang = angles(P);
    const sums = new Set(); ang.forEach((x) => { sums.add(x); ang.forEach((y) => { sums.add(x + y); ang.forEach((z) => sums.add(x + y + z)); }); });
    const cornerOk = whole === 'rectangle' || whole === 'square' ? sums.has(90) : whole === 'hexagon' ? sums.has(120) : sums.has(60) && sums.has(120);
    ok(Math.abs(q - Math.round(q)) > 0.01 || !cornerOk, m + ' cannot fill the ' + whole + ' (area ratio ' + q.toFixed(2) + ')');
    ok(!E.SL_BUILD[whole].some((f) => E.samePiece(f, m)), m + ' is not the same piece as one that fits the ' + whole);
  });
  E.SL_BUILD[whole].forEach((f) => { const pieces = SH.COMPOSE[f].pieces(); ok(Math.abs(pieces.reduce((s, [, P]) => s + area(P), 0) - wholeArea) < 1, f + ' covers the ' + whole); });
});
// Shape Explorer: facts from the catalog, Euler's formula for the polyhedra
E.SL_SOLIDS.forEach((id) => {
  const f = E.slSolidFacts(id), D = SH.SHAPES_3D[id];
  if (D.curved) ok(f.rolls && /curved surface/.test(f.say), id + ' rolls');
  else { ok(f.faces - f.edges + f.vertices === 2, id + ' Euler'); ok(f.say === 'It has ' + D.faces + ' faces, ' + D.edges + ' edges and ' + D.vertices + ' corners.', id + ' says its counts'); }
  [0, 60, 150, 240].forEach((yaw) => [-30, 0, 30].forEach((pitch) => ok(SH.svg3d(id, { yaw, pitch, highlight: 'edges' }).indexOf('NaN') < 0, id + ' draws at ' + yaw + ',' + pitch)));
});
console.log('Shape Lab checks passed (' + n + ' checks)');
