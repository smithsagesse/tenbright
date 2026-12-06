  // ---------- the races: a track of stops; lanterns light for Pip, Zuri draws a glowing shape stone at each stop ----------
  const LANTERN = '<svg viewBox="0 0 40 60" aria-hidden="true"><rect x="17" y="2" width="6" height="8" rx="2" fill="#6B5A3A"></rect><path class="lt-glass" d="M8 14 H32 L28 50 H12 Z" stroke="#6B5A3A" stroke-width="3" stroke-linejoin="round"></path><rect x="6" y="50" width="28" height="7" rx="3" fill="#6B5A3A"></rect></svg>';
  const FLAG = '<svg viewBox="0 0 40 64" aria-hidden="true"><rect x="4" y="2" width="4" height="60" rx="2" fill="#E9EEF8"></rect><path d="M8 4 H36 V26 H8 Z" fill="#FFFFFF"></path><path d="M8 4h7v7H8zM22 4h7v7h-7zM15 11h7v7h-7zM29 11h7v7h-7zM8 18h7v8H8zM22 18h7v8h-7z" fill="#1E2A3B"></path></svg>';
  function raceTrack(g, pos, moved) {
    const N = session.rounds.length, z = g === 'zrace';
    const stops = Array.from({ length: N }, (_, k) => `<span class="rt-stop ${k < pos ? 'on' : ''} ${z ? 'rt-shape' : 'rt-lantern'}" style="left:${((k + 1) / N) * 100}%">${z ? `<svg viewBox="0 0 100 100" aria-hidden="true">${sparkShape(k % 3)}</svg>` : LANTERN}</span>`).join('');
    const from = ((moved ? pos - 1 : pos) / N) * 100, to = (pos / N) * 100;
    const runner = `<span class="rt-run ${moved ? 'dash' : ''}" style="--from:${from}%;--to:${to}%"><span class="rt-fig">${z ? zuriChar(66, moved ? 'spark' : 'calm') : pipChar(72, moved ? 'cheer' : 'point', { hidden: true })}</span></span>`;
    const label = z ? `Shape stones: ${pos} of ${N}` : `Lanterns lit: ${pos} of ${N}`;
    return `<div class="race-track ${z ? 'rt-z' : 'rt-p'}" role="img" aria-label="${esc(label)}"><div class="rt-ground"></div><div class="rt-lane">${stops}<span class="rt-flag">${FLAG}</span>${runner}</div></div>`;
  }
  function bridgeSvg(rd, fb) {
    const W = 640, x0 = 70, x1 = 570, span = x1 - x0, built = Math.round(span * rd.have / rd.total), done = fb && (fb.ok || fb.final);
    return `<svg class="game-svg" viewBox="0 0 ${W} 220" role="img" aria-label="${esc('A bridge that must reach ' + rd.total + '. The planks reach ' + rd.have + '.')}">
      <rect x="0" y="130" width="${W}" height="90" fill="#4A8FCF"></rect>
      <rect x="0" y="100" width="${x0}" height="120" fill="#6BA368"></rect><rect x="${x1}" y="100" width="${W - x1}" height="120" fill="#6BA368"></rect>
      <rect x="${x0}" y="92" width="${built}" height="16" fill="#B07A3E" stroke="#7A4A1E" stroke-width="2"></rect>
      <rect x="${x0 + built}" y="92" width="${span - built}" height="16" fill="${done ? '#E8B878' : 'none'}" stroke="#1E2A3B" stroke-width="2" stroke-dasharray="${done ? '0' : '8 6'}"></rect>
      <text x="${x0 + built / 2}" y="80" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">${rd.have}</text>
      <text x="${x0 + built + (span - built) / 2}" y="80" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">${done ? rd.answer : '?'}</text>
      <line x1="${x0}" y1="40" x2="${x1}" y2="40" stroke="var(--ink)" stroke-width="2"></line><line x1="${x0}" y1="32" x2="${x0}" y2="48" stroke="var(--ink)" stroke-width="2"></line><line x1="${x1}" y1="32" x2="${x1}" y2="48" stroke="var(--ink)" stroke-width="2"></line>
      <text x="${W / 2}" y="28" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink)">${rd.total}</text>
    </svg>`;
  }
  function pizzaSvg(rd) {
    const n = rd.slices, R = 140, sel = new Set(session.slices);
    let g = '';
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * 2 * Math.PI - Math.PI / 2, a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const p = `M0 0 L${(R * Math.cos(a0)).toFixed(1)} ${(R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(R * Math.cos(a1)).toFixed(1)} ${(R * Math.sin(a1)).toFixed(1)} Z`;
      const on = sel.has(k);
      g += `<g class="slice" role="button" tabindex="0" data-act="slice" data-k="${k}" aria-pressed="${on}" aria-label="Slice ${k + 1}"><path d="${p}" fill="${on ? '#F4C542' : '#E0623C'}" stroke="#7A2E1E" stroke-width="3"></path></g>`;
    }
    return `<svg class="pizza-svg" viewBox="-160 -160 320 320"><circle r="152" fill="#E8B878" stroke="#B07A3E" stroke-width="6" aria-hidden="true"></circle>${g}</svg>`;
  }
  // Tenbright 2.0 Phase 4: the separate kinds of evidence behind mastery, and the explanation that helps most
  const EV_LABEL = { independent: 'On their own', transfer: 'In a story', stepfill: 'Missing step', reason: 'Explained why' };
  const HELP_LABEL = { steps: 'Steps help most.', picture: 'Pictures help most.', idea: 'The big idea helps most.' };
  function evidHtml(id, st) {
    if (st.status === 'locked' || !(st.attempts || []).length) return '';
    const ev = E.evidence(st), can = E.canOffer(id), best = E.explainBest(st);
    const kinds = ['independent', 'transfer', 'stepfill', 'reason'].filter((k) => k === 'independent' ? ev.independent >= 3 : can[k] && ev[k]);
    return (kinds.length ? `<div class="evid">${kinds.map((k) => `<span>${EV_LABEL[k]}</span>`).join('')}</div>` : '') + (best ? `<div class="hint-text">${HELP_LABEL[best]}</div>` : '');
  }
  const UNDER_LABEL = { understands: 'Understands', partly: 'Partly understands', withHelp: 'Understands with help', cantExplainYet: 'Can do it, and explaining why comes next', notYet: 'Not yet', needsCheck: 'Still checking', notStarted: 'Not started' };
  const STATUS_LABEL = { locked: 'Not yet open', learning: 'Learning', practiced: 'Practicing', mastered: 'Mastered', certified: 'Certified', placed: 'Already strong' };

  // Picks the most natural on-device English voice. Online voices are never used:
  // they would send the text and the device's IP address to a third party.
  let pipVoice = null, zuriVoice = null;
  const MALE_VOICE = /\b(male|man|boy|alex|aaron|arthur|daniel|evan|fred|gordon|nathan|oliver|reed|rishi|rocko|tom|eddy|grandpa|david|mark|guy|andrew|brian|christopher|eric|roger|ryan|steffan|thomas|henri|paul|r[ée]my|antoine|jorge|diego|juan|[aá]lvaro|pablo|ra[uú]l|carlos|enrique|yunxi|yunyan|injoon|minsu|hyunsu|bongjin|gookming|yunjian|kangkang|zhiwei|hamed|maged|shakir|naayf|tarik)\b/i;
  function rankVoice(v) {
    let s = 0;
    if (/premium/i.test(v.name)) s += 40;
    if (/enhanced|neural|natural/i.test(v.name)) s += 30;
    if (/siri/i.test(v.name)) s += 25;
    if (/^en-(US|GB|AU|CA|IE|NZ)/i.test(v.lang)) s += 5;
    if (/compact|espeak|robot|novelty|whisper|zarvox|trinoids|bells|bubbles|cellos|bad news|good news|jester|organ|superstar|wobble|boing|bahh|albert/i.test(v.name)) s -= 100;
    // Pip's recorded voice is a boy's (Kokoro am_eric, since Nov 27, 2026): where the device voice speaks for him (other
    // languages, or a sentence with no recording), prefer a male device voice when one is installed
    if (MALE_VOICE.test(v.name)) s += 35;
    return s;
  }
  // Zuri's recorded voice is a woman's (Kokoro af_heart): her device voice is the best one that is not a male voice
  const rankZuri = (v) => rankVoice(v) - (MALE_VOICE.test(v.name) ? 70 : 0);
  function pickVoice() {
    try {
      const l = lang(), want = { en: /^en/i, es: /^es/i, fr: /^fr/i, ht: /^ht/i, zh: /^(zh|cmn)/i, ar: /^ar/i, ko: /^ko/i }[l] || /^en/i;
      const vs = window.speechSynthesis.getVoices().filter((v) => v.localService && want.test(v.lang) && !(l === 'zh' && /HK|yue/i.test(v.lang)));
      const pref = { es: /^es[-_](US|MX|419)/i, fr: /^fr[-_]FR/i, ht: /^ht/i, zh: /^zh[-_](TW|Hant)/i, ar: /^ar[-_](SA|001)/i, ko: /^ko[-_]KR/i, en: /^en[-_]US/i }[l];
      vs.sort((a, b) => (rankVoice(b) + (pref.test(b.lang) ? 20 : 0)) - (rankVoice(a) + (pref.test(a.lang) ? 20 : 0)));
      pipVoice = vs[0] || null;
      zuriVoice = vs.slice().sort((a, b) => (rankZuri(b) + (pref.test(b.lang) ? 20 : 0)) - (rankZuri(a) + (pref.test(a.lang) ? 20 : 0)))[0] || null;
    } catch (e) { pipVoice = null; zuriVoice = null; }
  }
  try {
    if ('speechSynthesis' in window) {
      pickVoice();
      window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
    }
  } catch (e) { /* audio unavailable */ }
  // Turns symbols into words a narrator would say, e.g. "38 + 27 = ?" -> "38 plus 27 equals what?"
