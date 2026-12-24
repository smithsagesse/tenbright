  // ---------- Pause and take a break (owner, Dec 4, 2026) ----------
  // The Pause button on lesson, practice, game and activity screens stops everything that moves the lesson along:
  // the guide's voice stops mid-line and later continues from that exact spot (recorded clips), or re-reads only the
  // sentence it was in (a device voice); the callbacks and timers that would move to the next step wait; animations
  // freeze; the lesson clock (session.start) skips the break. Nothing is stored: the pause lives in memory only.
  // Resume returns to the same screen, answer, hint and spoken word; Exit asks first, then does what the screen's own
  // back button does, so saved answers and lit lanterns are kept exactly as before.
  const PAUSE_VIEWS = { learn: 1, item: 1, game: 1, line: 1, shapeact: 1, hack: 1 };
  const PAUSE_MSG = 'Great job! Take a little break. Your lesson is waiting for you!';
  const PAUSE_IDEAS = [['stretch', 'Stretch up high like a superhero.'], ['breathe', 'Take a slow, deep breath.'], ['water', 'Get a drink of water.']];
  const PAUSE_LEAVE = 'Leave this lesson now? You can come back to it any time.';
  const PAUSE_SAY = PAUSE_MSG + ' ' + PAUSE_IDEAS.map((x) => x[1]).join(' ');
  // a function that waits for the end of a pause before it runs (timers that move a lesson on)
  const whenLive = (fn) => (...a) => { if (PAUSE.on) PAUSE.held.push(() => fn(...a)); else fn(...a); };
  const icoPause = '<svg class="ico-pause" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"></rect><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"></rect></svg>';
  const pauseBtn = () => `<button class="kbtn pause-btn" data-act="pauseLesson">${icoPause}<span>Pause</span></button>`;
  const BREAK_ART = {
    stretch: '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="11" r="6" fill="#F4A425"></circle><path d="M28 18 V36 M28 36 L20 50 M28 36 L36 50 M28 22 L16 6 M28 22 L40 6" stroke="#0052B5" stroke-width="5" stroke-linecap="round" fill="none"></path></svg>',
    breathe: '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="20" fill="#DCEBFF" stroke="#0052B5" stroke-width="3"></circle><path d="M14 24 q7 -6 14 0 t14 0 M14 33 q7 -6 14 0 t14 0" stroke="#0052B5" stroke-width="3.5" stroke-linecap="round" fill="none"></path></svg>',
    water: '<svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><path d="M16 8 H40 L36 50 H20 Z" fill="#FFFFFF" stroke="#0052B5" stroke-width="3" stroke-linejoin="round"></path><path d="M18.4 24 H37.6 L35.6 48 H20.4 Z" fill="#7CC4FF"></path></svg>'
  };
  function pauseLayerHtml() {
    const who = guideId();
    const chars = `<div class="pause-chars" aria-hidden="true">${pipSvg(96, 'idle', { hidden: true })}${zuriChar(88, 'calm')}</div>`;
    if (PAUSE.confirm) {
      const [q, more] = PAUSE_LEAVE.split('? ');
      return `<section class="pause-card" role="alertdialog" aria-modal="true" aria-labelledby="pause-title" aria-describedby="pause-more">${chars}
        <h2 id="pause-title" class="pause-title">${q}?</h2><p id="pause-more" class="pause-more">${more}</p>
        <div class="pause-actions"><button class="kbtn big" data-pact="stay" data-autofocus>Keep learning</button><button class="kbtn pause-leave" data-pact="leave">Yes, leave</button></div></section>`;
    }
    return `<section class="pause-card" role="dialog" aria-modal="true" aria-labelledby="pause-title" data-guide="${who}">${chars}
      <h2 id="pause-title" class="pause-title">${PAUSE_MSG}</h2>
      <ul class="pause-ideas">${PAUSE_IDEAS.map(([k, t]) => `<li>${BREAK_ART[k]}<span>${t}</span></li>`).join('')}</ul>
      <div class="pause-actions"><button class="kbtn big" data-pact="resume" data-autofocus><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 L20 12 L7 20 Z" fill="currentColor"></path></svg>Resume lesson</button><div class="pause-sub"><button class="kbtn" data-pact="say">${icoSpeaker} Listen</button><button class="kbtn" data-pact="exit">Exit lesson</button></div></div></section>`;
  }
  function showPauseLayer() {
    let el = document.getElementById('pause-layer');
    if (!el) { el = document.createElement('div'); el.id = 'pause-layer'; el.className = 'pause-layer'; document.body.appendChild(el); el.addEventListener('click', pauseClick); }
    el.innerHTML = pauseLayerHtml();
    if (lang() !== 'en') translateScreen(el); else polishEnglish(el);
    const f = el.querySelector('[data-autofocus]'); if (f) f.focus();
  }
  // the guide reads the break screen without touching the paused line (its own token, never speakToken)
  function breakSay(text) {
    stopClips(); try { window.speechSynthesis.cancel(); } catch (e) {}
    if (voiceVol() === 0) return;
    const who = guideId(), vm = voiceMap(who), nop = () => {};
    if (lang() !== 'en') {
      // the break screen in the child's language: its recordings when they exist, else that language's device voice
      const spoken = I.speakableL(lang(), T(text)), l = lang();
      PAUSE.sayTok = {}; const tok = PAUSE.sayTok;
      loadLangVoices(l).then((ok) => {
        if (!PAUSE.on || PAUSE.sayTok !== tok) return;
        const lw = ok && langSpeaker(l, who), pl = lw ? I.planL(l, spoken, hasClipFor(lw), TBSpeech.PAUSE) : null;
        if (pl && audioCtx()) prepareClips(pl, lw).then((bufs) => { if (PAUSE.on && PAUSE.sayTok === tok) playPlan(pl, tok, nop, lw, bufs); }, () => deviceSpeak(spoken, nop, true));
        else deviceSpeak(spoken, nop, true);
      });
      return;
    }
    text = I.grammarEn(text);
    const planned = vm ? TBSpeech.plan(text, hasClipFor(who)) : null;
    if (planned && location.protocol !== 'file:' && audioCtx()) {
      PAUSE.sayTok = {};
      const tok = PAUSE.sayTok;
      prepareClips(planned, who).then((bufs) => { if (PAUSE.on && PAUSE.sayTok === tok) playPlan(planned, tok, nop, who, bufs); }, nop);
      return;
    }
    deviceSpeak(text, nop);
  }
  function pauseLesson() {
    if (PAUSE.on || !PAUSE_VIEWS[view.name]) return;
    PAUSE.on = true; PAUSE.at = Date.now(); PAUSE.confirm = false; PAUSE.held = []; PAUSE.clip = null; PAUSE.dev = null;
    // the guide's recorded line: keep what has not been heard yet, from this very moment
    const pl = AUDIO.play;
    if (pl && pl.token === speakToken && AUDIO.ctx) {
      const now = AUDIO.ctx.currentTime;
      clearTimeout(AUDIO.finT); AUDIO.play = null;
      PAUSE.clip = { token: pl.token, done: pl.done, who: pl.who, end: Math.max(0, pl.end - now),
        rest: pl.sched.filter((c) => c.when + c.dur > now).map((c) => { const into = Math.max(0, now - c.when); return { buf: c.buf, rel: Math.max(0, c.when - now), off: c.off + into, dur: c.dur - into }; }) };
    }
    stopClips();
    // a device voice: remember the sentence it was reading
    try { const d = AUDIO.dev; if (d && d.token === speakToken && !d.over && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) { PAUSE.dev = d; d.gen++; } window.speechSynthesis.cancel(); } catch (e) {}
    // the microphone stops listening (nothing it heard is used)
    if (VOICE.listening) { VOICE.listening = false; try { VOICE.rec && VOICE.rec.abort(); } catch (e) {} }
    stopTune();
    musicUpdate(); // the music fades out and keeps its place
    document.querySelectorAll('.confetti, .pip-flyby').forEach((el) => el.remove());
    document.documentElement.classList.add('tb-paused');
    app.inert = true;
    PAUSE.ret = view.name;
    showPauseLayer();
    breakSay(PAUSE_SAY);
  }
  function resumeLesson() {
    if (!PAUSE.on) return;
    PAUSE.sayTok = null; stopClips(); try { window.speechSynthesis.cancel(); } catch (e) {}
    const away = Date.now() - PAUSE.at;
    if (session && session.start) session.start += away; // the break does not count as lesson time
    PAUSE.on = false; PAUSE.confirm = false;
    const el = document.getElementById('pause-layer'); if (el) el.remove();
    document.documentElement.classList.remove('tb-paused');
    app.inert = false;
    musicUpdate(); // the music comes back from where it stopped
    // the guide carries on from the exact word (recorded clips) or the same sentence (device voice)
    const c = PAUSE.clip; PAUSE.clip = null;
    if (c && c.token === speakToken && c.rest.length) {
      const ctx = audioCtx(), base = ctx.currentTime + 0.06, sched = [];
      c.rest.forEach((r) => { const src = ctx.createBufferSource(); src.buffer = r.buf; src.connect(voiceOut(ctx)); src.start(base + r.rel, r.off, r.dur); AUDIO.sources.push(src); sched.push({ buf: r.buf, when: base + r.rel, off: r.off, dur: r.dur }); });
      setTalking(true);
      clipsPlaying(ctx, { token: c.token, done: c.done, who: c.who, sched, end: base + c.end });
    } else if (c && c.token === speakToken) c.done();
    const d = PAUSE.dev; PAUSE.dev = null;
    if (d && d.token === speakToken) { setTalking(true); try { deviceFrom(d, d.i); } catch (e) { d.done(); } }
    const held = PAUSE.held; PAUSE.held = [];
    held.forEach((fn) => { try { fn(); } catch (e) { /* the screen moved on */ } });
    const pb = app.querySelector('[data-act="pauseLesson"]'); if (pb) pb.focus();
  }
  function exitPausedLesson() {
    // drop the paused line and the waiting steps, then leave the way the screen's own back button does
    PAUSE.clip = null; PAUSE.dev = null; PAUSE.held = []; stopSpeaking();
    PAUSE.on = false; PAUSE.confirm = false; PAUSE.sayTok = null;
    const el = document.getElementById('pause-layer'); if (el) el.remove();
    document.documentElement.classList.remove('tb-paused');
    app.inert = false;
    const back = app.querySelector('.topbar > button.kbtn:first-child');
    if (back) back.click(); else { view = { name: 'map' }; render(); }
  }
  function pauseClick(e) {
    const b = e.target.closest('[data-pact]'); if (!b) return;
    const a = b.dataset.pact;
    if (a === 'resume' || a === 'stay') resumeLesson();
    else if (a === 'say') breakSay(PAUSE_SAY);
    else if (a === 'exit') { PAUSE.confirm = true; showPauseLayer(); breakSay(PAUSE_LEAVE); }
    else if (a === 'leave') exitPausedLesson();
  }

