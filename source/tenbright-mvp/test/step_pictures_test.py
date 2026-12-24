"""The number sentence under a lesson picture is true and is the question's own (Dec 24, 2026: taking away within 20 showed
"Start at 15, count on 0." and "15 + 0 = 15" for 15 - 4). Every skill, many questions, every step's picture; and the cheat
sheets: a hack that says to start with the bigger number has an example that does. Run after build: python3 test/step_pictures_test.py"""
import pathlib
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
URL = (pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'test.html').as_uri() + '#selftest'
JS = """([part, of]) => { const E = TBEngine, bad = {}, d = document.createElement('div'); let n = 0, eq = 0; const add = (k, s) => { (bad[k] = bad[k] || []).push(s); };
  E.SKILL_ORDER.forEach((id, i) => { if (i % of !== part) return; const r = E.makeRng(88 + i); for (let q = 0; q < 40; q++) { const it = E.generate(id, r); if (it.format === 'build') continue;
    const simple = /^([\\d,]+) ([+−×÷]) ([\\d,]+) = \\?$/.exec(it.prompt);
    for (let k = 0; k < (it.steps || []).length; k++) { d.innerHTML = __tbStep(it, k); n++; const t = d.innerHTML.replace(/<[^>]+>/g, ' | ').replace(/(\\d),(?=\\d{3})/g, '$1');
      for (const m of t.matchAll(/(?<![\\d./=+−×÷] ?)(\\d+) ([+−×]) (\\d+) = (\\d+)(?![\\d./]| [+−×÷R])/g)) { eq++; const a = +m[1], b = +m[3], v = m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b; if (v !== +m[4]) add(id, 'false: ' + m[0] + ' for ' + it.prompt); }
      const c = /Start at (\\d+), count on (\\d+)\\./.exec(t); if (c && (+c[1] < +c[2] || +c[2] === 0 || it.op !== '+')) add(id, c[0] + ' for ' + it.prompt);
      if (simple && it.model && it.model.type === 'tenframe' && k === it.steps.length - 1 && !new RegExp('= ' + it.answer + '(?!\\\\d)').test(t)) add(id, 'the last picture does not say ' + it.answer + ': ' + t.trim() + ' for ' + it.prompt); } } });
  if (part === 0) [...new Set(E.SKILL_ORDER.map((i) => E.SKILLS[i].region + ' ' + E.gradeOf(i)))].forEach((x) => { const [r, g] = x.split(' '); __tbCheat(r, +g, true);
    document.querySelectorAll('.cs-row').forEach((row) => { const t = row.textContent, m = /Start at (\\d+) and count on (\\d+)/.exec(t); if (m && +m[1] < +m[2]) add('sheet ' + x, m[0]); }); });
  return [n, eq, bad]; }"""
def run(i):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); r = pg.evaluate(JS, [i, 3]); b.close(); return r + [errs]
with ThreadPoolExecutor(3) as ex: rs = list(ex.map(run, range(3)))
bad = {k: (len(v), v[0]) for r in rs for k, v in r[2].items()}; n = sum(r[0] for r in rs); eq = sum(r[1] for r in rs); errs = sum((r[3] for r in rs), [])
def ok(c, t): print(('ok   ' if c else 'FAIL ') + t); return c
a = [ok(not bad, 'step pictures and cheat sheets agree with their questions: %s' % list(bad.items())[:8]), ok(n > 9000 and eq > 1000, '%d pictures, %d number sentences read' % (n, eq)), ok(not errs, 'no page errors: %s' % errs[:2])]
assert all(a); print('All step picture checks passed')
