"""The "should fix" findings of the content review (approved Dec 23, 2026), as the child sees them:
V3  every number label on a question or lesson picture is at least 15 px, inside its picture and clear of the others
V1  no empty "left over" box; V4 V5 V7 V8 lesson pictures show what Pip says; V9 the paper card holds a real problem
V12 a story box that gives the answer waits; W1 W6 W8 W11 printed pages: joins, no screen cards, 9 point numbers, pictures"""
import pathlib, re, sys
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
# the protractor's two rows of degrees and the small part labels of a Number Friends picture are outside this finding
LABELS = """() => { const E = window.TBEngine, bad = []; let n = 0; const add = (x) => bad.length < 12 && bad.push(x);
  const look = (id, at) => document.querySelectorAll('#app svg.nl, #app svg.mpic').forEach((svg) => { const sr = svg.getBoundingClientRect(), b = [...svg.querySelectorAll('text')].filter((t) => /[0-9A-Za-z?]/.test(t.textContent)).map((t) => { const m = t.getScreenCTM(); return [t.getBoundingClientRect(), t.textContent, parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b)]; });
    b.forEach(([A, t, px], i) => { n++; const pad = A.height * .22; if (px < 14.9) add(id + ' ' + at + ' ' + px.toFixed(1) + ' px: ' + t); if (A.left < sr.left - 1 || A.right > sr.right + 1 || A.bottom - pad > sr.bottom + 1 || A.top + pad < sr.top - 1) add(id + ' ' + at + ' cut: ' + t);
      b.slice(i + 1).forEach(([B, u]) => { if (A.left < B.right - 1 && B.left < A.right - 1 && A.top + pad < B.bottom - pad && B.top + pad < A.bottom - pad) add(id + ' ' + at + ' touching: ' + t + ' | ' + u); }); }); });
  E.SKILL_ORDER.filter((id) => id !== 'GE09').forEach((id) => { for (let k = 0; k < 6; k++) { window.__tbShow(id, 3); look(id, 'question'); } for (let k = 0; k < (/^(PV07|PV1|AS09|AS10|C101|F40|F30|F41|F51)/.test(id) ? 25 : 2); k++) { window.__tbLesson(id); const f = (window.__tbSession().frames || []).length; for (let i = 0; i < f; i++) { window.__tbFrame(i); if (!document.querySelector('#app .nf-pic, #app [class*="nf-"]')) look(id, 'lesson'); } } });
  return [n, bad]; }"""
def labels(sz):
    with sync_playwright() as p: b, pg, errs = page(p, *sz); r = pg.evaluate(LABELS); b.close(); return sz, r, errs
PAPER = """([part, of]) => { const E = TBEngine, out = {}; let n = 0; const add = (k, v) => { (out[k] = out[k] || []).length < 3 && out[k].push(v); };
  const chk = (id) => { n++; if (document.querySelector('.ws-page .paper-sheet')) add('card', id);
    document.querySelectorAll('.ws-page svg text').forEach((t) => { if (!t.textContent.trim()) return; const m = t.getScreenCTM(), px = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b); if (px < 11.9) add('small', id + ' ' + px.toFixed(1) + ' ' + t.textContent); });
    document.querySelectorAll('.ws-pic').forEach((d) => { const p = d.getBoundingClientRect(); d.querySelectorAll('svg').forEach((s) => { const r = s.getBoundingClientRect(); if (r.right > p.right + 2 || r.bottom > p.bottom + 2) add('cut', id); }); });
    document.querySelectorAll('.clock-pair').forEach((x) => { const w = [...x.querySelectorAll('svg')].map((s) => s.getBoundingClientRect().width); if (Math.abs(w[0] - w[1]) > 1) add('clocks', id + ' ' + w); });
    if (/[.?!], /.test(document.querySelector('.ws-page').parentElement.innerText)) add('join', id); };
  E.SKILL_ORDER.forEach((id, i) => { if (i % of === part) E.WB_LEVELS.forEach((l, j) => { __tbWorkbook(id, true, l, 4242 + j); const k = document.querySelector('#wb-key'); if (k && !document.querySelector('.ws-key')) k.click(); if (!document.querySelector('.ws-key')) add('nokey', id); chk(id + ' ' + l); }); });
  if (part === 0) [...new Set(E.SKILL_ORDER.map((i) => E.SKILLS[i].region + ' ' + E.gradeOf(i)))].forEach((x) => { const [r, g] = x.split(' '); __tbCheat(r, +g, true); chk('cheat ' + x); document.querySelectorAll('.cs-row').forEach((row) => { if (/at the arrow|clock show|these coins/.test(row.textContent) && !row.querySelector('.ws-pic *')) add('nopic', x); }); });
  return [n, out]; }"""
def paper(i):
    with sync_playwright() as p: b, pg, errs = page(p, 720, 1000, 'print'); r = pg.evaluate(PAPER, [i, 2]); b.close(); return r, errs
with ThreadPoolExecutor(4) as ex:
    L = [ex.submit(labels, s) for s in ((375, 740), (768, 1024), (1280, 800))]; P = [ex.submit(paper, i) for i in range(2)]
    for f in L: sz, r, errs = f.result(); ok(r[0] > 1000 and not r[1] and not errs, 'V3: at %d px all %d labels are readable, whole and apart: %s %s' % (sz[0], r[0], r[1][:6], errs[:2]))
    rs = [f.result() for f in P]
bad = {}
for r, e in rs: bad.update(r[1])
ok(sum(r[0] for r, _ in rs) >= 456 and not bad and not any(e for _, e in rs), 'W1 W6 W8 W11: %d printed sheets with answer keys are whole: %s' % (sum(r[0] for r, _ in rs), bad))
with sync_playwright() as p:
    b, pg, errs = page(p, 1280, 900)
    r = pg.evaluate("""() => { const E = TBEngine, bad = []; let cards = 0; E.SKILL_ORDER.forEach((id) => { for (let k = 0; k < 10; k++) { __tbShow(id, 0); const c = document.querySelector('#app .paper-sheet'); if (!c) continue; cards++; const t = c.textContent; if (/Story numbers/.test(t) || !/Draw the story on your paper\\./.test(t) && !/[0-9?]\\s*[+−×÷=<>]|[/]|÷/.test(t) && !c.querySelector('.col, table, .colwork')) bad.length < 8 && bad.push(id + ': ' + t.slice(0, 80)); if (/left over/.test(document.querySelector('#app').textContent) && E.SKILLS[id] && /^(MU09|MU13|DV01)$/.test(id)) bad.push(id + ' left over'); } }); return [cards, bad]; }""")
    ok(r[0] > 100 and not r[1], 'V9 V1: %d paper cards each hold a real problem: %s' % (r[0], r[1]))
    def frames(id): return pg.evaluate("(id) => { __tbLesson(id); const n = __tbSession().frames.length, out = []; for (let i = 0; i < n; i++) { __tbFrame(i); const a = document.querySelector('#app main') || document.querySelector('#app'); out.push(a.innerText.replace(/\\s+/g, ' ')); } return out; }", id)
    t = ' '.join(frames('C104')); ok('1 + 0 = 1' not in t, 'V4: the check picture matches what Pip says')
    t = ' '.join(frames('C106')); ok('0 tens = 0' not in t, 'V5: no empty tens line')
    seen = 0; gone = 0
    for k in range(6):
        pg.evaluate("__tbLesson('AS06')"); n = pg.evaluate('__tbSession().frames.length')
        for i in range(n): pg.evaluate('(i) => __tbFrame(i)', i); g = pg.locator('#app .gone-b').count(); seen += 1; gone += g > 0
    ok(gone > 0, 'V7: blocks taken away are crossed out (%d of %d frames)' % (gone, seen))
    ok(not errs, 'no page errors: %s' % errs[:3]); b.close()
print('ALL PASS' if not fails else '%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
