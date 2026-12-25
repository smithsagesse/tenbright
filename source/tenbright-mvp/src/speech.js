/* Tenbright speech plan: turns anything Pip says into recorded clips.
 * The same code decides which clips to record (build time) and which to play (in the app),
 * so a sentence always maps to clips that exist, or falls back to the device voice.
 * Works in the browser (window.TBSpeech) and in Node (module.exports).
 */
(function (root) {
  'use strict';
  const FRAC_SAY = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 100: ['hundredth', 'hundredths'] };
  // any denominator gets a real word: 30 -> thirtieth(s), 24 -> twenty-fourth(s)
  const ORD = { one: 'first', two: 'second', three: 'third', four: 'fourth', five: 'fifth', six: 'sixth', seven: 'seventh', eight: 'eighth', nine: 'ninth', ten: 'tenth', eleven: 'eleventh', twelve: 'twelfth', thirteen: 'thirteenth', fourteen: 'fourteenth', fifteen: 'fifteenth', sixteen: 'sixteenth', seventeen: 'seventeenth', eighteen: 'eighteenth', nineteen: 'nineteenth', twenty: 'twentieth', thirty: 'thirtieth', forty: 'fortieth', fifty: 'fiftieth', sixty: 'sixtieth', seventy: 'seventieth', eighty: 'eightieth', ninety: 'ninetieth', hundred: 'hundredth' };
  function ordinalWord(n) {
    const w = intChunks(Number(n)).join(' ').replace(/ /g, '-');
    return w.replace(/([a-z]+)$/, (x) => ORD[x] || x + 'th');
  }
  const fracSay = (a, b) => {
    if (b === '?') return a + ' over what';
    const nm = FRAC_SAY[b] || (() => { const o = ordinalWord(b); return [o, o + 's']; })();
    if (a === '?') return 'how many ' + nm[1];
    return a + ' ' + (a === '1' ? nm[0] : nm[1]);
  };
  /* ---------- The Tenbright narration engine (Dec 2, 2026) ----------
   * One place turns written math into spoken math, for Pip, Zuri, the recordings and the device voice alike.
   * Rules keep the meaning exactly (a symbol is never dropped) and keep numbers as digits, so the recorded number
   * clips are reused. The standard and its reasons: source/tenbright-mvp/docs/narration-standard.md.
   * Checked by test/speech.test.js (every rule) and test/qa_narration_test.py (every sentence the app can say). */
  const plain = (n) => intChunks(n).join(' ').replace(/^one (hundred|thousand|million)$/, '$1');
  // "10s" -> "tens", "6s" -> "sixes", "20s" -> "twenties", "100s" -> "hundreds"
  const pluralWord = (n) => plain(n).replace(/([a-z]+)$/, (w) => (/x$/.test(w) ? w + 'es' : /y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's'));
  const amt = (n, one, many) => n + ' ' + (Number(String(n).replace(/,/g, '')) === 1 ? one : many);
  function money(m0, d, c) {
    const dollars = Number(String(d).replace(/,/g, '')), cents = c ? Number(c) : 0;
    if (!dollars && cents) return amt(cents, 'cent', 'cents');
    return amt(d, 'dollar', 'dollars') + (cents ? ' and ' + amt(cents, 'cent', 'cents') : '');
  }
  // a group in parentheses is named the way the standards read it (5.OA.A.2): "the sum of 2 and 9"
  const GROUP = { '+': (a, b) => 'the sum of ' + a + ' and ' + b, '×': (a, b) => 'the product of ' + a + ' and ' + b,
    '−': (a, b) => 'the result of ' + a + ' minus ' + b, '-': (a, b) => 'the result of ' + a + ' minus ' + b, '÷': (a, b) => 'the result of ' + a + ' divided by ' + b };
  const UNITS = { cm: ['centimeter', 'centimeters'], mm: ['millimeter', 'millimeters'], km: ['kilometer', 'kilometers'], kg: ['kilogram', 'kilograms'],
    mL: ['milliliter', 'milliliters'], ml: ['milliliter', 'milliliters'], ft: ['foot', 'feet'], yd: ['yard', 'yards'], lb: ['pound', 'pounds'], oz: ['ounce', 'ounces'] };
  const POW = { '²': 'squared', '³': 'cubed' };
  // symbols become the words a narrator would say
  function speakable(text) {
    return String(text)
      // money and cents: "$4.50" -> "4 dollars and 50 cents", "$0.75" -> "75 cents", "25¢" -> "25 cents"
      .replace(/\$\?/g, 'how many dollars').replace(/\?\s?¢/g, 'how many cents')
      .replace(/\$(\d[\d,]*)(?:\.(\d\d))?(?!\d)/g, money)
      .replace(/(\d[\d,]*)\s?¢/g, (m0, n) => amt(n, 'cent', 'cents'))
      // clock times: "4:00" -> "4 o'clock", "4:05" -> "4 oh 5", "1:40" -> "1 40"
      .replace(/\b(\d{1,2}):(\d\d)\b/g, (m0, h, mm) => (mm === '00' ? h + " o'clock" : mm[0] === '0' ? h + ' oh ' + mm[1] : h + ' ' + mm))
      // mixed numbers: "2 3/4" -> "2 and 3 fourths"
      .replace(/\b(\d+) (\d+|\?)\/(\d+)\b/g, '$1 and $2/$3')
      // ordinals: "20ths" -> "twentieths", "3rd" -> "third"
      .replace(/\b(\d+)(?:st|nd|rd|th)(s?)\b/g, (m0, n, s) => ordinalWord(n) + s)
      // counting by a number: "10s" -> "tens"; "0.2s" -> "groups of 0.2"
      .replace(/\b(\d+\.\d+)s\b/g, 'groups of $1')
      .replace(/\b(\d+)s\b/g, (m0, n) => pluralWord(Number(n)))
      // a group in parentheses, then the rest of the expression
      .replace(/\((\d[\d,.]*|\?) ([+×÷−-]) (\d[\d,.]*|\?)\)( (?=[+×÷−-]))?/g, (m0, a, op, b, after) => GROUP[op](a, b) + (after ? ', then ' : ''))
      // powers and roots (beyond Grade 5 except powers of 10, kept for safety)
      .replace(/(\d+)\s?\^\s?(\d+)/g, (m0, a, b) => a + ' to the ' + ordinalWord(b) + ' power')
      .replace(/(\d+)([²³])/g, (m0, a, p) => a + ' ' + POW[p])
      .replace(/√\s?(\d+)/g, 'the square root of $1')
      // degrees, percent, units written short
      .replace(/(\d+)\s?°/g, (m0, n) => amt(n, 'degree', 'degrees'))
      .replace(/(\d+(?:\.\d+)?)\s?%/g, '$1 percent')
      .replace(/(\d+(?:\.\d+)?) (cm|mm|km|kg|mL|ml|ft|yd|lb|oz)\b/g, (m0, n, u) => n + ' ' + (n === '1' ? UNITS[u][0] : UNITS[u][1]))
      // negative numbers: "-3" (not a subtraction, which has spaces around it)
      .replace(/(^|[\s(])[−-](\d)/g, '$1negative $2')
      // comparisons written as symbols
      .replace(/\s≤\s/g, ' is less than or equal to ').replace(/\s≥\s/g, ' is greater than or equal to ')
      .replace(/\s≠\s/g, ' is not equal to ').replace(/\s≈\s/g, ' is about ')
      .replace(/(\d+|\?)\/(\d+|\?)/g, (m0, a, b) => fracSay(a, b))
      .replace(/(\d) R (\d|\?)/g, '$1 remainder $2')
      .replace(/⬚/g, ' blank ')
      .replace(/\s<\s/g, ' is less than ')
      .replace(/\s>\s/g, ' is greater than ')
      .replace(/(\d)\s*\+\s*(\d)/g, '$1 plus $2')
      .replace(/(\d)\s*[−-]\s*(\d)/g, '$1 minus $2')
      .replace(/(\d)\s*×\s*(\d)/g, '$1 times $2')
      .replace(/(\d)\s*÷\s*(\d)/g, '$1 divided by $2')
      .replace(/=\s*\?\.?/g, ' equals what?')
      // a missing number that is not after "=": "so ? = 4" -> "so the missing number equals 4"; "9 plus ?" -> "9 plus what"
      .replace(/(^|[\s,:(])\?\s*=/g, '$1the missing number =')
      .replace(/(\d), \?\s*$/g, '$1, what comes next?')
      .replace(/(^|[\s,:(])\?(?=[\s,.)]|$)/g, '$1what')
      // a comparison sign on its own (an answer choice): "The answer is <." -> "the less-than sign"
      .replace(/(^|\s)<(?=[\s.,!?]|$)/g, '$1the less-than sign').replace(/(^|\s)>(?=[\s.,!?]|$)/g, '$1the greater-than sign')
      .replace(/=/g, ' equals ')
      .replace(/\s*\?\s*$/g, '?')
      .replace(/[−]/g, ' minus ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/\+/g, ' plus ')
      .replace(/[’]/g, "'")
      .replace(/\s{2,}/g, ' ').trim();
  }
  // sentence ends are . ! ? followed by a space or the end (a decimal point is not a sentence end)
  // sentence ends keep their mark (no regex lookbehind: Safari before 16.4 cannot parse it)
  const sentences = (text) => { const t = speakable(text), out = []; let last = 0, m; const re = /[.!?]\s+/g; while ((m = re.exec(t))) { out.push(t.slice(last, m.index + 1)); last = m.index + m[0].length; } out.push(t.slice(last)); return out.map((s) => s.trim()).filter(Boolean); };

  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const under100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));
  function chunks3(n) {
    const out = [], h = Math.floor(n / 100), r = n % 100;
    if (h) out.push(ONES[h] + ' hundred');
    if (r) out.push(under100(r));
    return out;
  }
  function intChunks(n) {
    if (n === 0) return ['zero'];
    if (n >= 1e9 || !Number.isInteger(n)) return null;
    const out = [], mi = Math.floor(n / 1e6), th = Math.floor(n / 1000) % 1000, r = n % 1000;
    if (mi) { out.push(...chunks3(mi)); out.push('million'); }
    if (th) { out.push(...chunks3(th)); out.push('thousand'); }
    if (r) out.push(...chunks3(r));
    return out;
  }
  // "372,415" -> three hundred | seventy-two | thousand | four hundred | fifteen ; "3.05" -> three | point | zero | five
  function numberChunks(str) {
    const s = String(str).replace(/,/g, '');
    const [w, f] = s.split('.');
    const out = intChunks(Number(w || 0));
    if (!out) return null;
    if (f !== undefined && f !== '') { out.push('point'); for (const d of f) out.push(ONES[Number(d)]); }
    return out;
  }
  const NUM_WORDS = (() => { const all = new Set(); for (let n = 0; n < 100; n++) all.add(under100(n)); for (let h = 1; h < 10; h++) all.add(ONES[h] + ' hundred'); all.add('thousand'); all.add('point'); return [...all]; })();

  const keyOf = (t) => String(t).toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  // one sentence -> clip keys. Whole-sentence clips ("S:") win when they exist; otherwise phrase pieces ("P:") and number words ("N:")
  // spelled-out numbers like "three hundred four" or "seventy-two" reuse the number clips (single words such as "one" or "ten" stay in their phrase)
  const NW = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand';
  const WORD_RUN = new RegExp('\\b(?:' + NW + ')(?:[ -](?:' + NW + '))*\\b', 'gi');
  const WVAL = {}; ONES.forEach((w, i) => { WVAL[w] = i; }); TENS.forEach((w, i) => { if (w) WVAL[w] = i * 10; });
  function wordsToNumber(run) {
    let total = 0, cur = 0;
    for (const w of run.toLowerCase().split(/[ -]+/)) {
      if (w === 'hundred') cur = (cur || 1) * 100;
      else if (w === 'thousand') { total += (cur || 1) * 1000; cur = 0; }
      else cur += WVAL[w];
    }
    return total + cur;
  }
  function numberTokens(sentence) {
    const toks = [], re = /\d[\d,]*(?:\.\d+)?/g; let m;
    while ((m = re.exec(sentence))) { const raw = m[0].replace(/,$/, ''); toks.push({ i: m.index, len: raw.length, chunks: numberChunks(raw) }); }
    WORD_RUN.lastIndex = 0;
    while ((m = WORD_RUN.exec(sentence))) {
      if (!/hundred|thousand|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety/i.test(m[0])) continue;
      if (/^(hundred|thousand)\b/i.test(m[0])) continue;
      if (/^-?[a-z]/i.test(sentence.slice(m.index + m[0].length, m.index + m[0].length + 2)) && sentence[m.index + m[0].length] === '-') continue;
      if (/[a-z]-$/i.test(sentence.slice(Math.max(0, m.index - 2), m.index))) continue;
      if (toks.some((t) => m.index < t.i + t.len && t.i < m.index + m[0].length)) continue;
      toks.push({ i: m.index, len: m[0].length, chunks: intChunks(wordsToNumber(m[0])) });
    }
    return toks.sort((a, b) => a.i - b.i);
  }
  // a part that follows a comma, colon or semicolon carries `pause`, so "110, 115, 120" keeps its pauses between clips
  function segment(sentence) {
    const parts = [];
    let last = 0, pend = false;
    const phrase = (raw) => {
      if (keyOf(raw)) { parts.push({ key: 'P:' + keyOf(raw), text: raw.replace(/^[\s,;:]+|[\s,;:]+$/g, ''), pause: pend || /^\s*[,;:]/.test(raw) }); pend = /[,;:]\s*$/.test(raw); }
      else if (/[,;:]/.test(raw)) pend = true;
    };
    for (const t of numberTokens(sentence)) {
      phrase(sentence.slice(last, t.i));
      if (!t.chunks) return null;
      t.chunks.forEach((c, i) => parts.push({ key: 'N:' + c, text: c, pause: i === 0 && pend }));
      pend = false;
      last = t.i + t.len;
    }
    phrase(sentence.slice(last));
    return parts;
  }
  const sentenceKey = (s) => 'S:' + keyOf(s);
  // the clip plan for a whole utterance, or null if any clip is missing; PAUSE marks a comma pause between clips
  const PAUSE = ',';
  function plan(text, has) {
    const out = [];
    for (const s of sentences(text)) {
      if (has(sentenceKey(s))) { out.push([sentenceKey(s)]); continue; }
      const seg = segment(s);
      if (!seg || !seg.length || seg.some((p) => !has(p.key))) return null;
      out.push(seg.reduce((a, p) => (p.pause && a.length ? a.concat(PAUSE, p.key) : a.concat(p.key)), []));
    }
    return out.length ? out : null;
  }

  /* Pronunciation lexicon: words the voice model gets wrong, found by comparing its pronunciation of every word Tenbright
   * says with the CMU Pronouncing Dictionary (BSD-2-Clause) and by review. `ipa` is given to Kokoro when recording (exact),
   * `say` is a respelling for the device voice (best effort; only used when a line has no recording). `match` is a
   * regular expression (no lookbehind), so a word can be fixed only where its meaning needs it ("numbers live on"). */
  const LEXICON = [
    { word: 'Zuri', match: '\\bZuri\\b', ipa: 'zˈuːɹi', say: 'Zoori', why: 'Her name is ZOO-ree; the model said "zyoo-ree".' },
    { word: 'Priya', match: '\\bPriya\\b', ipa: 'pɹˈiːjə', say: 'Preeya', why: 'PREE-yuh; the model said "PRIH-yuh".' },
    { word: 'rhombuses', match: '\\brhombuses\\b', ipa: 'ɹˈɑːmbəsᵻz', say: 'rombusses', why: 'ROM-buh-sez; the model said "rom-byoo-sez".' },
    { word: 'nonagon', match: '\\bnonagons?\\b', ipa: 'nˈɑːnəɡɑːn', say: 'nonna gon', plural: 'nˈɑːnəɡɑːnz', why: 'NON-uh-gon (stress on the first syllable).' },
    { word: 'decagon', match: '\\bdecagons?\\b', ipa: 'dˈɛkəɡɑːn', say: 'decka gon', plural: 'dˈɛkəɡɑːnz', why: 'DECK-uh-gon (stress on the first syllable).' },
    { word: 'hexagonal', match: '\\bhexagonal\\b', ipa: 'hɛksˈæɡənəl', say: 'hex aggonal', why: 'hex-AG-uh-nul (stress on the second syllable).' },
    { word: 'pentagonal', match: '\\bpentagonal\\b', ipa: 'pɛntˈæɡənəl', say: 'pen taggonal', why: 'pen-TAG-uh-nul (stress on the second syllable).' },
    { word: 'live (verb)', match: '\\blive(?= (on|in|at|between|near)\\b)', ipa: 'lˈɪv', say: 'liv', why: '"Numbers live on the number line": the verb, not "a live show".' },
    { word: 'Vedic', match: '\\bVedic\\b', ipa: 'vˈeɪdɪk', say: 'Vaydik', why: 'VAY-dik (Merriam-Webster).' },
    { word: 'Vedas', match: '\\bVedas\\b', ipa: 'vˈeɪdəz', say: 'Vaydas', why: 'VAY-duz.' },
    { word: 'Bharati', match: '\\bBharati\\b', ipa: 'bˈɑːɹəti', say: 'Bahruhtee', why: 'BAH-ruh-tee.' },
    { word: 'Tirtha', match: '\\bTirtha\\b', ipa: 'tˈɪɹtə', say: 'Teertuh', why: 'TEER-tuh.' },
    { word: 'shape-tastic', match: '\\bshape-tastic\\b', ipa: 'ʃˈeɪptˈæstɪk', say: 'shape tastick', why: 'shape-TASS-tick (like "fantastic"); the model said "shape-taste-ic".' },
    { word: 'capoeira', match: '\\bcapoeira\\b', ipa: 'kˌæpuːˈeɪɹə', say: 'kapoo-ayra', why: 'kap-oo-AY-ruh (Brazilian Portuguese capoeira).' },
    { word: 'berimbau', match: '\\bberimbau\\b', ipa: 'bˌɛɹɪmbˈaʊ', say: 'berrim-bow', why: 'beh-rim-BOW (stress on the last syllable).' },
  ];
  const LEX_RE = LEXICON.map((e) => [new RegExp(e.match, 'gi'), e]);
  // the device voice gets the respellings (the recordings get the exact sounds in narration/record.py)
  const deviceText = (s) => LEX_RE.reduce((t, [re, e]) => t.replace(re, (m0) => (e.plural && /s$/i.test(m0) ? e.say + 's' : e.say)), String(s));

  // WSOLA time stretch (waveform-similarity overlap-add): longer audio at the same pitch. Clips are a few seconds, so a
  // clip stretches in a few milliseconds and is kept for the rest of the visit (memory only).
  function stretch(x, rate) {
    const N = 1024, Hs = N >> 1, Ha = Hs * rate, tol = 256, out = Math.ceil(x.length / rate) + N;
    const y = new Float32Array(out), wsum = new Float32Array(out), win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
    let prev = 0, k = 0;
    for (let o = 0; o + N < out; o += Hs, k++) {
      let pos = Math.round(k * Ha);
      if (k > 0) { // the frame whose start best continues the last frame's second half: a coarse search, then a fine one
        const nat = prev + Hs, sim = (p, step) => { let c = 0; for (let i = 0; i < Hs; i += step) c += x[nat + i] * x[p + i]; return c; };
        let best = pos, bv = -Infinity;
        for (let d = -tol; d <= tol; d += 6) { const p = pos + d; if (p < 0 || p + N > x.length) continue; const c = sim(p, 6); if (c > bv) { bv = c; best = p; } }
        const mid = best; bv = -Infinity;
        for (let p = mid - 6; p <= mid + 6; p++) { if (p < 0 || p + N > x.length) continue; const c = sim(p, 2); if (c > bv) { bv = c; best = p; } }
        pos = best;
      }
      if (pos + N > x.length) break;
      for (let i = 0; i < N; i++) { y[o + i] += x[pos + i] * win[i]; wsum[o + i] += win[i]; }
      prev = pos;
    }
    let end = out; while (end > 0 && wsum[end - 1] < 1e-3) end--;
    for (let i = 0; i < end; i++) if (wsum[i] > 1e-3) y[i] /= wsum[i];
    return y.subarray(0, end);
  }

  const api = { stretch, PAUSE, speakable, sentences, numberChunks, segment, sentenceKey, keyOf, plan, NUM_WORDS, LEXICON, deviceText, pluralWord, ordinalWord };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TBSpeech = api;
})(typeof window !== 'undefined' ? window : globalThis);
