"""The 28 "polish" findings of the content review (approved Dec 23, 2026), as the child sees them:
W2 W7 W10 printed sheets: commas in long numbers, "Write" and never "Type", a drawing task that fits the numbers
W3 the print line says who it is for; W5 cheat-sheet numbers print whole; V6 no empty hundreds box for a number under 100
V10 a number sentence stays on one line; V11 the hint picture stands out; V14 Jar A first; V15 one keypad; R8 R17 R19 R20 lines"""
import pathlib, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
fails = []
def ok(c, m):
    print(('ok   ' if c else 'FAIL ') + m, flush=True)
    if not c: fails.append(m)
def page(p, w, h, media='screen'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(viewport={'width': w, 'height': h}); pg.emulate_media(media=media, reduced_motion='reduce')
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(URL); pg.wait_for_function('() => window.__tbWorkbook && window.TBEngine'); return b, pg, errs
ONE = """() => { const bad = []; let n = 0, small = 99; TBEngine.SKILL_ORDER.forEach((id) => { for (let k = 0; k < 8; k++) { __tbShow(id, 0); const q = document.querySelector('.prompt.one-line'); if (!q) continue; n++;
  const f = parseFloat(getComputedStyle(q).fontSize); small = Math.min(small, f); if (getComputedStyle(q).whiteSpace !== 'nowrap' || q.scrollWidth > q.clientWidth + 1) bad.push(id + ' ' + q.textContent); } }); return [n, small, bad.slice(0, 6)]; }"""
def oneline(w):
    with sync_playwright() as p: b, pg, errs = page(p, w, 900); r = pg.evaluate(ONE); b.close(); return w, r, errs
SHEETS = """([part, of]) => { const E = TBEngine, bad = {}, draw = new Set(); let n = 0; const add = (k, v) => { (bad[k] = bad[k] || []).length < 4 && bad[k].push(v); };
  E.SKILL_ORDER.forEach((id, i) => { if (i % of !== part) return; E.WB_LEVELS.forEach((l, j) => { for (let s = 0; s < 3; s++) { __tbWorkbook(id, true, l, 77 + j + 500 * s); const k = document.querySelector('#wb-key'); if (k && !document.querySelector('.ws-key')) k.click(); n++;
    const t = [...document.querySelectorAll('.ws-page')].map((x) => x.innerText).join('\\n'), v = t.match(/\\b(Type|Tap|Click|Press) .{0,30}/); if (v) add('type', id + ' ' + v[0]);
    const key = document.querySelector('.ws-key').innerText, big = key.match(/(^|[^\\d.,])\\d{5,}(?!\\.?\\d)/); if (big) add('comma', id + ' ' + big[0]);
    const p = E.worksheetPlan(id, l, 77 + j + 500 * s).draw, m = p.model || {}, task = (t.match(/Draw (a box|thousands|hundreds|tens and ones|the rectangle)[^\\n]*/) || [''])[0]; if (task) draw.add(task.split(' ').slice(0, 3).join(' '));
    if (/^Draw tens and ones/.test(task) && Math.max(m.a || 0, m.b || 0, 100 * (m.h || 0)) >= 100) add('draw', id + ' ' + p.prompt); if (/^Draw the rectangle/.test(task) && Math.max(p.a || 0, p.b || 0) > 12) add('draw', id + ' ' + p.prompt);
    const parts = /split into parts: ([\\d, and]+)\\./.exec(task); if (parts) { const sum = parts[1].match(/\\d+/g).reduce((a, x) => a + +x, 0); if (!String(p.prompt).replace(/,/g, '').match(/\\d+/g).map(Number).includes(sum)) add('parts', id + ' ' + p.prompt + ' ' + task); }
  } }); }); return [n, bad, [...draw]]; }"""
def sheets(i):
    with sync_playwright() as p: b, pg, errs = page(p, 816, 1056, 'print'); r = pg.evaluate(SHEETS, [i, 3]); b.close(); return r, errs
def rest():
    out = []
    with sync_playwright() as p:
        b, pg, errs = page(p, 375, 800)
        r = pg.evaluate("""() => { const bad = []; let n = 0; TBEngine.SKILL_ORDER.forEach((id) => { __tbLesson(id); const k = __tbSession().frames.length; for (let i = 0; i < k; i++) { __tbFrame(i); n++; const t = [...document.querySelectorAll('.blabel')].map((x) => x.textContent).join(' ') + ' ' + [...document.querySelectorAll('.blocks')].map((x) => x.getAttribute('aria-label')).join(' '); if (/\\b0 hundreds/.test(t)) bad.push(id + ' ' + t.slice(0, 60)); } }); return [n, bad.slice(0, 6)]; }""")
        out.append((r[0] > 600 and not r[1], 'V6: %d lesson pictures, no empty hundreds box: %s' % (r[0], r[1])))
        r = pg.evaluate("""() => { const lum = (c) => { const v = c.match(/[\\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
          __tbShow('C101', 0); const s = getComputedStyle(document.querySelector('[data-act="hint"] svg')).stroke; return [s, (lum(s) + .05) / (lum('rgb(48, 68, 138)') + .05)]; }""")
        out.append((r[1] >= 3, 'V11: the hint magnifier stands out from the button (%s, %.1f to 1)' % tuple(r)))
        r = pg.evaluate("""() => { const s = __tbGame('race', 5), r = TBEngine.makeRng(4), seen = []; [['F504', /\\./], ['F505', /\\./], ['C101', /^\\d+$/]].forEach(([id, re]) => { let it; for (let i = 0; i < 400; i++) { it = TBEngine.generate(id, r); if (it.format === 'number' && re.test(it.answer)) break; it = null; } if (!it) return;
            s.rounds[s.i] = { item: it, prompt: it.prompt, answer: it.answer }; __tbSetLang('en'); const k = [...document.querySelectorAll('.pad button')].map((x) => x.textContent); seen.push([id, k.length, k[11]]); }); return seen; }""")
        out.append((len(r) >= 2 and all(x[1] == 12 for x in r) and any(x[2] == '.' for x in r) and any(x[2] == 'C' for x in r), 'V15: the race keypad has 12 keys in 4 full rows: %s' % r))
        r = pg.evaluate("""() => { const c = __tbChild(); c.skills.FN07.status = 'mastered'; __tbView('map'); const m = document.querySelector('.map-universe').innerText; const ds = document.body.innerText; return [m.includes('Save, Spend, and Run Your Own Shop!'), !/Money smarts for/.test(m)]; }""")
        out.append((all(r), 'R20: the money heading says what is inside: %s' % r))
        r = pg.evaluate("""() => { const c = __tbChild(), D = 864e5, E = TBEngine, say = () => { __tbView('journal'); return document.querySelector('.journal .bubble').innerText; }, out = []; E.SKILL_ORDER.forEach((id) => { c.skills[id].masteredAt = null; if (/mastered|certified/.test(c.skills[id].status)) c.skills[id].status = 'practiced'; }); out.push(say());
            c.skills.C101.status = 'mastered'; c.skills.C101.masteredAt = Date.now() - 60 * D; out.push(say()); c.skills.C102.status = 'mastered'; c.skills.C102.masteredAt = Date.now() - D; out.push(say()); c.skills.C103.status = 'mastered'; c.skills.C103.masteredAt = Date.now() - D; out.push(say()); return out; }""")
        out.append(("Let's light one" in r[0] and r[1] == 'Look at everything you can do!' and r[2] == 'This month you learned 1 new thing!' and r[3] == 'This month you learned 2 new things!', 'R19: the journal sees what the child has done: %s' % r))
        out.append((not errs, 'no page errors: %s' % errs[:2])); b.close()
        b, pg, errs = page(p, 816, 1056, 'print')
        r = pg.evaluate("""() => { const E = TBEngine, bad = []; let n = 0; [...new Set(E.SKILL_ORDER.map((i) => E.SKILLS[i].region + ' ' + E.gradeOf(i)))].forEach((x) => { const [a, g] = x.split(' '); __tbCheat(a, +g, true); const li = document.querySelectorAll('.cs-row'), l = document.querySelector('.cs-list'); n++; const c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(l).font; /* the Number Hacks sheet writes its numbers inside the headings; number_hacks_test.py checks it fits */ if (l.classList.contains('nh-flow')) return; if (li.length > 9 && parseFloat(getComputedStyle(l).paddingLeft) < c.measureText('10. ').width + 4) bad.push(x); }); return [n, bad, document.querySelector('.wb-lead').textContent]; }""")
        out.append((r[0] > 20 and not r[1], 'W5: item numbers of 10 and more fit inside the page on %d cheat sheets: %s' % (r[0], r[1])))
        out.append((r[2] == 'For the grown-up: print this page, or save it as a PDF.', 'W3: the print line says who it is for: ' + r[2])); b.close()
    return out
with ThreadPoolExecutor(4) as ex:
    S = [ex.submit(sheets, i) for i in range(3)]; O = [ex.submit(oneline, w) for w in (375, 768, 1280)]; R = ex.submit(rest)
    for f in O: w, r, errs = f.result(); ok(r[0] > 300 and r[1] >= 20 and not r[2] and not errs, 'V10: at %d px all %d number sentences stay on one line (smallest %d px): %s' % (w, r[0], r[1], r[2]))
    rs = [f.result() for f in S]; n = sum(r[0] for r, _ in rs)
    for k, m in (('type', 'W7: no sheet asks a child to type or tap'), ('comma', 'W2: numbers of five digits or more have commas in the answer key'), ('draw', 'W10: a drawing task names every place, and no huge rectangle'), ('parts', 'W10: the parts of a box add up to a number in the problem')):
        b = [x for r, _ in rs for x in r[1].get(k, [])]; ok(n > 1300 and not b, '%s (%d sheets): %s' % (m, n, b[:4]))
    ok(len({x for r, _ in rs for x in r[2]}) >= 3 and not any(e for _, e in rs), 'W10: the drawing tasks cover %s' % sorted({x for r, _ in rs for x in r[2]}))
    for c, m in R.result(): ok(c, m)
if fails: print('FAILED: %d' % len(fails)); sys.exit(1)
print('All content polish screens passed')
