/* Tenbright shape engine (Dec 1, 2026): one place where every mathematical shape is defined and drawn.
 * The catalog holds each shape's true properties (sides, vertices, faces, edges, curved surfaces, families); the drawing
 * functions compute marks from the geometry itself (equal-side ticks, right-angle marks, parallel arrows, symmetry lines),
 * so a picture can never disagree with the math. Used by the app (window.TBShapes), the engine (shape facts for questions)
 * and tools/art/shapes-export.js (the SVG asset library in art-source/shapes). Works in the browser and in Node. */
(function (root) {
  'use strict';
  const INK = '#1E2A3B', BLUE = '#1F5FBF', RED = '#B3261E', GOLD = '#E0A100';
  // the Tenbright fills: soft enough for 7:1 ink contrast, distinct for children who see colour differently
  const FILLS = { pink: '#F7C6D4', blue: '#CFE6FF', green: '#CDEBDD', yellow: '#FFE7A8', orange: '#FFD8B8', purple: '#E3D7FF', teal: '#C5EEEA' };
  const COLOR_NAMES = Object.keys(FILLS);
  const SW = 5; // one line weight for every outline (the existing pictures use 5)
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const DEG = Math.PI / 180;

  // ---------- 2D catalog ----------
  // points are in a 200 × 200 box (y down). Regular polygons are built from their number of sides.
  const POLY_NAMES = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' };
  function regular(n, rot) { const pts = []; const r = 84; for (let i = 0; i < n; i++) { const a = (-90 + (rot || 0) + i * 360 / n) * DEG; pts.push([100 + r * Math.cos(a), 104 + r * Math.sin(a)]); } return pts; }
  // a closed polygon whose sides are not all equal: steady jitter from the variant number, never crossing itself
  function irregular(n, variant) {
    const pts = []; let seed = (variant || 1) * 9301 + n * 49297;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < n; i++) { const a = (-90 + i * 360 / n + (rnd() - 0.5) * 140 / n) * DEG, r = 58 + rnd() * 34; pts.push([100 + r * Math.cos(a), 104 + r * Math.sin(a)]); }
    return pts;
  }
  const SHAPES_2D = {
    circle: { name: 'circle', plural: 'circles', sides: 0, vertices: 0, curved: true, grade: 1, sym: 'many' },
    oval: { name: 'oval', plural: 'ovals', sides: 0, vertices: 0, curved: true, grade: 1, sym: 2 },
    semicircle: { name: 'half circle', plural: 'half circles', sides: 1, vertices: 2, curved: true, grade: 1, sym: 1 },
    triangle: { name: 'triangle', plural: 'triangles', sides: 3, vertices: 3, grade: 1, pts: () => regular(3), family: ['polygon'], sym: 3 },
    righttriangle: { name: 'triangle', plural: 'triangles', sides: 3, vertices: 3, grade: 1, pts: () => [[40, 170], [40, 50], [180, 170]], family: ['polygon'], right: 1, sym: 0, variantOf: 'triangle' },
    scalene: { name: 'triangle', plural: 'triangles', sides: 3, vertices: 3, grade: 1, pts: () => [[20, 160], [140, 40], [185, 165]], family: ['polygon'], sym: 0, variantOf: 'triangle' },
    square: { name: 'square', plural: 'squares', sides: 4, vertices: 4, grade: 1, pts: () => [[35, 35], [165, 35], [165, 165], [35, 165]], family: ['polygon', 'quadrilateral', 'trapezoid', 'parallelogram', 'rectangle', 'rhombus'], right: 4, parallel: 2, sym: 4 },
    rectangle: { name: 'rectangle', plural: 'rectangles', sides: 4, vertices: 4, grade: 1, pts: () => [[15, 55], [185, 55], [185, 150], [15, 150]], family: ['polygon', 'quadrilateral', 'trapezoid', 'parallelogram', 'rectangle'], right: 4, parallel: 2, sym: 2 },
    rhombus: { name: 'rhombus', plural: 'rhombuses', sides: 4, vertices: 4, grade: 3, pts: () => [[100, 12], [168, 104], [100, 196], [32, 104]], family: ['polygon', 'quadrilateral', 'trapezoid', 'parallelogram', 'rhombus'], right: 0, parallel: 2, sym: 2 },
    parallelogram: { name: 'parallelogram', plural: 'parallelograms', sides: 4, vertices: 4, grade: 3, pts: () => [[55, 50], [190, 50], [145, 155], [10, 155]], family: ['polygon', 'quadrilateral', 'trapezoid', 'parallelogram'], right: 0, parallel: 2, sym: 0 },
    trapezoid: { name: 'trapezoid', plural: 'trapezoids', sides: 4, vertices: 4, grade: 1, pts: () => [[60, 50], [140, 50], [190, 155], [10, 155]], family: ['polygon', 'quadrilateral', 'trapezoid'], right: 0, parallel: 1, sym: 1 },
    kite: { name: 'kite', plural: 'kites', sides: 4, vertices: 4, grade: 3, pts: () => [[100, 20], [150, 80], [100, 190], [50, 80]], family: ['polygon', 'quadrilateral'], right: 0, parallel: 0, sym: 1 },
    pentagon: { name: 'pentagon', plural: 'pentagons', sides: 5, vertices: 5, grade: 2, pts: () => regular(5), family: ['polygon'], sym: 5 },
    hexagon: { name: 'hexagon', plural: 'hexagons', sides: 6, vertices: 6, grade: 2, pts: () => regular(6, 30), family: ['polygon'], parallel: 3, sym: 6 },
    heptagon: { name: 'heptagon', plural: 'heptagons', sides: 7, vertices: 7, grade: 3, pts: () => regular(7), family: ['polygon'], sym: 7 },
    octagon: { name: 'octagon', plural: 'octagons', sides: 8, vertices: 8, grade: 3, pts: () => regular(8, 22.5), family: ['polygon'], parallel: 4, sym: 8 },
    nonagon: { name: 'nonagon', plural: 'nonagons', sides: 9, vertices: 9, grade: 3, pts: () => regular(9), family: ['polygon'], sym: 9 },
    decagon: { name: 'decagon', plural: 'decagons', sides: 10, vertices: 10, grade: 3, pts: () => regular(10, 18), family: ['polygon'], parallel: 5, sym: 10 }
  };
  // irregular polygons: same name as the regular one (a hexagon is any shape with 6 straight sides)
  for (let n = 3; n <= 10; n++) SHAPES_2D['irregular' + n] = { name: POLY_NAMES[n], plural: (n === 4 ? 'quadrilaterals' : POLY_NAMES[n] + 's'), sides: n, vertices: n, grade: n <= 6 ? 2 : 3, pts: (v) => irregular(n, v), family: ['polygon'], irregular: true, sym: 0 };

  // the drawn points of a shape after turning it by rot degrees about the centre and stretching it (sx, sy)
  function points2d(id, o) {
    o = o || {}; const S = SHAPES_2D[id];
    if (!S || !S.pts) return null;
    const rot = (o.rot || 0) * DEG, sx = o.sx || 1, sy = o.sy || 1;
    return S.pts(o.variant).map(([x, y]) => { const dx = (x - 100) * sx, dy = (y - 104) * sy; return [100 + dx * Math.cos(rot) - dy * Math.sin(rot), 104 + dx * Math.sin(rot) + dy * Math.cos(rot)]; });
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // the angle at vertex i in degrees
  function angleAt(P, i) { const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length]; const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2))))) / DEG; }
  // facts measured from the drawing, so the catalog can be checked against the picture (test/shapes.test.js)
  function measure(id, o) {
    const P = points2d(id, o); if (!P) return null;
    const sides = P.map((p, i) => dist(p, P[(i + 1) % P.length]));
    const right = P.filter((_, i) => Math.abs(angleAt(P, i) - 90) < 0.5).length;
    const dir = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.atan2(q[1] - p[1], q[0] - p[0]); });
    let parallel = 0; for (let i = 0; i < dir.length; i++) for (let j = i + 1; j < dir.length; j++) { const d = Math.abs(Math.sin(dir[i] - dir[j])); if (d < 0.01) parallel++; }
    return { sides, right, parallel, angles: P.map((_, i) => angleAt(P, i)) };
  }

  // ---------- drawing a 2D shape ----------
  // o: { color, fill (default true), rot, sx, sy, variant, size, marks: { vertices, sides, ticks, right, parallel, sym,
  //      diagonals }, label (accessible text), cls }
  function svg2d(id, o) {
    o = o || {}; const S = SHAPES_2D[id]; if (!S) return '';
    const m = o.marks || {}, fill = o.fill === false ? '#FFFFFF' : (FILLS[o.color] || o.color || FILLS.pink);
    let g = '';
    if (id === 'circle' || id === 'oval') {
      const rx = 82 * (o.sx || 1), ry = (id === 'oval' ? 56 : 82) * (o.sy || 1);
      g += `<ellipse cx="100" cy="104" rx="${f1(rx)}" ry="${f1(ry)}" transform="rotate(${o.rot || 0} 100 104)" fill="${fill}" stroke="${INK}" stroke-width="${SW}"/>`;
      if (m.sym) g += (id === 'circle' ? [0, 45, 90, 135] : [0, 90]).map((a) => `<line x1="${f1(100 - 96 * Math.cos(a * DEG))}" y1="${f1(104 - 96 * Math.sin(a * DEG))}" x2="${f1(100 + 96 * Math.cos(a * DEG))}" y2="${f1(104 + 96 * Math.sin(a * DEG))}" stroke="${RED}" stroke-width="2.5" stroke-dasharray="8 6" transform="rotate(${o.rot || 0} 100 104)"/>`).join('');
      if (m.center) g += `<circle cx="100" cy="104" r="4" fill="${INK}"/>`;
    } else if (id === 'semicircle') {
      g += `<path d="M18 140 A82 82 0 0 1 182 140 Z" transform="rotate(${o.rot || 0} 100 104)" fill="${fill}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
      if (m.vertices) g += [[18, 140], [182, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2" transform="rotate(${o.rot || 0} 100 104)"/>`).join('');
    } else {
      const P = points2d(id, o);
      g += `<polygon points="${P.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
      g += marks2d(P, m, S);
    }
    const label = o.label || null;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}" height="${Math.round(o.size * 1.04)}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${label ? ` role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>${g}</svg>`;
  }
  function marks2d(P, m, S) {
    let g = '';
    const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n;
    if (m.diagonals && n >= 4) for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; g += `<line x1="${f1(P[i][0])}" y1="${f1(P[i][1])}" x2="${f1(P[j][0])}" y2="${f1(P[j][1])}" stroke="${BLUE}" stroke-width="2" stroke-dasharray="5 5"/>`; }
    if (m.sym && S && S.sym && S.sym !== 'many') {
      // lines of symmetry of a regular polygon (through vertices and side midpoints), or the drawn axis of a special shape
      const lines = symmetryLines(P, S);
      g += lines.map(([a, b]) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${RED}" stroke-width="2.5" stroke-dasharray="8 6"/>`).join('');
    }
    if (m.ticks) {
      // the same number of ticks on sides of the same length
      const L = P.map((p, i) => dist(p, P[(i + 1) % n])), groups = [];
      L.forEach((l) => { if (!groups.some((x) => Math.abs(x - l) < 0.6)) groups.push(l); });
      if (groups.length < n) P.forEach((p, i) => { const q = P[(i + 1) % n], k = groups.findIndex((x) => Math.abs(x - L[i]) < 0.6) + 1; g += ticks(p, q, k); });
    }
    if (m.right) P.forEach((p, i) => { if (Math.abs(angleAt(P, i) - 90) < 0.5) { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n], u = unit(p, a), v = unit(p, c), s = 16; g += `<path d="M${f1(p[0] + u[0] * s)} ${f1(p[1] + u[1] * s)} L${f1(p[0] + (u[0] + v[0]) * s)} ${f1(p[1] + (u[1] + v[1]) * s)} L${f1(p[0] + v[0] * s)} ${f1(p[1] + v[1] * s)}" fill="none" stroke="${BLUE}" stroke-width="3"/>`; } });
    if (m.parallel) {
      const dir = P.map((p, i) => { const q = P[(i + 1) % n]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }), mark = new Array(n).fill(0); let k = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!mark[i] && !mark[j] && Math.abs(Math.sin(dir[i] - dir[j])) < 0.01) { k++; mark[i] = k; mark[j] = k; }
      P.forEach((p, i) => { if (mark[i]) g += arrows(p, P[(i + 1) % n], mark[i]); });
    }
    if (m.sides) P.forEach((p, i) => { const q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, ox = mx - cx, oy = my - cy, l = Math.hypot(ox, oy) || 1; g += `<circle cx="${f1(mx + ox / l * 18)}" cy="${f1(my + oy / l * 18)}" r="11" fill="#FFFFFF" stroke="${BLUE}" stroke-width="2"/><text x="${f1(mx + ox / l * 18)}" y="${f1(my + oy / l * 18 + 5)}" text-anchor="middle" font-size="14" font-weight="800" fill="${INK}">${i + 1}</text>`; });
    if (m.vertices) P.forEach((p) => { g += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`; });
    return g;
  }
  const unit = (p, q) => { const d = dist(p, q) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
  function ticks(p, q, k) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, [tx, ty] = unit(p, q), nx = -ty, ny = tx; let t = ''; for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * 7; t += `<line x1="${f1(mx + o * tx - 9 * nx)}" y1="${f1(my + o * ty - 9 * ny)}" x2="${f1(mx + o * tx + 9 * nx)}" y2="${f1(my + o * ty + 9 * ny)}" stroke="${BLUE}" stroke-width="3"/>`; } return t; }
  function arrows(p, q, k) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, [tx, ty] = unit(p, q), nx = -ty, ny = tx; let t = ''; for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * 9, x = mx + o * tx, y = my + o * ty; t += `<path d="M${f1(x - 6 * tx + 6 * nx)} ${f1(y - 6 * ty + 6 * ny)} L${f1(x)} ${f1(y)} L${f1(x - 6 * tx - 6 * nx)} ${f1(y - 6 * ty - 6 * ny)}" fill="none" stroke="${RED}" stroke-width="3" stroke-linejoin="round"/>`; } return t; }
  // lines of symmetry, found by testing each candidate axis (through the centre and a vertex or a side midpoint): the
  // polygon must land on itself when reflected. This works for regular and special shapes alike.
  function symmetryLines(P, S) {
    const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, cands = [];
    P.forEach((p, i) => { cands.push(p); const q = P[(i + 1) % n]; cands.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); });
    const out = [];
    cands.forEach((c) => {
      const a = Math.atan2(c[1] - cy, c[0] - cx), ca = Math.cos(2 * a), sa = Math.sin(2 * a);
      const refl = P.map(([x, y]) => { const dx = x - cx, dy = y - cy; return [cx + dx * ca + dy * sa, cy + dx * sa - dy * ca]; });
      const ok = refl.every((r) => P.some((p) => dist(p, r) < 0.8));
      if (ok && !out.some((o) => Math.abs(Math.sin(o - a)) < 0.01)) out.push(a);
    });
    return out.map((a) => [[cx - 100 * Math.cos(a), cy - 100 * Math.sin(a)], [cx + 100 * Math.cos(a), cy + 100 * Math.sin(a)]]);
  }

  // ---------- 3D catalog ----------
  // polyhedra as vertices and faces (each face's vertex indices in order); curved solids drawn from their parts
  const prism = (base, h) => { const n = base.length, V = base.map(([x, z]) => [x, -h / 2, z]).concat(base.map(([x, z]) => [x, h / 2, z])); const F = [base.map((_, i) => i).reverse(), base.map((_, i) => i + n)]; for (let i = 0; i < n; i++) F.push([i, (i + 1) % n, (i + 1) % n + n, i + n]); return { V, F }; };
  const pyramid = (base, h) => { const n = base.length, V = base.map(([x, z]) => [x, -h / 2, z]).concat([[0, h / 2, 0]]); const F = [base.map((_, i) => i).reverse()]; for (let i = 0; i < n; i++) F.push([i, (i + 1) % n, n]); return { V, F }; };
  const ngon = (n, r, rot) => Array.from({ length: n }, (_, i) => { const a = ((rot || 0) + i * 360 / n) * DEG; return [r * Math.cos(a), r * Math.sin(a)]; });
  const SHAPES_3D = {
    cube: { name: 'cube', plural: 'cubes', faces: 6, edges: 12, vertices: 8, flat: 6, curved: 0, rolls: false, grade: 1, faceShape: 'square', poly: () => prism([[-1, -1], [1, -1], [1, 1], [-1, 1]], 2) },
    cuboid: { name: 'rectangular prism', plural: 'rectangular prisms', faces: 6, edges: 12, vertices: 8, flat: 6, curved: 0, rolls: false, grade: 2, faceShape: 'rectangle', poly: () => prism([[-1.5, -0.8], [1.5, -0.8], [1.5, 0.8], [-1.5, 0.8]], 1.4) },
    triprism: { name: 'triangular prism', plural: 'triangular prisms', faces: 5, edges: 9, vertices: 6, flat: 5, curved: 0, rolls: false, grade: 2, view: [-40, 20], poly: () => { const t = prism(ngon(3, 1.2, 90), 2.2); return { V: t.V.map(([x, y, z]) => [y, z + 0.3, x]), F: t.F }; } },
    squarepyramid: { name: 'square pyramid', plural: 'square pyramids', faces: 5, edges: 8, vertices: 5, flat: 5, curved: 0, rolls: false, grade: 2, poly: () => pyramid([[-1, -1], [1, -1], [1, 1], [-1, 1]], 1.9) },
    tripyramid: { name: 'triangular pyramid', plural: 'triangular pyramids', faces: 4, edges: 6, vertices: 4, flat: 4, curved: 0, rolls: false, grade: 3, view: [-60, 20], poly: () => pyramid(ngon(3, 1.25, 90), 1.9) },
    hexprism: { name: 'hexagonal prism', plural: 'hexagonal prisms', faces: 8, edges: 18, vertices: 12, flat: 8, curved: 0, rolls: false, grade: 3, view: [15, 30], poly: () => prism(ngon(6, 1.2, 0), 1.8) },
    pentpyramid: { name: 'pentagonal pyramid', plural: 'pentagonal pyramids', faces: 6, edges: 10, vertices: 6, flat: 6, curved: 0, rolls: false, grade: 3, poly: () => pyramid(ngon(5, 1.25, 90), 1.9) },
    octahedron: { name: 'octahedron', plural: 'octahedrons', faces: 8, edges: 12, vertices: 6, flat: 8, curved: 0, rolls: false, grade: 5, poly: () => { const V = [[1.4, 0, 0], [-1.4, 0, 0], [0, 1.4, 0], [0, -1.4, 0], [0, 0, 1.4], [0, 0, -1.4]]; const F = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]; return { V, F }; } },
    sphere: { name: 'sphere', plural: 'spheres', faces: 0, edges: 0, vertices: 0, flat: 0, curved: 1, rolls: true, grade: 1 },
    hemisphere: { name: 'hemisphere', plural: 'hemispheres', faces: 1, edges: 1, vertices: 0, flat: 1, curved: 1, rolls: true, grade: 3 },
    cylinder: { name: 'cylinder', plural: 'cylinders', faces: 2, edges: 2, vertices: 0, flat: 2, curved: 1, rolls: true, grade: 1 },
    cone: { name: 'cone', plural: 'cones', faces: 1, edges: 1, vertices: 1, flat: 1, curved: 1, rolls: true, grade: 1 }
  };
  // a polyhedron's counts measured from its model, so the catalog is checked (Euler: V − E + F = 2)
  function measure3d(id) { const S = SHAPES_3D[id]; if (!S || !S.poly) return null; const { V, F } = S.poly(); const E = new Set(); F.forEach((f) => f.forEach((a, i) => { const b = f[(i + 1) % f.length]; E.add(Math.min(a, b) + '-' + Math.max(a, b)); })); return { faces: F.length, edges: E.size, vertices: V.length }; }
  // turn by yaw (about the up axis) then tilt by pitch, and project; returns screen points and the facing of each face
  function project(V, yaw, pitch, scale) {
    const cy = Math.cos(yaw * DEG), sy = Math.sin(yaw * DEG), cp = Math.cos(pitch * DEG), sp = Math.sin(pitch * DEG);
    return V.map(([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp + z1 * sp, z2 = -y * sp + z1 * cp; return [100 + x1 * scale, 104 - y2 * scale, z2]; });
  }
  // o: { yaw (default 30), pitch (default 20), color, show: { faces (shade), edges, vertices, hidden (dashed back edges) },
  //      highlight: 'faces' | 'edges' | 'vertices', label, size }
  function svg3d(id, o) {
    o = o || {}; const S = SHAPES_3D[id]; if (!S) return '';
    const yaw = o.yaw == null ? (S.view ? S.view[0] : 30) : o.yaw, pitch = o.pitch == null ? (S.view ? S.view[1] : 20) : o.pitch, base = FILLS[o.color] || o.color || FILLS.blue, show = Object.assign({ hidden: true }, o.show || {}), hl = o.highlight;
    let g = '';
    if (S.poly) {
      const { V, F } = S.poly(), size = Math.max(...V.map((v) => Math.hypot(...v))), P = project(V, yaw, pitch, 78 / size);
      // a face faces us when its projected corners turn counter-clockwise on screen
      const facing = F.map((f) => { let a = 0; f.forEach((i, k) => { const p = P[i], q = P[f[(k + 1) % f.length]]; a += (q[0] - p[0]) * (q[1] + p[1]); }); return a > 0; });
      const edges = new Map(); F.forEach((f, fi) => f.forEach((a, k) => { const b = f[(k + 1) % f.length], key = Math.min(a, b) + '-' + Math.max(a, b); const e = edges.get(key) || { a, b, front: false }; if (facing[fi]) e.front = true; edges.set(key, e); }));
      F.forEach((f, fi) => { if (!facing[fi]) return; const shade = shadeOf(V, f, yaw, pitch); g += `<polygon points="${f.map((i) => f1(P[i][0]) + ',' + f1(P[i][1])).join(' ')}" fill="${hl === 'faces' ? mix(FILLS.yellow, shade) : mix(base, shade)}" stroke="${hl === 'edges' ? RED : INK}" stroke-width="${hl === 'edges' ? SW + 1 : SW - 1}" stroke-linejoin="round"/>`; });
      // edges at the back, dashed and drawn over the faces (the textbook way), so a child can count them
      if (show.hidden) edges.forEach((e) => { if (!e.front) g += `<line x1="${f1(P[e.a][0])}" y1="${f1(P[e.a][1])}" x2="${f1(P[e.b][0])}" y2="${f1(P[e.b][1])}" stroke="${hl === 'edges' ? RED : INK}" stroke-width="${hl === 'edges' ? 3 : 2.5}" stroke-dasharray="7 6" opacity="0.75"/>`; });
      if (show.vertices || hl === 'vertices') { const vis = new Set(); F.forEach((f, fi) => { if (facing[fi]) f.forEach((i) => vis.add(i)); }); P.forEach((p, i) => { g += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${vis.has(i) ? 7 : 5}" fill="${vis.has(i) ? GOLD : '#FFFFFF'}" stroke="${INK}" stroke-width="2"${vis.has(i) ? '' : ' opacity="0.7"'}/>`; }); }
    } else g += curved3d(id, base, hl, show);
    const label = o.label || null;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}" height="${Math.round(o.size * 1.04)}"` : ''}${o.cls ? ` class="${o.cls}"` : ''}${label ? ` role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>${g}</svg>`;
  }
  // three pips on the cube's front-left face, along its diagonal (computed from the same projection as the picture)
  function dicePips() {
    const { V, F } = SHAPES_3D.cube.poly(), size = Math.max(...V.map((v) => Math.hypot(...v))), P = project(V, 30, 20, 78 / size);
    const facing = (f) => { let a = 0; f.forEach((i, k) => { const p = P[i], q = P[f[(k + 1) % f.length]]; a += (q[0] - p[0]) * (q[1] + p[1]); }); return a > 0; };
    const cx = (f) => f.reduce((a, i) => a + P[i][0], 0) / 4, cyy = (f) => f.reduce((a, i) => a + P[i][1], 0) / 4;
    const f = F.filter(facing).sort((a, b) => cx(a) - cx(b) + (cyy(b) - cyy(a)) * 0.01)[0], A = P[f[0]], C = P[f[2]], mx = cx(f), my = cyy(f);
    return [-0.28, 0, 0.28].map((t) => `<circle cx="${f1(mx + (C[0] - A[0]) * t)}" cy="${f1(my + (C[1] - A[1]) * t)}" r="6" fill="${INK}"/>`).join('');
  }
  // what a child can see in the default picture: the faces turned toward us, and their edges and corners (a child who
  // counts only these makes clue SH1)
  function visible3d(id, o) {
    o = o || {}; const S = SHAPES_3D[id]; if (!S || !S.poly) return null;
    const yaw = o.yaw == null ? (S.view ? S.view[0] : 30) : o.yaw, pitch = o.pitch == null ? (S.view ? S.view[1] : 20) : o.pitch;
    const { V, F } = S.poly(), P = project(V, yaw, pitch, 1);
    const facing = F.map((f) => { let a = 0; f.forEach((i, k) => { const p = P[i], q = P[f[(k + 1) % f.length]]; a += (q[0] - p[0]) * (q[1] + p[1]); }); return a > 0; });
    const E = new Set(), Vs = new Set();
    F.forEach((f, fi) => { if (!facing[fi]) return; f.forEach((a, k) => { const b = f[(k + 1) % f.length]; E.add(Math.min(a, b) + '-' + Math.max(a, b)); Vs.add(a); }); });
    return { faces: facing.filter(Boolean).length, edges: E.size, vertices: Vs.size };
  }
  // light from the upper left: faces turned toward it are lighter
  function shadeOf(V, f, yaw, pitch) {
    const P = project(V, yaw, pitch, 1).map(([x, y, z]) => [x - 100, -(y - 104), z]);
    const a = P[f[0]], b = P[f[1]], c = P[f[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    const L = [-0.4, 0.7, 0.6], d = Math.abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l / Math.hypot(...L));
    return 0.72 + 0.28 * d;
  }
  // mix a hex colour toward ink by a shade factor (1 = the colour itself)
  function mix(hex, k) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, t = (c, ink) => Math.round(ink + (c - ink) * k); return '#' + [t(r, 30), t(g, 42), t(b, 59)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  function curved3d(id, base, hl, show) {
    const flat = hl === 'faces' ? FILLS.yellow : mix(base, 0.85), side = mix(base, 0.95), edge = hl === 'edges' ? RED : INK, ew = hl === 'edges' ? SW + 1 : SW - 1;
    const back = (d) => (show.hidden ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5" opacity="0.55"/>` : '');
    if (id === 'sphere') return `<circle cx="100" cy="104" r="80" fill="${side}" stroke="${INK}" stroke-width="${SW - 1}"/><ellipse cx="72" cy="76" rx="20" ry="13" fill="#FFFFFF" opacity="0.55"/>` + back('M20 104 A80 22 0 0 1 180 104') + `<path d="M20 104 A80 22 0 0 0 180 104" fill="none" stroke="${INK}" stroke-width="2" opacity="0.5"/>`;
    if (id === 'hemisphere') return `<path d="M20 120 A80 80 0 0 0 180 120 Z" fill="${side}" stroke="${INK}" stroke-width="${SW - 1}"/><ellipse cx="100" cy="120" rx="80" ry="24" fill="${flat}" stroke="${edge}" stroke-width="${ew}"/>`;
    if (id === 'cylinder') return `<path d="M40 50 L40 160 A60 18 0 0 0 160 160 L160 50" fill="${side}" stroke="${INK}" stroke-width="${SW - 1}"/>` + back('M40 160 A60 18 0 0 1 160 160') + `<path d="M40 160 A60 18 0 0 0 160 160" fill="none" stroke="${edge}" stroke-width="${ew}"/><ellipse cx="100" cy="50" rx="60" ry="18" fill="${flat}" stroke="${edge}" stroke-width="${ew}"/>`;
    if (id === 'cone') return `<path d="M100 18 L35 158 A65 20 0 0 0 165 158 Z" fill="${side}" stroke="${INK}" stroke-width="${SW - 1}" stroke-linejoin="round"/>` + back('M35 158 A65 20 0 0 1 165 158') + `<path d="M35 158 A65 20 0 0 0 165 158" fill="none" stroke="${edge}" stroke-width="${ew}"/>` + (hl === 'vertices' || show.vertices ? `<circle cx="100" cy="18" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` : '');
    return '';
  }

  // ---------- everyday objects and the shape each one is (Real-World Geometry) ----------
  // drawn in the same style; each names the mathematical shape a child should see in it
  const OBJECTS = {
    ball: { name: 'ball', shape: 'sphere', d: 3, svg: () => `<circle cx="100" cy="104" r="78" fill="#FF8FB3" stroke="${INK}" stroke-width="4"/><path d="M28 80 Q100 120 172 80 M28 128 Q100 88 172 128" fill="none" stroke="#FFFFFF" stroke-width="7"/>` },
    orange: { name: 'orange', shape: 'sphere', d: 3, svg: () => `<circle cx="100" cy="110" r="74" fill="#FFA640" stroke="${INK}" stroke-width="4"/><path d="M100 36 q10 -18 30 -16 q-8 18 -30 16 Z" fill="#3FA35A" stroke="${INK}" stroke-width="3"/>` },
    dice: { name: 'number cube', shape: 'cube', d: 3, svg: () => svgInner(svg3d('cube', { color: '#FFFFFF', show: { hidden: false } })) + dicePips() },
    box: { name: 'cereal box', shape: 'cuboid', d: 3, svg: () => svgInner(svg3d('cuboid', { color: 'orange', yaw: 35, pitch: 18, show: { hidden: false } })) },
    can: { name: 'soup can', shape: 'cylinder', d: 3, svg: () => svgInner(svg3d('cylinder', { color: '#E35D5D', show: { hidden: false } })) + `<rect x="40" y="88" width="120" height="34" fill="#FFFFFF" opacity="0.85"/>` },
    partyhat: { name: 'party hat', shape: 'cone', d: 3, svg: () => svgInner(svg3d('cone', { color: 'purple', show: { hidden: false } })) + `<circle cx="100" cy="18" r="10" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` },
    tent: { name: 'tent', shape: 'triprism', d: 3, svg: () => svgInner(svg3d('triprism', { color: 'green', show: { hidden: false } })) },
    bowl: { name: 'bowl', shape: 'hemisphere', d: 3, svg: () => `<path d="M20 90 A80 80 0 0 0 180 90 Z" fill="#7EC3FF" stroke="${INK}" stroke-width="4"/><ellipse cx="100" cy="90" rx="80" ry="22" fill="#CFE6FF" stroke="${INK}" stroke-width="4"/>` },
    pyramid: { name: 'pyramid', shape: 'squarepyramid', d: 3, svg: () => svgInner(svg3d('squarepyramid', { color: 'yellow', show: { hidden: false } })) },
    clock: { name: 'clock', shape: 'circle', d: 2, svg: () => `<circle cx="100" cy="104" r="80" fill="#FFFDF6" stroke="${INK}" stroke-width="6"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * 30 * DEG; return `<line x1="${f1(100 + 66 * Math.sin(a))}" y1="${f1(104 - 66 * Math.cos(a))}" x2="${f1(100 + 74 * Math.sin(a))}" y2="${f1(104 - 74 * Math.cos(a))}" stroke="${INK}" stroke-width="4"/>`; }).join('') + `<path d="M100 104 V56 M100 104 H136" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` },
    egg: { name: 'egg', shape: 'oval', d: 2, svg: () => `<ellipse cx="100" cy="104" rx="60" ry="84" fill="#FFF3D6" stroke="${INK}" stroke-width="4"/>` },
    stopsign: { name: 'stop sign', shape: 'octagon', d: 2, svg: () => svgInner(svg2d('octagon', { color: '#D8382F' })) + `<rect x="46" y="92" width="108" height="24" rx="4" fill="#FFFFFF"/>` },
    honeycomb: { name: 'honeycomb cell', shape: 'hexagon', d: 2, svg: () => svgInner(svg2d('hexagon', { color: '#FFC93C' })) },
    pizzaslice: { name: 'pizza slice', shape: 'triangle', d: 2, svg: () => `<path d="M100 186 L30 40 Q100 14 170 40 Z" fill="#FFD36B" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="90" cy="70" r="10" fill="#D8382F"/><circle cx="120" cy="100" r="9" fill="#D8382F"/><circle cx="96" cy="128" r="8" fill="#D8382F"/>` },
    window: { name: 'window', shape: 'square', d: 2, svg: () => `<rect x="35" y="35" width="130" height="130" fill="#BFE3FF" stroke="${INK}" stroke-width="6"/><path d="M100 35 V165 M35 100 H165" stroke="${INK}" stroke-width="5"/>` },
    door: { name: 'door', shape: 'rectangle', d: 2, svg: () => `<rect x="55" y="12" width="90" height="184" rx="3" fill="#C98A4A" stroke="${INK}" stroke-width="5"/><circle cx="128" cy="108" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` },
    kiteToy: { name: 'kite', shape: 'kite', d: 2, svg: () => svgInner(svg2d('kite', { color: '#7FD6C2' })) + `<path d="M100 15 V190 M40 75 H160" stroke="${INK}" stroke-width="2.5"/><path d="M100 190 q-18 10 0 18 q18 8 0 16" fill="none" stroke="${INK}" stroke-width="2.5"/>` }
  };
  const svgInner = (s) => s.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  function svgObject(id, o) { o = o || {}; const O = OBJECTS[id]; if (!O) return ''; const label = o.label || null; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}" height="${Math.round(o.size * 1.04)}"` : ''}${label ? ` role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>${O.svg()}</svg>`; }

  // ---------- composing shapes from pattern-block pieces (Shape Builder) ----------
  // each target is filled exactly by its pieces; every piece is drawn as its true polygon
  const H = (r, rot) => regular(6, rot).map(([x, y]) => [100 + (x - 100) * r / 84, 104 + (y - 104) * r / 84]);
  function hexPieces(kind) {
    const C = [100, 104], V = H(84, 30);
    if (kind === 'triangles') return V.map((p, i) => ['triangle', [C, p, V[(i + 1) % 6]]]);
    if (kind === 'rhombuses') return [0, 2, 4].map((i) => ['rhombus', [C, V[i], V[(i + 1) % 6], V[(i + 2) % 6]]]);
    if (kind === 'trapezoids') return [['trapezoid', [V[0], V[1], V[2], V[3]]], ['trapezoid', [V[3], V[4], V[5], V[0]]]];
    return [];
  }
  // trapezoid corners: long side from (16,140) to (184,140), short side 84 long on top
  const TRAP = () => [[16, 140], [58, 140 - 72.75], [142, 140 - 72.75], [184, 140]];
  const COMPOSE = {
    hexTriangles: { whole: 'hexagon', piece: 'triangle', n: 6, pieces: () => hexPieces('triangles') },
    hexRhombuses: { whole: 'hexagon', piece: 'rhombus', n: 3, pieces: () => hexPieces('rhombuses') },
    hexTrapezoids: { whole: 'hexagon', piece: 'trapezoid', n: 2, pieces: () => hexPieces('trapezoids') },
    squareTriangles: { whole: 'square', piece: 'triangle', n: 2, pieces: () => [['triangle', [[35, 35], [165, 35], [35, 165]]], ['triangle', [[165, 35], [165, 165], [35, 165]]]] },
    rectSquares: { whole: 'rectangle', piece: 'square', n: 2, pieces: () => [['square', [[15, 57], [100, 57], [100, 142], [15, 142]]], ['square', [[100, 57], [185, 57], [185, 142], [100, 142]]]] },
    squareSquares: { whole: 'square', piece: 'square', n: 4, pieces: () => [[35, 35], [100, 35], [35, 100], [100, 100]].map(([x, y]) => ['square', [[x, y], [x + 65, y], [x + 65, y + 65], [x, y + 65]]]) },
    // the top half of a hexagon, sitting on its long side (moved down so it is centred)
    trapTriangles: { whole: 'trapezoid', piece: 'triangle', n: 3, pieces: () => { const V = TRAP(), C = [100, 140]; return [['triangle', [V[0], C, V[1]]], ['triangle', [C, V[2], V[1]]], ['triangle', [C, V[3], V[2]]]]; }, outline: () => TRAP() }
  };
  const PIECE_COLORS = { triangle: '#7FD08A', rhombus: '#6FA8FF', trapezoid: '#FF8A7A', square: '#FFC34D' };
  // the outline of the whole (dashed) and the pieces placed so far (filled), so a child can build it step by step
  function svgCompose(id, placed, o) {
    o = o || {}; const C = COMPOSE[id]; if (!C) return '';
    const pieces = C.pieces(), outline = C.outline ? C.outline() : (C.whole === 'hexagon' ? H(84, 30) : C.whole === 'square' ? [[35, 35], [165, 35], [165, 165], [35, 165]] : [[15, 57], [185, 57], [185, 142], [15, 142]]);
    let g = `<polygon points="${outline.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="#FFFFFF" stroke="${INK}" stroke-width="3" stroke-dasharray="8 6"/>`;
    pieces.forEach(([k, pts], i) => { if (i < placed) g += `<polygon points="${pts.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${PIECE_COLORS[k]}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`; });
    const label = o.label || null;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}" height="${Math.round(o.size * 1.04)}"` : ''}${label ? ` role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>${g}</svg>`;
  }
  // a single pattern-block piece, for the piece tray
  function svgPiece(kind, o) { o = o || {}; const P = { triangle: regular(3), rhombus: [[100, 30], [150, 104], [100, 178], [50, 104]], trapezoid: [[60, 60], [140, 60], [180, 140], [20, 140]], square: [[45, 49], [155, 49], [155, 159], [45, 159]] }[kind]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}" height="${Math.round(o.size * 1.04)}"` : ''} aria-hidden="true"><polygon points="${P.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${PIECE_COLORS[kind]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`; }

  // ---------- tessellations and transformations (educational diagrams) ----------
  function svgTessellation(kind, o) {
    o = o || {}; let g = '';
    if (kind === 'square') for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) g += `<rect x="${12 + c * 44}" y="${16 + r * 44}" width="44" height="44" fill="${[FILLS.blue, FILLS.yellow][(r + c) % 2]}" stroke="${INK}" stroke-width="2.5"/>`;
    if (kind === 'triangle') for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const x = 10 + c * 22.5, y = 18 + r * 44, up = (r + c) % 2 === 0; g += `<polygon points="${up ? `${x},${y + 44} ${x + 22.5},${y} ${x + 45},${y + 44}` : `${x},${y} ${x + 45},${y} ${x + 22.5},${y + 44}`}" fill="${[FILLS.green, FILLS.pink][c % 2]}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`; }
    if (kind === 'hexagon') { const R = 24, w = Math.sqrt(3) * R; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const cx = 20 + c * w + (r % 2) * w / 2, cy = 22 + r * 1.5 * R; g += `<polygon points="${Array.from({ length: 6 }, (_, i) => { const a = (30 + i * 60) * DEG; return f1(cx + R * Math.cos(a)) + ',' + f1(cy + R * Math.sin(a)); }).join(' ')}" fill="${[FILLS.yellow, FILLS.orange, FILLS.teal][(r + c) % 3]}" stroke="${INK}" stroke-width="2.5"/>`; } }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}"` : ''}${o.label ? ` role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}><defs><clipPath id="tess-${kind}"><rect x="8" y="12" width="184" height="184" rx="10"/></clipPath></defs><g clip-path="url(#tess-${kind})">${g}</g><rect x="8" y="12" width="184" height="184" rx="10" fill="none" stroke="${INK}" stroke-width="3"/></svg>`;
  }
  // a shape and its image after a turn (rotation) or a flip (reflection across a dashed line)
  function svgTransform(kind, o) {
    o = o || {}; const base = [[30, 150], [30, 70], [70, 70], [70, 110], [55, 110], [55, 150]]; // an L shape: no symmetry, so turns and flips show
    const img = kind === 'flip' ? base.map(([x, y]) => [200 - x, y]) : kind === 'turn' ? base.map(([x, y]) => [100 + (104 - y) + 60, 104 + (x - 100) - 10]) : base.map(([x, y]) => [x + 100, y]);
    const poly = (P, c) => `<polygon points="${P.map((p) => f1(p[0]) + ',' + f1(p[1])).join(' ')}" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    const g = poly(base, FILLS.blue) + (kind === 'flip' ? `<line x1="100" y1="20" x2="100" y2="190" stroke="${RED}" stroke-width="3" stroke-dasharray="8 6"/>` : '') + poly(img, FILLS.orange);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 208"${o.size ? ` width="${o.size}"` : ''}${o.label ? ` role="img" aria-label="${o.label.replace(/"/g, '&quot;')}"` : ' aria-hidden="true"'}>${g}</svg>`;
  }

  const api = { INK, FILLS, COLOR_NAMES, POLY_NAMES, SHAPES_2D, SHAPES_3D, OBJECTS, COMPOSE, points2d, measure, measure3d, visible3d, symmetryLines, svg2d, svg3d, svgObject, svgCompose, svgPiece, svgTessellation, svgTransform };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TBShapes = api;
})(typeof window !== 'undefined' ? window : globalThis);
