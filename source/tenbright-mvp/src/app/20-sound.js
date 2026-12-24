  // ---------- settings for sound and motion (grown-ups page; kept on this device) ----------
  const setting = (k, d) => (S.settings && S.settings[k] !== undefined ? S.settings[k] : d);
  const voiceVol = () => Math.max(0, Math.min(1, +setting('voiceVol', 1)));
  const sfxVol = () => (setting('sfx', true) ? Math.max(0, Math.min(1, +setting('sfxVol', 0.6))) : 0);
  // Full: Pip moves, dances and celebrates. Gentle: blinks and expressions, no bouncing, confetti or 3D motion.
  // Still: nothing moves. A device that asks for reduced motion is always Still.
  function animLevel() {
    let rm = false; try { rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (rm) return 'still';
    const a = setting('anim', 'full'); return a === 'gentle' || a === 'still' ? a : 'full';
  }
  // on: the guide's mouth moves. heard (default true): the music dips too. speak() passes false and the music dips only
  // once a recording or a device voice really starts, so a line with no voice never holds the music down
  function setTalking(on, heard) { try { document.documentElement.classList.toggle('pip-talking', !!on && animLevel() !== 'still' && !(view.name === 'intro' && view.voice === 'zuri')); } catch (e) {} if (!on || heard !== false) musicDuck(on); }

  // ---------- sound: two channels, each with its own volume ----------
  const SND = { voice: null, fx: null };
  function voiceOut(ctx) {
    if (!SND.voice || SND.voice.context !== ctx) { SND.voice = ctx.createGain(); SND.voice.connect(ctx.destination); }
    SND.voice.gain.value = voiceVol();
    return SND.voice;
  }
  // Effects are synthesized here (soft bells on a pentatonic scale), so nothing is downloaded. Short, quiet, never a buzzer.
  const SFX_NOTES = {
    correct: [[659.3, 0], [987.8, 0.09]],
    clue: [[329.6, 0, 'sine', 0.38], [392, 0.14, 'sine', 0.34]], // soft and rising: "let's look again", never a buzzer
    hint: [[1318.5, 0, 'sine', 0.35], [1568, 0.07, 'sine', 0.3]],
    start: [[523.3, 0], [659.3, 0.08], [784, 0.16]],
    complete: [[523.3, 0], [659.3, 0.11], [784, 0.22], [1046.5, 0.33], [784, 0.5, 'sine', 0.5], [1046.5, 0.5, 'sine', 0.5]],
    lantern: [[1568, 0, 'sine', 0.4], [1318.5, 0.07, 'sine', 0.4], [1174.7, 0.14, 'sine', 0.4], [987.8, 0.21, 'sine', 0.4], [1318.5, 0.32, 'sine', 0.35], [1975.5, 0.4, 'sine', 0.3]],
    badge: [[784, 0], [987.8, 0.1], [1174.7, 0.2], [1568, 0.3], [2349, 0.42, 'sine', 0.3]],
    poke: 'boing',
    tap: [[880, 0, 'sine', 0.22]],
    whoosh: 'whoosh', land: 'land',
    // berimbau "doing-ding" for a capoeira combo
    berimbau: [[196, 0, 'triangle', 0.55], [220, 0.16, 'triangle', 0.45], [196, 0.42, 'triangle', 0.5], [293.7, 0.58, 'triangle', 0.4]],
    // Zuri's light: four soft rising chimes
    spark: [[1046.5, 0, 'sine', 0.3], [1318.5, 0.1, 'sine', 0.3], [1568, 0.2, 'sine', 0.28], [2093, 0.34, 'sine', 0.22]],
    // Pip's piano tune (C major pentatonic, two short phrases)
    piano: [[523.3, 0], [587.3, 0.22], [659.3, 0.44], [784, 0.66], [659.3, 0.88], [784, 1.1], [880, 1.32], [1046.5, 1.6, 'sine', 0.8], [659.3, 1.6, 'sine', 0.4], [784, 1.6, 'sine', 0.4]]
  };
  // Pip's piano and Zuri's violin: 10-second hip-hop tunes made by tools/art/music.py (sounds/pip-piano.mp3,
  // sounds/zuri-violin.mp3), played as ordinary audio files on the sound-effects volume, one at a time, map only
  const TUNE_MS = 10300;
  // played through Web Audio, the same route as Pip's recorded voice (an <audio> element is often blocked or silent on
  // phones); loaded ahead of time so a tap starts the music at once. From file:// (no fetch) an <audio> element is used.
  const TUNES = {};
  function loadTune(name) {
    if (TUNES[name]) return TUNES[name];
    const ctx = audioCtx(); if (!ctx || location.protocol === 'file:') return Promise.reject(new Error('no web audio'));
    TUNES[name] = fetch('sounds/' + name + '.mp3').then((r) => { if (!r.ok) throw new Error('tune ' + r.status); return r.arrayBuffer(); })
      .then((buf) => new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej)))
      .catch((e) => { TUNES[name] = null; throw e; });
    return TUNES[name];
  }
  // ---------- Sound check (grown-ups page): what is blocked when nothing can be heard ----------
  // Plays a chime straight to the speakers (ignoring the volume settings), then Pip's recorded line, and reports what it
  // found. Nothing is stored or sent; the report lives only on this screen.
  const SOUND_LINE = 'This is Pip. Can you hear me?';
  let SOUNDCHECK = null;
  function soundReportHtml() {
    const r = SOUNDCHECK; if (!r) return '';
    const li = (ok, text) => `<li class="${ok ? 'ok' : 'warn'}"><span aria-hidden="true">${ok ? '✓' : '!'}</span> ${text}</li>`;
    if (r.busy) return '<li>Checking…</li>';
    return li(r.browser, r.browser ? 'Sound in this browser: on.' : 'Sound in this browser: blocked. Click anywhere on this page, then press Test the sound again.')
      + li(r.clips, r.clips ? 'Pip’s recorded voice: ready.' : r.file ? 'Pip’s recorded voice: not available when the app is opened as a file. Pip uses the voice built into this device.' : 'Pip’s recorded voice: could not load. Pip uses the voice built into this device.')
      + li(r.dv || r.lang === 'en', r.dv ? `<span>Device voice for this language:</span> <b data-notr>${esc(r.dv)}</b>` : r.lang === 'en' ? 'Device voice for this language: none (Pip’s recordings still play).' : 'This device has no voice for this language. The words stay on the screen.')
      + li(r.music, r.music ? 'Music for Pip and Zuri: ready.' : 'Music for Pip and Zuri: could not load.')
      + li(r.bg !== false, r.bg === 'off' ? 'Background music: off (turn it on below or from the Music button on the map).' : r.bg ? 'Background music: ready.' : 'Background music: could not load.')
      + li(r.voiceVol > 0, `Pip’s voice volume: ${r.voiceVol}%.`)
      + li(r.sfxVol > 0, r.sfxVol > 0 ? `Sound effects and music volume: ${r.sfxVol}%.` : 'Sound effects and music: off.')
      + '<li class="tip">Everything says ready but you heard nothing? Then the sound is stopped outside the app. Check that this device’s volume is up and not muted, that sound goes to the right speakers or headphones, and that this browser tab is not muted (in Chrome, right-click the tab and choose Unmute site).</li>';
  }
  async function soundCheck() {
    SOUNDCHECK = { busy: true }; render();
    const r = { file: location.protocol === 'file:', voiceVol: Math.round(voiceVol() * 100), sfxVol: Math.round(sfxVol() * 100) };
    const ctx = audioCtx();
    try { if (ctx && ctx.state !== 'running') await ctx.resume(); } catch (e) {}
    r.browser = !!ctx && ctx.state === 'running';
    if (r.browser) {
      try {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
        o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + 0.15);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.42);
      } catch (e) {}
    }
    try { pickVoice(); } catch (e) {} r.lang = lang(); r.dv = pipVoice ? pipVoice.name + ' (' + pipVoice.lang + ')' : '';
    r.clips = false;
    if (!r.file && AUDIO.map && ctx) { try { await clipBuffer('pip', Object.keys(AUDIO.map.clips)[0]); r.clips = true; } catch (e) {} }
    r.music = false;
    if (!r.file && ctx) { try { await loadTune('pip-piano'); r.music = true; } catch (e) {} }
    r.bg = 'off';
    if (musicOn()) { r.bg = false; if (!r.file && ctx) { try { const id = Object.keys(MUSIC_TRACKS)[0]; const resp = await fetch('sounds/music/' + id + '.mp3'); if (resp.ok) { const ab = await resp.arrayBuffer(); await new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)); r.bg = true; } } catch (e) {} } }
    SOUNDCHECK = r; render();
    setTimeout(() => speak(SOUND_LINE, null, true), 500);
  }
  function playTune(name) {
    const v = sfxVol(); if (!v) return;
    stopTune(true);
    const token = (FX.tuneToken = (FX.tuneToken || 0) + 1);
    FX.tuneUntil = Date.now() + TUNE_MS; musicUpdate(); // the background music gives way to Pip's and Zuri's tunes
    const ctx = audioCtx();
    const viaElement = () => { try { const a = new Audio('sounds/' + name + '.mp3'); a.volume = Math.min(1, v * 0.9); FX.violinAudio = a; FX.tuneName = name; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* no audio */ } };
    if (!ctx || location.protocol === 'file:') { viaElement(); return; }
    loadTune(name).then((buf) => {
      if (token !== FX.tuneToken) return;
      const src = ctx.createBufferSource(), g = ctx.createGain();
      g.gain.value = Math.min(1, v * 0.9); src.buffer = buf; src.connect(g); g.connect(ctx.destination); src.start();
      FX.tuneSrc = src; FX.tuneName = name; FX.tunePlays = (FX.tunePlays || 0) + 1; FX.tuneUntil = Date.now() + TUNE_MS;
      src.onended = () => { if (FX.tuneSrc === src) { FX.tuneSrc = null; FX.tuneUntil = 0; musicUpdate(); } };
    }, viaElement);
  }
  // stop the music; unless keepActs, also put the violin away and end Pip's piano act
  function stopTune(keepActs) {
    FX.tuneToken = (FX.tuneToken || 0) + 1;
    try { if (FX.violinAudio) FX.violinAudio.pause(); } catch (e) {}
    try { if (FX.tuneSrc) FX.tuneSrc.stop(); } catch (e) {}
    FX.tuneSrc = null; FX.tuneUntil = 0;
    clearTimeout(FX.tuneT);
    if (keepActs) return;
    if (FX.zviolin) { FX.zviolin = false; clearTimeout(FX.zviolinT); }
    if (FX.poke === 'piano') { FX.poke = null; clearTimeout(FX.pokeT); }
  }

