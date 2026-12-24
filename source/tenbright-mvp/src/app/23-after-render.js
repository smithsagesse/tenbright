  // ---------- after each render: reactions, sparkles, screen entrances and math pictures that show what changed ----------
  const VIS = { prev: {}, lastView: null };
  // a number sentence is read as one thing ("681 − 434 = ?"), so it stays on one line and gets smaller when the card is narrow
  const oneLine = (it, mistake, teach) => !mistake && !teach && /\?/.test(it.prompt) && !/[A-Za-z]{2,}/.test(it.prompt);
  function fitOneLine() {
    app.querySelectorAll('.prompt.one-line').forEach((p) => {
      p.style.fontSize = ''; p.style.whiteSpace = '';
      const full = parseFloat(getComputedStyle(p).fontSize);
      if (p.scrollWidth <= p.clientWidth) return;
      const size = Math.floor(full * p.clientWidth / p.scrollWidth) - 1;
      if (size >= 20) p.style.fontSize = size + 'px'; else { p.style.fontSize = '24px'; p.style.whiteSpace = 'normal'; }
    });
  }
  window.addEventListener('resize', fitOneLine);
  function afterRender() {
    const lvl = animLevel(), html = document.documentElement;
    html.classList.toggle('motion-full', lvl === 'full'); html.classList.toggle('motion-gentle', lvl === 'gentle'); html.classList.toggle('motion-still', lvl === 'still');
    // flights and dives are Full-only: one already in the air stops at once when motion is turned down
    if (lvl !== 'full') {
      rigStop(); document.querySelectorAll('.pip-flyby, .pip-dive').forEach((el) => el.remove()); html.classList.remove('pip-away');
    }
    if (view.name !== VIS.lastView) {
      FX.nextFly = Date.now() + 5000 + Math.random() * 5000; FX.lastInput = Date.now(); FX.idlePlayed = false;
      const m = app.querySelector('main.stage'); if (m && lvl !== 'still' && VIS.lastView !== null) m.classList.add('view-in'); // child screens only; grown-up pages stay plain
      VIS.lastView = view.name;
    }
    fitOneLine();
    rigAfterRender(reactNow());
    if (FX.react) FX.react.fresh = false;
    if (FX.burst) {
      const host = app.querySelector(FX.burst); FX.burst = null;
      if (host && lvl === 'full') { const r = host.getBoundingClientRect(); if (r.width) confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, n: 18 }); }
    }
    animateVisuals(lvl);
    if (FX.dive && guideId() === 'zuri') FX.dive = false;
    if (FX.dive) { FX.dive = false; const q = app.querySelector('.work > .panel'); if (q) setTimeout(() => { if (!PAUSE.on) galaxyDive(q); }, 120); }
  }
  // Compares each math picture with the previous one of the same lesson or question; only new or changed parts animate,
  // so adding pops pieces in, taking away drifts them off, groups deal out, fractions fill and hops draw.
  function animateVisuals(lvl) {
    const boxes = app.querySelectorAll('.step-visual, .work .model');
    const seen = {};
    boxes.forEach((box, bi) => {
      const key = view.name + '|' + (session && (session.skill || (session.item && session.item.skill))) + '|' + (session && session.item ? session.count : 'L') + '|' + bi;
      seen[key] = true;
      const prev = VIS.prev[key], cur = new Map();
      const walk = (el, path, idx) => {
        Array.prototype.forEach.call(el.children, (c, i) => {
          const p = path + '/' + i, cls = c.getAttribute('class') || '';
          const sig = c.tagName + '.' + cls + (c.children.length ? '' : ':' + c.textContent);
          cur.set(p, sig);
          if (prev && lvl !== 'still' && prev.get(p) !== sig && !c.closest('.enter')) {
            c.classList.add(prev.has(p) ? 'changed' : 'enter');
            c.style.setProperty('--i', idx.n++);
            if (c.tagName.toLowerCase() === 'path' && !c.getAttribute('stroke-dasharray') && (c.getAttribute('fill') || '') === 'none') { c.setAttribute('pathLength', '1'); c.classList.add('draw'); }
          }
          if (c.children.length) walk(c, p, idx);
        });
      };
      // the first picture of a lesson builds itself piece by piece
      if (!prev && view.name === 'learn' && lvl !== 'still') box.classList.add('build-in');
      walk(box, '', { n: 0 });
      if (!prev && view.name === 'learn') box.querySelectorAll('.blocks .bgroup > *, .tf b, .grp i, .fcells i, .groups > *, .pairs i').forEach((c, i) => c.style.setProperty('--i', Math.min(i, 30)));
      VIS.prev[key] = cur;
    });
    Object.keys(VIS.prev).forEach((k) => { if (!seen[k] && Object.keys(VIS.prev).length > 6) delete VIS.prev[k]; });
  }
  // Now and then Pip flies across the top of the screen, looking for problems to solve; on the map he sometimes sits
  // down at the piano when nobody has touched anything for a while. Only between questions, only with Full animation.
  const FLY_VIEWS = { map: 1, journal: 1, intro: 1, who: 1, end: 1, lineEnd: 1 };
  // Sometimes, after a correct answer, Pip streaks down from a little galaxy at the top of the screen, lands beside the
  // problem that was just solved, does a capoeira move, and launches back up the same way he came (Full animation only;
  // it never covers the keypad's buttons for input: pointer events pass straight through).
  function galaxyDive(target) {
    if (!target || animLevel() !== 'full' || document.querySelector('.pip-dive')) return false;
    rigStop();
    const r = target.getBoundingClientRect(); if (!r.width) return false;
    const small = innerWidth < 600, size = small ? 104 : 140;
    const x = Math.max(8, Math.min(innerWidth - size - 8, r.right - size * 0.78));
    const y = Math.max(small ? 64 : 76, r.top - size * 0.86);
    const el = document.createElement('div'); el.className = 'pip-dive'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="dive-portal" style="left:${x + size / 2}px"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="dive-hero" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px"><div class="dive-trail"></div><div class="dive-spin">${pipChar(size, 'cheer', { hidden: true })}</div></div>
      <div class="dive-dust" style="left:${x + size / 2}px;top:${y + size * 0.96}px"></div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('pip-away');
    const hero = el.querySelector('.dive-hero'), svg = hero.querySelector('svg'), from = -(y + size + 40);
    sfx('whoosh');
    const down = hero.animate([
      { transform: `translateY(${from}px) rotate(-90deg) scale(.55)`, opacity: 0 },
      { transform: `translateY(${from * 0.6}px) rotate(-90deg) scale(.8)`, opacity: 1, offset: 0.25 },
      { transform: 'translateY(-26px) rotate(-90deg) scale(1)', offset: 0.82 },
      { transform: 'translateY(0) rotate(0deg) scale(1.06, .86)', offset: 0.92 },
      { transform: 'none' }], { duration: 1050, easing: 'cubic-bezier(.5, 0, .6, 1)', fill: 'both' });
    down.onfinish = () => {
      sfx('land'); el.classList.add('landed');
      setTimeout(() => { const act = ['meia', 'queixada', 'esquiva', 'cocorinha'][Math.floor(Math.random() * 4)]; svg.classList.add('r-capo-' + act); playRig(svg, 'pip', act, { dive: true }); sfx('berimbau'); }, 180);
      setTimeout(() => {
        // back up the same path he came down: crouch, then launch fist-first
        const up = hero.animate([
          { transform: 'none' }, { transform: 'translateY(8px) scale(1.06, .9)', offset: 0.18 },
          { transform: 'translateY(-30px) rotate(90deg) scale(1)', offset: 0.4 },
          { transform: `translateY(${from}px) rotate(90deg) scale(.55)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'both' });
        sfx('whoosh'); el.classList.add('leaving');
        up.onfinish = () => { el.remove(); document.documentElement.classList.remove('pip-away'); };
      }, 2900);
    };
    FX.lastDive = Date.now();
    return true;
  }
  function flyby() {
    if (document.querySelector('.pip-flyby')) return;
    const el = document.createElement('div'); el.className = 'pip-flyby'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="fly-x"><div class="fly-y">${pipChar(120, 'fly', { hidden: true })}</div></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 6300);
  }
  setInterval(() => {
    try {
      if (document.hidden || PAUSE.on || animLevel() !== 'full' || !FLY_VIEWS[view.name]) return;
      const now = Date.now();
      if (FX.nextFly && now >= FX.nextFly && guideId() !== 'zuri') { flyby(); FX.nextFly = now + 22000 + Math.random() * 23000; }
      if (view.name === 'map' && !FX.idlePlayed && !FX.poke && now - (FX.lastInput || now) > 20000) {
        FX.idlePlayed = true; stopTune(); FX.poke = 'piano'; render(); playTune('pip-piano');
        FX.pokeT = setTimeout(() => { if (view.name === 'map' && FX.poke === 'piano') { FX.poke = null; render(); } }, TUNE_MS);
      }
    } catch (e) {}
  }, 1000);
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { FX.lastInput = Date.now(); }, { passive: true }));
  // Pip's eyes follow the pointer (read once per frame)
  (function trackEyes() {
    let px = 0, py = 0, queued = false;
    try {
      window.addEventListener('pointermove', (e) => {
        px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1;
        if (queued) return; queued = true;
        requestAnimationFrame(() => { queued = false; const r = document.documentElement.style; r.setProperty('--lx', px.toFixed(2)); r.setProperty('--ly', py.toFixed(2)); });
      }, { passive: true });
    } catch (e) {}
  })();
  const markSvg = `<svg width="34" height="34" viewBox="0 0 112 112" aria-hidden="true"><rect width="112" height="112" rx="28" fill="#24304A"></rect>${[22,39,56,73,90].map((y) => `<circle cx="38" cy="${y}" r="8" fill="#F4A425"></circle><circle cx="74" cy="${y}" r="8" fill="#F4A425"></circle>`).join('')}</svg>`;
  const icoCheck = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--meadow)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>';
  const icoClue = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--clue)" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M16.5 16.5L21 21"></path></svg>';
  const icoPlay = '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8v14.4a1.2 1.2 0 0 0 1.8 1l11.4-7.2a1.2 1.2 0 0 0 0-2L8.8 3.8A1.2 1.2 0 0 0 7 4.8z" fill="currentColor"></path></svg>';
  const icoPlus = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"></path></svg>';
  const icoStar = '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" fill="#FFC93C" stroke="#C77A12" stroke-width="1.2" stroke-linejoin="round"></path></svg>';
  const icoSpeaker = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"></path><path d="M17 8a5 5 0 0 1 0 8"></path></svg>';
  const icoGlobe = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.9 6 3.9 9.5s-1.3 6.7-3.9 9.5c-2.6-2.8-3.9-6-3.9-9.5s1.3-6.7 3.9-9.5z"/></svg>';
  // the language choices on Who is playing? (owner, Dec 6, 2026): open or closed, in memory only
  let whoLangOpen = false;
  const icoLock = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
  const icoBack = '<svg class="ico-back" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>';

