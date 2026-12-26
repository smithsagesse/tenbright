  // ---------- views ----------
  // the child of each language (owner, Dec 26, 2026): Xiao Ming, Min-jun, Omar, Louis, Hugo and Sabine, added to the first
  // screen and to Who is playing? The cover and the Who is playing? scene stay as they are in every language, and English
  // shows no child. Cut from the owner's sheet by tools/art/language_children.py; decorative, so hidden from readers.
  // One picture for each language, by name: choosing the language shows that child and no other.
  const LANG_CHILD = {
    zh: { name: 'Xiao Ming', pic: 'art/child-zh.webp', hero: 'art/hero-zh.webp' }, // Traditional Chinese
    ko: { name: 'Min-jun', pic: 'art/child-ko.webp', hero: 'art/hero-ko.webp' },   // Korean
    ar: { name: 'Omar', pic: 'art/child-ar.webp', hero: 'art/hero-ar.webp' },      // Arabic
    fr: { name: 'Louis', pic: 'art/child-fr.webp', hero: 'art/hero-fr.webp' },     // French
    es: { name: 'Hugo', pic: 'art/child-es.webp', hero: 'art/hero-es.webp' },      // Spanish
    ht: { name: 'Sabine', pic: 'art/child-ht.webp', hero: 'art/hero-ht.webp' },    // Haitian Creole
  };
  // the child and, beside them, the superhero they become (owner, Dec 26, 2026: "Place the heroes beside the children")
  const childPic = (cls) => { const c = LANG_CHILD[lang()]; return c ? `<div class="kid-pair ${cls}"><img class="child-pic" src="${c.pic}" width="760" height="760" alt="" decoding="async"><img class="kid-hero" src="${c.hero}" width="760" height="760" alt="" decoding="async"></div>` : ''; };
  // everything on screen not already translated (buttons, labels, parent pages) is translated in place
  function translateScreen(rootEl) {
    try { I.setNicknames(S.children.map((c) => c.nickname)); } catch (e) {}
    const skip = (el) => !el || el.closest('.tr, textarea, script, style, [data-notr], .lang-pick');
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach((nd) => {
      if (skip(nd.parentElement)) return;
      const v = nd.nodeValue;
      if (!v.trim()) return;
      if (!/[A-Za-z]/.test(v)) { if (lang() === 'fr') nd.nodeValue = I.fmtNumber('fr', v); return; }
      const x = I.t(v);
      if (x !== v) nd.nodeValue = x;
    });
    rootEl.querySelectorAll('[aria-label], [title], [placeholder]').forEach((el) => {
      if (el.closest('[data-notr], .lang-pick')) return;
      ['aria-label', 'title', 'placeholder'].forEach((a) => { const v = el.getAttribute(a); if (v && /[A-Za-z]/.test(v)) el.setAttribute(a, I.t(v)); });
    });
    if (lang() === 'fr') rootEl.querySelectorAll('button[data-d="."]').forEach((bt) => { bt.textContent = ','; });
    if (I.RTL[lang()]) isolateMath(rootEl);
  }
  // English screens: generated sentences get the right singular after 1 ("1 group", "There is 1."), see I.grammarEn
  function polishEnglish(rootEl) {
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { if (n.parentElement && n.parentElement.closest('textarea, script, style')) continue; const v = n.nodeValue; if (v.indexOf('1') < 0 && v.indexOf('enough') < 0) continue; const x = I.grammarEn(v); if (x !== v) n.nodeValue = x; }
    rootEl.querySelectorAll('[aria-label]').forEach((el) => { const v = el.getAttribute('aria-label'); const x = I.grammarEn(v); if (x !== v) el.setAttribute('aria-label', x); });
  }
  // Right-to-left languages: math is still written left to right ("38 + 27 = ?", "3/4"), so every run of math
  // (numbers, operators and drawn fractions) is wrapped in a left-to-right island inside the Arabic sentence.
  const MATH_CH = /[\d\s.,()⬚?+\-−×÷=<>\/%R✓]/;
  function isolateMath(rootEl) {
    const isAtom = (nd) => nd.nodeType === 1 && (nd.classList.contains('frac') || nd.classList.contains('nw') || (nd.classList.contains('num') && !/[\u0600-\u06FF]/.test(nd.textContent)));
    const hasOp = (t) => /[+\-−×÷=<>]/.test(t) || /\d\s*\/\s*\d|\?\s*\/|\/\s*\?/.test(t);
    const els = [rootEl].concat(Array.from(rootEl.querySelectorAll('*')));
    els.forEach((el) => {
      if (el.closest('svg, [data-notr], .lang-pick, .mrun, script, style, textarea') || ['INPUT', 'SELECT', 'OPTION'].includes(el.tagName) || el.tagName === 'BUTTON' && !el.querySelector('.frac') && !/\d.*[+\-−×÷=<>]/.test(el.textContent)) return;
      const kids = Array.from(el.childNodes);
      if (!kids.some((k) => k.nodeType === 3 && /\d/.test(k.nodeValue)) && !kids.some(isAtom)) return;
      // split text into math and non-math pieces, then group neighbouring math pieces and fractions
      const atoms = [];
      kids.forEach((k) => {
        if (k.nodeType === 3) {
          let buf = '', m = null;
          for (const ch of k.nodeValue) { const isM = MATH_CH.test(ch); if (m !== null && isM !== m) { atoms.push({ t: buf, math: m }); buf = ''; } m = isM; buf += ch; }
          if (buf) atoms.push({ t: buf, math: m });
        } else atoms.push({ node: k, math: isAtom(k) });
      });
      let changed = false; const out = [];
      for (let i = 0; i < atoms.length;) {
        if (!atoms[i].math) { out.push(atoms[i++]); continue; }
        let j = i; while (j < atoms.length && atoms[j].math) j++;
        const run = atoms.slice(i, j), txt = run.map((x) => (x.node ? x.node.textContent : x.t)).join('');
        if (hasOp(txt) || run.filter((x) => x.node).length && run.length > 1 && /[+\-−×÷=<>]/.test(txt)) { out.push({ run }); changed = true; } else out.push(...run);
        i = j;
      }
      if (!changed) return;
      const frag = document.createDocumentFragment();
      out.forEach((a) => {
        if (a.run) {
          // spaces at the edges stay outside the island
          const first = a.run[0], last = a.run[a.run.length - 1];
          const lead = first.t ? first.t.match(/^\s*/)[0] : '', trail = last.t ? last.t.match(/\s*$/)[0] : '';
          if (lead) frag.appendChild(document.createTextNode(lead));
          const sp = document.createElement('span'); sp.className = 'mrun'; sp.dir = 'ltr';
          a.run.forEach((x, idx) => { if (x.node) sp.appendChild(x.node); else { let t = x.t; if (idx === 0) t = t.slice(lead.length); if (idx === a.run.length - 1) t = t.slice(0, t.length - trail.length); if (t) sp.appendChild(document.createTextNode(t)); } });
          frag.appendChild(sp);
          if (trail) frag.appendChild(document.createTextNode(trail));
        } else frag.appendChild(a.node || document.createTextNode(a.t));
      });
      el.textContent = ''; el.appendChild(frag);
    });
  }
  const VIEW_TITLES = { welcome: 'Tenbright', gate: 'Grown-ups check', consent: 'Parent agreement', addChild: 'Add a child', who: "Who's playing?", intro: 'Meet Pip', rest: 'Adventure rest stop', map: 'Discovery map', learn: 'Lesson with Pip', item: 'Practice question', end: 'Session finished', pin: 'Grown-ups PIN', dashboard: 'Parent page', privacy: 'Privacy notice', terms: 'Terms of use', data: 'Everything stored', line: 'Number Line', lineEnd: 'Number Line finished', journal: 'My journal' };

  // ---------- 3D artwork: depth-based parallax ----------
  // Each scene has a depth map (near = light) estimated once at build time. A small WebGL shader shifts near things
  // more than far things as the pointer moves, the device tilts, or (when nothing moves) on a slow drift, so the
  // picture reads as a 3D space. Off for reduced motion; if WebGL or the image is unavailable the flat picture stays.
  const SCENES = [];
  const motion = { x: 0, y: 0, tx: 0, ty: 0, last: 0, tilt: false };
  const reduceMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  try {
    window.addEventListener('pointermove', (e) => { motion.tx = (e.clientX / innerWidth) * 2 - 1; motion.ty = (e.clientY / innerHeight) * 2 - 1; motion.last = performance.now(); }, { passive: true });
    window.addEventListener('deviceorientation', (e) => { if (e.gamma === null) return; motion.tilt = true; motion.tx = Math.max(-1, Math.min(1, e.gamma / 25)); motion.ty = Math.max(-1, Math.min(1, ((e.beta || 0) - 40) / 25)); motion.last = performance.now(); }, { passive: true });
  } catch (e) { /* no motion input */ }
  const VS = 'attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  const FS = `precision mediump float; varying vec2 v; uniform sampler2D C; uniform sampler2D D; uniform vec2 sc; uniform vec2 of; uniform vec2 m; uniform vec2 amp; uniform float focus;
    void main(){ vec2 uv = of + vec2(v.x, 1.0 - v.y) * sc; vec2 o = vec2(0.0);
      for (int i = 0; i < 5; i++) { float d = texture2D(D, uv + o).r; o = m * amp * (d - focus); }
      gl_FragColor = texture2D(C, clamp(uv + o, vec2(0.001), vec2(0.999))); }`;
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function mount3D(root) {
    SCENES.splice(0).forEach((sc) => { sc.dead = true; try { sc.gl.getExtension('WEBGL_lose_context').loseContext(); } catch (e) {} });
    if (reduceMotion() || animLevel() !== 'full') return;
    root.querySelectorAll('img[data-depth]').forEach((img) => {
      const host = img.closest('[data-3d]'); if (!host) return;
      const cv = document.createElement('canvas'); cv.className = 'd3-canvas'; cv.setAttribute('aria-hidden', 'true');
      const gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
      if (!gl) return;
      const sc = { gl, cv, img, host, dead: false, pos: (img.dataset.pos || '50 50').split(' ').map((n) => +n / 100), amp: (img.dataset.amp || '0.022 0.014').split(' ').map(Number), focus: +(img.dataset.focus || 0.35) };
      Promise.all([img.complete && img.naturalWidth ? img : loadImg(img.currentSrc || img.src), loadImg(img.dataset.depth)]).then(([c, d]) => {
        if (sc.dead) return;
        const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const tex = (unit, im) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
          [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); };
        tex(0, c); tex(1, d); // a SecurityError here (pictures opened from a file) leaves the flat picture in place
        gl.uniform1i(gl.getUniformLocation(pr, 'C'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'D'), 1);
        sc.u = { sc: gl.getUniformLocation(pr, 'sc'), of: gl.getUniformLocation(pr, 'of'), m: gl.getUniformLocation(pr, 'm'), amp: gl.getUniformLocation(pr, 'amp'), focus: gl.getUniformLocation(pr, 'focus') };
        sc.ar = c.naturalWidth / c.naturalHeight;
        sc.visible = true;
        try { sc.io = new IntersectionObserver((es) => { sc.visible = es[0].isIntersecting; }); sc.io.observe(host); } catch (e) {}
        host.appendChild(cv);
        SCENES.push(sc); draw(sc, true);
        requestAnimationFrame(() => cv.classList.add('on'));
        if (SCENES.length === 1) requestAnimationFrame(tick3D);
      }).catch(() => { /* keep the flat picture */ });
    });
  }
  function draw(sc, force) {
    const { gl, cv } = sc; if (!sc.u) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; force = true; }
    const ca = w / h, zoom = 0.955; // a little zoom keeps the moved edges out of view
    let sx = 1, sy = 1; if (ca > sc.ar) sy = sc.ar / ca; else sx = ca / sc.ar;
    sx *= zoom; sy *= zoom;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(sc.u.sc, sx, sy); gl.uniform2f(sc.u.of, (1 - sx) * sc.pos[0], (1 - sy) * sc.pos[1]);
    gl.uniform2f(sc.u.m, motion.x, motion.y); gl.uniform2f(sc.u.amp, sc.amp[0], sc.amp[1]); gl.uniform1f(sc.u.focus, sc.focus);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function tick3D(t) {
    const live = SCENES.filter((sc) => !sc.dead && sc.host.isConnected);
    if (!live.length) return;
    // when nobody is moving, the camera drifts slowly in a figure eight
    if (t - motion.last > 2500 && !motion.tilt) { motion.tx = Math.sin(t / 2600) * 0.7; motion.ty = Math.sin(t / 1900) * 0.45; }
    const nx = motion.x + (motion.tx - motion.x) * 0.06, ny = motion.y + (motion.ty - motion.y) * 0.06;
    const moved = Math.abs(nx - motion.x) + Math.abs(ny - motion.y) > 0.0004;
    motion.x = nx; motion.y = ny;
    if (!document.hidden) live.forEach((sc) => { if (sc.visible && moved) draw(sc); });
    requestAnimationFrame(tick3D);
  }
  let lastRendered = null;
  function render() {
    // the music belongs to the map: leaving it (or opening a destination card) stops the tune
    if (view.name === 'map' && location.protocol !== 'file:') { loadTune('zuri-violin').catch(() => {}); loadTune('pip-piano').catch(() => {}); }
    if ((view.name !== 'map' || view.dest) && (FX.zviolin || FX.poke === 'piano' || FX.tuneSrc || (FX.violinAudio && !FX.violinAudio.paused))) stopTune();
    const fn = VIEWS[view.name];
    // a new screen starts at the top (the same screen redrawing keeps its place)
    const newScreen = lastRendered !== view.name; lastRendered = view.name;
    app.innerHTML = DATA.otherTab ? `<main class="paper"><section class="card" role="alert"><h1 style="font-size:24px">Tenbright is open in another window.</h1><p>You played in another window. Go back to that window, or tap Start again here.</p><div class="row"><button class="btn primary" data-act="reloadData">Start again</button></div></section></main>` : fn ? fn() : '';
    document.documentElement.classList.toggle('big-text', !!(S.settings && S.settings.bigText));
    // the night sky behind stage screens is one kept layer (#sky), never repainted with the page
    const stage = app.querySelector('main.stage:not(.w2)');
    document.documentElement.classList.toggle('sky-on', !!stage);
    document.documentElement.classList.toggle('sky-map', !!(stage && stage.classList.contains('map-universe')));
    // accessibility: every screen has one main heading, and labelled pictures are announced as pictures
    if (!app.querySelector('h1')) app.insertAdjacentHTML('afterbegin', `<h1 class="sr-only">${esc(VIEW_TITLES[view.name] || 'Tenbright')}</h1>`);
    app.querySelectorAll('div[aria-label]:not([role]), span[aria-label]:not([role])').forEach((el) => el.setAttribute('role', el.querySelector('button, input, a') ? 'group' : 'img'));
    document.title = T(VIEW_TITLES[view.name] || 'Tenbright') + ' · Tenbright';
    if (lang() !== 'en') translateScreen(app); else polishEnglish(app);
    try { mount3D(app); } catch (e) { /* flat pictures */ }
    try { afterRender(); } catch (e) { /* motion is optional */ }
    musicUpdate();
    try { langNote(); } catch (e) {}
    if (newScreen) { try { window.scrollTo(0, 0); } catch (e) { /* not available */ } }
    const focus = app.querySelector('[data-autofocus]');
    if (focus) focus.focus({ preventScroll: !newScreen });
  }

  // new badges on the end screens: a medal drops in, with the gift it unlocks for Pip
  function badgeNews(ids) {
    if (!ids || !ids.length) return '';
    return `<div class="badges-new">${ids.map((id) => { const b = BADGES.find((x) => x.id === id); return `<div class="badge-new"><span class="medal">${medalSvg(id, 56, true)}</span><div><span class="nb-tag">New badge!</span><b>${b.name}</b><span>${GIFT_LINE[b.gift.acc || b.gift.face]}</span></div></div>`; }).join('')}</div>`;
  }
  // the child dresses Pip with the gifts their badges unlocked (stored on this device with the child's record)
  function lookPicker(ch) {
    const lk = ch.look || {}, got = ch.badges || {};
    const accs = BADGES.filter((b) => b.gift.acc), faces = BADGES.filter((b) => b.gift.face);
    const opt = (k, v, label, b) => { const open = !b || got[b.id]; const on = (lk[k] || (k === 'face' ? 'grin' : '')) === v; return `<button data-act="look" data-k="${k}" data-v="${v}" aria-pressed="${on}" ${open ? '' : 'disabled'}>${open ? '' : icoLock}${label}${open ? '' : `<span class="sr-only">Locked</span><span class="sr-only">${b.how}</span>`}</button>`; };
    return `<div class="look"><div class="look-preview">${pipChar(120, 'cheer', { look: lk, react: reactNow() })}</div>
      <div class="look-opts" role="group" aria-label="Pip's look"><span class="lbl">Wear</span>${opt('acc', '', 'Nothing')}${accs.map((b) => opt('acc', b.gift.acc, GIFT_NAME[b.gift.acc], b)).join('')}
      <span class="lbl">Happy face</span>${opt('face', 'grin', 'big grin')}${faces.map((b) => opt('face', b.gift.face, GIFT_NAME[b.gift.face], b)).join('')}</div></div>
      <p class="hint-text">Earn badges to unlock more. Locked gifts say how to earn them.</p>`;
  }
