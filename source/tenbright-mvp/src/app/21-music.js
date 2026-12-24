  // ---------- Background music (owner, Dec 4, 2026): Focus, Explore and Relax ----------
  // Evidence (docs/background-music-evidence.md): background music helps some children and distracts others, harms reading and
  // memory more than easy tasks, and children need speech much louder than background sound to hear it. So: off until
  // someone turns it on; instrumental only; quiet; it fades far down whenever Pip or Zuri speaks and gives way to their
  // tunes; one track at a time; it pauses with a paused lesson and while the app is hidden. The tracks were composed and
  // synthesized by AI (tools/art/bgmusic.py, docs/AUDIO_ASSET_REGISTER.md). Preferences live in the device settings
  // (S.settings.music, musicEnv, musicVol), like the other volumes; nothing about the child is stored.
  const MUSIC_TRACKS = /*MUSICMAP*/{};
  const MUSIC_ENVS = ['focus', 'explore', 'relax'];
  // what "Match what I'm doing" plays on each child screen (grown-up screens stay silent)
  const MUSIC_AUTO = { learn: 'focus', item: 'focus', explain: 'focus', trialLesson: 'focus', hack: 'focus',
    game: 'explore', gameEnd: 'explore', games: 'explore', adventures: 'explore', island: 'explore', buildlab: 'explore', pathlab: 'explore',
    shapelab: 'explore', shapeact: 'explore', growlab: 'explore', loanlab: 'explore', line: 'explore', lineEnd: 'explore', journeypath: 'explore',
    map: 'relax', journal: 'relax', end: 'relax', rest: 'relax', who: 'relax', intro: 'relax' };
  const MUSIC = { cur: null, failed: {}, pos: {}, rot: {}, status: 'idle', duckT: 0, ducked: false, timer: 0 };
  const musicOn = () => !!setting('music', false);
  const musicEnvSetting = () => (MUSIC_ENVS.includes(setting('musicEnv', 'auto')) ? setting('musicEnv', 'auto') : 'auto');
  const musicVol = () => Math.max(0, Math.min(1, +setting('musicVol', 0.4)));
  const MUSIC_LEVEL = 0.5; // the loudest the music can be, under Pip's and Zuri's voices
  const MUSIC_DUCK = 0.12; // while Pip or Zuri speaks: about 18 dB lower
  function musicEnvNow() {
    if (!musicOn() || !S.activeChild) return null;
    const auto = MUSIC_AUTO[view.name]; if (!auto) return null; // grown-up screens and setup stay quiet
    return musicEnvSetting() === 'auto' ? auto : musicEnvSetting();
  }
  function musicWanted() {
    const env = musicEnvNow();
    if (!env || PAUSE.on || document.hidden || location.protocol === 'file:') return null;
    if (FX.tuneSrc || (FX.violinAudio && !FX.violinAudio.paused) || Date.now() < (FX.tuneUntil || 0)) return null; // Pip's and Zuri's own tunes come first
    const ids = Object.keys(MUSIC_TRACKS).filter((k) => MUSIC_TRACKS[k].env === env && !MUSIC.failed[k]);
    if (!ids.length) return null;
    if (MUSIC.cur && ids.includes(MUSIC.cur.id)) return MUSIC.cur.id;
    // a different track of the environment on each visit, so it does not repeat the same piece every time
    const i = MUSIC.rot[env] || 0; return ids[i % ids.length];
  }
  function musicBus(ctx) {
    if (!MUSIC.bus || MUSIC.bus.context !== ctx) { MUSIC.bus = ctx.createGain(); MUSIC.duck = ctx.createGain(); MUSIC.bus.connect(MUSIC.duck); MUSIC.duck.connect(ctx.destination); MUSIC.duck.gain.value = MUSIC.ducked ? MUSIC_DUCK : 1; }
    MUSIC.bus.gain.value = musicVol() * MUSIC_LEVEL;
    return MUSIC.bus;
  }
  function musicLoad(id) {
    const ctx = audioCtx(); if (!ctx) return Promise.reject(new Error('no web audio'));
    if (MUSIC.loading && MUSIC.loading.id === id) return MUSIC.loading.p;
    const p = fetch('sounds/music/' + id + '.mp3').then((r) => { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); })
      .then((buf) => new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej)));
    MUSIC.loading = { id, p };
    return p;
  }
  // fade the playing track out and let it go (only one track is ever kept in memory, plus the one fading out)
  function musicFadeOut(secs) {
    const c = MUSIC.cur; if (!c) return; MUSIC.cur = null;
    try {
      const ctx = c.src.context, t = ctx.currentTime;
      const T = MUSIC_TRACKS[c.id], played = (t - c.t0) % T.loop;
      MUSIC.pos[c.id] = (c.off + played) % T.loop; // the next visit carries on from here
      c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0.0001, t + secs);
      c.src.stop(t + secs + 0.05); c.src.addEventListener('ended', () => { try { c.src.disconnect(); c.g.disconnect(); } catch (e) {} });
    } catch (e) {}
  }
  function musicStart(id, buf) {
    const ctx = audioCtx(); if (!ctx) return;
    const T = MUSIC_TRACKS[id], src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = buf; src.loop = true; src.loopStart = T.pad; src.loopEnd = T.pad + T.loop;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 1.6);
    src.connect(g); g.connect(musicBus(ctx));
    const off = MUSIC.pos[id] || 0;
    src.start(t, T.pad + off);
    MUSIC.cur = { id, src, g, t0: t, off }; MUSIC.status = 'playing'; MUSIC.plays = (MUSIC.plays || 0) + 1;
    MUSIC.live = (MUSIC.live || 0) + 1; src.addEventListener('ended', () => { MUSIC.live--; });
  }
  // called after every screen and setting change: play what this moment wants, crossfading if it changed
  function musicUpdate() {
    try {
      clearTimeout(MUSIC.timer);
      const want = musicWanted();
      if (Date.now() < (FX.tuneUntil || 0)) MUSIC.timer = setTimeout(musicUpdate, Math.max(200, FX.tuneUntil - Date.now() + 50));
      if (MUSIC.cur && MUSIC.cur.id === want) { musicBus(MUSIC.cur.src.context); return; }
      // a new kind of music next time this one comes back; a pause, a hidden app or a tune keeps the same track
      if (MUSIC.cur) { const env = MUSIC_TRACKS[MUSIC.cur.id].env; musicFadeOut(want ? 1.2 : (PAUSE.on ? 0.35 : 0.8)); if (want && MUSIC_TRACKS[want].env !== env) MUSIC.rot[env] = (MUSIC.rot[env] || 0) + 1; }
      if (!want) { if (MUSIC.status === 'playing') MUSIC.status = 'idle'; return; }
      MUSIC.status = 'loading'; MUSIC.want = want;
      musicLoad(want).then((buf) => {
        MUSIC.loading = null;
        if (musicWanted() !== want || (MUSIC.cur && MUSIC.cur.id === want)) return;
        musicStart(want, buf);
      }, () => {
        // a file that cannot load is skipped for this visit; the environment's other track is tried instead
        MUSIC.loading = null; MUSIC.failed[want] = true; MUSIC.status = Object.keys(MUSIC_TRACKS).every((k) => MUSIC.failed[k]) ? 'failed' : 'idle';
        if (MUSIC.status !== 'failed') musicUpdate(); else if (view.name === 'map' && view.music) render();
      });
    } catch (e) { MUSIC.status = 'failed'; }
  }
  // Pip or Zuri speaking: the music dips at once and comes back gently after the line
  function musicDuck(on) {
    MUSIC.ducked = !!on; clearTimeout(MUSIC.duckT);
    const apply = () => { try { if (!MUSIC.duck) return; const t = MUSIC.duck.context.currentTime, g = MUSIC.duck.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(MUSIC.ducked ? MUSIC_DUCK : 1, t + (MUSIC.ducked ? 0.25 : 1.2)); } catch (e) {} };
    if (on) apply(); else MUSIC.duckT = setTimeout(apply, 600);
  }
  document.addEventListener('visibilitychange', () => musicUpdate());

  // ---------- the music controls a child can reach: the Music button on the map and its card ----------
  const MUSIC_VOLS = [0.15, 0.25, 0.4, 0.6, 0.8];
  const MUSIC_SAY = 'Pick music to play while you learn. You can turn it off.';
  const icoNote = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="17" cy="16" r="3"></circle></svg>';
  const MUSIC_ICON = {
    auto: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 L23.5 15 L35 16 L26 23 L29 35 L20 28 L11 35 L14 23 L5 16 L16.5 15 Z" fill="#F4A425" stroke="#7E3A0E" stroke-width="1.5" stroke-linejoin="round"></path></svg>',
    focus: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="12" width="30" height="18" rx="3" fill="#FFFFFF" stroke="#1C1C1E" stroke-width="2"></rect><path d="M11 12 V24 M17 12 V24 M23 12 V24 M29 12 V24" stroke="#1C1C1E" stroke-width="2"></path><rect x="9" y="12" width="4" height="8" fill="#1C1C1E"></rect><rect x="21" y="12" width="4" height="8" fill="#1C1C1E"></rect></svg>',
    explore: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#FFFFFF" stroke="#0052B5" stroke-width="2.5"></circle><path d="M20 8 L24 20 L20 32 L16 20 Z" fill="#0052B5"></path><path d="M20 8 L24 20 L16 20 Z" fill="#E5484D"></path></svg>',
    relax: '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M27 6 A14 14 0 1 0 34 27 A11 11 0 1 1 27 6 Z" fill="#F4C542" stroke="#7E3A0E" stroke-width="1.5"></path><circle cx="12" cy="10" r="1.6" fill="#0052B5"></circle><circle cx="8" cy="22" r="1.3" fill="#0052B5"></circle></svg>'
  };
  const MUSIC_CHOICES = [['auto', 'Match what I am doing', 'Thinking music in lessons, playful music in games, calm music on the map.'], ['focus', 'Thinking', 'Soft piano for thinking.'], ['explore', 'Explore', 'Gentle rhythms for games.'], ['relax', 'Relax', 'Calm piano, rain and a stream.']];
  const musicBtn = () => `<button class="kbtn music-btn" data-act="musicOpen" aria-haspopup="dialog">${icoNote} ${musicOn() ? 'Music: on' : 'Music: off'}</button>`;
  function musicVolIndex() { const v = musicVol(); let best = 0; MUSIC_VOLS.forEach((x, i) => { if (Math.abs(x - v) < Math.abs(MUSIC_VOLS[best] - v)) best = i; }); return best; }
  function musicCard() {
    const on = musicOn(), env = musicEnvSetting(), vi = musicVolIndex();
    const blocked = location.protocol === 'file:' || MUSIC.status === 'failed';
    return `<button class="dest-scrim" data-act="musicClose" tabindex="-1" aria-label="Close"></button>
      <section class="dest-card music-card" role="dialog" aria-modal="true" aria-labelledby="music-title">
        <h2 id="music-title">${icoNote} Music</h2>
        <p class="speech">${MUSIC_SAY}</p>
        <div class="music-onoff" role="group" aria-label="Music"><button class="kbtn" data-act="musicSet" data-on="1" aria-pressed="${on}" ${on ? '' : 'data-autofocus'}>Music on</button><button class="kbtn" data-act="musicSet" data-on="0" aria-pressed="${!on}" ${on ? 'data-autofocus' : ''}>Music off</button></div>
        <div class="music-envs" role="group" aria-label="Kind of music">${MUSIC_CHOICES.map(([k, name, desc]) => `<button class="music-env" data-act="musicEnv" data-env="${k}" aria-pressed="${on && env === k}">${MUSIC_ICON[k]}<span><b>${name}</b><span>${desc}</span></span></button>`).join('')}</div>
        <div class="music-vol" role="group" aria-label="Music volume"><button class="kbtn" data-act="musicVol" data-d="-1" ${vi === 0 ? 'disabled' : ''}>Quieter</button><span class="music-dots" aria-label="Volume ${vi + 1} of ${MUSIC_VOLS.length}">${MUSIC_VOLS.map((_, i) => `<i class="${i <= vi ? 'on' : ''}"></i>`).join('')}</span><button class="kbtn" data-act="musicVol" data-d="1" ${vi === MUSIC_VOLS.length - 1 ? 'disabled' : ''}>Louder</button></div>
        ${blocked ? `<p class="hint-text">${location.protocol === 'file:' ? 'Music can\u2019t play here. Ask a grown-up to open Tenbright in the web browser.' : 'The music didn\u2019t start. Try again later.'}</p>` : ''}
        <div class="dest-actions"><button class="kbtn" data-act="say" data-text="${esc(MUSIC_SAY)}">${icoSpeaker} Listen</button><button class="kbtn" data-act="musicClose">Close</button></div>
      </section>`;
  }
  function sfx(name) {
    const v = sfxVol(); if (!v || !SFX_NOTES[name] || PAUSE.on) return;
    // the same effect twice within a third of a second plays once (no rapid repeats)
    const nowMs = Date.now(); SND.last = SND.last || {}; if (nowMs - (SND.last[name] || 0) < 330) return; SND.last[name] = nowMs; SND.played = (SND.played || 0) + 1;
    const ctx = audioCtx(); if (!ctx) return;
    try {
      if (!SND.fx || SND.fx.context !== ctx) { SND.fx = ctx.createGain(); SND.fx.connect(ctx.destination); }
      SND.fx.gain.value = v * 0.35; // stays under Pip's voice
      const t0 = ctx.currentTime + 0.02;
      if (SFX_NOTES[name] === 'whoosh' || SFX_NOTES[name] === 'land') {
        // filtered noise: a falling sweep for the dive, a short low thump for the landing
        const dur = name === 'whoosh' ? 0.75 : 0.32, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = buf; f.type = name === 'whoosh' ? 'bandpass' : 'lowpass'; f.Q.value = name === 'whoosh' ? 1.4 : 0.7;
        if (name === 'whoosh') { f.frequency.setValueAtTime(2400, t0); f.frequency.exponentialRampToValueAtTime(380, t0 + dur); }
        else f.frequency.setValueAtTime(240, t0);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(name === 'whoosh' ? 0.55 : 0.9, t0 + (name === 'whoosh' ? 0.18 : 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(g); g.connect(SND.fx); src.start(t0); src.stop(t0 + dur);
        if (name === 'land') { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + 0.22); og.gain.setValueAtTime(0.6, t0); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25); o.connect(og); og.connect(SND.fx); o.start(t0); o.stop(t0 + 0.26); }
        return;
      }
      if (SFX_NOTES[name] === 'boing') {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(330, t0); o.frequency.exponentialRampToValueAtTime(660, t0 + 0.12); o.frequency.exponentialRampToValueAtTime(440, t0 + 0.28);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
        o.connect(g); g.connect(SND.fx); o.start(t0); o.stop(t0 + 0.35); return;
      }
      SFX_NOTES[name].forEach(([f, at, type, amp]) => {
        // a bell: the note plus a quiet overtone, with a soft attack and a natural fade
        [[1, 1], [2.01, 0.18], [3.02, 0.06]].forEach(([mul, a]) => {
          const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + at, peak = (amp || 0.7) * a;
          o.type = type || 'sine'; o.frequency.value = f * mul;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55 / Math.sqrt(mul));
          o.connect(g); g.connect(SND.fx); o.start(t); o.stop(t + 0.6);
        });
      });
    } catch (e) { /* sound unavailable */ }
  }

