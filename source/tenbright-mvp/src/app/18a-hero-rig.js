  // ---------- the moving figures (owner's quality directive, Dec 24, 2026) ----------
  // Until now a move turned or squeezed one flat picture, so no arm or leg ever moved. Here Pip and Zuri have a skeleton:
  // head, body, shins and feet are cut from the owner's art (tools/art/rig.py), sleeves, legs, hands and cape are drawn in
  // the same colours. A move is a short list of key poses (time, hips, lean, feet, hands); everything between is worked out
  // here: elbows and knees from the bone lengths, feet that stay where they are planted, a cape that follows. Drawn on one
  // small canvas over the still picture for a few seconds, then the still picture is back. No key pose stores or reads
  // anything about the child. See docs/animation-system.md.
  // Units: pixels of the owner's art. x: 0 is the middle, right is +. y: 0 is the floor, up is -. Angles in degrees.
  const RIG = {
    pip: {
      src: 'art/pip-rig.webp', still: { x: 285, floor: 893, h: 900 },
      parts: { head: [0, 0, 210, 221, 118, 0, 338, 356], body: [214, 0, 131, 205, 160, 314, 212, 330], shin: [349, 0, 87, 79, 62, 684, 140, 128], foot: [440, 0, 84, 73, 22, 780, 136, 118] },
      pelvis: [287, 600], neck: [285, 352], sh: [[200, 420], [360, 424]], hip: [[256, 612], [324, 612]],
      thigh: 108, shin: 112, upper: 92, fore: 86, footH: 87, knee: [142, 696], ankle: [100, 806], footAt: [96, 806],
      r: { thigh: [50, 43], calf: [41, 37], arm: [34, 29, 26], hand: 28 },
      suit: ['#0A2A9A', '#1B4FDB', '#4A86FF', '#A9C8FF'], glove: [['#0A2A9A', '#1D54E2', '#4A86FF', '#A9C8FF'], ['#0A2A9A', '#1D54E2', '#4A86FF', '#A9C8FF']],
      cape: ['#FFD23F', '#F29A1F', '#B9640C'], capeLen: 300, capeW: 118, eyes: [[257, 206, 38, 39, 0], [361, 237, 29, 38, 10]], lid: '#EFAF72', lash: '#2A1408'
    },
    zuri: {
      src: 'art/zuri-rig.webp', still: { x: 400, floor: 1088, h: 1100 },
      parts: { head: [0, 0, 255, 234, 100, 0, 412, 378], body: [259, 0, 114, 217, 296, 358, 184, 350], shin: [377, 0, 82, 103, 134, 842, 132, 166], foot: [463, 0, 73, 74, 106, 974, 118, 120] },
      pelvis: [400, 655], neck: [408, 384], sh: [[326, 412], [458, 436]], hip: [[352, 676], [438, 676]],
      thigh: 160, shin: 172, upper: 112, fore: 104, footH: 88, knee: [234, 836], ankle: [174, 1000], footAt: [172, 1000],
      r: { thigh: [50, 37], calf: [33, 27], arm: [31, 25, 21], hand: 21 },
      suit: ['#05198C', '#1040D8', '#3D7BFF', '#9CC4FF'], glove: [['#5A2C14', '#A65E33', '#CF8450', '#F0B98C'], ['#04156E', '#0C37B4', '#2F66E8', '#8FB4FF']], cuff: ['#7A4A06', '#D9971C', '#FFD35A', '#FFF3BE'],
      cape: ['#FFC93A', '#DE8E10', '#8F5405'], capeLen: 400, capeW: 120, eyes: [[353, 273, 34, 31, -6], [457, 250, 26, 32, -8]], lid: '#C26A38', lash: '#1E0D06'
    }
  };
  const RAD = Math.PI / 180;
  const rot2 = (x, y, a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c - y * s, x * s + y * c]; };
  // smooth curve through the keys that never overshoots: equal neighbours stay exactly equal, so a planted foot never slides
  function rigCurve(ts, vs, t) {
    const n = ts.length; if (t <= ts[0]) return vs[0]; if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const d = (k) => (vs[k + 1] - vs[k]) / (ts[k + 1] - ts[k]);
    const m = (k) => { if (k <= 0 || k >= n - 1) return 0; const a = d(k - 1), b = d(k); if (a * b <= 0) return 0; const h0 = ts[k] - ts[k - 1], h1 = ts[k + 1] - ts[k], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * vs[i + 1] + (u3 - u2) * h * m(i + 1);
  }
  // Key pose: t seconds · p hips [x, y] · r lean · b bend of the upper body on top of it · h head turn against the body
  // · w shoulders turned (-1..1) · lf, rf left and right foot (as we see them) [x, y, flat 0..1, knee -1..1, place]
  // · lh, rh hands [x, y, elbow -1..1, place] · place 'w' (or none) is the floor's grid, 's' from the shoulder or hip and
  // turning with the body · a arm reach, n chin tucked (only while he stands
  // on his hands) · f face (open, focus, joy) · o hands in front of the face [left, right]
  const mirrorPose = (k) => { const fx = (a) => a && [-a[0], a[1], a[2], ...a.slice(3)], ft = (a) => a && [-a[0], a[1], a[2], -a[3], a[4]], hd = (a) => a && [-a[0], a[1], -a[2], a[3]];
    return Object.assign({}, k, { p: fx(k.p), r: -(k.r || 0), b: -(k.b || 0), h: -(k.h || 0), w: -(k.w || 0), lf: ft(k.rf), rf: ft(k.lf), lh: hd(k.rh), rh: hd(k.lh), o: k.o ? [k.o[1], k.o[0]] : undefined }); };
  const at = (t, k, more) => Object.assign({}, k, more || {}, { t });

  // ---- Pip's capoeira. Every combination starts from and comes back to the ginga, as in a real roda, and nobody is hit. ----
  const PIP_HERO = { p: [2, -292], r: 0, b: 0, h: 0, w: 0, lf: [-190, 0, 1, -.35], rf: [-12, -48, .55, .9], lh: [-60, 18, -.5, 's'], rh: [52, 84, .8, 's'], f: 'open', o: [1, 0] };
  // ginga: weight over the front leg, the other leg back on its toes, the arm of the back leg guards the face
  const GINGA_R = { p: [-62, -262], r: 7, b: 6, h: -9, w: .35, lf: [-128, 0, 1, -.75], rf: [168, -46, .35, .35], lh: [-112, 70, -.6, 's'], rh: [-86, -84, .8, 's'], f: 'open', o: [0, 1] };
  const GINGA_L = mirrorPose(GINGA_R);
  const GINGA_M = { p: [0, -250], r: 0, b: 0, h: 0, w: 0, lf: [-140, 0, 1, -.8], rf: [140, 0, 1, .8], lh: [-52, 62, -.8, 's'], rh: [52, 62, .8, 's'], f: 'open', o: [0, 0] };
  const COCORINHA = { p: [0, -146], r: 5, b: 9, h: -8, w: .1, lf: [-96, 0, 1, -1], rf: [96, 0, 1, 1], lh: [-214, 8, -.25, 'w'], rh: [-92, -88, .8, 's'], f: 'focus', o: [0, 1] };
  const ESQUIVA = { p: [-70, -176], r: -20, b: -20, h: 16, w: -.3, lf: [-168, 0, 1, -1], rf: [208, 0, 1, .35], lh: [-272, -4, -.35, 'w'], rh: [-98, -84, .8, 's'], f: 'focus', o: [0, 1] };
  const LEGS_OPEN = { lf: [-150, 218, 0, -.35, 's'], rf: [150, 218, 0, .35, 's'] };
  const step = (t0, seq) => { let t = t0; return seq.map(([d, k, m]) => at(t += d, k, m)); };
  // one leg's circle: the foot's place around the hip, degrees from straight down (+ is to our right), at almost full leg length
  const swing = (deg, len) => [Math.sin(deg * RAD) * (len || 296), Math.cos(deg * RAD) * (len || 296), 0, .12, 's'];
  const PIP_ACTS = {
    // aú: hand, hand, foot, foot, along one line; the head looks out, legs open and softly bent
    au: { name: 'aú', keys: [at(0, PIP_HERO), ...step(0, [[.34, GINGA_L], [.34, GINGA_M], [.24, GINGA_M, { p: [34, -232], r: 16, b: 10, h: -8, lh: [-70, -80, -.4, 's'], rh: [96, 60, .5, 's'] }],
      [.21, { p: [112, -270], r: 66, b: 14, h: -34, w: 0, lf: [-150, -96, 0, .3], rf: [118, 0, 1, .5], lh: [-40, -128, -.2, 's'], rh: [252, 26, .12, 'w'], a: 1.1, n: 0, f: 'open', o: [0, 0] }],
      [.155, Object.assign({ p: [196, -352], r: 106, b: 10, h: -56, w: 0, lh: [396, 26, -.12, 'w'], rh: [252, 26, .12, 'w'], a: 1.2, n: 30, f: 'open', o: [0, 0] }, LEGS_OPEN)],
      [.155, Object.assign({ p: [264, -418], r: 146, b: 4, h: -78, w: 0, lh: [396, 26, -.12, 'w'], rh: [252, 26, .12, 'w'], a: 1.24, n: 62, f: 'open', o: [0, 0] }, LEGS_OPEN)],
      [.155, Object.assign({ p: [326, -436], r: 184, b: 0, h: -62, w: 0, lh: [396, 26, -.12, 'w'], rh: [252, 26, .12, 'w'], a: 1.24, n: 76, f: 'open', o: [0, 0] }, LEGS_OPEN)],
      [.155, Object.assign({ p: [392, -414], r: 222, b: -4, h: -10, w: 0, lh: [396, 26, -.12, 'w'], rh: [252, 20, .12, 'w'], a: 1.24, n: 50, f: 'open', o: [0, 0] }, LEGS_OPEN)],
      [.155, Object.assign({ p: [452, -346], r: 262, b: -10, h: 16, w: 0, lh: [396, 26, -.12, 'w'], rh: [282, -80, .2, 'w'], a: 1.16, n: 16, f: 'open', o: [0, 0] }, LEGS_OPEN)],
      [.19, { p: [512, -262], r: 306, b: -14, h: 6, w: 0, lf: [526, 0, 1, .7], rf: [690, -130, 0, .3], lh: [398, -24, -.2, 'w'], rh: [60, -120, .3, 's'], a: 1.05, n: 0, f: 'open', o: [0, 0] }],
      [.23, { p: [582, -234], r: 352, b: 0, h: 0, w: 0, lf: [470, 0, 1, -.85], rf: [702, 0, 1, .85], lh: [-70, 40, -.8, 's'], rh: [70, 40, .8, 's'], f: 'joy', o: [0, 0] }],
      [.26, { p: [586, -270], r: 360, b: 0, h: 0, w: 0, lf: [470, 0, 1, -.6], rf: [702, 0, 1, .6], lh: [-90, -96, -.6, 's'], rh: [90, -96, .6, 's'], f: 'joy', o: [0, 0] }]])] },
    // meia-lua de frente: the back leg swings in from the outside, over in front, and lands across
    meia: { name: 'meia-lua de frente', keys: [at(0, PIP_HERO), ...step(0, [[.34, GINGA_L], [.32, GINGA_M], [.32, GINGA_R], [.14, GINGA_R, { p: [-74, -250], r: 3 }],
      [.15, { p: [-74, -272], r: -5, b: -4, h: 4, w: -.2, lf: [-128, 0, 1, -.5], rf: swing(62), lh: [-108, 24, -.5, 's'], rh: [88, 44, .5, 's'], f: 'focus', o: [0, 0] }],
      [.12, { p: [-76, -282], r: -10, b: -6, h: 8, w: -.35, lf: [-128, 0, 1, -.4], rf: swing(112), lh: [-112, 8, -.5, 's'], rh: [96, 20, .5, 's'], f: 'focus', o: [0, 0] }],
      [.12, { p: [-78, -284], r: -8, b: -6, h: 8, w: .1, lf: [-128, 0, 1, -.35], rf: swing(172, 270), lh: [-116, 14, -.5, 's'], rh: [104, 10, .5, 's'], f: 'open', o: [0, 0] }],
      [.12, { p: [-76, -280], r: 4, b: 0, h: 0, w: .5, lf: [-128, 0, 1, -.4], rf: swing(236, 262), lh: [-106, 30, -.5, 's'], rh: [110, 20, .5, 's'], f: 'open', o: [0, 0] }],
      [.15, { p: [-64, -268], r: 9, b: 4, h: -6, w: .5, lf: [-128, 0, 1, -.6], rf: swing(304, 268), lh: [-96, 50, -.6, 's'], rh: [94, 40, .6, 's'], f: 'open', o: [0, 0] }],
      [.16, { p: [-40, -254], r: 6, b: 4, h: -6, w: .3, lf: [-128, 0, 1, -.7], rf: [-20, 5, 1, .5], lh: [-80, 60, -.7, 's'], rh: [70, 50, .7, 's'], f: 'open', o: [0, 0] }],
      [.3, GINGA_R, { f: 'joy' }]])] },
    // queixada: step across, then the leg opens from the inside out
    queixada: { name: 'queixada', keys: [at(0, PIP_HERO), ...step(0, [[.34, GINGA_L], [.32, GINGA_M],
      [.3, { p: [-34, -256], r: 5, b: 6, h: -8, w: .7, lf: [-140, 0, 1, -.7], rf: [-36, 5, 1, .4], lh: [-60, 60, -.8, 's'], rh: [-40, 30, .8, 's'], f: 'focus', o: [0, 1] }],
      [.17, { p: [-62, -262], r: 8, b: 6, h: -8, w: .8, lf: [-140, 0, 1, -.6], rf: swing(-52, 262), lh: [-80, 40, -.7, 's'], rh: [-20, 40, .8, 's'], f: 'focus', o: [0, 0] }],
      [.12, { p: [-70, -276], r: 2, b: 0, h: -2, w: .5, lf: [-140, 0, 1, -.45], rf: swing(-116, 262), lh: [-104, 24, -.6, 's'], rh: [50, 40, .8, 's'], f: 'focus', o: [0, 0] }],
      [.12, { p: [-76, -284], r: -8, b: -6, h: 6, w: 0, lf: [-140, 0, 1, -.4], rf: swing(-182, 272), lh: [-116, 10, -.5, 's'], rh: [100, 20, .6, 's'], f: 'open', o: [0, 0] }],
      [.12, { p: [-78, -282], r: -12, b: -8, h: 9, w: -.5, lf: [-140, 0, 1, -.4], rf: swing(-242, 294), lh: [-116, 20, -.5, 's'], rh: [112, 20, .5, 's'], f: 'open', o: [0, 0] }],
      [.15, { p: [-72, -270], r: -5, b: -2, h: 4, w: -.3, lf: [-140, 0, 1, -.55], rf: swing(-298, 296), lh: [-104, 50, -.6, 's'], rh: [96, 50, .6, 's'], f: 'open', o: [0, 0] }],
      [.2, GINGA_R, { lf: [-140, 0, 1, -.75] }], [.3, GINGA_M, { lf: [-140, 0, 1, -.75], f: 'joy' }]])] },
    // esquiva: he leans low out of the way, one hand by the floor, the other guarding his face, and comes up smiling
    esquiva: { name: 'esquiva', keys: [at(0, PIP_HERO), ...step(0, [[.34, GINGA_R], [.3, GINGA_M], [.3, ESQUIVA], [.26, ESQUIVA, { p: [-76, -168] }], [.32, GINGA_M], [.3, mirrorPose(ESQUIVA)], [.26, mirrorPose(ESQUIVA), { p: [76, -168] }], [.34, GINGA_M, { f: 'joy' }]])] },
    // cocorinha: a low squat with both heels down, then he springs up
    cocorinha: { name: 'cocorinha', keys: [at(0, PIP_HERO), ...step(0, [[.34, GINGA_L], [.32, GINGA_M], [.28, COCORINHA], [.34, COCORINHA, { p: [0, -140] }],
      [.24, GINGA_M, { p: [0, -300], lf: [-96, 0, 1, -.5], rf: [96, 0, 1, .5], lh: [-70, -96, -.5, 's'], rh: [70, -96, .5, 's'], f: 'joy' }],
      [.17, { p: [0, -392], r: 0, b: 0, h: 0, w: 0, lf: [-120, -96, .3, -.7], rf: [120, -96, .3, .7], lh: [-86, -110, -.4, 's'], rh: [86, -110, .4, 's'], f: 'joy', o: [0, 0] }],
      [.19, GINGA_M, { p: [0, -236], lf: [-124, 0, 1, -.8], rf: [124, 0, 1, .8], f: 'joy' }], [.22, GINGA_M, { lf: [-124, 0, 1, -.7], rf: [124, 0, 1, .7], p: [0, -266], f: 'joy' }]])] }
  };
  // the celebration at the end of a session: a small roda, one movement flowing into the next
  PIP_ACTS.roda = { name: 'roda', keys: (() => {
    const out = [at(0, PIP_HERO)]; let t = 0; const add = (seq) => { const k = step(t, seq); out.push(...k); t = k[k.length - 1].t; };
    add([[.4, GINGA_L], [.36, GINGA_M], [.36, GINGA_R], [.36, GINGA_M], [.36, GINGA_L], [.36, GINGA_M]]);
    const cut = (a, from, to) => { const ks = PIP_ACTS[a].keys.slice(from, to); ks.forEach((k, i) => { const d = i ? k.t - ks[i - 1].t : .32; out.push(at(t += d, k)); }); };
    cut('meia', 3, 12); add([[.34, GINGA_M]]); cut('esquiva', 3, 6); add([[.34, GINGA_L], [.34, GINGA_M]]); cut('queixada', 3, 11); cut('cocorinha', 3, 9); return out; })() };
  PIP_ACTS.ginga = { name: 'ginga', keys: [at(0, PIP_HERO), ...step(0, [[.36, GINGA_L], [.34, GINGA_M], [.34, GINGA_R], [.34, GINGA_M], [.34, GINGA_L], [.34, GINGA_M, { f: 'joy' }]])] };

  // ---- Zuri's Shape Spark: she gathers light between her hands, then lets it go as real shapes ----
  const ZURI_HERO = { p: [0, -433], r: 0, b: 0, h: 0, w: 0, lf: [-226, 0, 1, -.4], rf: [112, -26, 1, .4], lh: [-170, -98, .3, 's'], rh: [84, 40, 1, 's'], f: 'open', o: [1, 0] };
  const Z_READY = { p: [-10, -404], r: 3, b: 4, h: -4, w: .15, lf: [-190, 0, 1, -.7], rf: [150, 0, 1, .7], lh: [-96, 60, -.8, 's'], rh: [96, 60, .8, 's'], f: 'open', o: [0, 0] };
  const Z_GATHER = { p: [26, -338], r: 9, b: 9, h: -9, w: .4, lf: [-190, 0, 1, -.95], rf: [150, 0, 1, .95], lh: [118, 118, -.9, 's'], rh: [-8, 142, 1, 's'], f: 'focus', o: [1, 1] };
  const Z_LAND = { p: [-10, -372], r: 0, b: 0, h: 0, w: 0, lf: [-190, 0, 1, -.9], rf: [150, 0, 1, .9], lh: [-130, 60, -.6, 's'], rh: [130, 60, .6, 's'], f: 'joy', o: [0, 0] };
  const Z_UP = { p: [-10, -452], r: 0, b: 0, h: 0, w: 0, lf: [-190, 0, 1, -.35], rf: [150, 0, 1, .35], lh: [-126, -150, -.4, 's'], rh: [126, -150, .4, 's'], f: 'joy', o: [1, 1] };
  const ZURI_ACTS = {
    // gather, release, then paint a bow of light over her head: triangle, square, hexagon
    burst: { name: 'Shape Spark', keys: [at(0, ZURI_HERO), ...step(0, [[.3, Z_READY], [.36, Z_GATHER], [.42, Z_GATHER, { p: [32, -326] }],
      [.17, { p: [-30, -440], r: -8, b: -8, h: 5, w: -.5, lf: [-190, 0, 1, -.5], rf: [150, 0, .7, .3], lh: [-190, -96, .2, 's'], rh: [70, 80, 1, 's'], f: 'open', o: [1, 0] }],
      [.24, { p: [-34, -446], r: -8, b: -6, h: 4, w: -.4, lf: [-190, 0, 1, -.45], rf: [150, 0, .7, .3], lh: [-196, -78, .2, 's'], rh: [66, 84, 1, 's'], f: 'open', o: [1, 0] }],
      [.3, { p: [-14, -448], r: 0, b: 2, h: 0, w: 0, lf: [-190, 0, 1, -.4], rf: [150, 0, 1, .4], lh: [-40, -210, .3, 's'], rh: [72, 80, 1, 's'], f: 'joy', o: [1, 0] }],
      [.3, { p: [10, -444], r: 7, b: 8, h: -5, w: .4, lf: [-190, 0, 1, -.35], rf: [150, 0, 1, .5], lh: [176, -170, .3, 's'], rh: [80, 70, .9, 's'], f: 'joy', o: [1, 0] }],
      [.3, Z_LAND], [.26, Z_UP], [.3, Z_READY, { f: 'joy' }]])], fx: { charge: [.42, 1.08], release: 1.25, ribbon: [1.25, 2.12, 'l'], shapes: [[1.26, 0, -330, -800], [1.62, 1, -30, -1160], [1.98, 2, 300, -900]], ring: 1.25 } },
    // a leap: the light lifts her, both hands leave trails, and a ring of light meets her feet
    leap: { name: 'Light leap', keys: [at(0, ZURI_HERO), ...step(0, [[.28, Z_READY], [.34, Z_GATHER, { lh: [-24, 150, -.9, 's'], rh: [24, 150, .9, 's'], w: 0, r: 0, h: 0, b: 5 }], [.26, Z_GATHER, { p: [0, -318], lh: [-24, 156, -.9, 's'], rh: [24, 156, .9, 's'], w: 0, r: 0, h: 0, b: 6 }],
      [.17, Z_UP, { p: [0, -470], lf: [-180, -4, .5, -.2], rf: [150, -4, .5, .2], f: 'open' }],
      [.2, { p: [0, -628], r: -3, b: -4, h: 3, w: 0, lf: [-150, -150, .2, -.7], rf: [92, -238, .1, .9], lh: [-160, -120, -.2, 's'], rh: [160, -120, .2, 's'], f: 'joy', o: [1, 1] }],
      [.17, { p: [0, -640], r: 2, b: 2, h: -2, w: 0, lf: [-140, -160, .2, -.7], rf: [100, -230, .1, .9], lh: [-176, -60, -.2, 's'], rh: [176, -60, .2, 's'], f: 'joy', o: [1, 1] }],
      [.22, Z_LAND, { p: [-10, -430], lf: [-190, 0, 1, -.5], rf: [150, 0, 1, .5] }], [.13, Z_LAND, { p: [-10, -346] }], [.3, Z_UP], [.34, Z_READY, { f: 'joy' }]])], fx: { charge: [.36, .9], release: 1.05, ribbon: [.95, 1.7, 'lr'], shapes: [[1.1, 2, 0, -1210], [1.3, 0, -340, -860], [1.44, 1, 340, -860]], ring: 1.66 } },
    // a playful step: side, side, a spark from each hand
    dance: { name: 'Spark dance', keys: [at(0, ZURI_HERO), ...step(0, [[.3, Z_READY],
      ...[0, 1, 2].flatMap((i) => { const k = { p: [-54, -402], r: -6, b: -7, h: 9, w: -.3, lf: [-190, 0, 1, -.8], rf: [150, 0, .45, .5], lh: [-138, -112, -.5, 's'], rh: [30, 74, 1, 's'], f: i === 2 ? 'joy' : 'open', o: [1, 0] }; const m = { p: [34, -402], r: 6, b: 7, h: -9, w: .3, lf: [-190, 0, .45, -.5], rf: [150, 0, 1, .8], lh: [-30, 74, -1, 's'], rh: [138, -112, .5, 's'], f: 'open', o: [0, 1] }; return i % 2 ? [[.17, Z_READY, { p: [-10, -384] }], [.24, m]] : [[.17, Z_READY, { p: [-10, -384] }], [.24, k]]; }),
      [.26, Z_LAND], [.26, Z_UP], [.3, Z_READY, { f: 'joy' }]])], fx: { charge: [.2, .5], ribbon: [.5, 1.6, 'lr'], shapes: [[.72, 0, -330, -930], [1.13, 1, 340, -930], [1.54, 2, -330, -930]], ring: 2.1 } }
  };
  const RIG_ACTS = { pip: PIP_ACTS, zuri: ZURI_ACTS };
  // aú out and aú back: the same cartwheel mirrored, so he ends where he began. auBack starts to the other side (used when
  // he stands near the right edge of the screen)
  (() => { const K = PIP_ACTS.au.keys, wheel = K.slice(4), D = 586, off = (k) => { const m = mirrorPose(k), sh = (a, i) => a && (a[i] === 'w' || a[i] === undefined ? [a[0] + D, ...a.slice(1)] : a); return Object.assign(m, { p: [m.p[0] + D, m.p[1]], lf: sh(m.lf, 4), rf: sh(m.rf, 4), lh: sh(m.lh, 3), rh: sh(m.rh, 3) }); };
    let t = K[K.length - 1].t; const t4 = wheel[0].t, back = [at(t + .3, off(at(0, GINGA_M, { r: 0 })))]; t += .6; wheel.forEach((k) => back.push(at(t + k.t - t4, off(k))));
    // the turn is counted on, not wound back: 360 degrees out, 360 back
    back.forEach((k) => { k.r += 360; }); PIP_ACTS.au.keys = K.concat(back); PIP_ACTS.au.x0 = -330; PIP_ACTS.au.x1 = 940;
    const hero = [K[0]]; PIP_ACTS.auBack = Object.assign({}, PIP_ACTS.au, { keys: hero.concat(PIP_ACTS.au.keys.slice(1).map((k) => at(k.t, mirrorPose(k)))), x0: -940, x1: 330 }); })();
  Object.entries(RIG_ACTS).forEach(([who, acts]) => Object.values(acts).forEach((a) => {
    // the last key is the still picture's own pose, so the figure can hand over to it without a jump
    const hero = who === 'pip' ? PIP_HERO : ZURI_HERO, last = a.keys[a.keys.length - 1];
    a.keys.push(at(last.t + .34, hero, { r: Math.round((last.r || 0) / 360) * 360 }));
    a.len = a.keys[a.keys.length - 1].t; a.ts = a.keys.map((k) => k.t);
  }));

  // the skeleton at time t: every joint in world units. Pure: the tests check it (planted feet, bone lengths, balance).
  function rigPose(who, act, t) {
    const R = RIG[who], A = RIG_ACTS[who][act], K = A.keys, ts = A.ts, cur = (f) => rigCurve(ts, K.map(f), t);
    const p = [cur((k) => k.p[0]), cur((k) => k.p[1])], r = cur((k) => k.r || 0), b = cur((k) => k.b || 0), w = cur((k) => k.w || 0);
    const sq = 1 - .2 * Math.abs(w), arm = cur((k) => k.a || 1), tuck = cur((k) => k.n || 0), loc = (pt) => [pt[0] - R.pelvis[0], pt[1] - R.pelvis[1]];
    const chestA = r + b, up = loc(R.neck);
    // the spine: hips turn by r, shoulders by r + b, a smooth curve between
    const spine = (f) => { const a = r + b * f * f, [x, y] = rot2(up[0] * f, up[1] * f, r + b * f * .5); return { x: p[0] + x, y: p[1] + y, a }; };
    const onChest = (pt) => { const f = (pt[1] - R.pelvis[1]) / up[1], s = spine(f), [x, y] = rot2((pt[0] - R.pelvis[0] - up[0] * f) * sq + w * 16, 0, s.a); return [s.x + x, s.y + y]; };
    const sh = R.sh.map(onChest), hip = R.hip.map((h) => { const [x, y] = rot2((h[0] - R.pelvis[0]) * (1 - .15 * Math.abs(w)), h[1] - R.pelvis[1], r); return [p[0] + x, p[1] + y]; });
    const place = (key, i, from, ang) => { const xs = K.map((k) => { const g = k[key], tag = key[1] === 'f' ? g[4] : g[3]; if (tag !== 's') return [g[0], g[1]]; const [x, y] = rot2(g[0], g[1], ang); return [from[i][0] + x, from[i][1] + y]; }); return [rigCurve(ts, xs.map((v) => v[0]), t), rigCurve(ts, xs.map((v) => v[1]), t)]; };
    // cap: an arm that points at us looks shorter; it does not fold flat
    const two = (a, c, l1, l2, bend, cap) => { let dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || .01; const max = (l1 + l2) * .995; let over = 0; if (d > max) { over = d - max; dx *= max / d; dy *= max / d; d = max; }
      const e = [a[0] + dx, a[1] + dy], m = cap ? d * l1 / (l1 + l2) : (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = (cap ? Math.min(cap + .9 * d, Math.sqrt(Math.max(0, Math.min(l1 * l1 - m * m, l2 * l2 - (d - m) * (d - m))))) : Math.sqrt(Math.max(0, l1 * l1 - m * m))) * bend, ux = dx / d, uy = dy / d;
      return { mid: [a[0] + ux * m + uy * h, a[1] + uy * m - ux * h], end: e, over }; };
    let n0 = 0; while (n0 < ts.length - 2 && t > ts[n0 + 1]) n0++;
    const legs = ['lf', 'rf'].map((key, i) => { const sole = place(key, i, hip, r), A0 = K[n0][key], A1 = K[n0 + 1][key];
      // a planted foot that has to move is lifted and set down again: it steps, it never slides
      if (A0[4] !== 's' && A1[4] !== 's' && A0[1] > -20 && A1[1] > -20 && t > ts[n0]) sole[1] -= Math.min(50, Math.max(0, Math.abs(A1[0] - A0[0]) - 4) * .4) * Math.sin(Math.PI * Math.min(1, (t - ts[n0]) / (ts[n0 + 1] - ts[n0])));
      const flat = Math.max(0, Math.min(1, cur((k) => k[key][2]))), bend = cur((k) => k[key][3]);
      let ang = Math.atan2(-(sole[0] - hip[i][0]), sole[1] - hip[i][1]) / RAD; if (ang < -180) ang += 360; ang *= 1 - flat;
      const [ax, ay] = rot2(0, -R.footH, ang), ank = [sole[0] + ax, sole[1] + ay], k = two(hip[i], ank, R.thigh, R.shin, bend, 0);
      return { hip: hip[i], knee: k.mid, ankle: k.end, sole: [k.end[0] - ax, k.end[1] - ay], ang, over: k.over, flat }; });
    const arms = ['lh', 'rh'].map((key, i) => { const h = place(key, i, sh, chestA), k = two(sh[i], h, R.upper * arm, R.fore * arm, -cur((q) => q[key][2]), 12); return { sh: sh[i], elbow: k.mid, hand: k.end, over: k.over }; });
    let i = 0; while (i < ts.length - 2 && t >= ts[i + 1]) i++;
    const near = t - ts[i] < (ts[i + 1] - ts[i]) / 2 ? K[i] : K[i + 1];
    return { p, r, b, w, sq, chestA, spine, neck: (() => { const q = spine(1), [x, y] = rot2(0, tuck, q.a); return { x: q.x + x, y: q.y + y, a: q.a }; })(), top: spine(1), headA: chestA + cur((k) => k.h || 0), legs, arms, face: near.f, front: near.o || [0, 0] };
  }
