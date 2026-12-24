  // ---------- drawing the moving figures: limbs, hands, cape, faces and Zuri's light ----------
  const rigImg = {};
  function rigArt(who) { if (!rigImg[who]) { const i = new Image(); i.decoding = 'async'; i.src = RIG[who].src; rigImg[who] = i; } return rigImg[who]; }
  // a soft tube with light from the upper left: dark edge, body colour, light side, shine
  function tube(g, pts, rs, col, more) {
    const N = 16, at = (u) => { const n = pts.length - 1, f = Math.min(n - 1e-6, u * n), i = Math.floor(f), v = f - i;
      const P = (k) => pts[Math.max(0, Math.min(n, k))], c = (d) => { const a = P(i - 1)[d], b = P(i)[d], e = P(i + 1)[d], h = P(i + 2)[d]; const m1 = (e - a) * .32, m2 = (h - b) * .32; return (2 * v ** 3 - 3 * v * v + 1) * b + (v ** 3 - 2 * v * v + v) * m1 + (3 * v * v - 2 * v ** 3) * e + (v ** 3 - v * v) * m2; };
      const rn = rs.length - 1, rf = Math.min(rn - 1e-6, u * rn), ri = Math.floor(rf); return [c(0), c(1), rs[ri] + (rs[ri + 1] - rs[ri]) * (rf - ri)]; };
    const u0 = (more && more[0]) || 0, u1 = (more && more[1]) || 1, path = [];
    for (let i = 0; i <= N; i++) path.push(at(u0 + (u1 - u0) * i / N));
    const pass = (k, dx, dy, c, al) => { g.globalAlpha = al; g.fillStyle = c; g.beginPath();
      const L = [], Q = []; path.forEach((q, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(N, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / h, ny = (b[0] - a[0]) / h, r = q[2] * k; L.push([q[0] + nx * r + dx * q[2], q[1] + ny * r + dy * q[2]]); Q.push([q[0] - nx * r + dx * q[2], q[1] - ny * r + dy * q[2]]); });
      L.concat(Q.reverse()).forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill();
      if (!more || !more[2]) [path[0], path[N]].forEach((q) => { g.beginPath(); g.arc(q[0] + dx * q[2], q[1] + dy * q[2], q[2] * k, 0, 7); g.fill(); }); g.globalAlpha = 1; };
    pass(1, 0, 0, col[0], 1); pass(.9, -.05, -.05, col[1], 1); pass(.56, -.2, -.2, col[2], .5); pass(.2, -.36, -.36, col[3], .5);
  }
  function rigPart(g, R, img, name, x, y, ang, pivot, flip, sx) {
    const q = R.parts[name]; g.save(); g.translate(x, y); g.rotate(ang * RAD); g.scale((flip ? -1 : 1) * (sx || 1), 1);
    g.drawImage(img, q[0], q[1], q[2], q[3], q[4] - pivot[0], q[5] - pivot[1], q[6], q[7]); g.restore();
  }
  // an open hand: palm, four fingers and a thumb. ang points along the forearm; side -1 or 1 puts the thumb inside
  function rigHand(g, x, y, ang, r, col, side, spread, fist) {
    g.save(); g.translate(x, y); g.rotate(ang);
    if (!fist) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * spread, l = r * (i === 0 || i === 3 ? 1.36 : 1.62); tube(g, [[r * .3, (i - 1.5) * r * .4], [Math.cos(a) * l * .7 + r * .2, Math.sin(a) * l * .7 + (i - 1.5) * r * .26], [Math.cos(a) * l + r * .2, Math.sin(a) * l + (i - 1.5) * r * .24]], [r * .3, r * .3, r * .25], col); }
    tube(g, [[r * -.25, side * r * .4], [r * .3, side * r * .92], [r * (fist ? .75 : .9), side * r * (fist ? .7 : 1.12)]], [r * .32, r * .31, r * .26], col);
    tube(g, [[-r * .35, 0], [r * .42, 0]], [r * .78, r * (fist ? .98 : .86)], col);
    if (fist) { g.strokeStyle = col[0]; g.globalAlpha = .55; g.lineWidth = r * .1; g.beginPath(); [-.45, 0, .45].forEach((k) => { g.moveTo(r * .7, k * r); g.lineTo(r * 1.25, k * r * .9); }); g.stroke(); g.globalAlpha = 1; }
    g.restore();
  }
  // ---- cape: a small cloth of points that hang, lag and swing. It hangs a little toward the body too, so it never
  // covers his face when he is upside down ----
  const CAPE_C = 5, CAPE_R = 7;
  function capeNew(R, P) { const c = { q: [] }; for (let r = 0; r < CAPE_R; r++) for (let i = 0; i < CAPE_C; i++) { const [x, y] = capeHome(R, P, r, i); c.q.push([x, y, x, y]); } for (let i = 0; i < 40; i++) capeStep(c, R, P, 1 / 60, 0); return c; }
  function capeHome(R, P, r, i) { const f = r / (CAPE_R - 1), u = i / (CAPE_C - 1) - .5, n = P.top, w = R.capeW * P.sq * (1 + 1.5 * f), [x, y] = rot2(u * w * 1.05, 26 + f * R.capeLen * .95 + Math.abs(u) * 22, P.chestA); return [n.x + x, n.y + y]; }
  function capeStep(c, R, P, dt, lift) {
    const [bx, by] = rot2(0, 1, P.chestA), G = 1500, seg = R.capeLen / (CAPE_R - 1);
    c.t = (c.t || 0) + dt;
    c.q.forEach((q, k) => { const r = Math.floor(k / CAPE_C), i = k % CAPE_C; if (!r) { const h = capeHome(R, P, 0, i); q[2] = q[0]; q[3] = q[1]; q[0] = h[0]; q[1] = h[1]; return; }
      const vx = (q[0] - q[2]) * .93, vy = (q[1] - q[3]) * .93; q[2] = q[0]; q[3] = q[1];
      const f = r / CAPE_R, wind = Math.sin(c.t * 2.6 + r * .7 + i * .5) * 110 * f, out = (i / (CAPE_C - 1) - .5) * 240 * f;
      q[0] += vx + (bx * G * .62 + wind + out) * dt * dt; q[1] += vy + (G * (.38 - lift * .75) + by * G * .62) * dt * dt;
      const h = capeHome(R, P, r, i), k2 = .10 - .075 * f; q[0] += (h[0] - q[0]) * k2; q[1] += (h[1] - q[1]) * k2; }); // it remembers its shape, so it never knots
    for (let it = 0; it < 5; it++) c.q.forEach((q, k) => { const r = Math.floor(k / CAPE_C), i = k % CAPE_C; if (!r) return;
      const pull = (o, len, s) => { const dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, m = (d - len) / d * s; q[0] -= dx * m; q[1] -= dy * m; };
      pull(c.q[k - CAPE_C], seg, .9); if (i) { const len = R.capeW * (1 + 1.5 * r / (CAPE_R - 1)) / (CAPE_C - 1); pull(c.q[k - 1], len, .3); } if (i < CAPE_C - 1) { const len = R.capeW * (1 + 1.5 * r / (CAPE_R - 1)) / (CAPE_C - 1); pull(c.q[k + 1], len, .3); }
      if (q[1] > 6) q[1] = 6; });
  }
  function capeDraw(g, c, R) {
    const P = (r, i) => c.q[r * CAPE_C + i], line = (pts, first) => { if (first) g.moveTo(pts[0][0], pts[0][1]); else g.lineTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length - 1; k++) { const mx = (pts[k][0] + pts[k + 1][0]) / 2, my = (pts[k][1] + pts[k + 1][1]) / 2; g.quadraticCurveTo(pts[k][0], pts[k][1], mx, my); } const e = pts[pts.length - 1]; g.lineTo(e[0], e[1]); };
    const col = (i) => Array.from({ length: CAPE_R }, (_, r) => P(r, i));
    const a = P(0, 0), z = P(CAPE_R - 1, 2), gr = g.createLinearGradient(a[0], a[1], z[0], z[1]); gr.addColorStop(0, R.cape[2]); gr.addColorStop(.45, R.cape[1]); gr.addColorStop(1, R.cape[0]);
    g.fillStyle = gr; g.beginPath(); line(col(0), true); const hem = Array.from({ length: CAPE_C }, (_, i) => P(CAPE_R - 1, i)); for (let i = 1; i < CAPE_C; i++) { const u = hem[i - 1], v = hem[i], p0 = P(CAPE_R - 2, i); g.quadraticCurveTo((u[0] + v[0]) / 2 + (p0[0] - v[0]) * .14, (u[1] + v[1]) / 2 + (p0[1] - v[1]) * .14, v[0], v[1]); } line(col(CAPE_C - 1).reverse()); g.closePath(); g.fill();
    g.save(); g.clip(); g.lineCap = 'round'; [1, 2, 3].forEach((i) => { g.strokeStyle = i === 2 ? R.cape[2] : R.cape[0]; g.globalAlpha = i === 2 ? .5 : .55; g.lineWidth = i === 2 ? 26 : 16; g.beginPath(); line(col(i), true); g.stroke(); }); g.restore();
    g.globalAlpha = 1; g.strokeStyle = R.cape[0]; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); line(col(0), true); g.stroke(); g.beginPath(); line(col(CAPE_C - 1), true); g.stroke();
  }
  // the child's own choice for Pip (hat, glasses...) is drawn from the same shapes as the still picture
  function accDraw(g, id) {
    if (!accDraw.c) accDraw.c = {}; if (!accDraw.c[id]) accDraw.c[id] = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + PIP_ACC[id] + '</svg>', 'image/svg+xml').querySelectorAll('path,circle,ellipse');
    accDraw.c[id].forEach((n) => { const v = (a, d) => n.getAttribute(a) || d, p = n.tagName === 'path' ? new Path2D(v('d')) : new Path2D(); if (n.tagName !== 'path') p.ellipse(+v('cx'), +v('cy'), +v('rx', v('r')), +v('ry', v('r')), 0, 0, 7);
      if (v('fill') !== 'none') { g.globalAlpha = +v('fill-opacity', 1); g.fillStyle = v('fill', '#000'); g.fill(p); g.globalAlpha = 1; } if (v('stroke')) { g.strokeStyle = v('stroke'); g.lineWidth = +v('stroke-width', 1); g.lineCap = v('stroke-linecap', 'butt'); g.lineJoin = v('stroke-linejoin', 'miter'); g.stroke(p); } });
  }
  function rigHead(g, R, who, img, P, t, acc) {
    const n = P.neck; g.save(); g.translate(n.x, n.y); g.rotate(P.headA * RAD); g.translate(-R.neck[0], -R.neck[1]);
    const q = R.parts.head; g.drawImage(img, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]);
    const blink = (t % 2.3) > 2.18, f = P.face;
    if (f !== 'open' || blink) R.eyes.forEach((e, i) => { g.save(); g.translate(e[0], e[1]); g.rotate(e[4] * RAD); g.beginPath(); g.ellipse(0, 0, e[2], e[3], 0, 0, 7); g.clip(); g.fillStyle = R.lid; g.strokeStyle = R.lash; g.lineWidth = e[2] * .2; g.lineCap = 'round';
      if (f === 'joy' && !blink) { g.fillRect(-60, -60, 120, 120); g.beginPath(); g.moveTo(-e[2] * .74, e[3] * .3); g.quadraticCurveTo(0, -e[3] * .75, e[2] * .74, e[3] * .3); g.stroke(); }
      else { const y = blink ? e[3] * .35 : -e[3] * .5, q = blink ? 0 : e[3] * .55 * (i ? -1 : 1), c = blink ? e[3] * .5 : 0; g.beginPath(); g.moveTo(-60, -90); g.lineTo(60, -90); g.lineTo(60, y + q); g.quadraticCurveTo(0, y + c, -60, y - q); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-60, y - q); g.quadraticCurveTo(0, y + c, 60, y + q); g.stroke(); if (blink) { g.fillRect(-60, y + e[3] * .3, 120, 90); } }
      g.restore(); });
    if (acc && PIP_ACC[acc]) { g.scale(1 / .2178, 1 / .2178); g.translate(-54.2, -2); accDraw(g, acc); }
    g.restore();
  }
  function rigBody(g, R, img, P) {
    // the shirt bends with the spine: thin bands, each turned to its own place on the curve
    const q = R.parts.body, up = R.neck[1] - R.pelvis[1], n = 30, sh = q[3] / n, dh = q[7] / n;
    for (let i = n - 1; i >= 0; i--) { const y = q[5] + i * dh, f = Math.max(-.25, Math.min(1.15, (y + dh / 2 - R.pelvis[1]) / up)), s = P.spine(Math.max(0, f)); let x = s.x, yy = s.y; if (f < 0) { const d = rot2(0, y + dh / 2 - R.pelvis[1], P.r); x += d[0]; yy += d[1]; }
      const cx = R.pelvis[0] + (R.neck[0] - R.pelvis[0]) * Math.max(0, f); g.save(); g.translate(x, yy); g.rotate((f < 0 ? P.r : s.a) * RAD); g.scale(P.sq, 1); g.drawImage(img, q[0], q[1] + i * sh, q[2], sh, q[4] - cx + P.w * 16 * Math.max(0, f), -dh / 2 - .8, q[6], dh + 1.6); g.restore(); }
  }
  function rigLeg(g, R, img, L, flip) {
    const d = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, T = R.r.thigh, C = R.r.calf, mid = [(L.hip[0] + L.knee[0]) / 2, (L.hip[1] + L.knee[1]) / 2];
    tube(g, [L.hip, mid, L.knee], [T[0], (T[0] + T[1]) / 2, T[1]], R.suit); tube(g, [L.knee, L.ankle], C, R.cuff || R.suit);
    // short leg (seen from the front): the shin is drawn shorter too, never bent out of shape
    const own = Math.hypot(R.ankle[0] - R.knee[0], R.ankle[1] - R.knee[1]), now = Math.hypot(L.ankle[0] - L.knee[0], L.ankle[1] - L.knee[1]), a0 = Math.atan2(R.ankle[1] - R.knee[1], (R.ankle[0] - R.knee[0]) * (flip ? -1 : 1)) / RAD;
    g.save(); g.translate(L.knee[0], L.knee[1]); g.rotate((d(L.knee, L.ankle) - a0) * RAD); g.scale(now / own, now / own); rigPart(g, R, img, 'shin', 0, 0, 0, R.knee, flip); g.restore();
    rigPart(g, R, img, 'foot', L.ankle[0], L.ankle[1], L.ang, R.footAt, flip);
  }
  function rigArm(g, R, A, i, who, fist) {
    const r = R.r.arm; tube(g, [A.sh, A.elbow, A.hand], [r[0], r[1], r[2]], R.suit);
    if (R.cuff) tube(g, [A.sh, A.elbow, A.hand], [r[0] + 3, r[1] + 3, r[2] + 4], R.cuff, [.66, .94, true]);
    const a = Math.atan2(A.hand[1] - A.elbow[1], A.hand[0] - A.elbow[0]); rigHand(g, A.hand[0] + Math.cos(a) * R.r.hand * .7, A.hand[1] + Math.sin(a) * R.r.hand * .7, a, R.r.hand, R.glove[i], (i ? -1 : 1) * (Math.cos(a) < 0 ? -1 : 1) * (A.hand[1] < A.sh[1] ? -1 : 1), .3, fist);
  }
  function rigFigure(g, who, P, cape, t, opts) {
    const R = RIG[who], img = rigArt(who), back = [0, 1].filter((i) => !P.front[i]);
    g.save(); g.globalAlpha = .2; g.fillStyle = '#000'; const lift = Math.max(0, -Math.max(P.legs[0].sole[1], P.legs[1].sole[1])); g.beginPath(); g.ellipse(P.p[0], 6, 190 * Math.max(.4, 1 - lift / 500), 20 * Math.max(.4, 1 - lift / 500), 0, 0, 7); g.fill(); g.restore();
    capeDraw(g, cape, R);
    // farther leg first: the one standing higher on the floor's grid, unless it is kicking in front
    const L = P.legs, first = L[0].sole[1] <= L[1].sole[1] && L[0].flat > .3 ? 0 : L[1].flat < .2 ? 0 : L[0].flat < .2 ? 1 : 1;
    rigLeg(g, R, img, L[first], first === 1); rigLeg(g, R, img, L[1 - first], first === 0);
    rigBody(g, R, img, P);
    back.forEach((i) => rigArm(g, R, P.arms[i], i, who, opts && opts.fist && opts.fist[i]));
    rigHead(g, R, who, img, P, t, opts && opts.acc);
    [0, 1].filter((i) => P.front[i]).forEach((i) => rigArm(g, R, P.arms[i], i, who, opts && opts.fist && opts.fist[i]));
  }
