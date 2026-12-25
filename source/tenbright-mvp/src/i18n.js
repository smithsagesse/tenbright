/* Tenbright translations. English is the source; every other language is looked up by sentence pattern.
 * A pattern replaces numbers {N}, written-out numbers {W}, names {P}, objects {T} and math blanks {Q} with slots,
 * so "Ava has 8 beads" and "Kofi has 12 cards" share one translation. Slots are filled back in each language's style.
 * Works in the browser (window.TBi18n) and in Node (module.exports).
 */
(function (root) {
  'use strict';
  const LANGS = { en: 'English', es: 'Español', fr: 'Français', ht: 'Kreyòl ayisyen', zh: '繁體中文', ar: 'العربية', ko: '한국어' };
  const HTML_LANG = { en: 'en', es: 'es-419', fr: 'fr', ht: 'ht', zh: 'zh-Hant-TW', ar: 'ar', ko: 'ko' };
  const RTL = { ar: true };
  const SPEECH_LANG = { en: 'en-US', es: 'es-US', fr: 'fr-FR', ht: 'ht-HT', zh: 'zh-TW', ar: 'ar-SA', ko: 'ko-KR' };
  const DICT = { es: {}, fr: {}, ht: {}, zh: {}, ar: {}, ko: {} };
  const NAMES = ['Ava', 'Kofi', 'Mei', 'Diego', 'Amara', 'Liam', 'Priya', 'Noah', 'Zara', 'Mateo', 'Hana', 'Elijah', 'Sofia', 'Kai', 'Nia', 'Omar', 'Maya'];
  const NAME_ZH = { Ava: '艾娃', Kofi: '科菲', Mei: '小美', Diego: '迪亞哥', Amara: '阿瑪拉', Liam: '連恩', Priya: '普莉雅', Noah: '諾亞', Zara: '莎拉', Mateo: '馬帝歐', Hana: '花子', Elijah: '以利亞', Sofia: '蘇菲亞', Kai: '凱', Nia: '妮亞', Omar: '歐瑪', Maya: '瑪雅' };
  // Arabic names, with the gender that Arabic verbs agree with (⟨masculine|feminine⟩ forms in the translations)
  const NAME_AR = { Ava: 'آفا', Kofi: 'كوفي', Mei: 'مي', Diego: 'دييغو', Amara: 'أمارا', Liam: 'ليام', Priya: 'بريا', Noah: 'نوح', Zara: 'زارا', Mateo: 'ماتيو', Hana: 'هنا', Elijah: 'إلياس', Sofia: 'صوفيا', Kai: 'كاي', Nia: 'نيا', Omar: 'عمر', Maya: 'مايا' };
  const NAME_KO = { Ava: '에이바', Kofi: '코피', Mei: '메이', Diego: '디에고', Amara: '아마라', Liam: '리암', Priya: '프리야', Noah: '노아', Zara: '자라', Mateo: '마테오', Hana: '하나', Elijah: '일라이자', Sofia: '소피아', Kai: '카이', Nia: '니아', Omar: '오마르', Maya: '마야' };
  // a story name as each language writes it
  const nameL = (lang, v) => (lang === 'zh' ? NAME_ZH[v] : lang === 'ar' ? NAME_AR[v] : lang === 'ko' ? NAME_KO[v] : null) || v;
  const FEMALE = { Ava: 1, Mei: 1, Amara: 1, Priya: 1, Zara: 1, Hana: 1, Sofia: 1, Nia: 1, Maya: 1 };
  const THINGS = ['loaves of bread', 'beads', 'stickers', 'shells', 'marbles', 'stamps', 'leaves', 'cards', 'acorns', 'pizzas', 'pies', 'melons'];
  // word problems: objects chosen so the sentence agrees in each language (all feminine in Spanish and French)
  const THING_L = {
    es: { beads: 'cuentas', stickers: 'calcomanías', shells: 'conchas', marbles: 'canicas', stamps: 'estampillas', leaves: 'hojas', cards: 'tarjetas', acorns: 'bellotas', pizzas: 'pizzas', pies: 'tartas', 'loaves of bread': 'barras de pan', melons: 'sandías' },
    fr: { beads: 'perles', stickers: 'images', shells: 'coquilles', marbles: 'billes', stamps: 'cartes postales', leaves: 'feuilles', cards: 'cartes', acorns: 'noisettes', pizzas: 'pizzas', pies: 'tartes', 'loaves of bread': 'baguettes', melons: 'pastèques' },
    ht: { beads: 'pèl', stickers: 'etikèt', shells: 'kokiy', marbles: 'mab', stamps: 'tenm', leaves: 'fèy', cards: 'kat', acorns: 'zanmann', pizzas: 'pitza', pies: 'tat', 'loaves of bread': 'pen', melons: 'melon dlo' },
    ar: { beads: 'خرزات', stickers: 'ملصقات', shells: 'أصداف', marbles: 'كرات زجاجية', stamps: 'طوابع', leaves: 'أوراق شجر', cards: 'بطاقات', acorns: 'ثمرات بلوط', pizzas: 'قطع بيتزا', pies: 'فطائر', 'loaves of bread': 'أرغفة خبز', melons: 'بطيخات' },
    ko: { beads: '구슬', stickers: '스티커', shells: '조개껍데기', marbles: '유리구슬', stamps: '우표', leaves: '나뭇잎', cards: '카드', acorns: '도토리', pizzas: '피자', pies: '파이', 'loaves of bread': '빵', melons: '수박' },
    zh: { beads: '顆珠子', stickers: '張貼紙', shells: '個貝殼', marbles: '顆彈珠', stamps: '張郵票', leaves: '片葉子', cards: '張卡片', acorns: '顆橡實', pizzas: '個披薩', pies: '個派', 'loaves of bread': '條麵包', melons: '顆西瓜' }
  };
  const NW = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand';
  const EN_ONES = NW.split('|').slice(0, 20), EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const wordsToNumber = (run) => {
    let total = 0, cur = 0;
    for (const w of run.toLowerCase().split(/[ -]+/)) {
      if (w === 'hundred') cur = (cur || 1) * 100;
      else if (w === 'thousand') { total += (cur || 1) * 1000; cur = 0; }
      else { const i = EN_ONES.indexOf(w); cur += i >= 0 ? i : EN_TENS.indexOf(w) * 10; }
    }
    return total + cur;
  };
  // Spanish, French and Chinese number words (for numbers written out, like "three hundred four")
  const ES1 = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const ES10 = ['', '', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const ES100 = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function esWords(n) {
    if (n < 30) return ES1[n];
    if (n < 100) return ES10[Math.floor(n / 10)] + (n % 10 ? ' y ' + ES1[n % 10] : '');
    if (n === 100) return 'cien';
    if (n < 1000) return ES100[Math.floor(n / 100)] + (n % 100 ? ' ' + esWords(n % 100) : '');
    const th = Math.floor(n / 1000), r = n % 1000;
    return (th === 1 ? 'mil' : esWords(th).replace(/uno$/, 'ún') + ' mil') + (r ? ' ' + esWords(r) : '');
  }
  const FR1 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const FR10 = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
  function frWords(n, final = true) {
    if (n < 20) return FR1[n];
    if (n < 70) { const t = Math.floor(n / 10), o = n % 10; return FR10[t] + (o === 1 ? ' et un' : o ? '-' + FR1[o] : ''); }
    if (n < 80) return 'soixante' + (n === 71 ? ' et onze' : '-' + FR1[n - 60]);
    if (n < 100) return 'quatre-vingt' + (n === 80 ? (final ? 's' : '') : '-' + FR1[n - 80]);
    if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return (h === 1 ? 'cent' : FR1[h] + ' cent' + (r === 0 && final ? 's' : '')) + (r ? ' ' + frWords(r, final) : ''); }
    const th = Math.floor(n / 1000), r = n % 1000;
    return (th === 1 ? 'mille' : frWords(th, false) + ' mille') + (r ? ' ' + frWords(r, final) : '');
  }
  // Haitian Creole number words, standard spelling (venteyen, vennde, ventwa…; swasanndis; katreven)
  const HT1 = ['zewo', 'en', 'de', 'twa', 'kat', 'senk', 'sis', 'sèt', 'uit', 'nèf', 'dis', 'onz', 'douz', 'trèz', 'katòz', 'kenz', 'sèz', 'disèt', 'dizwit', 'diznèf'];
  const HT10 = { 2: ['vent', 'venn', 'ven'], 3: ['trant', 'trann', 'trant'], 4: ['karant', 'karann', 'karant'], 5: ['senkant', 'senkann', 'senkant'], 6: ['swasant', 'swasann', 'swasant'] };
  function htWords(n) {
    if (n < 20) return HT1[n];
    if (n < 70) { const t = Math.floor(n / 10), o = n % 10, [tf, nf, bare] = HT10[t]; if (!o) return bare; if (o === 1) return tf + 'eyen'; if (o === 3) return tf.replace(/t$/, '') + 'twa'; return ([3, 7, 8, 9].includes(o) ? tf : nf) + HT1[o]; }
    if (n < 80) return 'swasann' + HT1[n - 60];
    if (n < 100) return 'katreven' + (n > 80 ? ' ' + HT1[n - 80] : '');
    if (n < 1000) { const h = Math.floor(n / 100), r = n % 100; return (h === 1 ? 'san' : HT1[h] + ' san') + (r ? ' ' + htWords(r) : ''); }
    const th = Math.floor(n / 1000), r = n % 1000;
    return (th === 1 ? 'mil' : htWords(th) + ' mil') + (r ? ' ' + htWords(r) : '');
  }
  const ZH = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  function zhWords(n) {
    if (n === 0) return '零';
    const unit = ['', '十', '百', '千'];
    const four = (x) => { let s = '', zero = false; const ds = String(x).padStart(4, '0').split('').map(Number); ds.forEach((d, i) => { const u = unit[3 - i]; if (d === 0) { zero = s.length > 0; } else { if (zero) s += '零'; s += ZH[d] + u; zero = false; } }); return s; };
    let s = '';
    if (n >= 10000) s += four(Math.floor(n / 10000)) + '萬' + (n % 10000 && n % 10000 < 1000 ? '零' : '');
    s += n % 10000 ? four(n % 10000) : '';
    return s.replace(/^一十/, '十').replace(/(^|[萬零])二(?=[千百])/g, '$1兩');
  }
  // Korean number words (Sino-Korean, as numbers are read in math): 이십삼, 백오, 천이백, 만
  const KO_D = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  function koWords(n) {
    if (n === 0) return '영';
    const four = (x) => { let s = ''; [[1000, '천'], [100, '백'], [10, '십']].forEach(([v, u]) => { const d = Math.floor(x / v) % 10; if (d) s += (d === 1 ? '' : KO_D[d]) + u; }); return s + (x % 10 ? KO_D[x % 10] : ''); };
    const man = Math.floor(n / 10000), r = n % 10000;
    return (man ? (man === 1 ? '' : four(man)) + '만' : '') + (r ? four(r) : '');
  }
  // Korean particles that change with the sound before them (받침): 은/는, 이/가, 을/를, 과/와, 으로/로, 이에요/예요.
  // Translations are written in the after-a-consonant form (or as 은(는)); this picks the right one after a filled-in
  // number or word and anywhere a digit comes right before a particle.
  const KO_DIGIT_FINAL = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0]; // 영 일 이 삼 사 오 육 칠 팔 구 (0 = no final consonant, 8 = ㄹ)
  function koFinal(w) {
    const t = String(w).replace(/[\s"'”’)\]]+$/, '');
    const c = t.charCodeAt(t.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28;
    const m = t.match(/(\d[\d,]*)(?:\.(\d+))?$/);
    if (m) {
      if (m[2]) return KO_DIGIT_FINAL[+m[2].slice(-1)];
      const d = m[1].replace(/,/g, ''); if (/^0+$/.test(d)) return 21;
      const z = d.length - d.replace(/0+$/, '').length;
      return z === 0 ? KO_DIGIT_FINAL[+d.slice(-1)] : [17, 1, 4, 4, 17, 1, 4, 1][z - 1]; // 십 백 천 만 십만 백만 천만 억
    }
    if (/%$/.test(t)) return 0; // 퍼센트
    if (/[a-z]$/i.test(t)) return /[aeiouy]$/i.test(t) ? 0 : 4;
    return -1;
  }
  function koPick(prev, p) {
    const f = koFinal(prev); if (f < 0) return null;
    const cons = f > 0;
    switch (p) {
      case '은(는)': case '은': case '는': return cons ? '은' : '는';
      case '이(가)': case '가': return cons ? '이' : '가';
      case '을(를)': case '을': case '를': return cons ? '을' : '를';
      case '과(와)': case '과': case '와': return cons ? '과' : '와';
      case '(으)로': case '으로': case '로': return cons && f !== 8 ? '으로' : '로';
      case '이에요': case '예요': return cons ? '이에요' : '예요';
      case '(이)': case '이~': return cons ? '이' : '';
      default: return null;
    }
  }
  const KO_SLOT = '\u0001([^\u0002]*)\u0002';
  const KO_P1 = new RegExp(KO_SLOT + '(이에요|예요|으로|은|는|을|를|과|와|로)(?!\\()', 'g');
  const KO_P2 = new RegExp(KO_SLOT + '(이|가)(?=[\\s.,!?:;)]|$)', 'g');            // subject: 3이 / 2가
  const KO_P3 = new RegExp(KO_SLOT + '이(?=었|면|고|나|라|야|며|지|니|든|랑)', 'g');  // copula: 3이면 / 2면
  function koJosa(s) {
    s = String(s).replace(KO_P1, (m0, v, p) => v + (koPick(v, p) || p))
      .replace(KO_P2, (m0, v, p) => { const f = koFinal(v); return v + (f < 0 ? p : f > 0 ? '이' : '가'); })
      .replace(KO_P3, (m0, v) => v + (koFinal(v) === 0 ? '' : '이'))
      .replace(/[\u0001\u0002]/g, '')
      .replace(/([^\s(]+?)(은\(는\)|이\(가\)|을\(를\)|과\(와\)|\(으\)로)/g, (m0, w, p) => w + (koPick(w, p) || p.replace(/\(.*\)/, '')))
      // a digit right before a particle in plain text ("3은", "7이에요", "4을")
      .replace(/(\d[\d,.]*)(이에요|예요|은|는|을|를|과|와|으로|로)(?![가-힣])/g, (m0, d, p) => d + (koPick(d, p) || p));
    return s;
  }
  // Modern Standard Arabic number words (cardinal, masculine counting form, as read aloud)
  const AR1 = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const AR10 = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const AR100 = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];
  function arWords(n) {
    if (n < 20) return AR1[n];
    if (n < 100) { const o = n % 10, t = AR10[Math.floor(n / 10)]; return o ? AR1[o] + ' و' + t : t; }
    if (n < 1000) { const r = n % 100; return AR100[Math.floor(n / 100)] + (r ? ' و' + arWords(r) : ''); }
    const th = Math.floor(n / 1000), r = n % 1000;
    const thw = th === 1 ? 'ألف' : th === 2 ? 'ألفان' : th <= 10 ? AR1[th] + ' آلاف' : arWords(th) + ' ألفًا';
    return thw + (r ? ' و' + arWords(r) : '');
  }
  const numberWords = (lang, n) => (lang === 'es' ? esWords(n) : lang === 'fr' ? frWords(n) : lang === 'ht' ? htWords(n) : lang === 'zh' ? zhWords(n) : lang === 'ar' ? arWords(n) : lang === 'ko' ? koWords(n) : null);

  // ---------- recorded narration in every language (owner's narration parity directive, Dec 5, 2026) ----------
  // The same design as Pip's English recordings (src/speech.js): a spoken sentence plays as one whole clip ("S:") when it
  // is a fixed line, else as its phrases ("P:") with the numbers between them ("N:", in words). The recorder
  // (narration/record_lang.py) and the app both use these functions, so a clip is always found under the same key.
  const POINT_W = { es: 'punto', fr: 'virgule', ht: 'pwen', zh: '點', ar: 'فاصلة' };
  const THOUSAND_W = {
    es: (th) => (th === 1 ? 'mil' : esWords(th).replace(/uno$/, 'ún') + ' mil'), fr: (th) => (th === 1 ? 'mille' : frWords(th) + ' mille'),
    ht: (th) => (th === 1 ? 'mil' : htWords(th) + ' mil'), zh: (th) => (th < 10 ? zhWords(th * 1000) : null),
    ar: (th) => (th === 1 ? 'ألف' : th === 2 ? 'ألفان' : th <= 10 ? AR1[th] + ' آلاف' : null)
  };
  const MILLION_W = {
    es: (mi) => (mi === 1 ? 'un millón' : esWords(mi).replace(/uno$/, 'ún') + ' millones'), fr: (mi) => (mi === 1 ? 'un million' : frWords(mi) + ' millions'),
    ht: (mi) => (mi === 1 ? 'yon milyon' : htWords(mi) + ' milyon'), ar: (mi) => (mi === 1 ? 'مليون' : mi === 2 ? 'مليونان' : null)
  };
  // a number as it is written in a spoken sentence ("1,234", "1 234", "3.5", "3,5" in French) -> its words, in pieces that
  // repeat across many numbers: up to 999 whole, then the thousands, then the decimal point and each digit
  function numberChunksL(lang, raw) {
    if (!POINT_W[lang]) return null;
    let s = String(raw).replace(/[  ]/g, ' ');
    s = lang === 'fr' ? s.replace(/(\d) (?=\d{3}\b)/g, '$1').replace(',', '.') : s.replace(/(\d),(?=\d{3}\b)/g, '$1');
    const m = s.match(/^(\d+)(?:\.(\d+))?$/);
    if (!m || m[1].length > 9) return null;
    const n = +m[1], out = [];
    if (lang === 'zh') {
      // Chinese counts in 萬 (ten thousands): 三萬四千五百六十七; a 零 marks a skipped place
      const wan = Math.floor(n / 10000), rest = n % 10000, th = Math.floor(rest / 1000), r = rest % 1000;
      if (wan) { if (wan > 9999) return null; out.push(zhWords(wan) + '萬'); }
      if (wan && rest && rest < 1000) out.push('零');
      if (th) out.push(zhWords(th * 1000));
      if (th && r && r < 100) out.push('零');
      if (r || !n) out.push(zhWords(r));
    } else {
      const mi = Math.floor(n / 1e6), th = Math.floor(n / 1000) % 1000, r = n % 1000;
      if (mi) { const w = MILLION_W[lang] && MILLION_W[lang](mi); if (!w) return null; out.push(w); }
      if (th) { const w = THOUSAND_W[lang](th); if (!w) return null; out.push(w); }
      if (r || !n) out.push(numberWords(lang, r));
    }
    if (m[2] !== undefined) { out.push(POINT_W[lang]); for (const d of m[2]) out.push(numberWords(lang, +d)); }
    return out;
  }
  const keyOfL = (t) => String(t).normalize('NFC').toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const NUM_IN_SPEECH = { fr: /\d{1,3}(?:[   ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g, other: /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g };
  // numbers already written in words ("twa san swasantuit", place-value lessons): a run of two or more number words that
  // reads back as one number and spells exactly that number is said with the number clips, as English does
  const WORD_RUNS = {};
  function wordRunRe(lang) {
    if (WORD_RUNS[lang] !== undefined) return WORD_RUNS[lang];
    if (lang === 'zh') return (WORD_RUNS[lang] = /[零一二三四五六七八九十百千萬兩]{2,}/g);
    if (lang === 'ko') return (WORD_RUNS[lang] = null);  // Korean writes numbers as digits; its number syllables are also ordinary words
    const vocab = new Set();
    for (let n = 0; n < 1000; n++) String(numberWords(lang, n) || '').split(/[\s-]+/).forEach((w) => w && vocab.add(w.toLowerCase()));
    [THOUSAND_W, MILLION_W].forEach((T) => { if (T[lang]) for (const k of [1, 2]) String(T[lang](k) || '').split(/\s+/).forEach((w) => w && vocab.add(w.toLowerCase())); });
    if (!vocab.size) return (WORD_RUNS[lang] = null);
    const alt = [...vocab].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return (WORD_RUNS[lang] = new RegExp('(?:' + alt + ')(?:[ -](?:' + alt + '))+(?![\\p{L}])', 'giu'));
  }
  function wordNumbers(lang, sentence) {
    const re = wordRunRe(lang), out = []; if (!re) return out;
    re.lastIndex = 0; let m;
    while ((m = re.exec(sentence))) {
      const run = m[0], i = m.index;
      if (i > 0 && /[\p{L}]/u.test(sentence[i - 1])) continue;
      const v = wordsNumber(lang, run), ch = v && /^\d+$/.test(v) ? numberChunksL(lang, v) : null;
      if (ch && keyOfL(ch.join(' ')) === keyOfL(run)) out.push({ i, len: run.length, chunks: ch });
    }
    return out;
  }
  // one spoken sentence -> [{key, text, pause}]: phrases between numbers and the number pieces; null if a number cannot be said
  // story names are said as a clip of their own, like numbers, so a recorded phrase never depends on which name the story
  // picked (Dec 6, 2026: a phrase recorded with some names but not others sent the whole line to the device voice)
  const NAME_RES = {};
  const nameRe = (lang) => NAME_RES[lang] || (NAME_RES[lang] = new RegExp('(?:' + NAMES.map((n) => nameL(lang, n)).sort((a, b) => b.length - a.length).join('|') + ')', 'g'));
  // Chinese: the data-and-graph things are clips of their own too, as names are. A data question names two of them with no
  // number between ("比較珠子和葉子"), so without this every pair in every sentence was a recording of its own (Dec 6, 2026)
  // and the ribbon colours of "Order by length" (MS09), whose sentences compare two colours the same way
  const ZH_THINGS = ['貝殼', '葉子', '橡實', '珠子', '彈珠', '郵票', '貼紙', '卡片', '紅色', '藍色', '綠色'];
  // Spanish, French and Kreyòl (Dec 6, 2026, found by the parity test's fresh sample: "Mets les billes et les coquilles
  // ensemble"): the same eight things, as whole words
  const DATA_EN = ['shells', 'leaves', 'acorns', 'beads', 'marbles', 'stamps', 'stickers', 'cards'];
  const thingClips = (lang) => (lang === 'zh' ? ZH_THINGS : THING_L[lang] ? DATA_EN.map((x) => THING_L[lang][x]).filter(Boolean) : []);
  const THING_RES = {};
  const thingRe = (lang) => THING_RES[lang] || (THING_RES[lang] = thingClips(lang).length ? new RegExp('(?:' + thingClips(lang).slice().sort((a, b) => b.length - a.length).join('|') + ')', 'g') : null);
  const CLIP_LANGS = ['es', 'fr', 'ht', 'zh'];
  function segmentL(lang, sentence) {
    const toks = [], re = new RegExp((NUM_IN_SPEECH[lang] || NUM_IN_SPEECH.other).source, 'g'); let mm;
    const free = (i, len) => !toks.some((t) => i < t.i + t.len && t.i < i + len);
    while ((mm = re.exec(sentence))) { const ch = numberChunksL(lang, mm[0]); if (!ch) return null; toks.push({ i: mm.index, len: mm[0].length, chunks: ch, p: 'N:' }); }
    const words = wordNumbers(lang, sentence);
    words.forEach((w) => { if (free(w.i, w.len)) toks.push(Object.assign(w, { p: 'N:' })); });
    const NRE = nameRe(lang); NRE.lastIndex = 0;
    while ((mm = NRE.exec(sentence))) {
      // a Latin name must stand as a word of its own ("Kai" is not the end of another word)
      if (/^[A-Za-z]/.test(mm[0]) && ((mm.index > 0 && /[\p{L}]/u.test(sentence[mm.index - 1])) || /[\p{L}]/u.test(sentence[mm.index + mm[0].length] || ''))) continue;
      if (free(mm.index, mm[0].length)) toks.push({ i: mm.index, len: mm[0].length, chunks: [mm[0]], p: 'P:' });
    }
    const TRE = CLIP_LANGS.includes(lang) ? thingRe(lang) : null;
    if (TRE) { TRE.lastIndex = 0; while ((mm = TRE.exec(sentence))) {
      // a Latin thing must stand as a word of its own ("mab" is not inside another word)
      if (lang !== 'zh' && ((mm.index > 0 && /[\p{L}]/u.test(sentence[mm.index - 1])) || /[\p{L}]/u.test(sentence[mm.index + mm[0].length] || ''))) continue;
      if (free(mm.index, mm[0].length)) toks.push({ i: mm.index, len: mm[0].length, chunks: [mm[0]], p: 'P:' }); } }
    toks.sort((x, y) => x.i - y.i);
    // phrase text as recorded before (quotes trimmed only where spelled-out numbers were found), so no clip changes its text
    const TRIM = words.length ? /^[\s,;:،，、"“”]+|[\s,;:،，、"“”]+$/g : /^[\s,;:،，、]+|[\s,;:،，、]+$/g;
    const parts = []; let last = 0, pend = false;
    const phrase = (raw) => {
      const k = keyOfL(raw);
      if (k) { parts.push({ key: 'P:' + k, text: raw.replace(TRIM, ''), pause: pend || /^\s*[,;:،，、]/.test(raw) }); pend = /[,;:،，、]\s*$/.test(raw); }
      else if (/[,;:،，、]/.test(raw)) pend = true;
    };
    for (const t of toks) {
      // in French "3, 4 et 5" is a list, not 3,4: a comma followed by a space ends the number
      phrase(sentence.slice(last, t.i));
      t.chunks.forEach((c, i) => parts.push({ key: t.p + keyOfL(c), text: c, pause: i === 0 && pend }));
      pend = false; last = t.i + t.len;
    }
    phrase(sentence.slice(last));
    return parts;
  }
  const sentencesL = (lang, text) => splitSentences(String(text)).map((x) => x.trim()).filter((x) => keyOfL(x));
  const sentenceKeyL = (s) => 'S:' + keyOfL(s);
  // the clip plan for a spoken utterance in `lang`, or null if any clip is missing (then the device voice of the same
  // language reads it, never another language's voice)
  // Chinese writes no space after 。！？, so splitSentences keeps "比較珠子和葉子。葉子少多少？" whole; when that whole has
  // no clip, its parts (each recorded on its own) are tried as sentences of their own (Dec 6, 2026)
  const CJK_END = /([。！？])(?=\S)/g;
  function planS(lang, s, has, PAUSE, deep) {
    if (has(sentenceKeyL(s))) return [[sentenceKeyL(s)]];
    const seg = segmentL(lang, s);
    if (seg && seg.length && seg.every((p) => has(p.key))) return [seg.reduce((a, p) => (p.pause && a.length ? a.concat(PAUSE || ',', p.key) : a.concat(p.key)), [])];
    if (deep) return null;
    const parts = splitAfter(s, CJK_END).map((x) => x.trim()).filter((x) => keyOfL(x));
    if (parts.length < 2) return null;
    const out = [];
    for (const x of parts) { const r = planS(lang, x, has, PAUSE, true); if (!r) return null; out.push(...r); }
    return out;
  }
  function planL(lang, text, has, PAUSE) {
    const out = [];
    for (const s of sentencesL(lang, text)) {
      const r = planS(lang, s, has, PAUSE, false);
      if (!r) return null;
      out.push(...r);
    }
    return out.length ? out : null;
  }
  // numbers in each language's written style
  function fmtNumber(lang, s) {
    if (lang !== 'fr') return s;
    return s.replace(/(\d),(?=\d{3})/g, '$1 ').replace(/(\d)\.(\d)/g, '$1,$2');
  }

  // a sentence becomes a pattern plus the slot values, in order
  const SLOT_RE = new RegExp([
    '\\b\\d\\.[A-Z]{1,3}\\.[A-D]\\.\\d+[a-z]?\\b', // Common Core codes, including geometry (2.G.A.1)
    '\\b(?:one|two|three|four|five|six|seven|eight|nine)(?: hundred)(?:[ -](?:' + NW + '))*\\b',
    '\\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(?:one|two|three|four|five|six|seven|eight|nine)\\b',
    '\\d+(?:,\\d{3})*(?:\\.\\d+)?',
    '\\b(?:' + NAMES.join('|') + ')\\b',
    '\\b(?:' + THINGS.join('|') + ')\\b',
    '\\?(?=$|[\\s/,.)])'
  ].join('|'), 'g');
  // children's nicknames (typed by parents, any spelling) are name slots too, so "Settings for Zed" translates
  let NICKS = [], NICK_RE = null;
  function setNicknames(list) {
    const n = Array.from(new Set((list || []).map((x) => String(x || '').trim()).filter((x) => x && !NAMES.includes(x) && !/^(pip|tenbright)$/i.test(x)))).sort((a, b) => b.length - a.length);
    if (n.join('\u0001') === NICKS.join('\u0001')) return;
    NICKS = n;
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    NICK_RE = n.length ? new RegExp('(?:' + n.map(esc).join('|') + ')(?![A-Za-z0-9\u00C0-\uFFFF])|' + SLOT_RE.source, 'g') : null;
  }
  function patternOf(s) {
    const slots = [];
    // Safari before 16.4 cannot parse regex lookbehind, so the "what comes before" checks are made here:
    // a thing word is a slot only after a number or a counting word; "?" and nicknames only after a non-letter.
    const str = String(s), RE = NICK_RE || SLOT_RE;
    let key = '', last = 0, m0;
    RE.lastIndex = 0;
    while ((m0 = RE.exec(str))) {
      let m = m0[0], off = m0.index;
      const before = str.slice(0, off);
      let ok = true;
      if (NICKS.includes(m) && /[A-Za-z0-9\u00C0-\uFFFF]$/.test(before)) ok = false;
      else if (m === '?' && /[A-Za-z0-9]$/.test(before)) ok = false;
      else if (THINGS.includes(m) && !NICKS.includes(m) && !NAMES.includes(m) && !/(?:\d|\bthe|\bsome|\bof|\bmany|\ball|\bloose|\bmore|\bfewer) $/.test(before)) ok = false;
      if (!ok && RE === NICK_RE && NICKS.includes(m)) {
        // a nickname inside a longer word is not a name; another slot may still start here
        const y = new RegExp(SLOT_RE.source, 'y'); y.lastIndex = off;
        const alt = y.exec(str);
        if (alt) { m = alt[0]; ok = !((m === '?' && /[A-Za-z0-9]$/.test(before)) || (THINGS.includes(m) && !NAMES.includes(m) && !/(?:\d|\bthe|\bsome|\bof|\bmany|\ball|\bloose|\bmore|\bfewer) $/.test(before))); }
      }
      if (!ok) {
        // not a slot here: look again from the next character, as the old lookbehind did
        RE.lastIndex = off + 1;
        continue;
      }
      key += str.slice(last, off) + slotFor(m);
      last = off + m.length;
      RE.lastIndex = last || 1;
    }
    key += str.slice(last);
    return { key, slots };
    function slotFor(m) {
      let type;
      if (NICKS.includes(m)) type = 'P';
      else if (/^\d\.[A-Z]/.test(m)) type = 'C';
      else if (/^\d/.test(m)) type = 'N';
      else if (m === '?') type = 'Q';
      else if (NAMES.includes(m)) type = 'P';
      else if (THINGS.includes(m)) type = 'T';
      else type = 'W';
      // a "?" right after a word is punctuation, not a blank
      slots.push({ type, value: m });
      return '{' + type + '}';
    }
  }
  function renderSlot(lang, slot) {
    if (slot.type === 'N') return fmtNumber(lang, slot.value);
    if (slot.type === 'Q') return '?';
    if (slot.type === 'C') return slot.value;
    if (slot.type === 'P') return nameL(lang, slot.value);
    if (slot.type === 'T') return (THING_L[lang] || {})[slot.value] || slot.value;
    if (slot.type === 'W') return numberWords(lang, wordsToNumber(slot.value)) || slot.value;
    return slot.value;
  }
  // fill a translation: "{N}" takes the next number slot, "{N2}" the second one, and so on for each slot type
  function fill(lang, tr, slots) {
    const byType = {}; slots.forEach((s) => { (byType[s.type] = byType[s.type] || []).push(s); });
    const used = {};
    // Arabic verbs agree with the person in the story: ⟨masculine|feminine⟩
    if (/⟨/.test(tr)) { const p = (byType.P || [])[0], fem = !!(p && FEMALE[p.value]); tr = tr.replace(/⟨([^|⟩]*)\|([^⟩]*)⟩/g, (m0, m, f) => (fem ? f : m)); }
    const filled = tr.replace(/\{([NWPTQC])(\d*)\}/g, (m, type, idx, off) => {
      const arr = byType[type] || [];
      let slot;
      if (idx) slot = arr[Number(idx) - 1];
      else { used[type] = (used[type] || 0); slot = arr[used[type]++]; }
      if (!slot) return m;
      const out = renderSlot(lang, slot);
      if (lang === 'ko') return '\u0001' + out + '\u0002';
      // Chinese things carry a measure word ("個貝殼"): it belongs after a number, so drop it anywhere else ("比較貝殼")
      if (lang === 'zh' && type === 'T' && out !== slot.value && !/\{N\d*\}$/.test(tr.slice(0, off))) return out.slice(1);
      return out;
    });
    return lang === 'ko' ? koJosa(filled) : filled;
  }
  // sentence wrappers: the inside is translated on its own
  const FRAMES = [
    [/^Step (\d+): ([\s\S]+)$/, 'Step {N}: {S}'], [/^Let’s solve one together: ([\s\S]+)$/, 'Let’s solve one together: {S}'], [/^Not quite\. Look again: ([\s\S]+)$/, 'Not quite. Look again: {S}'],
    [/^Here it is: ([\s\S]+)$/, 'Here it is: {S}'], [/^Here is why: ([\s\S]+)$/, 'Here is why: {S}'], [/^A clue! ([\s\S]+)$/, 'A clue! {S}'], [/^Nice thinking! ([\s\S]+)$/, 'Nice thinking! {S}'],
    [/^Yes! ([\s\S]+)$/, 'Yes! {S}'], [/^Not quite\. ([\s\S]+)$/, 'Not quite. {S}'], [/^Write the problem: ([\s\S]+)$/, 'Write the problem: {S}'], [/^Pip's idea: ([\s\S]+)$/, "Pip's idea: {S}"], [/^I heard: ([\s\S]+)$/, 'I heard: {S}'], [/^Story numbers: ([\s\S]+)$/, 'Story numbers: {S}'],
    [/^The answer is ([\s\S]+)$/, 'The answer is {S}'], [/^Look again: ([\s\S]+)$/, 'Look again: {S}'], [/^Next on the map: ([\s\S]+)$/, 'Next on the map: {S}'], [/^You lit ([\s\S]+)!$/, 'You lit {S}!']
  ];
  // sentence ends, plus the seam between a math line and the words after it ("4 + ? = 10 Work it out.")
  // split after a mark, keeping the mark (group 1) and dropping the spaces: the same cuts lookbehind made
  function splitAfter(str, re) {
    const out = []; let last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(str))) {
      const keep = m.slice(1).find((g) => g !== undefined) || '';
      out.push(str.slice(last, m.index + keep.length)); last = m.index + m[0].length;
      if (!m[0].length) re.lastIndex++;
    }
    out.push(str.slice(last));
    return out;
  }
  const SPLIT_RE = /(\.["”]?)\s+(?=[A-Za-z0-9¿¡“"(×÷=<>+−])|([!?]["”]?)\s+(?=[A-Z0-9¿¡“"(])|(!)\s+(?=[×÷])|(\S)\s+(?=(?:Work it out|Get your paper|Tell me when|Write this on|Write that down|Then we)\b)/g;
  const splitSentences = (s) => splitAfter(String(s), SPLIT_RE);
  let LANG = 'en';
  const misses = new Set();
  const has = (d, k) => Object.prototype.hasOwnProperty.call(d, k);
  function lookup1(lang, sentence) {
    const d = DICT[lang]; if (!d) return null;
    if (has(d, sentence)) return d[sentence];
    const p = patternOf(sentence);
    if (has(d, p.key)) return fill(lang, d[p.key], p.slots);
    return null;
  }
  const endMark = (lang) => (lang === 'zh' ? '。' : '.');
  function lookup(lang, sentence) {
    const d = DICT[lang]; if (!d) return null;
    const s0 = sentence.replace(/\.{2,}$/, '.');
    let r = lookup1(lang, s0);
    if (r !== null) return r;
    // the same sentence with or without its final full stop
    if (/\.$/.test(s0)) { r = lookup1(lang, s0.slice(0, -1)); if (r !== null) return /[.!?。！？]$/.test(r) ? r : r + endMark(lang); }
    else if (!/[.!?:]$/.test(s0)) { r = lookup1(lang, s0 + '.'); if (r !== null) return r.replace(/[.。]$/, ''); }
    // lists: "a; b; c" and "a · b" are translated piece by piece
    for (const sep of ['; ', ' · ']) {
      if (s0.includes(sep)) {
        const bits = s0.replace(/\.$/, '').split(sep);
        const tr = bits.map((b) => { if (/^\d\.[A-Z]{2,3}\.[A-D]\.\d+[a-z]?$/.test(b) || wordless(b)) return b; const cap = b.charAt(0).toUpperCase() + b.slice(1); const x = lookup(lang, b) || (cap !== b ? lookup(lang, cap) : null); return x === null ? null : (cap !== b && lang !== 'zh' && x === lookup(lang, cap) ? x.charAt(0).toLowerCase() + x.slice(1) : x); });
        if (tr.every((x) => x !== null)) return tr.map((x) => x.replace(/[.。]$/, '')).join(sep === '; ' && lang === 'zh' ? '；' : sep) + (/\.$/.test(s0) ? endMark(lang) : '');
      }
    }
    for (const [re, k] of FRAMES) {
      const m = re.exec(s0);
      if (m && has(d, k)) {
        const inner = t(m[m.length - 1], lang);
        return d[k].replace('{S}', () => inner).replace('{N}', () => fmtNumber(lang, m[1]));
      }
    }
    // a step with its answer blank ("2 wholes are 2 × 2 = ? halves.") reads like the finished step
    if (/(^|\s)\?(\s|$)/.test(s0) && !s0.includes('7070707')) {
      for (const v of [s0.replace(/(^|\s)\?(?=\s|$)/g, '$17070707'), s0.replace(/(^|\s)\? (?=make a)/g, '$17070707, ')]) {
        if (v === s0) continue;
        const x = lookup(lang, v);
        if (x !== null && x.includes('7070707')) return x.replace(/7070707/g, '?').replace(/\?[,，] ?/, '? ');
      }
    }
    // a name used inside a sentence starts with a small letter ("… in subtract 2-digit numbers")
    if (/^[a-z]/.test(s0)) {
      const x = lookup(lang, s0.charAt(0).toUpperCase() + s0.slice(1));
      if (x !== null) return lang === 'zh' ? x : x.charAt(0).toLowerCase() + x.slice(1);
    }
    return null;
  }
  // a line with no words in it (only numbers, symbols and the remainder mark R) needs no translation
  const wordless = (core) => !/[A-Za-z]/.test(core.replace(/(\d|\?) R (?=\d|\?)/g, '$1  ').replace(/^R (?=\d)/, ''));
  function translateSentence(lang, s, quiet) {
    const lead = s.match(/^[\s,;:·]*/)[0], trail = s.match(/\s*$/)[0], core = s.slice(lead.length).trim();
    if (!core || wordless(core)) return lang === 'fr' ? s.replace(/\d[\d,]*(?:\.\d+)?/g, (m) => fmtNumber(lang, m)) : s;
    const t = lookup(lang, core);
    if (t === null) { if (!quiet) misses.add(core); return null; }
    return lead + t + trail;
  }
  // translate any text; falls back to English sentence by sentence
  function t(text, lang) {
    lang = lang || LANG;
    if (lang === 'en' || text === null || text === undefined) return text;
    const s = String(text);
    const parts = splitSentences(s);
    const whole = translateSentence(lang, s, parts.length > 1);
    if (whole !== null) return whole;
    if (parts.length < 2) return s;
    return parts.map((p) => { const x = translateSentence(lang, p); return x === null ? p : x; }).join(lang === 'zh' ? '' : ' ');
  }

  // ---------- speech in each language ----------
  const FRAC_W = {
    es: { 2: ['medio', 'medios'], 3: ['tercio', 'tercios'], 4: ['cuarto', 'cuartos'], 5: ['quinto', 'quintos'], 6: ['sexto', 'sextos'], 7: ['séptimo', 'séptimos'], 8: ['octavo', 'octavos'], 9: ['noveno', 'novenos'], 10: ['décimo', 'décimos'], 12: ['doceavo', 'doceavos'], 100: ['centésimo', 'centésimos'] },
    fr: { 2: ['demi', 'demis'], 3: ['tiers', 'tiers'], 4: ['quart', 'quarts'], 5: ['cinquième', 'cinquièmes'], 6: ['sixième', 'sixièmes'], 7: ['septième', 'septièmes'], 8: ['huitième', 'huitièmes'], 9: ['neuvième', 'neuvièmes'], 10: ['dixième', 'dixièmes'], 12: ['douzième', 'douzièmes'], 100: ['centième', 'centièmes'] },
    ar: { 2: ['نصف', 'أنصاف'], 3: ['ثلث', 'أثلاث'], 4: ['ربع', 'أرباع'], 5: ['خمس', 'أخماس'], 6: ['سدس', 'أسداس'], 7: ['سبع', 'أسباع'], 8: ['ثمن', 'أثمان'], 9: ['تسع', 'أتساع'], 10: ['عشر', 'أعشار'] },
    ht: { 2: ['demi', 'demi'], 3: ['tyè', 'tyè'], 4: ['ka', 'ka'], 5: ['senkyèm', 'senkyèm'], 6: ['sizyèm', 'sizyèm'], 7: ['setyèm', 'setyèm'], 8: ['uityèm', 'uityèm'], 9: ['nevyèm', 'nevyèm'], 10: ['dizyèm', 'dizyèm'], 12: ['douzyèm', 'douzyèm'], 100: ['santyèm', 'santyèm'] }
  };
  const SYM = {
    es: { plus: ' más ', minus: ' menos ', times: ' por ', div: ' entre ', eqq: ' es igual a ¿cuánto?', eq: ' es igual a ', lt: ' es menor que ', gt: ' es mayor que ', rem: ' residuo ', blank: ' espacio ' },
    fr: { plus: ' plus ', minus: ' moins ', times: ' fois ', div: ' divisé par ', eqq: ' égale combien ?', eq: ' égale ', lt: ' est plus petit que ', gt: ' est plus grand que ', rem: ' reste ', blank: ' case vide ' },
    ht: { plus: ' plis ', minus: ' mwens ', times: ' fwa ', div: ' divize pa ', eqq: ' egal konbyen?', eq: ' egal ', lt: ' pi piti pase ', gt: ' pi gran pase ', rem: ' rès ', blank: ' espas vid ' },
    ar: { plus: ' زائد ', minus: ' ناقص ', times: ' ضرب ', div: ' قسمة ', eqq: ' يساوي كم؟', eq: ' يساوي ', lt: ' أصغر من ', gt: ' أكبر من ', rem: ' والباقي ', blank: ' فراغ ' },
    ko: { plus: ' 더하기 ', minus: ' 빼기 ', times: ' 곱하기 ', div: ' 나누기 ', eqq: '은(는) 얼마일까요?', eq: '은(는) ', lt: '은(는) 다음보다 작아요: ', gt: '은(는) 다음보다 커요: ', rem: ' 나머지 ', blank: ' 빈칸 ' },
    zh: { plus: '加', minus: '減', times: '乘以', div: '除以', eqq: '等於多少？', eq: '等於', lt: '小於', gt: '大於', rem: '餘', blank: '空格' }
  };
  // the narration standard's meaning-keeping rules in each language (docs/narration-standard.md): money, clock times, mixed
  // numbers, a group in parentheses, a missing number, a comparison sign on its own, degrees. Machine-drafted wording,
  // pending native-speaker review like every translation.
  const MW = {
    es: { and: ' y ', sum: (a, b) => 'la suma de ' + a + ' y ' + b, prod: (a, b) => 'el producto de ' + a + ' y ' + b, res: (a, o, b) => 'el resultado de ' + a + o + b, then: ', luego ', what: ' cu\u00e1nto', missing: 'el n\u00famero que falta', next: ', \u00bfqu\u00e9 n\u00famero sigue?', lts: 'el signo menor que', gts: 'el signo mayor que', deg: ['grado', 'grados'], usd: ['d\u00f3lar', 'd\u00f3lares'], cent: ['centavo', 'centavos'], mj: ' con ', clock: (h, m) => (m === '00' ? h + ' en punto' : h + ' y ' + +m) },
    fr: { and: ' et ', sum: (a, b) => 'la somme de ' + a + ' et ' + b, prod: (a, b) => 'le produit de ' + a + ' et ' + b, res: (a, o, b) => 'le r\u00e9sultat de ' + a + o + b, then: ', puis ', what: ' combien', missing: 'le nombre manquant', next: ', quel nombre vient ensuite ?', lts: 'le signe plus petit que', gts: 'le signe plus grand que', deg: ['degr\u00e9', 'degr\u00e9s'], usd: ['dollar', 'dollars'], cent: ['cent', 'cents'], mj: ' et ', clock: (h, m) => h + (h === '1' ? ' heure' : ' heures') + (m === '00' ? '' : ' ' + +m) },
    ht: { and: ' ak ', sum: (a, b) => 's\u00f2m ' + a + ' ak ' + b, prod: (a, b) => 'pwodwi ' + a + ' ak ' + b, res: (a, o, b) => 'rezilta ' + a + o + b, then: ', apre sa ', what: ' konbyen', missing: 'nonb ki manke a', next: ', ki nonb ki vini apre?', lts: 'siy pi piti pase a', gts: 'siy pi gran pase a', deg: ['degre', 'degre'], usd: ['dola', 'dola'], cent: ['santim', 'santim'], mj: ' ak ', clock: (h, m) => h + ' \u00e8' + (m === '00' ? '' : ' ' + +m) },
    zh: { and: '\u53c8', sum: (a, b) => a + '\u52a0' + b + '\u7684\u548c', prod: (a, b) => a + '\u4e58\u4ee5' + b + '\u7684\u7a4d', res: (a, o, b) => a + o + b + '\u7684\u7d50\u679c', then: '\uff0c\u518d', what: '\u591a\u5c11', missing: '\u7f3a\u5c11\u7684\u6578', next: '\uff0c\u4e0b\u4e00\u500b\u6578\u662f\u591a\u5c11\uff1f', lts: '\u5c0f\u65bc\u865f', gts: '\u5927\u65bc\u865f', deg: ['\u5ea6', '\u5ea6'], usd: ['\u7f8e\u5143', '\u7f8e\u5143'], cent: ['\u7f8e\u5206', '\u7f8e\u5206'], mj: '', clock: (h, m) => h + '\u9ede' + (m === '00' ? '\u6574' : +m + '\u5206') },
    ko: { and: '과(와) ', sum: (a, b) => a + '과(와) ' + b + '의 합', prod: (a, b) => a + '과(와) ' + b + '의 곱', res: (a, o, b) => a + o + b + '의 결과', then: ', 그다음 ', what: ' 얼마', missing: '빠진 수', next: ', 다음 수는 무엇일까요?', lts: '작다는 기호', gts: '크다는 기호', deg: ['도', '도'], usd: ['달러', '달러'], cent: ['센트', '센트'], mj: ' ', clock: (h, m) => h + '시' + (m === '00' ? ' 정각' : ' ' + +m + '분') },
    ar: { and: ' \u0648', sum: (a, b) => '\u0645\u062c\u0645\u0648\u0639 ' + a + ' \u0648' + b, prod: (a, b) => '\u062d\u0627\u0635\u0644 \u0636\u0631\u0628 ' + a + ' \u0648' + b, res: (a, o, b) => '\u0646\u0627\u062a\u062c ' + a + o + b, then: '\u060c \u062b\u0645 ', what: ' \u0643\u0645', missing: '\u0627\u0644\u0639\u062f\u062f \u0627\u0644\u0646\u0627\u0642\u0635', next: '\u060c \u0645\u0627 \u0627\u0644\u0639\u062f\u062f \u0627\u0644\u062a\u0627\u0644\u064a\u061f', lts: '\u0625\u0634\u0627\u0631\u0629 \u0623\u0635\u063a\u0631 \u0645\u0646', gts: '\u0625\u0634\u0627\u0631\u0629 \u0623\u0643\u0628\u0631 \u0645\u0646', deg: ['\u062f\u0631\u062c\u0629', '\u062f\u0631\u062c\u0629'], usd: ['\u062f\u0648\u0644\u0627\u0631', '\u062f\u0648\u0644\u0627\u0631'], cent: ['\u0633\u0646\u062a', '\u0633\u0646\u062a'], mj: ' \u0648', clock: (h, m) => '\u0627\u0644\u0633\u0627\u0639\u0629 ' + h + (m === '00' ? '' : ' \u0648' + +m + ' \u062f\u0642\u064a\u0642\u0629') }
  };
  function speakableL(lang, text) {
    const y = SYM[lang]; if (!y) return text;
    const w = MW[lang];
    let s = String(text).replace(/[\u2066-\u2069\u200e\u200f]/g, '');
    if (lang === 'ko') s = s.replace(/(^|[\s(])\?(?=\s*[+×÷−-])/g, '$1빠진 수').replace(/([\d?][\d,.]*)\s*<\s*([\d?][\d,.]*)/g, '$1은(는) $2보다 작아요').replace(/([\d?][\d,.]*)\s*>\s*([\d?][\d,.]*)/g, '$1은(는) $2보다 커요')
      .replace(/\s*=\s*\?/g, '은(는) 얼마일까요?').replace(/(\S)\s*=\s*/g, '$1은(는) ');
    const one = (n, pair) => n + (lang === 'zh' ? '' : ' ') + (+String(n).replace(/[^\d]/g, '') === 1 ? pair[0] : pair[1]);
    const cash = (d, c) => { d = String(d).replace(/[\s,]/g, ''); return (+d || !c || c === '00' ? one(d, w.usd) : '') + (c && c !== '00' ? (+d ? w.mj : '') + one(String(+c), w.cent) : ''); };
    s = s.replace(/\$\s?(\d[\d,]*)(?:\.(\d\d))?(?!\d)/g, (m0, d, c) => cash(d, c))   // $3.00 (es, ht)
      .replace(/(\d[\d\u202f\u00a0 ]*),(\d\d)\s?\$/g, (m0, d, c) => cash(d, c))         // 3,00 $ (fr)
      .replace(/(\d+)\s?\$/g, (m0, d) => cash(d))
      .replace(/(\d+)\.(\d\d)\u5143/g, (m0, d, c) => d + '\u5143' + (c === '00' ? '' : +c + '\u5206'))                       // 3.05\u5143 (zh)
      .replace(/(\d+)\.(\d\d) \u062f\u0648\u0644\u0627\u0631/g, (m0, d, c) => d + ' \u062f\u0648\u0644\u0627\u0631' + (c === '00' ? '' : ' \u0648' + +c + ' \u0633\u0646\u062a'))   // 3.05 \u062f\u0648\u0644\u0627\u0631 (ar)
      .replace(/\b(\d{1,2}):(\d\d)\b/g, (m0, h, m) => w.clock(h, m))
      .replace(/(\d+)\s?\u00b0/g, (m0, n) => one(n, w.deg))
      .replace(/(\d+) (\d+|\?)\/(\d+)/g, '$1' + w.and + '$2/$3')
      .replace(/\((\d[\d,.]*|\?) ([+\u00d7\u00f7\u2212-]) (\d[\d,.]*|\?)\)( (?=[+\u00d7\u00f7\u2212-]))?/g, (m0, a, op, b, after) => {
        const o = { '+': y.plus, '\u00d7': y.times, '\u00f7': y.div, '\u2212': y.minus, '-': y.minus }[op];
        return (op === '+' ? w.sum(a, b) : op === '\u00d7' ? w.prod(a, b) : w.res(a, o, b)) + (after ? w.then : '');
      })
      .replace(/(^|[\s,:(])\?\s*=/g, '$1' + w.missing + ' =')
      .replace(/(\d), \?\s*$/g, '$1' + w.next)
      .replace(/([+\u00d7\u00f7\u2212=-])\s*\?(?=[\s,.)]|$)/g, (m0, op) => (op === '=' ? m0 : op + w.what))
      // a sign between two numbers is the comparison ("25 is greater than 19"); only a sign on its own is named as a sign
      .replace(/([\d?])\s*<\s*(?=[\d?])/g, '$1' + y.lt).replace(/([\d?])\s*>\s*(?=[\d?])/g, '$1' + y.gt)
      .replace(/(^|\s)<(?=[\s.,!?\u061f\u3002]|$)/g, '$1' + w.lts).replace(/(^|\s)>(?=[\s.,!?\u061f\u3002]|$)/g, '$1' + w.gts);
    s = s.replace(/(\d+|\?)\/(\d+|\?)/g, (m0, a, b) => {
      if (lang === 'ar') {
        const nm = FRAC_W.ar[b];
        if (a === '?') return 'كم ' + (nm ? nm[0] : 'جزءًا من ' + b);
        if (b === '?') return a + ' على كم';
        return nm ? (a === '1' ? nm[0] + ' واحد' : a === '2' ? nm[0] + 'ان' : a + ' ' + (+a <= 10 ? nm[1] : nm[0])) : a + ' على ' + b;
      }
      if (lang === 'zh') return (b === '?' ? '幾' : b) + '分之' + (a === '?' ? '幾' : a);
      if (lang === 'ko') return (b === '?' ? '몇' : b) + '분의 ' + (a === '?' ? '몇' : a);
      const nm = FRAC_W[lang][b];
      if (lang === 'ht') {
        if (a === '?') return 'konbyen ' + (nm ? nm[1] : 'pati sou ' + b);
        if (b === '?') return a + ' sou konbyen';
        return nm ? (a === '1' ? 'yon ' + nm[0] : a + ' ' + nm[1]) : a + ' sou ' + b;
      }
      if (a === '?') return lang === 'es' ? '¿cuántos ' + (nm ? nm[1] : 'partes de ' + b) + '?' : 'combien de ' + (nm ? nm[1] : 'parts sur ' + b);
      if (b === '?') return a + (lang === 'es' ? ' sobre ¿cuánto?' : ' sur combien');
      return nm ? (a === '1' ? (lang === 'es' ? 'un ' : 'un ') + nm[0] : a + ' ' + nm[1]) : a + (lang === 'es' ? ' sobre ' : ' sur ') + b;
    });
    s = s.replace(/(\d) R (\d|\?)/g, '$1' + y.rem + '$2').replace(/⬚/g, y.blank).replace(/\s<\s/g, y.lt).replace(/\s>\s/g, y.gt)
      .replace(/=\s*\?/g, y.eqq).replace(/=/g, y.eq).replace(/\+/g, y.plus).replace(/[−]/g, y.minus).replace(/(\d)\s*-\s*(\d)/g, '$1' + y.minus + '$2').replace(/×/g, y.times).replace(/÷/g, y.div)
      .replace(/(\d) (\d)/g, '$1$2');
    if (lang === 'ko') s = koJosa(s);
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  // spoken numbers and commands in each language
  const ES_W = {}; ES1.forEach((w, i) => { ES_W[w] = i; }); ES10.forEach((w, i) => { if (w) ES_W[w] = i * 10; });
  Object.assign(ES_W, { un: 1, una: 1, veintiún: 21, dieciseis: 16, veintidos: 22, veintitres: 23, veintiseis: 26 });
  const ES_H = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
  const FR_W = { zéro: 0, zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };
  const HT_W = {}; for (let n = 0; n < 80; n++) HT_W[htWords(n)] = n; HT_W.katreven = 80; HT_W.youn = 1; HT_W.yon = 1; HT_W.dezwit = 18; HT_W.zero = 0;
  const ZH_D = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  function zhToNumber(t) {
    const m = t.match(/[零〇一二兩两三四五六七八九十百千萬万點点]+/); if (!m) return null;
    const [w, f] = m[0].split(/[點点]/);
    let total = 0, sec = 0, num = 0;
    for (const ch of w) {
      if (ch in ZH_D) num = ZH_D[ch];
      else if (ch === '十') { sec += (num || 1) * 10; num = 0; }
      else if (ch === '百') { sec += num * 100; num = 0; }
      else if (ch === '千') { sec += num * 1000; num = 0; }
      else if (ch === '萬' || ch === '万') { total += (sec + num) * 10000; sec = 0; num = 0; }
    }
    const whole = String(total + sec + num);
    return f !== undefined ? whole + '.' + f.split('').map((c) => ZH_D[c]).join('') : whole;
  }
  // Korean spoken numbers: 이십삼, 백오, 천이백 (Sino-Korean), 하나 둘 셋 (native, up to 아흔아홉); speech recognition
  // usually returns digits, which are read before this
  const KO_SD = { 영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };
  const KO_NAT = [['아흔', 90], ['여든', 80], ['일흔', 70], ['예순', 60], ['쉰', 50], ['마흔', 40], ['서른', 30], ['스물', 20], ['스무', 20], ['열', 10], ['하나', 1], ['둘', 2], ['셋', 3], ['넷', 4], ['다섯', 5], ['여섯', 6], ['일곱', 7], ['여덟', 8], ['아홉', 9]];
  function koToNumber(t) {
    const m = t.replace(/\s+/g, '').match(/[영공일이삼사오육륙칠팔구십백천만]+(?:점[영공일이삼사오육륙칠팔구]+)?/);
    if (m && (/[십백천만점]/.test(m[0]) || m[0].length === 1)) {
      const [w, f] = m[0].split('점'); let total = 0, sec = 0, num = 0;
      for (const ch of w) {
        if (ch in KO_SD) num = KO_SD[ch];
        else if (ch === '십') { sec += (num || 1) * 10; num = 0; } else if (ch === '백') { sec += (num || 1) * 100; num = 0; }
        else if (ch === '천') { sec += (num || 1) * 1000; num = 0; } else if (ch === '만') { total += ((sec + num) || 1) * 10000; sec = 0; num = 0; }
      }
      const whole = String(total + sec + num);
      return f !== undefined ? whole + '.' + f.split('').map((c) => KO_SD[c]).join('') : whole;
    }
    let rest = t.replace(/\s+/g, ''), v = 0, seen = false;
    for (const [w, n] of KO_NAT) { const i = rest.indexOf(w); if (i >= 0 && n >= 10) { v += n; rest = rest.slice(0, i) + ' ' + rest.slice(i + w.length); seen = true; break; } }
    for (const [w, n] of KO_NAT) { if (n < 10 && rest.includes(w)) { v += n; seen = true; break; } }
    return seen ? String(v) : null;
  }
  // Arabic spoken numbers: "ثلاثمئة وخمسة وأربعون", "اثنين", "مية" (common spoken forms are accepted too)
  const AR_W = { صفر: 0, واحد: 1, واحدة: 1, اثنان: 2, اثنين: 2, اثنتان: 2, اثنتين: 2, ثلاثة: 3, ثلاث: 3, أربعة: 4, اربعة: 4, أربع: 4, اربع: 4, خمسة: 5, خمس: 5, ستة: 6, ست: 6, سبعة: 7, سبع: 7, ثمانية: 8, ثماني: 8, ثمان: 8, تسعة: 9, تسع: 9, عشرة: 10, عشر: 10 };
  const AR_T = { عشرون: 20, عشرين: 20, ثلاثون: 30, ثلاثين: 30, أربعون: 40, أربعين: 40, اربعين: 40, خمسون: 50, خمسين: 50, ستون: 60, ستين: 60, سبعون: 70, سبعين: 70, ثمانون: 80, ثمانين: 80, تسعون: 90, تسعين: 90 };
  const AR_H = { مئة: 100, مائة: 100, مية: 100, ميه: 100, مئتان: 200, مئتين: 200, ميتين: 200, ثلاثمئة: 300, ثلاثمائة: 300, أربعمئة: 400, أربعمائة: 400, اربعمية: 400, خمسمئة: 500, خمسمائة: 500, ستمئة: 600, ستمائة: 600, سبعمئة: 700, سبعمائة: 700, ثمانمئة: 800, ثمانمائة: 800, ثمانمية: 800, تسعمئة: 900, تسعمائة: 900 };
  function arToNumber(t) {
    const toks = t.replace(/[^\u0621-\u064A\s]/g, ' ').split(/\s+/).filter(Boolean).map((w) => (w.length > 2 && w.startsWith('و') && !(w in AR_W) ? w.slice(1) : w));
    let total = 0, cur = 0, seen = false, frac = '', inFrac = false;
    for (let i = 0; i < toks.length; i++) {
      const w = toks[i];
      if (w === 'فاصلة' || w === 'فاصل' || w === 'نقطة') { inFrac = true; seen = true; continue; }
      if ((w === 'عشر' || w === 'عشرة') && i > 0 && (toks[i - 1] in AR_W) && AR_W[toks[i - 1]] < 10) { cur += 10; continue; } // ثلاثة عشر = 13
      if (w === 'أحد' || w === 'احد' || w === 'حداش' || w === 'إحدى') { cur += 1; seen = true; continue; }
      if (w === 'اثنا' || w === 'اثني' || w === 'اثنتا') { cur += 2; seen = true; continue; }
      if (w in AR_W) { if (inFrac) frac += String(AR_W[w]); else cur += AR_W[w]; seen = true; continue; }
      if (w in AR_T) { cur += AR_T[w]; seen = true; continue; }
      if (w in AR_H) { cur += AR_H[w]; seen = true; continue; }
      if (w === 'ألف' || w === 'الف' || w === 'آلاف' || w === 'الاف' || w === 'ألفا' || w === 'ألفًا') { total += (cur || 1) * 1000; cur = 0; seen = true; continue; }
      if (w === 'ألفان' || w === 'ألفين' || w === 'الفين') { total += 2000; seen = true; continue; }
    }
    if (!seen) return null;
    const whole = String(total + cur);
    return inFrac ? (frac ? whole + '.' + frac : null) : whole;
  }
  function wordsNumber(lang, raw) {
    let t = String(raw).toLowerCase().trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6F0)).replace(/٫/g, '.');
    const dg = t.replace(/(\d)[\s ](?=\d{3}\b)/g, '$1').match(/\d+(?:[.,]\d+)?/);
    if (dg) return dg[0].replace(',', '.');
    if (lang === 'zh') return zhToNumber(t);
    if (lang === 'ar') return arToNumber(t);
    if (lang === 'ko') return koToNumber(t);
    const toks = t.replace(/[-–]/g, ' ').replace(/[^a-záéíóúüñàâçèêëîïòôùûœ ]/g, ' ').split(/\s+/).filter(Boolean);
    let total = 0, cur = 0, seen = false, frac = '', inFrac = false, prev = 0;
    for (const w of toks) {
      if (['punto', 'coma', 'virgule', 'point'].includes(w)) { inFrac = true; seen = true; continue; }
      if (lang === 'ht') {
        if (w in HT_W) { if (inFrac) frac += String(HT_W[w]); else cur += HT_W[w]; seen = true; continue; }
        if (w === 'san') { cur = (cur || 1) * 100; seen = true; continue; }
        if (w === 'mil') { total += (cur || 1) * 1000; cur = 0; seen = true; continue; }
        if (w === 'pwen' || w === 'vigil') { inFrac = true; seen = true; continue; }
      } else if (lang === 'es') {
        if (w === 'y') continue;
        if (w in ES_W) { if (inFrac) frac += String(ES_W[w]); else cur += ES_W[w]; seen = true; continue; }
        if (w in ES_H) { cur += ES_H[w]; seen = true; continue; }
        if (w === 'mil') { total += (cur || 1) * 1000; cur = 0; seen = true; continue; }
      } else {
        if (w === 'et') continue;
        // prev resets: in "quatre cent vingt" the quatre belongs to the hundreds, not to quatre-vingt (420 was read as 476)
        if (w === 'cent' || w === 'cents') { cur = (cur || 1) * 100; prev = 0; seen = true; continue; }
        if (w === 'mille') { total += (cur || 1) * 1000; cur = 0; prev = 0; seen = true; continue; }
        if (w in FR_W) {
          const v = FR_W[w];
          if (inFrac) { frac += String(v); seen = true; continue; }
          if (v === 20 && prev === 4) { cur += 76; prev = 0; seen = true; continue; } // quatre-vingt
          if (v < 20 && (cur % 100 === 60 || cur % 100 === 80) && v >= 10) { cur += v; prev = v; seen = true; continue; }
          cur += v; prev = v; seen = true; continue;
        }
      }
      if (seen) continue;
      if (['es', 'la', 'respuesta', 'creo', 'que', 'le', 'la', 'réponse', 'est', "c'est", 'je', 'pense'].includes(w)) continue;
    }
    if (!seen) return null;
    const whole = String(total + cur);
    return inFrac ? (frac ? whole + '.' + frac : null) : whole;
  }
  const CMDS = {
    es: [['next', /(siguiente|listo|lista|ya|contin[uú]a|sigue|lo escrib[ií])/], ['back', /(atr[aá]s|anterior|regresa)/], ['repeat', /(repite|otra vez|de nuevo|qu[eé] dijiste)/], ['help', /(ayuda|pista|no s[eé])/], ['check', /(comprueba|comprobar|revisa)/], ['clear', /(borra|borrar)/]],
    fr: [['next', /(suivant|pr[eê]t|c'est bon|continue|je l'ai [eé]crit)/], ['back', /(retour|pr[eé]c[eé]dent|reviens)/], ['repeat', /(r[eé]p[eè]te|encore|quoi)/], ['help', /(aide|indice|je ne sais pas)/], ['check', /(v[eé]rifie)/], ['clear', /(efface)/]],
    ht: [['next', /(swivan|pwochen|kontinye|m(?:wen)? pare|m(?:wen)? fini|m(?:wen)? ekri l)/], ['back', /(retounen|tounen|anvan)/], ['repeat', /(repete|ankò|anko|kisa ou di)/], ['help', /(ède|ede|èd|m(?:wen)? pa konn)/], ['check', /(verifye|tcheke)/], ['clear', /(efase)/]],
    ar: [['next', /(التالي|التالية|بعده|جاهز|انتهيت|خلصت|كتبت|تابع|استمر|كمل)/], ['back', /(رجوع|ارجع|السابق|للخلف)/], ['repeat', /(كرر|أعد|اعد|مرة أخرى|مره ثانيه|ماذا قلت|شو قلت)/], ['help', /(مساعدة|ساعدني|تلميح|لا أعرف|لا اعرف|ما بعرف)/], ['check', /(تحقق|افحص|صحح)/], ['clear', /(امسح|احذف)/]],
    ko: [['next', /(다음|다 했|다했|끝났|됐어|계속)/], ['back', /(뒤로|이전|돌아가)/], ['repeat', /(다시|한 번 더|한번 더|뭐라고)/], ['help', /(도와|힌트|모르겠)/], ['check', /(확인|검사)/], ['clear', /(지워|지우기)/]],
    zh: [['next', /(下一|好了|繼續|继续|寫好|写好)/], ['back', /(上一|返回|回去)/], ['repeat', /(再說|再说|重複|重复)/], ['help', /(幫忙|帮忙|提示|不知道)/], ['check', /(檢查|检查)/], ['clear', /(清除|刪除)/]]
  };
  const SIGNS = {
    es: [['>', /(mayor|m[aá]s grande)/], ['<', /(menor|m[aá]s peque[nñ]o)/], ['=', /(igual)/]],
    fr: [['>', /(plus grand|sup[eé]rieur)/], ['<', /(plus petit|inf[eé]rieur)/], ['=', /([eé]gal)/]],
    ht: [['>', /(pi gran|pi gwo)/], ['<', /(pi piti)/], ['=', /(egal)/]],
    ar: [['>', /(أكبر|اكبر)/], ['<', /(أصغر|اصغر)/], ['=', /(يساوي|تساوي)/]],
    ko: [['>', /(크|큰)/], ['<', /(작|적)/], ['=', /(같)/]],
    zh: [['>', /(大於|大于)/], ['<', /(小於|小于)/], ['=', /(等於|等于)/]]
  };
  function parseVoiceL(lang, alts, item, translateChoice) {
    // a command wins when the words hold no other number ("下一個" has 一 in it but means "next")
    for (const a of alts) {
      const t = String(a).toLowerCase();
      for (const [cmd, re] of CMDS[lang]) if (re.test(t) && wordsNumber(lang, t.replace(new RegExp(re.source, 'g'), ' ').replace(/一[次遍下個个]|[個个次題题]/g, ' ')) === null) return { kind: 'command', value: cmd };
    }
    for (const a of alts) {
      const t = String(a).toLowerCase();
      if (item && item.format === 'choice') {
        if (item.textChoices) { const hit = item.choices.find((c) => t.includes(String(translateChoice(c)).toLowerCase())); if (hit) return { kind: 'choice', value: hit }; }
        if (item.choices.includes('<')) for (const [sg, re] of SIGNS[lang]) if (re.test(t)) return { kind: 'choice', value: sg };
      }
      const n = wordsNumber(lang, t);
      if (n !== null) {
        if (item && item.format === 'choice' && !item.textChoices) { const hit = item.choices.find((c) => Number(c) === Number(n)); if (hit) return { kind: 'choice', value: hit }; }
        return { kind: 'number', value: n };
      }
    }
    for (const a of alts) { const t = String(a).toLowerCase(); for (const [cmd, re] of CMDS[lang]) if (re.test(t)) return { kind: 'command', value: cmd }; }
    return { kind: 'unknown', value: alts[0] || '' };
  }
  const setLang = (l) => { LANG = LANGS[l] ? l : 'en'; };
  const getLang = () => LANG;
  const add = (lang, entries) => { if (!DICT[lang]) DICT[lang] = {}; Object.assign(DICT[lang], entries); LOADED[lang] = true; };
  // each language's phrases load on demand from i18n/<lang>.js (build.js), once, as a script of the app's own (no outside
  // address); English is built in. ensure(l) resolves when they are in, and rejects if the file cannot be read.
  const LOADED = { en: true }, LOADING = {};
  const hasLang = (l) => !!LOADED[l] || (DICT[l] && Object.keys(DICT[l]).length > 0);
  function ensure(l) {
    if (!LANGS[l] || hasLang(l)) return Promise.resolve(true);
    if (typeof document === 'undefined') return Promise.resolve(false);
    if (!LOADING[l]) {
      LOADING[l] = new Promise((res, rej) => {
        const sc = document.createElement('script');
        sc.src = 'i18n/' + l + '.js';
        sc.onload = () => { LOADED[l] = true; res(true); };
        sc.onerror = () => { LOADING[l] = null; sc.remove(); rej(new Error('language file ' + l)); };
        document.head.appendChild(sc);
      });
    }
    return LOADING[l];
  }
  // ---------- English grammar for generated text (language review, Nov 28, 2026) ----------
  // Sentences built from patterns say "1 groups", "1 boxes are full" or "There are 1." when the engine picks 1.
  // grammarEn makes the noun (and its verb) singular after the number 1. No lookbehind (old Safari).
  const SING = { ones: 'one', tens: 'ten', hundreds: 'hundred', thousands: 'thousand', tenths: 'tenth', hundredths: 'hundredth',
    thousandths: 'thousandth', shares: 'share', groups: 'group', rods: 'rod', boxes: 'box', jumps: 'jump', lanterns: 'lantern',
    dollars: 'dollar', cents: 'cent', marks: 'mark', pieces: 'piece', parts: 'part', rows: 'row', cubes: 'cube', squares: 'square',
    layers: 'layer', weeks: 'week', years: 'year', hours: 'hour', minutes: 'minute', inches: 'inch', centimeters: 'centimeter',
    degrees: 'degree', slices: 'slice', coins: 'coin', pennies: 'penny', nickels: 'nickel', dimes: 'dime', quarters: 'quarter',
    beads: 'bead', dots: 'dot', pairs: 'pair', children: 'child', steps: 'step', units: 'unit', wholes: 'whole', halves: 'half',
    thirds: 'third', fourths: 'fourth', fifths: 'fifth', sixths: 'sixth', sevenths: 'seventh', eighths: 'eighth', ninths: 'ninth',
    twelfths: 'twelfth', items: 'item', cups: 'cup', sides: 'side', corners: 'corner', factors: 'factor', places: 'place', hops: 'hop',
    counters: 'counter', stickers: 'sticker', marbles: 'marble', shells: 'shell', stamps: 'stamp', leaves: 'leaf', cards: 'card',
    acorns: 'acorn', bags: 'bag', baskets: 'basket', points: 'point', adventures: 'adventure', games: 'game', answers: 'answer',
    questions: 'question', sessions: 'session', planks: 'plank', stones: 'stone', bills: 'bill', erasers: 'eraser', pencils: 'pencil' };
  const SING_RE = new RegExp('(^|[^0-9.,/−-])\\b1 (decimal |small |more |equal |extra |whole |new )?(' + Object.keys(SING).join('|') + ')\\b', 'g');
  const ONE_NOUN = Object.values(SING).join('|');
  function grammarEn(text) {
    let s = String(text);
    if (s.indexOf('1 ') < 0 && s.indexOf('are 1') < 0 && s.indexOf(' is not enough') < 0) return s;
    s = s.replace(SING_RE, (m, pre, adj, noun, off, all) => (/Grade\s*$/.test(all.slice(Math.max(0, off - 6), off + pre.length)) ? m : pre + '1 ' + (adj || '') + SING[noun]));
    s = s.replace(new RegExp('\\b1 ((?:decimal |small |more |equal |extra |whole |new )?(?:' + ONE_NOUN + ')) are\\b', 'g'), '1 $1 is');
    s = s.replace(/\b([Tt])here are 1(?=[.!?]|$)/g, '$1here is 1');
    s = s.replace(new RegExp('\\b([Tt])here are 1 ((?:' + ONE_NOUN + '))(?=[.!?]|$| left| now| on| in| shaded| here| there)', 'g'), '$1here is 1 $2');
    // "1 rod of ten make 10" -> "makes", but not "2 hundreds and 1 ten make 210" (a plural subject)
    s = s.replace(new RegExp('\\b1 ((?:' + ONE_NOUN + ')(?: of [a-z]+)?) make\\b', 'g'), (m, w, off, all) => (/\band $/.test(all.slice(Math.max(0, off - 4), off)) ? m : '1 ' + w + ' makes'));
    s = s.replace(/\b(\d+) (ones|tens|hundreds) is not enough\b/g, (m, n, w) => (n === '1' ? m : n + ' ' + w + ' are not enough'));
    return s;
  }
  const api = { ensure, hasLang, numberChunksL, segmentL, sentencesL, sentenceKeyL, planL, keyOfL, grammarEn, splitAfter, RTL, setNicknames, speakableL, wordsNumber, parseVoiceL, LANGS, HTML_LANG, SPEECH_LANG, DICT, add, t, setLang, getLang, patternOf, fill, numberWords, fmtNumber, misses, splitSentences, NAMES, THINGS, ZH_THINGS, thingClips, nameL, koJosa };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TBi18n = api;
})(typeof window !== 'undefined' ? window : globalThis);
