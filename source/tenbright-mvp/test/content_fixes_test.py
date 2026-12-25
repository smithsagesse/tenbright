"""The 12 "fix first" findings of the content review (Dec 23, 2026), as the child sees them:
W0  every worksheet question that needs a picture or two numbers prints them (every skill, level and part of the sheet)
W4  cheat-sheet examples print every step
M4  four headings over a four-digit sum; M5 the bar's label hides the answer until it is given
G2  the wrong choices of "Why did that work?" come from the same grade or earlier
V2  no picture is wider than its card at 375, 760 and 1280 px, in questions and in lessons
R1  the Lantern Line says which way the spot is: no percentages, no comparison with an earlier warm-up"""
import pathlib, re, sys
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
fails, lines = [], []
def ok(c, m):
    print(('ok   ' if c else 'FAIL ') + m, flush=True)
    if not c: fails.append(m)
# questions whose facts are only in the picture (or, for sign questions, in the two numbers)
FACT = r"Which sign makes it true\?$|at the arrow|do the blocks show|fraction is shaded|these coins worth|the clock show|How many minutes past|long is the (crayon|pencil|ribbon)\?|squares cover the rectangle|is the star\?|Look at week|price highest|[Cc]ompare the \w+ and the|[Pp]ut the \w+ and the \w+ together|things are there in all|^How many \w+ are there\?|line plot|(inches|centimeters|inch) long\?|longer than \d+ (inches|centimeters)|measured in all|than the shortest one|inch long end to end|more liters into the jug|liters of water are in|degrees is this angle|squares longer is the|this fill the|What kind of angle|parallel or perpendicular"
def page(b, w=1280, h=900):
    pg = b.new_page(viewport={'width': w, 'height': h}); pg.emulate_media(reduced_motion='reduce'); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(URL); pg.wait_for_function('() => window.__tbWorkbook && window.TBEngine'); return pg, errs
def sheets(part):
    out = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg, errs = page(b)
        r = pg.evaluate("""([FACT, part]) => { const E = window.TBEngine, re = new RegExp(FACT), bad = {}; let n = 0, facts = 0, shown = 0;
          E.SKILL_ORDER.filter((_, i) => i % 3 === part).forEach((id) => E.WB_LEVELS.forEach((lv) => { for (let s = 1; s <= 12; s++) { window.__tbWorkbook(id, false, lv, s * 7919 + 1);
            document.querySelectorAll('.ws-page .ws-q').forEach((q) => { const t = [...q.querySelectorAll(':scope > .ws-prompt:not(.ws-sign), :scope > .ws-pip')].map((x) => x.textContent.trim()).join(' '); if (!t) return; n++;
              if (!re.test(t) || /The bar has \\d/.test(t) || /The (red|blue) ribbon is \\d/.test(t)) return; facts++;
              const pic = q.querySelector(':scope > .ws-pic'), sign = q.querySelector(':scope > .ws-sign');
              if (/Which sign/.test(t) ? !(sign && (sign.textContent.match(/\\d+/g) || []).length >= 2) : !(pic && pic.querySelector('*'))) (bad[id + ' ' + lv] = bad[id + ' ' + lv] || []).push(t);
              else shown++; }); } }));
          return { n, facts, shown, bad }; }""", [FACT, part])
        r['errs'] = errs; b.close(); return r
def fit(w):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg, errs = page(b, w, 1024)
        r = pg.evaluate("""() => { const E = window.TBEngine, bad = {}; let n = 0;
          const look = (id, where) => document.querySelectorAll('#app .model, #app .step-visual').forEach((e) => { n++; [e, ...e.querySelectorAll('.table-wrap')].forEach((x) => { const d = x.scrollWidth - x.clientWidth; if (d > 4) bad[id + ' ' + where] = Math.max(d, bad[id + ' ' + where] || 0); }); });
          E.SKILL_ORDER.forEach((id) => { const more = ['MU01', 'DA02', 'DA03', 'F401', 'F402', 'F404', 'F411', 'F503', 'F504'].includes(id) ? 14 : 4;
            for (let k = 0; k < more; k++) { window.__tbShow(id, 0); look(id, 'question'); }
            for (let k = 0; k < (more > 4 ? 4 : 1); k++) { window.__tbLesson(id); const f = (window.__tbSession().frames || []).length; for (let i = 0; i < f; i++) { window.__tbFrame(i); look(id, 'lesson'); } } });
          return { n, bad }; }""")
        r['errs'] = errs; b.close(); return r
with ThreadPoolExecutor(4) as ex:
    fs = [ex.submit(sheets, i) for i in range(3)]; fw = {w: ex.submit(fit, w) for w in (375, 760, 1280)}
    rs = [f.result() for f in fs]; ws = {w: f.result() for w, f in fw.items()}
bad = {k: v for r in rs for k, v in r['bad'].items()}
ok(sum(r['n'] for r in rs) > 40000 and sum(r['facts'] for r in rs) > 3000, 'W0: %d worksheet questions read, %d need a picture or two numbers' % (sum(r['n'] for r in rs), sum(r['facts'] for r in rs)))
ok(not bad, 'W0: every one of them prints what it needs: %d worksheets fail %s' % (len(bad), [(k, v[0]) for k, v in list(bad.items())[:8]]))
for w, r in ws.items(): ok(r['n'] > 1000 and not r['bad'], 'V2: at %d px every picture fits (%d looked at): %s' % (w, r['n'], r['bad']))
ok(not any(r['errs'] for r in rs + list(ws.values())), 'no page errors')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg, errs = page(b)
    # W4: the printed steps are the whole example: the last step's number is the answer and the parts before it are all there
    r = pg.evaluate("""() => { const E = window.TBEngine, bad = []; let n = 0;
      for (const region of [...new Set(E.SKILL_ORDER.map((id) => E.SKILLS[id].region))]) for (const g of [1, 2, 3, 4, 5]) { if (!E.SKILL_ORDER.some((id) => E.SKILLS[id].region === region && E.gradeOf(id) === g)) continue; window.__tbCheat(region, g, true);
        document.querySelectorAll('.cs-row').forEach((row) => { const ex = row.querySelector('.cs-ex'); if (!ex) return; n++; const t = ex.textContent;
          const m = /blocks show/.test(t) && /Together: ([\\d,]+)/.exec(t); if (m) { const parts = [...t.matchAll(/ is (\\d+)/g)].reduce((a, x) => a + +x[1], 0); if (parts !== +m[1]) bad.push(t); }
          const s = /(\\d+) ([+−×÷]) (\\d+) = \\?/.exec(t); if (s && /ones?:|tens?:/i.test(t) && !/ones?:/i.test(t)) bad.push(t);
          if (/Which sign/.test(t) && !ex.querySelector('.ws-ring')) bad.push(t); }); }
      return { n, bad }; }""")
    ok(r['n'] > 140 and not r['bad'], 'W4: %d cheat-sheet examples are complete: %s' % (r['n'], r['bad'][:3]))
    # W0 on paper: blocks and shading are background colours, which a browser prints only when the page asks for them
    pg.emulate_media(media='print')
    for sk, sel in (('PV03', '.ws-pic .hund'), ('F301', '.ws-pic .fcells i.on')):
        r = pg.evaluate("([id, sel]) => { for (let s = 1; s < 40; s++) { window.__tbWorkbook(id, false, 'practice', s * 31); const e = document.querySelector(sel); if (e) { const c = getComputedStyle(e); return [c.printColorAdjust || c.webkitPrintColorAdjust, c.backgroundImage !== 'none' || c.backgroundColor !== 'rgba(0, 0, 0, 0)', e.getBoundingClientRect().width > 4]; } } return null; }", [sk, sel])
        ok(r == ['exact', True, True], 'W0: %s prints its picture in colour: %s' % (sk, r))
    pg.emulate_media(media='screen')
    # M4
    heads = pg.evaluate("() => { const out = new Set(); for (let k = 0; k < 40; k++) { window.__tbShow('F404', 0); out.add([...document.querySelectorAll('.model table.pv th .pl-full')].map((x) => x.textContent).join(' ')); } return [...out]; }")
    ok(heads == ['THOUSANDS HUNDREDS TENS ONES'], 'M4: headings over a four-digit sum: %s' % heads)
    # M5: before the answer the label hides it
    lab = pg.evaluate("() => { const out = []; for (let k = 0; k < 60; k++) { window.__tbShow('F301', k % 4); out.push(document.querySelector('.model .flabel').textContent); } return out; }")
    ok(all('?' in x for x in lab), 'M5: the bar says ? until the question is answered: %s' % [x for x in lab if '?' not in x][:4])
    # G2: play right answers in every grade and read the choices
    why = pg.evaluate("""() => { const E = window.TBEngine, C = window.TBContent, bad = []; let n = 0; const app = document.querySelector('#app');
      const grades = {}; E.SKILL_ORDER.forEach((id) => { const s = C[id].strategy; grades[s] = Math.min(grades[s] || 9, E.gradeOf(id)); });
      for (const id of E.SKILL_ORDER) { for (let k = 0; k < 6; k++) { window.__tbPractice(id); const s = window.__tbSession(); let it = s.item; if (!it || it.format !== 'number' || it.skill !== id) continue; s.whyDone = false;
        s.entry = String(it.answer); const btn = app.querySelector('.checkbtn'); for (const d of String(it.answer)) { const x = app.querySelector(`.pad [data-d="${d}"]`); if (x) x.click(); } s.entry = String(it.answer); (app.querySelector('.checkbtn') || btn).click();
        if (s.why) { n++; s.why.options.forEach((o) => { if (grades[o] > E.gradeOf(id)) bad.push(id + ': ' + o); }); break; } } }
      return { n, bad }; }""")
    ok(why['n'] > 80 and not why['bad'], 'G2: %d "Why did that work?" questions offer choices from the grade or earlier: %s' % (why['n'], why['bad'][:4]))
    # R1
    seen = []
    pg.evaluate("window.__tbView('map')")
    for goes in range(2):
        pg.evaluate("() => { const x = document.createElement('button'); x.dataset.act = 'lineStart'; document.querySelector('#app main').appendChild(x); x.click(); }")
        for i in range(5):
            r = pg.evaluate("""(f) => { const L = window.__tbSession().line, li = L.items[L.i], span = li.hi - li.lo; if (li.target + span * f > li.hi || li.target + span * f < li.lo) f = -f; /* near an end of the line, miss toward the other side */ L.placed = li.target + span * f; const right = li.target > L.placed; const b = document.querySelector('[data-act="lineCheck"]'); b.disabled = false; b.click(); const t = document.querySelector('.bubble').innerText; document.querySelector('[data-act="lineNext"]').click(); return [t, right]; }""", [0, .07, -.07, .3, -.3][i])
            seen.append(r[0]); ok(i == 0 or ('to the right' if r[1] else 'to the left') in r[0], 'R1: %s' % r[0])
        end = pg.locator('main').inner_text(); seen.append(end)
        ok('You found 5 spots on the line.' in end, 'R1: the warm-up ends with what the child did')
        pg.evaluate("window.__tbView('map')")
    ok(not any(re.search(r'%|percent|average|recent|sharper|last time', x) for x in seen), 'R1: no percentages and no comparison: %s' % [x for x in seen if '%' in x][:2])
    ok(not errs, 'no page errors: %s' % errs[:3]); b.close()
print('ALL PASS' if not fails else '%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
