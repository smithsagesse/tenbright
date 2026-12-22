// Finds worksheet questions that print without the picture holding their facts, so they cannot be answered on paper.
// node worksheet_facts.js <tenbright-mvp> <out.json>
const fs = require('fs'), root = process.argv[2], E = require(root + '/src/engine.js'), src = fs.readFileSync(root + '/src/app/29b-workbook.js', 'utf8');
const set = (n) => new Set(eval(new RegExp('const ' + n + ' = new Set\\((\\[.*?\\])\\)').exec(src)[1])), A = set('WB_PIC'), B = set('WB_PIC_IF_NEEDED');
const dg = (s) => (String(s).match(/\d+/g) || []).length;
const need = (it) => !!(it.model && (A.has(it.model.type) || (B.has(it.model.type) && dg(it.prompt) < 2))), story = (it) => !!(it.model && A.has(it.model.type)) && dg(it.prompt) < 2;
// questions whose facts are only in the picture
const FACT = /Which sign makes it true\?$|at the arrow|do the blocks show|fraction is shaded|these coins worth|the clock show|How many minutes past|long is the (crayon|pencil|ribbon)\?|squares cover the rectangle|is the star\?|Look at week|price highest|[Cc]ompare the \w+ and the|[Pp]ut the \w+ and the \w+ together|things are there in all|^How many \w+ are there\?|line plot|(inches|centimeters|inch) long\?|longer than \d+ (inches|centimeters)|measured in all|than the shortest one|inch long end to end|more liters into the jug|liters of water are in|degrees is this angle|squares longer is the|this fill the|What kind of angle|parallel or perpendicular/;
const bad = (it, printed) => !printed && FACT.test(String(it.prompt).trim()) && !/The bar has \d/.test(it.prompt) && !/The (red|blue) ribbon is \d/.test(it.prompt) && !(/Which sign/.test(it.prompt) && dg(it.prompt) >= 2);
const out = {}, tot = [0, 0];
for (const id of E.SKILL_ORDER) for (const l of ['foundation', 'practice', 'challenge']) { let sheets = 0, q = 0, ex = new Set(), n = 0;
  for (let s = 1; s <= 40; s++) { const p = E.worksheetPlan(id, l, s); let b = 0;
    const go = (list, f) => (list || []).forEach((it) => { n++; if (bad(it, f(it))) { b++; ex.add(it.prompt); } });
    go(p.own, need); go(p.guided, need); go(p.real, story);
    go(p.think.filter((x) => x.it && x.kind !== 'names').map((x) => ({ prompt: x.it.base ? x.it.base.prompt : x.it.prompt, model: x.it.model })), () => false);
    q += b; if (b) sheets++; }
  tot[0] += n; tot[1] += q; if (q) out['W-' + id + '-' + l] = { sheets: Math.round(sheets / 0.4), each: +(q / 40).toFixed(1), of: +(n / 40).toFixed(1), ex: [...ex].slice(0, 3) }; }
fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.log(Object.keys(out).length, 'worksheets', tot);
for (const k in out) if (/practice/.test(k)) console.log(k, JSON.stringify(out[k]));
