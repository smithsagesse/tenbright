  // ---------- storage (on this device only) ----------
  // data safety: unreadable saved data is kept aside (never overwritten), a second open tab cannot overwrite newer
  // progress, and a failed save is shown to the grown-ups instead of being lost without a word
  const DATA = { unreadable: false, saveFailed: false, otherTab: false };
  let S = load() || { parent: null, children: [], settings: { sessionMin: 15 }, timeOffset: 0 };
  // ---------- language ----------
  const I = TBi18n;
  const T = (x) => I.t(x);
  const lang = () => I.getLang();
  let LANG_FAIL = null; // a language whose phrases could not be read (offline before they were ever saved)
  // Switch the whole app to language l. Its phrases load on demand (i18n/<l>.js); until they are in, the app stays in the
  // language it had, so no screen or spoken line is ever half in English. Returns true when the switch happened now, else
  // a promise that switches and renders once the phrases arrive (or stays put if they cannot be read).
  function applyLang(l) {
    if (I.LANGS[l] && !I.hasLang(l)) {
      const want = l;
      return I.ensure(l).then(() => { if (((S.settings && S.settings.lang) || 'en') === want) { applyLang(want); render(); } return true; },
        () => { LANG_FAIL = want; render(); return false; });
    }
    LANG_FAIL = null;
    // a line still being read in the old language stops at once (no two languages, no two voices)
    // and a newly chosen language gets its own explanation if this device has no voice for it
    try { if (typeof speakToken === 'number') { stopSpeaking(); soundNote(null); SOUND.noVoice = {}; SOUND.seen = {}; } } catch (e) {}
    I.setLang(l);
    try { refreshVoiceStatus().then(() => { if (view && view.name === 'dashboard') render(); }); } catch (e) {}
    try { document.documentElement.lang = I.HTML_LANG[I.getLang()]; document.documentElement.dir = I.RTL[I.getLang()] ? 'rtl' : 'ltr'; } catch (e) {}
    pipVoice = null; zuriVoice = null;
    try { pickVoice(); } catch (e) {} // the new language's own device voice, or none (never another language's)
    try { if (typeof AUDIO === 'object' && AUDIO.langs[l]) loadLangVoices(l); } catch (e) {} // its recordings, if it has them
    return true;
  }
  S.children.forEach((c) => E.migrateLearner(c));
  // retention: answer events and sessions older than 13 months are removed from this device
  (function prune() {
    const cutoff = Date.now() - 395 * 86400000;
    S.children.forEach((c) => {
      c.sessions = (c.sessions || []).filter((x) => x.end > cutoff);
      Object.values(c.skills).forEach((st) => { st.attempts = st.attempts.filter((a) => !a.at || a.at > cutoff); });
      // the same for answers given in adventures, Build Lab projects, trial methods, games and the Lantern Line
      const keep = (list) => (list || []).filter((x) => !x.at || x.at > cutoff);
      [c.adventures, c.trials, c.projects].forEach((o) => { if (o) Object.keys(o).forEach((k) => { o[k] = keep(o[k]); if (!o[k].length) delete o[k]; }); });
      if (c.games) Object.values(c.games).forEach((g) => { g.plays = keep(g.plays); });
      if (c.line) c.line = keep(c.line);
      if (c.saved) { c.saved = keep(c.saved); if (!c.saved.length) delete c.saved; } // saved worksheets (notice v1.5)
      delete c.startHint; // never used; collected until Dec 2, 2026 (data minimization)
    });
    if (S.children.length) save(); // written back at once, so the old records are gone from storage too
  })();
  // the grown-ups PIN is stored as a salted hash, never as the digits
  function hashPin(pin, salt) {
    let h = 2166136261 >>> 0;
    const str = salt + ':' + pin + ':tenbright';
    for (let r = 0; r < 2000; r++) for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i) + r; h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16);
  }
  if (S.parent && S.parent.pin) { S.parent.salt = Math.random().toString(36).slice(2, 10); S.parent.pinHash = hashPin(S.parent.pin, S.parent.salt); delete S.parent.pin; save(); }
  const pinMatches = (pin) => S.parent && S.parent.pinHash === hashPin(pin, S.parent.salt);
  // Saved answers are stored compactly (TB-QA-022, Dec 4, 2026): each answer record {correct, format, hint, mis, at, kind}
  // is written as the array [correct 1/0, format, hint, mis, at, kind] and read back into the same object, so every part
  // of the app works with the records as before. Same fields, same data, about half the room. Records written by an
  // older version (objects) are read as they are and written compactly at the next save.
  // function declarations (hoisted): load() runs before this part of the script, when the saved data is first read
  function packAttempt(a) {
    const keys = ['correct', 'format', 'hint', 'mis', 'at', 'kind'], v = (x) => (x === undefined ? null : x);
    return a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).every((k) => keys.includes(k))
      ? [a.correct ? 1 : 0, v(a.format), v(a.hint), v(a.mis), v(a.at), v(a.kind)] : a;
  }
  function unpackAttempt(a) { return Array.isArray(a) ? { correct: !!a[0], format: a[1], hint: a[2], mis: a[3], at: a[4], kind: a[5] } : a; }
  function packState(k, v) { return k === 'attempts' && Array.isArray(v) ? v.map(packAttempt) : v; }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return null; }
    if (!raw) return null;
    try {
      const v = JSON.parse(raw);
      if (v && typeof v === 'object' && Array.isArray(v.children) && v.children.every((c) => c && typeof c === 'object' && c.skills && typeof c.skills === 'object')) {
        v.settings = v.settings && typeof v.settings === 'object' ? v.settings : { sessionMin: 15 };
        v.children.forEach((c) => {
          c.sessions = Array.isArray(c.sessions) ? c.sessions : [];
          Object.values(c.skills).forEach((st) => { if (st && Array.isArray(st.attempts)) st.attempts = st.attempts.map(unpackAttempt); });
        });
        return v;
      }
    } catch (e) { /* falls through: kept aside below */ }
    try { localStorage.setItem(KEY + '-unreadable-' + Date.now(), raw); } catch (e) { /* no room: the original stays until a save */ }
    DATA.unreadable = true;
    return null;
  }
  function save() {
    if (DATA.otherTab) return; // another tab saved newer progress: never overwrite it from here
    try { localStorage.setItem(KEY, JSON.stringify(S, packState)); DATA.saveFailed = false; } catch (e) { DATA.saveFailed = true; /* storage blocked or full: shown on the grown-ups page */ }
  }
  // another tab or window changed the saved data: stop saving here and offer a reload, so nothing newer is lost
  try {
    window.addEventListener('storage', (ev) => {
      if (ev.key !== KEY && ev.key !== null) return; // null: everything was erased in the other tab
      DATA.otherTab = true;
      try { render(); } catch (e) { /* shown on the next screen */ }
    });
  } catch (e) { /* no storage events here */ }
  // ask the browser to keep this device's records (no prompt in most browsers; called only on grown-up screens)
  let persistAsked = false;
  function askPersist() {
    if (persistAsked) return; persistAsked = true;
    try { if (navigator.storage && navigator.storage.persist && window.isSecureContext) navigator.storage.persist().catch(() => {}); } catch (e) { /* not available */ }
  }
  const iosSafariTab = () => { try { return /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document && !navigator.standalone && /^https?:$/.test(location.protocol) && !window.matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } };
  const now = () => Date.now() + (S.timeOffset || 0);
  const rng = E.makeRng((Date.now() % 100000) + 7);

  let view = { name: S.parent ? 'who' : 'welcome' };
  let session = null;
  let pinEntry = '';
  let pinTarget = null;
  let confirmDelete = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const child = () => S.children.find((c) => c.id === S.activeChild);
  const litCount = (ch) => E.SKILL_ORDER.filter((id) => ['mastered', 'certified', 'placed'].includes(ch.skills[id].status)).length;
  const regionOf = (id) => E.SKILLS[id].region;
  const GRADE_LABEL = { '1': 'Grade 1', '2': 'Grade 2', '3': 'Grade 3', '4': 'Grade 4', '5': 'Grade 5', other: 'Homeschool or not sure' };
  const focusOf = (ch) => (ch && [1, 2, 3, 4, 5].includes(ch.focus) ? ch.focus : 'all');
  const gradeOptions = (sel, withUnset) => (withUnset ? `<option value="" ${!sel ? 'selected' : ''}>Not set</option>` : '') + E.SCHOOL_GRADES.map((g) => `<option value="${g}" ${String(sel) === g ? 'selected' : ''}>${GRADE_LABEL[g]}</option>`).join('');
  const gradeNote = (g) => g === 'other' ? 'Pip will follow the learning path from wherever the Discovery Adventure shows your child is ready.' : '';
  const REGIONS = [
    { id: 'meadows', name: 'Place Value Peaks', what: 'Place value' },
    { id: 'river', name: 'Addition Adventure', what: 'Adding and subtracting' },
    { id: 'orchard', name: 'Multiplication Mountain', what: 'Multiplying' },
    { id: 'bridge', name: 'Word Problem Bridge', what: 'Word problems' },
    { id: 'village', name: 'Pattern Palace', what: "Pip's puzzles and review" },
    { id: 'falls', name: 'Fraction Forest', what: 'Fractions' },
    { id: 'docks', name: 'Decimal Docks', what: 'Decimals' },
    { id: 'market', name: 'Money Mission', what: 'Coins and money' },
    { id: 'clock', name: 'Time Tower', what: 'Telling time' },
    { id: 'workshop', name: 'Measurement Workshop', what: 'Length, perimeter and area' },
    { id: 'shapes', name: 'Geometry Galaxy', what: 'Shapes, angles and grids' }
  ];
