/* Exports the Tenbright shape asset library (Dec 1, 2026) from the shape engine (src/shapes.js), so the files and the app
 * can never disagree: every SVG here is the same drawing the app makes at run time. Run from source/tenbright-mvp:
 *   node tools/art/shapes-export.js
 * Writes art-source/shapes/ (folders below), manifest.json (every file with what it shows) and index.html (a gallery for
 * review on light and dark backgrounds). The app itself draws from src/shapes.js; these files are for design work,
 * print, the store listing and any future use outside the app. */
const fs = require('fs');
const path = require('path');
const S = require('../../src/shapes.js');
const OUT = path.join(__dirname, '../../art-source/shapes');
const files = [];
function put(folder, name, svg, about) {
  const dir = path.join(OUT, folder); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name + '.svg');
  fs.writeFileSync(file, '<?xml version="1.0" encoding="UTF-8"?>\n' + svg + '\n');
  files.push({ path: folder + '/' + name + '.svg', about, bytes: fs.statSync(file).size });
}
fs.rmSync(OUT, { recursive: true, force: true });
const regular = ['circle', 'oval', 'semicircle', 'triangle', 'square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'kite', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon', 'decagon'];
// A. basic 2D shapes, filled and outlined
regular.forEach((id, i) => {
  const D = S.SHAPES_2D[id], col = S.COLOR_NAMES[i % S.COLOR_NAMES.length];
  put('2d', id, S.svg2d(id, { color: col, label: 'A ' + D.name }), 'A ' + D.name + ', filled');
  put('2d/outline', id, S.svg2d(id, { fill: false, label: 'A ' + D.name + ', outline' }), 'A ' + D.name + ', outline only');
});
put('2d', 'triangle-right', S.svg2d('righttriangle', { color: 'green', marks: { right: true }, label: 'A right triangle' }), 'A triangle with one right angle');
put('2d', 'triangle-scalene', S.svg2d('scalene', { color: 'orange', label: 'A triangle with no equal sides' }), 'A triangle with three different side lengths');
// B. variations: sizes, colours, turns, proportions, irregular examples
['triangle', 'square', 'hexagon', 'rectangle'].forEach((id) => [0, 30, 60, 90].forEach((rot) => put('2d/turned', id + '-' + rot, S.svg2d(id, { color: 'blue', rot, label: 'A ' + S.SHAPES_2D[id].name + ' turned ' + rot + ' degrees' }), 'Turned ' + rot + ' degrees')));
S.COLOR_NAMES.forEach((c) => put('2d/colors', 'circle-' + c, S.svg2d('circle', { color: c, label: 'A ' + c + ' circle' }), 'Circle in ' + c));
[[1, 1], [1.2, 0.7], [0.7, 1.15]].forEach(([sx, sy], i) => put('2d/proportions', 'rectangle-' + i, S.svg2d('rectangle', { color: 'yellow', sx, sy, label: 'A rectangle' }), 'Rectangle stretched ' + sx + ' by ' + sy));
for (let n = 3; n <= 10; n++) [1, 2].forEach((v) => put('irregular', 'polygon-' + n + '-' + v, S.svg2d('irregular' + n, { color: 'purple', variant: v, label: 'A ' + S.POLY_NAMES[n] + ' with sides of different lengths' }), 'Irregular ' + S.POLY_NAMES[n] + ', example ' + v));
// C. properties
['triangle', 'square', 'pentagon', 'hexagon', 'octagon'].forEach((id) => {
  const name = S.SHAPES_2D[id].name;
  put('properties/sides', id, S.svg2d(id, { color: 'blue', marks: { sides: true }, label: 'A ' + name + ' with its sides numbered' }), 'Sides numbered');
  put('properties/vertices', id, S.svg2d(id, { color: 'green', marks: { vertices: true }, label: 'A ' + name + ' with its vertices marked' }), 'Vertices marked');
});
['square', 'rectangle', 'righttriangle'].forEach((id) => put('properties/right-angles', id, S.svg2d(id, { color: 'yellow', marks: { right: true }, label: 'Right angles marked' }), 'Right-angle marks'));
['square', 'rectangle', 'rhombus', 'parallelogram', 'trapezoid', 'hexagon'].forEach((id) => put('properties/parallel', id, S.svg2d(id, { color: 'pink', marks: { parallel: true, ticks: true }, label: 'Parallel sides marked with arrows, equal sides with ticks' }), 'Parallel arrows and equal-side ticks'));
['square', 'rectangle', 'rhombus', 'pentagon', 'hexagon'].forEach((id) => put('properties/diagonals', id, S.svg2d(id, { color: 'teal', marks: { diagonals: true }, label: 'Diagonals drawn' }), 'Diagonals'));
['square', 'rectangle', 'rhombus', 'kite', 'trapezoid', 'triangle', 'pentagon', 'hexagon', 'octagon', 'circle', 'oval'].forEach((id) => put('symmetry', id, S.svg2d(id, { color: 'orange', marks: { sym: true }, label: 'Lines of symmetry drawn' }), 'Lines of symmetry'));
// D. 3D shapes: plain, with vertices, and with each property highlighted; several views
Object.entries(S.SHAPES_3D).forEach(([id, D], i) => {
  const col = S.COLOR_NAMES[(i + 2) % S.COLOR_NAMES.length];
  put('3d', id, S.svg3d(id, { color: col, label: 'A ' + D.name }), 'A ' + D.name);
  put('3d/vertices', id, S.svg3d(id, { color: col, show: { vertices: true }, label: 'A ' + D.name + ' with its vertices marked' }), 'Vertices marked; hidden ones hollow');
  put('3d/faces', id, S.svg3d(id, { highlight: 'faces', label: 'A ' + D.name + ' with its faces shaded' }), 'Faces shaded');
  put('3d/edges', id, S.svg3d(id, { color: col, highlight: 'edges', label: 'A ' + D.name + ' with its edges marked' }), 'Edges marked; hidden edges dashed');
  if (D.poly) [0, 45, 120].forEach((yaw) => put('3d/views', id + '-' + yaw, S.svg3d(id, { color: col, yaw, label: 'A ' + D.name + ' turned' }), 'Turned ' + yaw + ' degrees'));
});
// E. educational diagrams
put('geometry/tessellations', 'squares', S.svgTessellation('square', { label: 'Squares fit together with no gaps' }), 'Squares tessellate');
put('geometry/tessellations', 'triangles', S.svgTessellation('triangle', { label: 'Triangles fit together with no gaps' }), 'Triangles tessellate');
put('geometry/tessellations', 'hexagons', S.svgTessellation('hexagon', { label: 'Hexagons fit together with no gaps' }), 'Hexagons tessellate');
['flip', 'turn', 'slide'].forEach((k) => put('geometry/transformations', k, S.svgTransform(k, { label: 'A shape and its ' + k }), { flip: 'Reflection across a dashed line', turn: 'Rotation by a quarter turn', slide: 'Translation' }[k]));
Object.entries(S.COMPOSE).forEach(([id, C]) => { put('geometry/decomposition', id, S.svgCompose(id, C.n, { label: C.n + ' ' + C.piece + ' pieces make a ' + C.whole }), C.n + ' ' + C.piece + 's make a ' + C.whole); put('activities/puzzles', id + '-empty', S.svgCompose(id, 0, { label: 'An outline to fill' }), 'Empty outline for building'); });
['triangle', 'rhombus', 'trapezoid', 'square'].forEach((k) => put('activities/drag-and-drop', 'piece-' + k, S.svgPiece(k), 'Pattern-block piece'));
put('geometry/perimeter', 'rectangle', S.svg2d('rectangle', { color: 'green', marks: { sides: true, ticks: true }, label: 'Walk around the rectangle: add every side' }), 'Perimeter: number every side');
put('geometry/area', 'square-units', S.svgTessellation('square', { label: 'Squares covering a region' }), 'Area by unit squares');
put('geometry/volume', 'cube', S.svg3d('cube', { color: 'yellow', show: { vertices: false } }), 'A unit cube');
put('geometry/fractions', 'hexagon-sixths', S.svgCompose('hexTriangles', 6, { label: 'A hexagon cut into 6 equal parts' }), 'Sixths of a hexagon');
put('geometry/fractions', 'square-halves', S.svgCompose('squareTriangles', 2, { label: 'A square cut into 2 equal triangles' }), 'Halves of a square');
put('geometry/fractions', 'square-fourths', S.svgCompose('squareSquares', 4, { label: 'A square cut into 4 equal squares' }), 'Fourths of a square');
// F. real-world objects and matching/sorting cards
Object.entries(S.OBJECTS).forEach(([id, O]) => put('activities/real-world', id, S.svgObject(id, { label: 'A ' + O.name }), 'A ' + O.name + ': a ' + (S.SHAPES_2D[O.shape] || S.SHAPES_3D[O.shape]).name));
['triangle', 'square', 'circle', 'hexagon', 'rectangle', 'pentagon'].forEach((id) => put('activities/matching', id, S.svg2d(id, { color: 'blue', size: 120, label: 'A ' + S.SHAPES_2D[id].name }), 'Matching card'));
['cube', 'sphere', 'cylinder', 'cone'].forEach((id) => put('activities/sorting', id, S.svg3d(id, { color: 'green', label: 'A ' + S.SHAPES_3D[id].name }), 'Sorting card'));
// thumbnails: small versions for menus and the Journey path
['triangle', 'square', 'hexagon', 'circle'].forEach((id) => put('thumbnails', id, S.svg2d(id, { color: 'yellow', size: 48 }), '48 px thumbnail'));
put('thumbnails', 'cube', S.svg3d('cube', { color: 'yellow', size: 48 }), '48 px thumbnail');

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ made: 'Tenbright shape engine (src/shapes.js), exported by tools/art/shapes-export.js', count: files.length, files }, null, 1) + '\n');
fs.writeFileSync(path.join(OUT, 'LICENSE.txt'), [
  'Tenbright shape asset library: terms of use',
  '',
  'Use: GMIA may use, change, sell and publish every file here for any purpose, commercial or not, with no fee,',
  'no attribution and no licence from anyone else.',
  '',
  'Where the files come from: each SVG is computed by code in this repository (src/shapes.js and',
  'tools/art/shapes-export.js). The files contain no third-party artwork, icons, fonts, templates or libraries, and no',
  'output of an image generator. The code was written for GMIA with an AI coding assistant (Anthropic Claude) under',
  "the owner's direction; Anthropic's terms assign to the user any rights Anthropic has in its outputs.",
  '',
  'Copyright: plain geometric shapes are not protected by copyright (37 C.F.R. 202.1(a); Copyright Office Compendium',
  '906.1), and copyright in AI-assisted work covers only its human-authored parts. So nothing here restricts GMIA, but',
  'GMIA should not expect to stop others from drawing the same shapes.',
  ''
].join('\n'));
// gallery: light and dark backgrounds side by side, for review
const groups = {}; files.forEach((f) => { const g = f.path.split('/').slice(0, -1).join('/'); (groups[g] = groups[g] || []).push(f); });
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tenbright shape library</title>
<style>body{font-family:system-ui,sans-serif;margin:16px;background:#fff;color:#1E2A3B}h2{margin:24px 0 8px;font-size:18px}.g{display:flex;flex-wrap:wrap;gap:10px}figure{margin:0;width:132px;text-align:center;font-size:11px}figure img{width:120px;height:125px;border-radius:10px;border:1px solid #ddd;padding:4px}.dark img{background:#1C1C24}.light img{background:#FFFFFF}</style></head><body>
<h1>Tenbright shape library (${files.length} SVG files)</h1><p>Generated from src/shapes.js. Each shape is shown on a light and a dark background.</p>
${Object.entries(groups).map(([g, fs2]) => `<h2>${g}</h2><div class="g">${fs2.map((f) => `<figure class="light"><img src="${f.path}" alt=""><figcaption>${f.path.split('/').pop()}</figcaption></figure><figure class="dark"><img src="${f.path}" alt=""><figcaption>on dark</figcaption></figure>`).join('')}</div>`).join('')}
</body></html>`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('Wrote', files.length, 'SVG files,', Math.round(files.reduce((a, f) => a + f.bytes, 0) / 1024), 'KB, to art-source/shapes');
