  // ---------- Pip's recorded voice ----------
  // Clips are pre-recorded (Kokoro, voice "Heart", Apache-2.0 model) into a few audio files that ship with the app.
  // Nothing is fetched from anywhere else; if a sentence has no clip, the device voice reads it instead.
  const PAUSE = { on: false, held: [], at: 0, confirm: false, clip: null, dev: null }; // Pause and take a break (below)
  const AUDIO = { map: /*AUDIOMAP*/null, zmap: /*AUDIOMAP_ZURI*/null, ctx: null, loading: {}, sources: [], misses: [] };
  // Zuri has her own recordings (audio/zuri-c*.mp3, narration/audio-zuri); Pip's are audio/pip-c*.mp3
  const voiceMap = (who) => (who === 'zuri' ? AUDIO.zmap : AUDIO.map);
  const bufKey = (who, i) => (who === 'zuri' ? 'z' : '') + i;
  const hasClipFor = (who) => (k) => !!(voiceMap(who) && voiceMap(who).clips[k]);
  const hasClip = hasClipFor('pip');
  function audioCtx() {
    try {
      if (!AUDIO.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; AUDIO.ctx = new AC(); }
      if (AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume();
      return AUDIO.ctx;
    } catch (e) { return null; }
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
    if (!AUDIO.map || location.protocol === 'file:' || !audioCtx() || AUDIO.preloading) return;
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
  function playPlan(planned, token, done, who, bufs) {
    AUDIO.lastWho = who || 'pip';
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
    setTalking(true);
    if (lang() !== 'en') { deviceSpeak(I.speakableL(lang(), T(text)), done, true); return; }
    text = I.grammarEn(text);
    // the guide on screen speaks: Zuri in her lessons and questions, Pip everywhere else
    const who = guideId(), vm = voiceMap(who);
    const planned = vm ? TBSpeech.plan(text, hasClipFor(who)) : null;
    if (vm && !planned && AUDIO.misses.length < 200) AUDIO.misses.push(String(text));
    if (planned && location.protocol !== 'file:' && audioCtx()) {
      const go = (fn) => { if (token !== speakToken) return; if (PAUSE.on) PAUSE.held.push(fn); else fn(); };
      prepareClips(planned, who).then((bufs) => go(() => playPlan(planned, token, done, who, bufs)), () => go(() => deviceSpeak(text, done)));
      return;
    }
    deviceSpeak(text, done);
  }
  function deviceSpeak(text, done, ready) {
    AUDIO.deviceUsed = (AUDIO.deviceUsed || 0) + 1;
    const fallback = () => setTimeout(done, Math.max(1800, String(text || '').split(/\s+/).length * 330));
    try {
      if (!('speechSynthesis' in window)) { fallback(); return; }
      if (!pipVoice) pickVoice();
      const dv = guideId() === 'zuri' ? zuriVoice || pipVoice : pipVoice;
      if (!dv) { fallback(); return; }
      // One utterance per sentence gives natural pauses between sentences (decimal points are not sentence ends).
      // English goes through the narration engine (math words, then the lexicon's respellings for device voices)
      const parts = ready ? (String(text).match(/[^.!?。！？]*(?:[.!?。！？]+|$)\s*/g) || []).map((x) => x.replace(/\s+$/, '')).filter((x) => x.trim()) : TBSpeech.sentences(text).map(TBSpeech.deviceText);
      const st = { parts, i: 0, done, token: speakToken, rate: 0.9 * pace().rate, pitch: guideId() === 'zuri' ? 1.15 : 1.05, dv };
      AUDIO.dev = st; deviceFrom(st, 0);
    } catch (e) { fallback(); }
  }
  function deviceFrom(st, from) {
    // each reading has its own number: events from sentences cancelled by a pause arrive late and are ignored
    const gen = st.gen = (st.gen || 0) + 1;
    st.parts.forEach((p, i) => {
      if (i < from) return;
      const u = new SpeechSynthesisUtterance(p);
      u.voice = st.dv; u.lang = st.dv.lang; u.rate = st.rate; u.pitch = st.pitch; u.volume = voiceVol();
      u.onstart = () => { if (gen === st.gen) st.i = i; };
      if (i === st.parts.length - 1) { const end = () => { if (gen !== st.gen || PAUSE.dev === st) return; st.over = true; st.done(); }; u.onend = end; u.onerror = end; }
      window.speechSynthesis.speak(u);
    });
  }
  const stopSpeaking = () => { speakToken++; setTalking(false); stopClips(); try { window.speechSynthesis.cancel(); } catch (e) {} };

