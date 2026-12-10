// Stage 1: every text literal in the app's part files, with file and enclosing function, mapped to translation keys
const fs = require('fs'), path = require('path');
const ROOT = process.argv[2];
const I = require(ROOT + '/src/i18n.js'); global.TBi18n = I;
for (const l of ['es', 'fr', 'ht', 'zh', 'ar', 'ko']) eval(fs.readFileSync(ROOT + '/src/i18n/' + l + '.js', 'utf8'));
const KEYS = new Set(Object.keys(I.DICT.es));
const keyOf = (t) => { for (const v of [t, t.replace(/^A clue! /, ''), t.replace(/[.:]$/, '')]) { const k = I.patternOf(v).key; if (KEYS.has(k)) return k; } return null; };
const out = [];
const files = fs.readdirSync(ROOT + '/src/app').filter((f) => f.endsWith('.js')).sort();
const DEF = /^(\s{0,6})(?:async\s+)?(?:function\s+([A-Za-z0-9_$]+)\s*\(|(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=|([A-Za-z0-9_$]+)\s*\([^)]*\)\s*\{\s*$|([A-Za-z0-9_$]+)\s*:\s*(?:\([^)]*\)|[a-z]+)\s*=>|case\s+'([A-Za-z0-9_]+)'\s*:)/;
for (const f of files) {
  const lines = fs.readFileSync(ROOT + '/src/app/' + f, 'utf8').split('\n');
  let fn = '(top)', fnInd = 99, sub = '';
  lines.forEach((ln, i) => {
    const m = ln.match(DEF);
    if (m) { const ind = m[1].length, name = m[2] || m[3] || m[4] || m[5] || (m[6] ? 'case ' + m[6] : null);
      if (name && ind <= 4) { fn = name; fnInd = ind; sub = ''; } else if (name && ind <= 6 && m[6]) sub = name; }
    const lits = [];
    ln.replace(/'((?:[^'\\]|\\.){2,400})'/g, (x, a) => { lits.push(a.replace(/\\'/g, "'")); return x; });
    ln.replace(/"((?:[^"\\]|\\.){2,400})"/g, (x, a) => { lits.push(a); return x; });
    ln.replace(/`((?:[^`\\]|\\.){2,4000})`/g, (x, a) => { a.split(/\$\{[^}]*\}|<[^>]*>/).forEach((y) => lits.push(y)); return x; });
    ln.replace(/>([^<>{}$`]{2,600})</g, (x, a) => { lits.push(a); return x; });
    for (let s of lits) {
      s = s.replace(/\s+/g, ' ').trim(); if (!/[A-Za-z]{2}/.test(s)) continue;
      const parts = [s].concat(I.splitSentences(s));
      const keys = [...new Set(parts.map((p) => keyOf(p.trim())).filter(Boolean))];
      out.push({ file: f, fn: sub ? fn + '/' + sub : fn, line: i + 1, text: s, keys });
    }
  });
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
const byFn = {}; out.forEach((o) => { if (!o.keys.length) return; const k = o.file + ' :: ' + o.fn.split('/')[0]; byFn[k] = (byFn[k] || 0) + o.keys.length; });
Object.entries(byFn).sort().forEach(([k, n]) => console.log(n + '\t' + k));
console.error('literals ' + out.length + ', with a key ' + out.filter((o) => o.keys.length).length + ', keys reached ' + new Set(out.flatMap((o) => o.keys)).size + ' of ' + KEYS.size);
