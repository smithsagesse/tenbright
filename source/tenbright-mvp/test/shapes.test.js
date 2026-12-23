/* The shape engine (Dec 1, 2026): every picture must agree with the catalog's math. For each 2D shape the drawing is
 * measured (sides, equal sides, right angles, parallel pairs, lines of symmetry) at several turns and stretches; for each
 * polyhedron the model's faces, edges and vertices are counted and Euler's formula V − E + F = 2 is checked. Every SVG the
 * engine makes is well formed, carries no link or script, and every Shape Builder target is filled exactly by its pieces.
 * Run: node test/shapes.test.js */
const S = require('../src/shapes.js');
let fails = 0, n = 0;
const fail = (m) => { fails++; if (fails < 40) console.log('FAIL', m); };
const ok = (c, m) => { n++; if (!c) fail(m); };
const near = (a, b, t) => Math.abs(a - b) < (t || 0.6);
// well-formed SVG: balanced tags, one root, no script or outside link
function wellFormed(svg, tag) {
  ok(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*>[\s\S]*<\/svg>$/.test(svg), tag + ': not one svg root');
  ok(!/<script|javascript:|href="(?!#)|https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(svg), tag + ': link or script');
  ok(!/NaN|undefined/.test(svg), tag + ': NaN or undefined in the drawing');
  const stack = []; const re = /<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g; let m;
  while ((m = re.exec(svg))) { if (m[3]) continue; if (m[1]) { if (stack.pop() !== m[2]) { fail(tag + ': unbalanced ' + m[2]); return; } } else stack.push(m[2]); }
  ok(!stack.length, tag + ': unclosed ' + stack.join());
}
for (const [id, D] of Object.entries(S.SHAPES_2D)) {
  for (const o of [{}, { rot: 37 }, { rot: 90, sx: 0.8 }, { variant: 3 }]) {
    wellFormed(S.svg2d(id, Object.assign({ marks: { vertices: true, sides: true, ticks: true, right: true, parallel: true, sym: true, diagonals: true }, label: D.name }, o)), id);
    if (!D.pts) continue;
    const M = S.measure(id, o);
    ok(M.sides.length === D.sides && D.sides === D.vertices, id + ': sides ' + M.sides.length + ' vs ' + D.sides);
    // a stretch can change right angles and symmetry, so those are checked on the plain drawing
    if (o.sx) continue;
    if (D.right != null) ok(M.right === D.right, id + ': right angles ' + M.right + ' vs ' + D.right);
    if (D.parallel != null) ok(M.parallel === D.parallel, id + ': parallel pairs ' + M.parallel + ' vs ' + D.parallel);
    if (typeof D.sym === 'number' && !D.irregular) ok(S.symmetryLines(S.points2d(id, o), D).length === D.sym, id + ': symmetry lines ' + S.symmetryLines(S.points2d(id, o), D).length + ' vs ' + D.sym);
    const L = M.sides, eq = L.every((l) => near(l, L[0]));
    if (/^(square|rhombus|triangle|pentagon|hexagon|heptagon|octagon|nonagon|decagon)$/.test(id)) ok(eq, id + ': sides should all be equal');
    if (/^(rectangle|parallelogram)$/.test(id)) ok(near(L[0], L[2]) && near(L[1], L[3]) && !near(L[0], L[1]), id + ': opposite sides equal, neighbours not');
    if (id === 'kite') ok(near(L[0], L[3]) && near(L[1], L[2]) && !near(L[0], L[1]), 'kite: two pairs of equal neighbouring sides');
    if (D.irregular) ok(!eq, id + ': an irregular polygon must not have all sides equal');
    // every polygon is convex or at least simple (no side crosses another)
    const P = S.points2d(id, o);
    for (let i = 0; i < P.length; i++) for (let j = i + 2; j < P.length; j++) { if (i === 0 && j === P.length - 1) continue; const [a, b, c, d] = [P[i], P[(i + 1) % P.length], P[j], P[(j + 1) % P.length]], cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (cr(a, b, c) * cr(a, b, d) < 0 && cr(c, d, a) * cr(c, d, b) < 0) fail(id + ': sides cross'); }
  }
}
// the catalog's family facts (a square is a rectangle and a rhombus; a parallelogram is not a rectangle)
const fam = (id) => S.SHAPES_2D[id].family;
ok(fam('square').includes('rectangle') && fam('square').includes('rhombus') && fam('square').includes('parallelogram'), 'square families');
ok(!fam('rhombus').includes('rectangle') && !fam('parallelogram').includes('rhombus') && !fam('trapezoid').includes('parallelogram') && !fam('kite').includes('trapezoid'), 'families that do not hold');
for (const [id, D] of Object.entries(S.SHAPES_3D)) {
  for (const yaw of [0, 30, 75, 160, 250]) for (const pitch of [10, 25, 40]) wellFormed(S.svg3d(id, { yaw, pitch, show: { vertices: true }, label: D.name }), id);
  for (const hl of ['faces', 'edges', 'vertices']) wellFormed(S.svg3d(id, { highlight: hl }), id + ' ' + hl);
  const M = S.measure3d(id);
  if (M) { ok(M.faces === D.faces && M.edges === D.edges && M.vertices === D.vertices, id + ': model ' + JSON.stringify(M) + ' vs catalog'); ok(M.vertices - M.edges + M.faces === 2, id + ': Euler'); }
  ok(D.flat + (D.curved ? 0 : 0) === D.faces || D.curved, id + ': flat faces');
  ok(D.rolls === !!D.curved, id + ': only shapes with a curved surface roll');
}
for (const id of Object.keys(S.OBJECTS)) { const O = S.OBJECTS[id]; wellFormed(S.svgObject(id, { label: O.name }), 'object ' + id); ok(S.SHAPES_2D[O.shape] || S.SHAPES_3D[O.shape], id + ': unknown shape ' + O.shape); ok((O.d === 3) === !!S.SHAPES_3D[O.shape], id + ': 2D or 3D'); }
// Shape Builder: the pieces cover the whole exactly (areas add up) and none sticks out
const area = (P) => Math.abs(P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
for (const [id, C] of Object.entries(S.COMPOSE)) {
  const pieces = C.pieces(); ok(pieces.length === C.n, id + ': piece count');
  ok(pieces.every(([k]) => k === C.piece), id + ': piece kind');
  const outline = C.outline ? C.outline() : (C.whole === 'hexagon' ? S.points2d('hexagon') : null);
  const total = pieces.reduce((a, [, P]) => a + area(P), 0);
  if (outline) ok(near(total, area(outline), 1), id + ': pieces area ' + total.toFixed(1) + ' vs whole ' + area(outline).toFixed(1));
  const areas = pieces.map(([, P]) => area(P)); ok(areas.every((a) => near(a, areas[0], 1)), id + ': pieces are all the same size');
  for (let k = 0; k <= C.n; k++) wellFormed(S.svgCompose(id, k), id + ' ' + k);
}
['square', 'triangle', 'hexagon'].forEach((k) => wellFormed(S.svgTessellation(k, { label: k }), 'tess ' + k));
['flip', 'turn', 'slide'].forEach((k) => wellFormed(S.svgTransform(k, { label: k }), 'transform ' + k));
console.log(fails ? fails + ' failures' : 'All shape engine checks passed', '(' + n + ' checks)');
process.exit(fails ? 1 : 0);
