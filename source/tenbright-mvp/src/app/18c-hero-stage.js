  // ---------- Zuri's light: gathered between her hands, let go as a triangle, a square and a hexagon ----------
  // Everything swells and fades over a quarter of a second or more: nothing blinks or flashes (hard rule 8).
  const SPARK_COL = [['#FFE27A', '#F2A51E'], ['#8BE9FF', '#1E9BE0'], ['#F0B4FF', '#A65BEA']];
  const smooth = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const SHAPE_AT = [[[0, -1], [.92, .72], [-.92, .72]], [[-.78, -.78], [.78, -.78], [.78, .78], [-.78, .78]], [[0, -1], [.87, -.5], [.87, .5], [0, 1], [-.87, .5], [-.87, -.5]]];
  function sparkNew(who, act) { const fx = RIG_ACTS[who][act].fx; if (!fx) return null; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return { fx, trail: [[], []], from: {}, bits: Array.from({ length: 22 }, () => [rnd() * 6.283, 150 + rnd() * 230, rnd(), 5 + rnd() * 7, Math.floor(rnd() * 3)]), dust: Array.from({ length: 16 }, () => [rnd() * 6.283, .5 + rnd() * .8, rnd(), 5 + rnd() * 6, Math.floor(rnd() * 3)]) }; }
  const sparkHands = (P) => P.arms.map((A) => { const a = Math.atan2(A.hand[1] - A.elbow[1], A.hand[0] - A.elbow[0]); return [A.hand[0] + Math.cos(a) * 34, A.hand[1] + Math.sin(a) * 34]; });
  function sparkStep(s, P, t) { if (!s) return; const h = sparkHands(P), [a, b, w] = s.fx.ribbon; [0, 1].forEach((i) => { if (t > a && t < b && w.includes(i ? 'r' : 'l')) s.trail[i].push([h[i][0], h[i][1], t]); while (s.trail[i].length && t - s.trail[i][0][2] > .62) s.trail[i].shift(); });
    s.fx.shapes.forEach((q, i) => { if (t >= q[0] && !s.from[i]) { const lead = w === 'l' ? 0 : q[2] > 0 ? 1 : 0; s.from[i] = h[lead].slice(); } }); }
  function glow(g, x, y, r, col, al) { if (r <= 0 || al <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#FFFFFF'); q.addColorStop(.28, col); q.addColorStop(1, col + '00'); g.globalAlpha = al; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }
  const sparkEnd = (s) => Math.max(...s.fx.shapes.map((q) => q[0])) + 1.15;
  // behind her: the pool of light on the floor and the soft wave it sends out
  function sparkBack(g, s, P, t) {
    if (!s) return; const [c0, c1] = s.fx.charge, k = smooth(c0, c1, t) * (1 - smooth(c1 + .1, c1 + .6, t)) + .5 * smooth(c1, c1 + .3, t) * (1 - smooth(sparkEnd(s) - .5, sparkEnd(s), t));
    g.save(); g.scale(1, .16); glow(g, P.p[0], 30, 420, '#6FD9FF', .55 * k); g.restore();
    const u = (t - s.fx.ring) / .95; if (u > 0 && u < 1) { const e = 1 - (1 - u) * (1 - u); g.lineWidth = 26 * (1 - u) + 4; g.strokeStyle = '#8BE9FF'; g.globalAlpha = .8 * (1 - u); g.beginPath(); g.ellipse(P.p[0], -4, 60 + 470 * e, 12 + 78 * e, 0, 0, 7); g.stroke();
      s.dust.forEach((d) => { const x = P.p[0] + Math.cos(d[0]) * (90 + 430 * e * d[1]), y = -10 - Math.sin(u * 3.14) * 120 * d[2]; g.globalAlpha = .9 * (1 - u); g.fillStyle = SPARK_COL[d[4]][0]; g.beginPath(); g.arc(x, y, d[3], 0, 7); g.fill(); }); g.globalAlpha = 1; }
  }
  function sparkFront(g, s, P, t) {
    if (!s) return; const h = sparkHands(P), [c0, c1] = s.fx.charge, mid = [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2];
    const ch = smooth(c0 - .15, c1, t) * (1 - smooth(c1 + .02, c1 + .26, t)), hand = Math.max(ch, smooth(c1, c1 + .2, t) * (1 - smooth(s.fx.ribbon[1], s.fx.ribbon[1] + .5, t)));
    // light drawn in from all around her, on curved paths that end between her hands
    if (t > c0 - .1 && t < c1 + .15) s.bits.forEach((b) => { const u = ((t - c0) / (c1 - c0) * 1.25 + b[2]) % 1, r = b[1] * (1 - u) * (1 - u), a = b[0] + u * 2.2, al = ch * Math.sin(Math.min(1, u * 1.15) * 3.14); if (al <= .02) return; g.globalAlpha = al; g.fillStyle = SPARK_COL[b[4]][0]; g.beginPath(); g.arc(mid[0] + Math.cos(a) * r, mid[1] + Math.sin(a) * r * .8, b[3] * (.5 + .5 * (1 - u)), 0, 7); g.fill(); });
    g.globalAlpha = 1; if (ch > 0) glow(g, mid[0], mid[1], 40 + 105 * ch, '#7FE3FF', .92 * ch);
    // the ribbon of light behind her hand
    s.trail.forEach((tr, i) => { if (tr.length < 3) return; for (let j = 1; j < tr.length; j++) { const u = 1 - (t - tr[j][2]) / .62; if (u <= 0) continue; g.lineCap = 'round'; g.strokeStyle = SPARK_COL[1][1]; g.globalAlpha = .45 * u; g.lineWidth = 34 * u + 2; g.beginPath(); g.moveTo(tr[j - 1][0], tr[j - 1][1]); g.lineTo(tr[j][0], tr[j][1]); g.stroke(); g.strokeStyle = '#D8F7FF'; g.globalAlpha = .9 * u; g.lineWidth = 13 * u + 1; g.stroke(); } g.globalAlpha = 1; });
    h.forEach((q, i) => { if (s.fx.ribbon[2].includes(i ? 'r' : 'l') || ch > 0) glow(g, q[0], q[1], 34 + 22 * hand, '#7FE3FF', .8 * hand); });
    // the shapes: from her hand to their place, a slow turn, a small bob, then they fade upward
    const end = sparkEnd(s); s.fx.shapes.forEach((q, i) => { const f = s.from[i]; if (!f || t < q[0]) return; const u = smooth(q[0], q[0] + .5, t), out = smooth(end - .42, end, t), al = Math.min(1, (t - q[0]) / .22) * (1 - out); if (al <= 0) return;
      const arc = Math.sin(u * 3.14) * 90 * (q[2] < 0 ? -1 : 1), x = f[0] + (q[2] - f[0]) * u + arc * .4, y = f[1] + (q[3] - f[1]) * u - Math.sin(u * 3.14) * 60 + Math.sin(t * 3.2 + i) * 10 * u - out * 90, sz = 26 + 74 * u, turn = (1 - u) * -1.6 + Math.sin(t * 1.7 + i) * .09, C = SPARK_COL[q[1]];
      glow(g, x, y, sz * 1.9, C[0], .38 * al); g.save(); g.translate(x, y); g.rotate(turn); g.scale(sz, sz); g.beginPath(); SHAPE_AT[q[1]].forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.lineJoin = 'round';
      g.globalAlpha = .34 * al; g.fillStyle = C[0]; g.fill(); g.globalAlpha = al; g.strokeStyle = C[1]; g.lineWidth = .3; g.stroke(); g.strokeStyle = C[0]; g.lineWidth = .15; g.stroke(); g.restore(); g.globalAlpha = 1; });
  }

  // ---------- the stage: one canvas over the still picture while a move plays ----------
  // The still picture keeps its place and its size, so nothing on the page moves. A redraw of the page (typing, a new
  // sentence) does not cut a move short: the canvas finds the figure again. Pause and a hidden tab stop the clock.
  const RIGS = { run: null, bag: {}, slow: false, frames: 0, ms: 0 };
  const RIG_VIEW = { x0: -500, x1: 500, top: 1330 };
  function rigNext(who) { // every move once, in a mixed order, before any comes back
    const all = who === 'pip' ? ['au', 'meia', 'queixada', 'esquiva', 'cocorinha'] : ['burst', 'leap', 'dance'];
    let b = RIGS.bag[who]; if (!b || !b.length) { b = all.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b[0] === RIGS['last' + who]) b.push(b.shift()); RIGS.bag[who] = b; }
    return (RIGS['last' + who] = b.shift());
  }
  const rigSlot = (el) => { const p = el.closest('.pip-dive') ? null : el.closest('.buddy, .pip-fig, .end, .pip-poke, .look-preview, .intro-duo, .it-guide, .w2-guide, .hero-pip'); return p ? '.' + p.classList[0] : null; };
  const rigFind = (R) => { const q = R.who === 'pip' ? 'svg.pip' : '.zuri'; return (R.slot && document.querySelector(R.slot + ' ' + q)) || null; };
  // where the figure stands on screen: k pixels per unit, x and y of its place on the floor
  function rigPlace(R) {
    const r = R.el.getBoundingClientRect(); if (!r.width || !r.height) return null; const st = RIG[R.who].still;
    if (R.who === 'zuri') { const k = r.height / st.h; return { k, x: r.left + st.x * k, y: r.top + st.floor * k }; }
    const s = Math.min(r.width / 210, r.height / 200), k = s * .2178; return { k, x: r.left + (r.width - 210 * s) / 2 + (54.2 * s + st.x * k), y: r.top + (r.height - 200 * s) / 2 + 2 * s + st.floor * k };
  }
  function rigStop() { const R = RIGS.run; if (!R) return; RIGS.run = null; cancelAnimationFrame(R.raf); if (R.el) R.el.classList.remove('rig-on'); R.cv.width = R.cv.height = 0; R.cv.remove(); if (R.onEnd) R.onEnd(); }
  function playRig(el, who, act, opts) {
    rigStop(); opts = opts || {}; const img = rigArt(who); if (!el || animLevel() !== 'full' || !RIG_ACTS[who][act]) return false;
    if (!img.complete || !img.naturalWidth) return false; // art still loading: the still picture's own small nod plays instead
    const r = el.getBoundingClientRect(); if (act === 'au' && r.left + r.width / 2 > innerWidth / 2) act = 'auBack';
    const cv = document.createElement('canvas'); cv.className = 'rig-cv' + (opts.dive ? ' in-dive' : ''); cv.setAttribute('aria-hidden', 'true');
    const A = RIG_ACTS[who][act], R = { el, who, act, A, cv, t: 0, slot: rigSlot(el), cape: capeNew(RIG[who], rigPose(who, act, 0)), fx: who === 'zuri' ? sparkNew(who, act) : null, acc: '', onEnd: opts.onEnd, view: view.name, x0: A.x0 || RIG_VIEW.x0, x1: A.x1 || RIG_VIEW.x1 };
    if (who === 'pip') { const ch = S.activeChild ? child() : null, look = opts.look || (ch && ch.look) || {}; R.acc = PIP_ACC[look.acc] ? look.acc : ''; }
    document.body.appendChild(cv); el.classList.add('rig-on'); RIGS.run = R; RIGS.frames = 0; RIGS.ms = 0; RIGS.count = (RIGS.count || 0) + 1; rigFrame(R, 0); let last = 0;
    const loop = (now) => { if (RIGS.run !== R) return; R.raf = requestAnimationFrame(loop); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      if (PAUSE.on || document.hidden) return; if (animLevel() !== 'full') { rigStop(); return; }
      if (!R.el.isConnected) { R.el = rigFind(R); if (!R.el || view.name !== R.view) { rigStop(); return; } }
      R.el.classList.add('rig-on'); R.t += dt; if (R.t >= A.len) { rigStop(); return; } rigFrame(R, dt); };
    R.raf = requestAnimationFrame(loop); return true;
  }
  function rigFrame(R, dt) {
    const t0 = performance.now(), pl = rigPlace(R); if (!pl) return; const { k, x, y } = pl, cv = R.cv, dpr = Math.min(RIGS.slow ? 1 : 2, window.devicePixelRatio || 1);
    const w = Math.ceil((R.x1 - R.x0) * k), h = Math.ceil((RIG_VIEW.top + 70) * k), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    cv.style.transform = `translate3d(${(x + R.x0 * k).toFixed(1)}px, ${(y - RIG_VIEW.top * k).toFixed(1)}px, 0)`;
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k * dpr, 0, 0, k * dpr, -R.x0 * k * dpr, RIG_VIEW.top * k * dpr);
    const P = rigPose(R.who, R.act, R.t), steps = Math.max(1, Math.round(dt * 60)); for (let i = 0; i < steps && dt; i++) capeStep(R.cape, RIG[R.who], P, 1 / 60, 0);
    if (R.fx) { sparkStep(R.fx, P, R.t); sparkBack(g, R.fx, P, R.t); } rigFigure(g, R.who, P, R.cape, R.t, { acc: R.acc }); if (R.fx) sparkFront(g, R.fx, P, R.t);
    // a slow device draws at single density instead of dropping frames
    if (dt) { RIGS.frames++; RIGS.ms += performance.now() - t0; if (RIGS.frames === 12 && RIGS.ms / 12 > 9) RIGS.slow = true; }
  }
  // after each redraw: the figure that is celebrating gets its move (a redraw while a move plays leaves it alone)
  function rigAfterRender(kind) {
    if (animLevel() !== 'full') { rigStop(); return; } if (view.name !== 'who' && view.name !== 'welcome') { rigArt('pip'); rigArt('zuri'); }
    if (!/^(capo|dance|cheer|proud)/.test(kind || '')) return;
    const z = app.querySelector('.zuri.z-spark'), p = app.querySelector('svg.pip[class*=" r-capo"], .end svg.pip.mood-dance.r-dance');
    if (p) playRig(p, 'pip', kind === 'dance' ? 'roda' : FX.act || 'ginga'); else if (z && /^(capo|dance|cheer)/.test(kind)) playRig(z, 'zuri', kind === 'dance' ? 'leap' : rigNext('zuri'));
  }
