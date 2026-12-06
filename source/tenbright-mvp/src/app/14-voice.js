  // ---------- Pip's recorded voice ----------
  // Clips are pre-recorded (Kokoro, voice "Heart", Apache-2.0 model) into a few audio files that ship with the app.
  // Nothing is fetched from anywhere else; if a sentence has no clip, the device voice reads it instead.
  const PAUSE = { on: false, held: [], at: 0, confirm: false, clip: null, dev: null }; // Pause and take a break (below)
  const AUDIO = { map: /*AUDIOMAP*/null, zmap: /*AUDIOMAP_ZURI*/null, ctx: null, loading: {}, sources: [], misses: [] };
  // Zuri has her own recordings (audio/zuri-c*.mp3, narration/audio-zuri); Pip's are audio/pip-c*.mp3
  // ---------- recorded narration in the other languages (owner's narration parity directive, Dec 5, 2026) ----------
  // Before Dec 5, 2026 only English was recorded; every other language depended on the device having a voice for it,
  // and no iPhone, Android phone or Windows PC has a Haitian Creole voice, so a Kreyòl child heard no teaching at all.
  // Each recorded language has its own clip maps (audio/<lang>/<speaker>.json, narration/record_lang.py), fetched when
  // that language is chosen: speaker ids are 'pip:ht', 'zuri:ht' and so on. A line with no recording is read by the
  // device voice of the same language; never by an English or another language's voice.
  AUDIO.langs = /*AUDIOLANGS*/{}; AUDIO.lmaps = {};
  const voiceMap = (who) => {
    if (who === 'zuri') return AUDIO.zmap;
    if (who && who.indexOf(':') > 0) { const [w, l] = who.split(':'); return (AUDIO.lmaps[l] || {})[w] || null; }
    return AUDIO.map;
  };
  const bufKey = (who, i) => (who === 'zuri' ? 'z' : who === 'pip' || !who ? '' : who + '|') + i;
  // the chosen language's maps (each a small JSON file next to the page); resolves with whether any loaded
  function loadLangVoices(l) {
    const files = AUDIO.langs[l];
    if (!files || location.protocol === 'file:') return Promise.resolve(false);
    if (AUDIO.lmaps[l]) return Promise.resolve(true);
    if (!AUDIO.lmapLoading) AUDIO.lmapLoading = {};
    if (!AUDIO.lmapLoading[l]) {
      const got = {}, byFile = {};
      Object.keys(files).forEach((w) => { (byFile[files[w]] = byFile[files[w]] || []).push(w); });
      AUDIO.lmapLoading[l] = Promise.all(Object.keys(byFile).map((f) => fetch(f).then((r) => { if (!r.ok) throw new Error('voice map ' + r.status); return r.json(); })
        .then((m) => { byFile[f].forEach((w) => { got[w] = m; }); })))
        .then(() => { AUDIO.lmaps[l] = got; return true; }, () => { AUDIO.lmapLoading[l] = null; return false; });
    }
    return AUDIO.lmapLoading[l];
  }
  // the speaker id that reads in this language now: the guide's own recording, or the other guide's, or none
  function langSpeaker(l, guide) {
    const m = AUDIO.lmaps[l]; if (!m) return null;
    if (m[guide]) return guide + ':' + l;
    const other = guide === 'zuri' ? 'pip' : 'zuri';
    return m[other] ? other + ':' + l : null;
  }
  const hasClipFor = (who) => (k) => !!(voiceMap(who) && voiceMap(who).clips[k]);
  const hasClip = hasClipFor('pip');
  // The one audio context for Pip's and Zuri's recordings, the music, tunes and effects. iPhone and iPad Safari start it
  // suspended and can move it to "interrupted" (screen locked, a call, another app's sound); either way it plays again
  // only after resume() inside a tap. Before Dec 5, 2026 only "suspended" was resumed, and only English narration called
  // this inside taps, so after any interruption the music stayed silent in every other language (owner's iPhone, Kreyòl).
  function audioCtx() {
    try {
      if (!AUDIO.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; AUDIO.ctx = new AC(); }
      if (AUDIO.ctx.state !== 'running' && AUDIO.ctx.state !== 'closed') { const p = AUDIO.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      return AUDIO.ctx;
    } catch (e) { return null; }
  }
  // ---------- sound that works in every language (owner's audio directive, Dec 5, 2026; test/audio_lang_test.py) ----------
  // Every tap, in every language, wakes the audio: the context resumes, and the first tap also plays one silent sample
  // and speaks one silent line, which is what iOS needs before the device voice may speak at all. Nothing is stored.
  const SOUND = { primed: false, speechReady: false, note: null, noVoice: {}, seen: {}, last: null };
  function soundUnlock() {
    const ctx = audioCtx();
    if (ctx && !SOUND.primed) {
      try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); SOUND.primed = true; } catch (e) {}
    }
    if (!SOUND.speechReady && 'speechSynthesis' in window) {
      try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); SOUND.speechReady = true; } catch (e) {}
    }
    if (MUSIC && musicOn && musicOn() && !MUSIC.cur) setTimeout(musicUpdate, 0);
  }
  ['click', 'touchend', 'keydown', 'pointerup'].forEach((ev) => { try { window.addEventListener(ev, soundUnlock, { capture: true, passive: true }); } catch (e) {} });
  // the app comes back to the front: try at once (works where allowed), else the next tap does it
  document.addEventListener('visibilitychange', () => { if (!document.hidden && AUDIO.ctx) audioCtx(); });
  // what the child sees when the voice cannot be heard: the words stay on the screen, and one plain line says why
  // ("blocked": iOS has not let the voice start yet, one tap fixes it; "novoice": this device has no voice for the language;
  // "loading": the recordings are on their way)
  const SOUND_TEXT = {
    loading: ['Getting the voice ready.', ''],
    blocked: ['Tap to turn on sound.', 'Turn on sound'],
    novoice: ['This device has no voice for this language yet. Read the words on the screen, or ask a grown-up to read with you.', 'OK']
  };
  // a language whose phrases could not be read: say so (in English, the only words in hand) and offer to try again
  function langNote() {
    let el = document.getElementById('lang-note');
    if (!LANG_FAIL) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'lang-note'; el.className = 'sound-note'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target.closest('[data-act="langRetry"]')) { const l = LANG_FAIL; el.remove(); applyLang(l); } });
    }
    el.innerHTML = `<p>${esc(I.LANGS[LANG_FAIL])} could not load. Connect to the internet once, then try again.</p><button class="kbtn" data-act="langRetry">Try again</button>`;
  }
  function soundNote(kind) {
    try {
      if (kind === 'novoice' && SOUND.noVoice[lang()]) kind = null; // said once per language and visit
      let el = document.getElementById('sound-note');
      clearTimeout(SOUND.hideT);
      if (!kind) { if (el) el.hidden = true; SOUND.note = null; document.documentElement.classList.remove('sound-note-on'); return; }
      if (kind === 'loading' && SOUND.note && SOUND.note !== 'loading') return;
      if (!el) {
        el = document.createElement('div'); el.id = 'sound-note'; el.className = 'sound-note'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-act]'); if (!b) return;
          if (b.dataset.act === 'soundRetry') { soundUnlock(); soundNote(null); if (SOUND.last) speak(SOUND.last, null, true); }
          if (b.dataset.act === 'soundOk') { SOUND.noVoice[lang()] = true; soundNote(null); }
        });
      }
      const [msg, btn] = SOUND_TEXT[kind];
      el.className = 'sound-note sound-' + kind; el.setAttribute('dir', I.RTL[lang()] ? 'rtl' : 'ltr'); el.setAttribute('lang', I.HTML_LANG[lang()]);
      el.innerHTML = `<p>${esc(T(msg))}</p>${btn ? `<button class="kbtn" data-act="${kind === 'blocked' ? 'soundRetry' : 'soundOk'}">${esc(T(btn))}</button>` : ''}`;
      el.hidden = false; SOUND.note = kind; SOUND.seen[kind + ':' + lang()] = true; document.documentElement.classList.add('sound-note-on');
      // the no-voice note is said once, then gets out of the way (the words on the screen stay)
      if (kind === 'novoice') SOUND.hideT = setTimeout(() => { if (SOUND.note === 'novoice') { SOUND.noVoice[lang()] = true; soundNote(null); } }, 8000);
    } catch (e) { /* the words on the screen still carry everything */ }
  }
  // ---------- loading the recordings: small packs, one clip decoded at a time (TB-QA-020/021, Dec 4, 2026) ----------
  // Each clip is a standalone MP3 inside a pack of about 0.6 MB (narration/record.py). The map gives every clip
  // [pack, byte offset, byte length, lead, duration]. A pack is fetched once (the offline worker keeps it) and held as its
  // compressed bytes; only the clips about to be said are decoded. Both are kept within fixed budgets and the oldest goes
  // first, so a lesson costs a few megabytes, never the gigabytes that decoding whole ten-minute files used to.
  const AUDIO_BUDGET = { packs: 24, decoded: 40e6 }; // compressed packs kept; bytes of decoded speech kept
  AUDIO.packs = new Map(); AUDIO.clipBufs = new Map(); AUDIO.decodedBytes = 0;
  const lruTouch = (m, k) => { const v = m.get(k); m.delete(k); m.set(k, v); return v; };
  function loadSprite(i, who) {
    const key = bufKey(who, i);
    if (AUDIO.packs.has(key)) return Promise.resolve(lruTouch(AUDIO.packs, key));
    if (!AUDIO.loading[key]) {
      AUDIO.loading[key] = fetch(voiceMap(who).sprites[i]).then((r) => { if (!r.ok) throw new Error('audio ' + r.status); return r.arrayBuffer(); })
        .then((buf) => {
          AUDIO.loading[key] = null; AUDIO.packs.set(key, buf);
          while (AUDIO.packs.size > AUDIO_BUDGET.packs) AUDIO.packs.delete(AUDIO.packs.keys().next().value);
          return buf;
        })
        .catch((e) => { AUDIO.loading[key] = null; throw e; });
    }
    return AUDIO.loading[key];
  }
  // one clip as an AudioBuffer: cut its bytes out of the pack and decode only those
  function clipBuffer(who, k) {
    const key = who + '|' + k;
    if (AUDIO.clipBufs.has(key)) { const b = lruTouch(AUDIO.clipBufs, key); return b.then ? b : Promise.resolve(b); }
    const [pi, off, len] = voiceMap(who).clips[k];
    const p = loadSprite(pi, who).then((pack) => new Promise((res, rej) => audioCtx().decodeAudioData(pack.slice(off, off + len), res, rej)))
      .then((ab) => {
        AUDIO.clipBufs.set(key, ab); AUDIO.decodedBytes += ab.length * ab.numberOfChannels * 4;
        AUDIO.decodedMax = Math.max(AUDIO.decodedMax || 0, AUDIO.decodedBytes);
        for (const [kk, v] of AUDIO.clipBufs) { if (AUDIO.decodedBytes <= AUDIO_BUDGET.decoded) break; if (v.then || kk === key) continue; AUDIO.clipBufs.delete(kk); AUDIO.decodedBytes -= v.length * v.numberOfChannels * 4; }
        return ab;
      }, (e) => { AUDIO.clipBufs.delete(key); throw e; });
    AUDIO.clipBufs.set(key, p);
    return p;
  }
  // every clip a plan needs, decoded and ready (in a map, so a clip the budget drops mid-line still plays)
  function prepareClips(planned, who) {
    const ks = [...new Set([].concat(...planned).filter((k) => k !== TBSpeech.PAUSE))];
    return Promise.all(ks.map((k) => clipBuffer(who, k).then((b) => [k, b]))).then((pairs) => new Map(pairs));
  }
  // a small head start: the first pack (numbers and the most common lines) is fetched, not decoded
  function preloadPipAudio() {
    if (!AUDIO.map || location.protocol === 'file:' || !audioCtx()) return;
    if (lang() !== 'en' && AUDIO.langs[lang()]) { loadLangVoices(lang()).catch(() => {}); return; } // the chosen language's map only
    if (AUDIO.preloading) return;
    AUDIO.preloading = true;
    loadSprite(0, 'pip').catch(() => {});
  }
  function stopClips() { AUDIO.sources.forEach((src) => { try { src.stop(); } catch (e) {} }); AUDIO.sources = []; }
  // Speaking pace (grown-ups page): standard, or slower (every clip stretched to 1 / 0.85 of its length with the pitch kept,
  // and longer pauses). Pauses: between clips, at a comma (TBSpeech.PAUSE) and between sentences. narration-standard.md.
  const PACE = { standard: { rate: 1, gap: 0.05, comma: 0.22, sent: 0.5 }, slower: { rate: 0.85, gap: 0.08, comma: 0.38, sent: 0.85 } };
  const pace = () => PACE[S.settings && S.settings.pace] || PACE.standard;
  function stretchedClip(ctx, who, k, rate, buf) {
    const key = who + '|' + k + '|' + rate;
    if (AUDIO.stretched && AUDIO.stretched.has(key)) return AUDIO.stretched.get(key);
    const [, , , lead, dur] = voiceMap(who).clips[k], sr = buf.sampleRate;
    const a = Math.max(0, Math.round((lead - 0.03) * sr)), b = Math.min(buf.length, Math.round((lead + dur + 0.03) * sr));
    const y = TBSpeech.stretch(buf.getChannelData(0).slice(a, b), rate);
    const nb = ctx.createBuffer(1, y.length, sr); nb.copyToChannel(y, 0);
    if (!AUDIO.stretched) AUDIO.stretched = new Map();
    if (AUDIO.stretched.size > 120) AUDIO.stretched.clear();
    AUDIO.stretched.set(key, nb);
    return nb;
  }
  // what each line was heard as (memory only, the last 60): recordings, a device voice, or nothing; for the parity tests
  function narrLog(route, who, extra) {
    if (!AUDIO.log) AUDIO.log = [];
    AUDIO.log.push(Object.assign({ at: Date.now(), lang: lang(), route, who: who || '', text: AUDIO.curText || '' }, extra || {}));
    if (AUDIO.log.length > 60) AUDIO.log.shift();
  }
  function playPlan(planned, token, done, who, bufs) {
    AUDIO.lastWho = who || 'pip';
    narrLog('rec', who);
    if (SOUND.note === 'loading' || SOUND.note === 'blocked') soundNote(null);
    musicDuck(true); // the music dips only for a voice that is really heard
    const ctx = audioCtx(), PAD = 0.03, P = pace(), sched = [];
    let t = ctx.currentTime + 0.06;
    planned.forEach((sentence) => {
      sentence.forEach((k) => {
        if (k === TBSpeech.PAUSE) { t += P.comma; return; }
        const [, , , lead, dur] = voiceMap(who).clips[k], cb = bufs.get(k);
        const src = ctx.createBufferSource();
        if (P.rate !== 1) {
          try { src.buffer = stretchedClip(ctx, who, k, P.rate, cb); } catch (e) { src.buffer = null; }
        }
        src.connect(voiceOut(ctx));
        if (src.buffer) { src.start(t); sched.push({ buf: src.buffer, when: t, off: 0, dur: src.buffer.duration }); t += src.buffer.duration + P.gap; } else {
          // the clip's own file: from just before its speech to a little after (room for a decoder that keeps its start delay)
          const off = Math.max(0, lead - PAD), len = Math.min(cb.duration - off, dur + PAD + 0.08);
          src.buffer = cb;
          src.start(t, off, len);
          sched.push({ buf: cb, when: t, off, dur: len });
          t += dur + P.gap;
        }
        AUDIO.sources.push(src);
        AUDIO.played = (AUDIO.played || 0) + 1;
      });
      t += P.sent;
    });
    AUDIO.lastPlan = { length: t - ctx.currentTime, pace: S.settings && S.settings.pace || 'standard' };
    clipsPlaying(ctx, { token, done, who, sched, end: t });
  }
  // the clips now playing and the moment they end; a pause keeps the rest (pauseNarration) and resumes it exactly
  function clipsPlaying(ctx, play) {
    AUDIO.play = play; clearTimeout(AUDIO.finT);
    AUDIO.finT = setTimeout(() => { if (AUDIO.play === play) AUDIO.play = null; if (play.token === speakToken) { AUDIO.sources = []; play.done(); } }, Math.max(0, (play.end - ctx.currentTime) * 1000));
  }
  // speak(text, onDone): onDone runs after Pip finishes (or after a reading-time pause when no voice is available)
  let speakToken = 0;
  function speak(text, onDone, force) {
    const token = ++speakToken;
    const done = () => { if (token !== speakToken) return; if (PAUSE.on) { PAUSE.held.push(done); return; } setTalking(false); if (onDone) onDone(); };
    stopClips();
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    if (!text) { setTimeout(done, 0); return; }
    // grown-ups can turn automatic reading off (speaker buttons still read) or set Pip's volume to zero
    if ((!force && S.settings && S.settings.narrate === false) || voiceVol() === 0) { setTalking(false); setTimeout(done, Math.max(1500, String(text).split(/\s+/).length * 330)); return; }
    SOUND.last = text; AUDIO.curText = String(text).slice(0, 160);
    setTalking(true, false); // Pip's mouth moves; the music dips only once sound really starts (playPlan, deviceFrom)
    // every other language: its own recordings, else the device voice of that same language (never English or French)
    if (lang() !== 'en') { speakLang(I.speakableL(lang(), T(text)), token, done); return; }
    text = I.grammarEn(text);
    // the guide on screen speaks: Zuri in her lessons and questions, Pip everywhere else
    const who = guideId(), vm = voiceMap(who);
    const planned = vm ? TBSpeech.plan(text, hasClipFor(who)) : null;
    if (vm && !planned && AUDIO.misses.length < 200) AUDIO.misses.push(String(text));
    if (planned && location.protocol !== 'file:' && audioCtx()) {
      const go = (fn) => { clearTimeout(AUDIO.loadT); if (token !== speakToken) return; if (PAUSE.on) PAUSE.held.push(fn); else fn(); };
      clearTimeout(AUDIO.loadT); AUDIO.loadT = setTimeout(() => { if (token === speakToken) soundNote('loading'); }, 900);
      prepareClips(planned, who).then((bufs) => go(() => playPlan(planned, token, done, who, bufs)), () => go(() => { if (SOUND.note === 'loading') soundNote(null); deviceSpeak(text, done); }));
      return;
    }
    deviceSpeak(text, done);
  }
  function speakLang(spoken, token, done) {
    const l = lang();
    const go = (fn) => { clearTimeout(AUDIO.loadT); if (token !== speakToken) return; if (PAUSE.on) PAUSE.held.push(fn); else fn(); };
    const viaDevice = () => go(() => { if (SOUND.note === 'loading') soundNote(null); deviceSpeak(spoken, done, true); });
    if (!AUDIO.langs[l] || location.protocol === 'file:' || !audioCtx()) { deviceSpeak(spoken, done, true); return; }
    clearTimeout(AUDIO.loadT); AUDIO.loadT = setTimeout(() => { if (token === speakToken) soundNote('loading'); }, 900);
    loadLangVoices(l).then((ok) => {
      if (token !== speakToken) return;
      const who = ok && langSpeaker(l, guideId());
      const planned = who ? I.planL(l, spoken, hasClipFor(who), TBSpeech.PAUSE) : null;
      if (!planned) { if (who && AUDIO.misses.length < 200) AUDIO.misses.push(l + ': ' + spoken); viaDevice(); return; }
      prepareClips(planned, who).then((bufs) => go(() => playPlan(planned, token, done, who, bufs)), viaDevice);
    });
  }
  function deviceSpeak(text, done, ready) {
    AUDIO.deviceUsed = (AUDIO.deviceUsed || 0) + 1;
    // no voice to speak with: the words stay on the screen for their reading time, and the music is not lowered for a
    // voice nobody hears (before Dec 5, 2026 it stayed 18 dB down for that time, so in Kreyòl it was nearly always down)
    const fallback = (why) => { musicDuck(false); if (why) soundNote(why); narrLog(why === 'blocked' ? 'blocked' : 'none', guideId()); setTimeout(done, Math.max(1800, String(text || '').split(/\s+/).length * 330)); };
    try {
      if (!('speechSynthesis' in window)) { fallback('novoice'); return; }
      if (!pipVoice) pickVoice();
      const dv = guideId() === 'zuri' ? zuriVoice || pipVoice : pipVoice;
      if (!dv) { fallback('novoice'); return; }
      // One utterance per sentence gives natural pauses between sentences (decimal points are not sentence ends).
      // English goes through the narration engine (math words, then the lexicon's respellings for device voices)
      const parts = ready ? (String(text).match(/[^.!?。！？]*(?:[.!?。！？]+|$)\s*/g) || []).map((x) => x.replace(/\s+$/, '')).filter((x) => x.trim()) : TBSpeech.sentences(text).map(TBSpeech.deviceText);
      const st = { parts, i: 0, done, token: speakToken, rate: 0.9 * pace().rate, pitch: guideId() === 'zuri' ? 1.15 : 1.05, dv, fallback };
      AUDIO.dev = st; deviceFrom(st, 0);
    } catch (e) { fallback(); }
  }
  function deviceFrom(st, from) {
    // each reading has its own number: events from sentences cancelled by a pause arrive late and are ignored
    const gen = st.gen = (st.gen || 0) + 1;
    const live = () => gen === st.gen && !st.over && PAUSE.dev !== st && st.token === speakToken;
    clearTimeout(st.watch); clearTimeout(st.limit);
    // iOS drops a line the voice may not speak yet, and sometimes never reports the end of a line spoken just after a
    // cancel: without these two guards the music stayed lowered and the lesson waited for ever
    const blocked = () => { if (!live() || st.started) return; st.over = true; try { window.speechSynthesis.cancel(); } catch (e) {} AUDIO.devBlocked = (AUDIO.devBlocked || 0) + 1; st.fallback('blocked'); };
    st.watch = setTimeout(blocked, 2500);
    const chars = st.parts.slice(from).join(' ').length;
    st.limit = setTimeout(() => { if (!live() || !st.started) return; st.over = true; try { window.speechSynthesis.cancel(); } catch (e) {} setTalking(false); st.done(); }, 4000 + chars * 120 / Math.max(0.5, st.rate));
    st.parts.forEach((p, i) => {
      if (i < from) return;
      const u = new SpeechSynthesisUtterance(p);
      u.voice = st.dv; u.lang = st.dv.lang; u.rate = st.rate; u.pitch = st.pitch; u.volume = voiceVol();
      u.onstart = () => { if (gen !== st.gen) return; st.i = i; if (!st.started) { st.started = true; clearTimeout(st.watch); if (SOUND.note === 'blocked') soundNote(null); if (st.token === speakToken) narrLog('device', guideId(), { voice: st.dv.name, vlang: st.dv.lang }); } musicDuck(true); };
      const end = () => { if (gen !== st.gen || PAUSE.dev === st || st.over) return; st.over = true; clearTimeout(st.watch); clearTimeout(st.limit); st.done(); };
      if (i === st.parts.length - 1) u.onend = end;
      // a real failure (not a cancel) ends the reading; "not-allowed" is iOS asking for a tap first
      u.onerror = (ev) => { const er = ev && ev.error; if (er === 'interrupted' || er === 'canceled') { if (i === st.parts.length - 1) end(); return; }
        if (gen !== st.gen || st.over) return; if (er === 'not-allowed' && !st.started) { blocked(); return; } end(); };
      window.speechSynthesis.speak(u);
    });
  }
  const stopSpeaking = () => { speakToken++; setTalking(false); stopClips(); try { window.speechSynthesis.cancel(); } catch (e) {} };

