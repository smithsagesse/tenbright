// Which of the app's translated phrases did the page run reach, and which sentences have no translation?
// node reconcile.js <tenbright-mvp> <full.json> <out.json>
const fs = require('fs'); const [, , ROOT, IN, OUT] = process.argv;
const I = require(ROOT + '/src/i18n.js'); global.TBi18n = I; const LANGS = ['es', 'fr', 'ht', 'zh', 'ar', 'ko'];
for (const l of LANGS) eval(fs.readFileSync(ROOT + '/src/i18n/' + l + '.js', 'utf8'));
const KEYS = Object.keys(I.DICT.es), D = JSON.parse(fs.readFileSync(IN)); let CUR = null; const hits = {}; const ORIG = I.DICT.es;
I.DICT.es = new Proxy(ORIG, { get(t, k) { if (CUR && typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k)) (hits[k] = hits[k] || new Set()).add(CUR); return t[k]; } });
const miss = {}; const tr = (t, id, log) => { CUR = id; I.misses.clear(); I.t(t, 'es'); I.splitSentences(t).forEach((s) => I.t(s.trim(), 'es')); CUR = null; const out = [...I.misses]; if (log) out.forEach((m) => { (miss[m] = miss[m] || new Set()).add(id); }); };
D.pages.forEach((p) => { p.items.forEach((i) => tr(i.text, p.id, false)); p.nodes.forEach((n) => tr(n, p.id, true)); });
const pageKeys = new Set(Object.keys(hits)), tpl = new Set(); D.pages.forEach((p) => p.items.forEach((i) => tpl.add(i.tpl)));
const spoken = {}; for (const w of ['pip', 'zuri']) spoken[w] = Object.entries(D.corpus[w].lines).filter(([k]) => !tpl.has(k)).map(([, v]) => v.t);
for (const w of ['pip', 'zuri']) spoken[w].forEach((t) => tr(t, 'Z-spoken-' + w, false));
const un = KEYS.filter((k) => !hits[k]);
fs.writeFileSync(OUT, JSON.stringify({ keys: KEYS.length, byPages: pageKeys.size, withSpoken: Object.keys(hits).length, unreached: un, spoken, corpusTotals: { pip: D.corpus.pip.total, zuri: D.corpus.zuri.total, pipT: Object.keys(D.corpus.pip.lines).length, zuriT: Object.keys(D.corpus.zuri.lines).length }, miss: Object.entries(miss).map(([t, s]) => ({ t, pages: [...s] })) }));
console.log('phrases', KEYS.length, 'reached on pages', pageKeys.size, 'plus spoken list', Object.keys(hits).length, 'unreached', un.length, 'spoken-only templates', spoken.pip.length, spoken.zuri.length, 'sentences without translation', Object.keys(miss).length);
const src = fs.readdirSync(ROOT + '/src/app').map((f) => fs.readFileSync(ROOT + '/src/app/' + f, 'utf8')).join('\n') + ['engine', 'explain', 'content', 'strategies', 'shapes'].map((f) => fs.readFileSync(ROOT + '/src/' + f + '.js', 'utf8')).join('\n');
const inSrc = un.filter((k) => src.includes(k.replace(/'/g, "\\'")) || src.includes(k)); console.log('unreached found word for word in source', inSrc.length); inSrc.slice(0, 200).forEach((k) => console.log('  ', k.slice(0, 130)));
