  // ---------- voice answers: on-device speech recognition only ----------
  // The browser turns speech into text on this device (processLocally). If it cannot promise that, voice stays off.
  // Nothing is recorded or kept: the words are read once for a number or a command and then dropped.
  const VOICE = { status: 'unknown', listening: false, heard: '' };
  const SRClass = () => (typeof window.SpeechRecognition === 'function' ? window.SpeechRecognition : null);
  const voiceSupported = () => { const SR = SRClass(); return !!(SR && typeof SR.available === 'function' && 'processLocally' in SR.prototype); };
  async function refreshVoiceStatus() {
    if (!voiceSupported()) { VOICE.status = 'unsupported'; return VOICE.status; }
    try { VOICE.status = await SRClass().available({ langs: [I.SPEECH_LANG[lang()]], processLocally: true }); } catch (e) { VOICE.status = 'unsupported'; }
    return VOICE.status;
  }
  const voiceOn = () => !!(S.settings && S.settings.voice) && VOICE.status === 'available';
  const WORD_N = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  // "forty two", "4 2"? no; "42", "three point zero five", "one thousand two hundred", "a hundred and six"
  function parseSpokenNumber(raw) {
    let t = String(raw).toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/-/g, ' ').replace(/[^a-z0-9. ]/g, ' ');
    t = t.replace(/\b(the answer is|answer|it's|it is|i think|i got|is|equals|maybe|um|uh|and)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    if (/^\d+(\.\d+)?$/.test(t)) return t;
    const toks = t.split(' ');
    let total = 0, cur = 0, seen = false, frac = '', inFrac = false;
    for (const w of toks) {
      if (w === 'point' || w === '.') { if (inFrac) return null; inFrac = true; seen = true; continue; }
      if (/^\d+(\.\d+)?$/.test(w)) { if (inFrac) frac += w; else cur += Number(w); seen = true; continue; }
      if (w === 'a' && !seen) continue;
      if (w in WORD_N) { if (inFrac) frac += String(WORD_N[w]); else cur += WORD_N[w]; seen = true; continue; }
      if (w === 'hundred' && !inFrac) { cur = (cur || 1) * 100; seen = true; continue; }
      if (w === 'thousand' && !inFrac) { total += (cur || 1) * 1000; cur = 0; seen = true; continue; }
      return null;
    }
    if (!seen) return null;
    const whole = String(total + cur);
    return inFrac ? (frac ? whole + '.' + frac : null) : whole;
  }
  const VOICE_CMD = [['next', /\b(next|ready|done|okay|ok|go on|keep going|continue|i wrote it)\b/], ['back', /\b(back|previous|go back)\b/], ['repeat', /\b(repeat|again|say it again|what did you say|pardon)\b/], ['help', /\b(help|hint|stuck|i don't know)\b/], ['check', /\b(check|check it)\b/], ['clear', /\b(clear|erase|start over|delete)\b/]];
  function parseVoice(alts, item) {
    for (const a of alts) {
      const t = String(a).toLowerCase();
      if (item && item.format === 'choice') {
        if (item.textChoices) { const hit = item.choices.find((c) => t.includes(String(c).toLowerCase())); if (hit) return { kind: 'choice', value: hit }; }
        if (item.choices.includes('<')) {
          if (/\b(greater|bigger|more than|larger)\b/.test(t)) return { kind: 'choice', value: '>' };
          if (/\b(less|smaller|fewer)\b/.test(t)) return { kind: 'choice', value: '<' };
          if (/\b(equal|same)\b/.test(t)) return { kind: 'choice', value: '=' };
        }
      }
      const n = parseSpokenNumber(t);
      if (n !== null) {
        if (item && item.format === 'choice' && !item.textChoices) { const hit = item.choices.find((c) => E.check({ answer: String(c), predicted: {} }, n).correct); if (hit) return { kind: 'choice', value: hit }; }
        return { kind: 'number', value: n };
      }
    }
    for (const a of alts) { const t = String(a).toLowerCase(); for (const [cmd, re] of VOICE_CMD) if (re.test(t)) return { kind: 'command', value: cmd }; }
    return { kind: 'unknown', value: alts[0] || '' };
  }
  function listen() {
    if (!voiceOn() || VOICE.listening) return;
    try {
      stopSpeaking();
      const rec = new (SRClass())();
      rec.lang = I.SPEECH_LANG[lang()]; rec.processLocally = true; rec.interimResults = false; rec.maxAlternatives = 5; rec.continuous = false;
      rec.onresult = (ev) => { if (PAUSE.on) return; const res = ev.results[0], alts = []; for (let i = 0; i < res.length; i++) alts.push(res[i].transcript); VOICE.listening = false; handleVoice(alts); };
      rec.onerror = () => { VOICE.listening = false; VOICE.heard = ''; render(); };
      rec.onend = () => { if (VOICE.listening) { VOICE.listening = false; render(); } };
      VOICE.listening = true; VOICE.heard = ''; VOICE.rec = rec;
      rec.start();
      render();
    } catch (e) { VOICE.listening = false; render(); }
  }
  const micBtn = (label) => voiceOn() ? `<button class="kbtn mic ${VOICE.listening ? 'on' : ''}" data-act="listen" aria-label="${esc(label)}" aria-pressed="${VOICE.listening}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>${VOICE.listening ? 'Listening…' : 'Talk'}</button>` : '';
  const heardLine = () => VOICE.heard ? `<p class="heard">I heard: <b data-notr>${esc(VOICE.heard)}</b></p>` : '';

