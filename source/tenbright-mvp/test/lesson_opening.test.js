// A lesson never says the same sentence twice in a row (owner, Dec 24, 2026: PV05, AS03, WP02 and PV04 did).
// The guide says the opening line, then the teaching lines; checked in English and in every language file.
const C = require('../src/content.js'), fs = require('fs'), path = require('path');
const content = C.CONTENT || C.content || C, dir = path.join(__dirname, '../src/i18n');
let checks = 0; const bad = [];
const ok = (c, m) => { checks++; if (!c) bad.push(m); };
const parts = (s) => String(s).split(/(?<=[.!?。！？؟])\s*/).map((x) => x.trim()).filter(Boolean);
// near repeats count too: PV04 said "Every digit sits in a place" and then "Each digit sits in a place"
const plain = (s) => s.toLowerCase().replace(/\bevery\b/g, 'each').replace(/[^\p{L}\p{N}+−×÷= ]/gu, '').trim();
const ids = Object.keys(content).filter((id) => content[id] && content[id].hook && Array.isArray(content[id].teach));
ok(ids.length >= 152, 'only ' + ids.length + ' lessons found');
const twice = (lang, tr) => ids.forEach((id) => {
  const c = content[id], said = [c.hook, ...c.teach].map(tr).flatMap(parts);
  const at = said.findIndex((s, i) => i && plain(s) === plain(said[i - 1]));
  ok(at < 0, lang + ' ' + id + ' says twice in a row: ' + said[at]);
});
twice('en', (s) => s);
fs.readdirSync(dir).filter((f) => /^[a-z]{2}\.js$/.test(f)).forEach((f) => {
  const src = fs.readFileSync(path.join(dir, f), 'utf8'), map = {};
  for (const m of src.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")/gm)) map[JSON.parse(m[1])] = JSON.parse(m[2]);
  ok(Object.keys(map).length > 7000, f + ': phrases not read');
  ['PV04', 'PV05', 'AS03', 'WP02'].forEach((id) => ok(map[content[id].hook], f + ' has no translation for the opening of ' + id));
  twice(f.slice(0, 2), (s) => map[s] || s);
});
console.log(checks + ' checks, ' + bad.length + ' failed'); bad.forEach((b) => console.log('FAIL ' + b));
process.exit(bad.length ? 1 : 0);
