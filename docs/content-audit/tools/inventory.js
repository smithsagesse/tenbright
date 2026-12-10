// Stage 2: every translated phrase (the app's text templates) with every place it appears.
const fs = require('fs');
const ROOT = process.argv[2], OUT = process.argv[3];
const I = require(ROOT + '/src/i18n.js'); global.TBi18n = I;
const LANGS = ['es', 'fr', 'ht', 'zh', 'ar', 'ko'];
for (const l of LANGS) eval(fs.readFileSync(ROOT + '/src/i18n/' + l + '.js', 'utf8'));
const E = require(ROOT + '/src/engine.js'), C = require(ROOT + '/src/content.js'), X = require(ROOT + '/src/explain.js');
const ST = require(ROOT + '/src/strategies.js');
const KEYS = Object.keys(I.DICT.es);
for (const l of LANGS) { const k2 = Object.keys(I.DICT[l]); if (k2.length !== KEYS.length) throw new Error('key count differs ' + l + ' ' + k2.length); }
const KS = new Set(KEYS);
const REG = { meadows: 'Place Value Peaks', river: 'Addition Adventure', orchard: 'Multiplication Mountain', falls: 'Fraction Forest', docks: 'Decimal Docks', shapes: 'Geometry Galaxy', workshop: 'Measurement Workshop', clock: 'Time Tower', village: 'Pattern Palace', market: 'Money Mission', bridge: 'Word Problem Bridge' };
const where = {}, ex = {}, nokey = {};
const keyOf = (t) => { for (const v of [t, t.replace(/^A clue! /, ''), t.replace(/^(Right!|Yes!|Here is how\.|Here is why:) /, ''), t.replace(/[.:]$/, '')]) { const k = I.patternOf(v).key; if (KS.has(k)) return k; } return null; };
// the app's own translator decides which phrases a text uses: record every phrase it looks up, and every sentence it misses
let CUR = null; const ORIG = I.DICT.es;
I.DICT.es = new Proxy(ORIG, { get(t, k) { if (CUR && typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k)) { (where[k] = where[k] || new Set()).add(CUR.place); if (!ex[k] || CUR.text.length < ex[k].length) ex[k] = CUR.text; } return t[k]; } });
function feed(s, place, track) {
  if (typeof s !== 'string') return; s = s.replace(/\s+/g, ' ').trim(); if (!/[A-Za-z]{2}/.test(s)) return;
  I.misses.clear(); for (const q of [s].concat(I.splitSentences(s).map((x) => x.trim()).filter(Boolean))) { CUR = { place, text: q }; I.t(q, 'es'); } CUR = null;
  if (track) for (const m of I.misses) { (nokey[m] = nokey[m] || new Set()).add(place); }
}
function deep(o, place, track, d = 0) { if (d > 6 || o == null) return; if (typeof o === 'string') return feed(o, place, track);
  if (Array.isArray(o)) return o.forEach((x) => deep(x, place, track, d + 1)); if (typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!/^(svg|html|d|path|cls|id|kind|type|key|skill|skills|act|icon|art|color|obj)$/.test(k)) deep(v, place, track, d + 1); }
const R = E.makeRng(9090);
const sk = (id) => { const S = E.SKILLS[id]; return (REG[S.region] || S.region) + ' — ' + S.name + ' (G' + E.gradeOf(id) + ', ' + id + ')'; };
// skills: names, lessons, questions, steps, plain words, story, missing step, Pip's mistake, real life, worksheets
for (const id of E.SKILL_ORDER) {
  const where1 = sk(id);
  feed(E.SKILLS[id].name, 'Skill name | ' + where1, true);
  const c = C[id] || {}; ['hook', 'nudge', 'strategy', 'history'].forEach((f) => feed(c[f], 'Lesson ' + f + ' | ' + where1, true)); (c.teach || []).forEach((t) => feed(t, 'Lesson teaching | ' + where1, true));
  feed(c.home, 'Grown-ups: home activity | ' + where1, true);
  if (E.USE_REAL[id]) feed(E.USE_REAL[id], 'Where will I use this? | ' + where1, true);
  for (let i = 0; i < 300; i++) {
    let it; try { it = E.generate(id, R); } catch (e) { continue; }
    feed(it.prompt, 'Question | ' + where1, true); if (it.setting) feed(it.setting, 'Question | ' + where1, true);
    (it.steps || []).forEach((s) => feed(s, 'Worked steps | ' + where1, true));
    if (it.textChoices) (it.choices || []).forEach((x) => feed(String(x), 'Answer choices | ' + where1, true));
    if (it.model) deep(it.model, 'Picture description | ' + where1, false);
    try { const x = X.explain(it); if (x) deep(x, 'Lesson in plain words | ' + where1, true); } catch (e) {}
    if (i < 40) { try { deep(E.makeTransfer(id, R), 'Story question | ' + where1, true); } catch (e) {} try { deep(E.makeStepFill(id, R), 'Missing step | ' + where1, true); } catch (e) {} try { deep(E.useIt(id, R), 'Where will I use this? | ' + where1, true); } catch (e) {} }
    if (i < 25) { try { deep(E.makeMistake(id, R), "Fix Pip's mistake | " + where1, true); } catch (e) {} }
  }
  for (const lv of (E.WB_LEVELS || [])) for (let sd = 1; sd <= 3; sd++) { try { deep(E.worksheetPlan(id, lv.id || lv, sd), 'Worksheet (printed) | ' + where1, true); } catch (e) {} }
}
Object.values(E.MISCONCEPTIONS).forEach((m) => { feed(m.clue, 'Clue after a wrong answer', true); feed(m.name, 'Grown-ups: mistake names', true); feed(m.parent, 'Grown-ups: mistake patterns', true); });
Object.values(E.PIP_DID || {}).forEach((s) => feed(s, "Fix Pip's mistake", true));
Object.entries(E.GAMES).forEach(([gid, g]) => { feed(g.name, 'Game | ' + g.name, true); feed(g.what, 'Game | ' + g.name, true);
  for (let lv = 1; lv <= 3; lv++) for (let i = 0; i < 150; i++) { try { deep(E.gameRound(gid, lv, R), 'Game | ' + g.name, true); } catch (e) {} } });
try { for (let i = 0; i < 60; i++) { deep(E.raceRounds('race', E.SKILL_ORDER.slice(0, 60), R), 'Game | Races', true); } } catch (e) {}
Object.entries(E.ADVENTURES).forEach(([aid, A]) => { const w = 'Money adventure | ' + A.name; feed(A.name, w, true); feed(A.idea, w, true); feed(A.real, w, true); feed(A.home, 'Grown-ups: home activity | ' + A.name, true);
  for (let i = 0; i < 60; i++) { try { deep(E.adventure(aid, R), w, true); } catch (e) {} if (A.explainer) { try { deep(E.adventureExplainer(aid, R), w + ' (explainer)', true); } catch (e) {} } } });
Object.entries(E.PROJECTS).forEach(([pid, P]) => { const w = 'Build Lab | ' + P.name; deep(P, w, true); for (let i = 0; i < 60; i++) { try { deep(E.project(pid, R), w, true); } catch (e) {} } });
(E.GROWTH_MODES || []).forEach((m) => (E.GROWTH_STARTS || []).forEach((s) => (E.GROWTH_TENTHS || []).forEach((t) => { try { deep(E.growthQuiz(m.id || m, s, t), 'Growth Lab', true); } catch (e) {} })));
(E.LOAN_AMOUNTS || []).forEach((P) => (E.LOAN_TENTHS || []).forEach((t) => (E.LOAN_PAYS || []).forEach((_, k) => { try { deep(E.loanQuiz(P, t, k), 'Loan Lab', true); } catch (e) {} })));
(E.QUEST_ORDER || []).forEach((q) => { const w = 'Maker Island | ' + ((E.ISLAND_QUESTS[q] || {}).name || q); deep(E.ISLAND_QUESTS[q], w, true);
  for (let i = 0; i < 30; i++) { try { const Q = E.islandQuest(q, R); deep(Q, w, true); const g = E.islandNew(); deep(E.islandCheck(Q, g), w, true); deep(E.islandFollow(Q, { n: 12, a: 3, b: 4, pairs: 3, len: (Q.p || {}).len }), w, true); } catch (e) {} } });
deep(E.MAKER_BADGES, 'Badges', true);
(E.PATH_KINDS || []).forEach((k, j) => { for (let i = 0; i < 40; i++) { try { const pz = E.pathPuzzle(j, R); deep(pz, "Pip's Path", true); deep(E.pathCheck(pz, []), "Pip's Path", true); } catch (e) {} } });
(E.SHAPE_ACT_ORDER || []).forEach((a) => { const w = 'Shape Lab | ' + E.SHAPE_ACTS[a].name; deep(E.SHAPE_ACTS[a], w, true); for (let i = 0; i < 30; i++) { try { deep(E.slRounds(a, R), w, true); } catch (e) {} } });
deep(E.SL_CLUES, 'Shape Lab', true); deep(E.SL_SORTS, 'Shape Lab', true); try { (E.SL_SOLIDS || []).forEach((s) => deep(E.slSolidFacts(s), 'Shape Lab | Shape Explorer', true)); } catch (e) {}
deep(E.WAYS, 'Math Tricks: Another way', true);
(E.WAYS_PILOT || []).forEach((id) => { for (let i = 0; i < 30; i++) { try { deep(E.makeTeach(id, R), 'Math Tricks: Teach Pip', true); } catch (e) {} try { deep(E.makeNames(id, R, { mul: i % 2 }), 'Math Tricks: Many names', true); } catch (e) {} try { deep(E.ways(E.generate(id, R)), 'Math Tricks: Another way', true); } catch (e) {} } });
deep(E.UNDERSTANDING, 'Grown-ups: understanding states', true);
ST.LIST.forEach((x) => feed(x.name, 'Grown-ups: strategy library', true));
// app screens: literal text by file and function (stage 1), test-only file left out
const SECT = JSON.parse(fs.readFileSync(process.argv[4], 'utf8'));
const lits = JSON.parse(fs.readFileSync(process.argv[5], 'utf8'));
lits.forEach((o) => { if (o.file.startsWith('31-')) return; const fn = o.fn.split('/')[0]; const sec = SECT[o.file + '::' + fn] || SECT[o.file] || ('Screen | ' + o.file);
  CUR = { place: sec, text: o.text }; I.t(o.text, 'es'); for (const p of I.splitSentences(o.text)) { CUR = { place: sec, text: p.trim() }; I.t(p.trim(), 'es'); } CUR = null; });
// strategy library body: English only, grown-ups
const stratRows = []; ST.LIST.forEach((x) => Object.entries(x).forEach(([f, v]) => { if (typeof v === 'string' && /[a-z]{3} /.test(v) && !['id', 'status', 'origin'].includes(f)) stratRows.push({ name: x.name, field: f, text: v }); else if (Array.isArray(v)) v.forEach((y) => { if (typeof y === 'string' && /[a-z]{3} /.test(y)) stratRows.push({ name: x.name, field: f, text: y }); }); }));
const rows = KEYS.map((k, i) => ({ n: i + 1, key: k, example: ex[k] || null, where: [...(where[k] || [])].sort(), tr: Object.fromEntries(LANGS.map((l) => [l, I.DICT[l][k]])) }));
fs.writeFileSync(OUT, JSON.stringify({ rows, nokey: Object.entries(nokey).map(([t, s]) => ({ text: t, where: [...s].sort() })), strat: stratRows }));
console.error('keys ' + KEYS.length + ', placed ' + rows.filter((r) => r.where.length).length + ', unplaced ' + rows.filter((r) => !r.where.length).length + ', sentences with no key ' + Object.keys(nokey).length + ', strategy body ' + stratRows.length);
