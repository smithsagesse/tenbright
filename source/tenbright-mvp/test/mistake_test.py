"""Fix Pip's mistake, for every skill that offers it: choose what went wrong, answer wrong, then right, and go on.
The place-value question (PV04) used to freeze after the first choice, because its picture data was not passed along."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
fails = []
def ok(c, m):
    print(('ok   ' if c else 'FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('() => window.__tbShowMistake')
    out = pg.evaluate("""() => { const E = window.TBEngine, bad = [], app = document.querySelector('#app'); let n = 0, want = 0;
      const q = (s) => app.querySelector(s), type = (v) => { for (let k = 0; k < 12; k++) q('[data-act="del"]').click(); for (const d of String(v)) q(`.pad [data-d="${d}"]`).click(); q('.checkbtn').click(); };
      for (const id of E.SKILL_ORDER) for (let r = 0; r < 4; r++) { if (!E.makeMistake(id, E.makeRng(r + 1))) continue; let step = 'open'; want++;
        try { // the engine now and then finds no mistake to show (the app then asks an ordinary question): draw again
          for (let k = 0; k < 20; k++) { try { window.__tbShowMistake(id); break; } catch (e) { if (window.__tbSession().item || k === 19) throw e; } }
          const s = window.__tbSession(), it = s.item; n++;
          step = 'choose a reason'; q(r % 2 ? `[data-act="mwhy"][data-k="${it.mis}"]` : '[data-act="mwhy"]').click(); if (!q('.pad')) throw Error('no number pad');
          if (r > 1 && [...String(it.wrong)].every((d) => q(`.pad [data-d="${d}"]`))) { step = 'wrong answer'; type(it.wrong); if (!q('.feedback')) throw Error('no clue'); }
          step = 'right answer'; type(it.answer); if (!s.feedback || !s.feedback.ok) throw Error('right answer not accepted');
        } catch (e) { bad.push(id + ' at ' + step + ': ' + e.message); } }
      return { n, want, bad }; }""")
    ok(out['want'] > 300 and out['n'] == out['want'], "Fix Pip's mistake opened %d of %d times" % (out['n'], out['want']))
    ok(not out['bad'], 'every one goes from reason to answer: %s' % out['bad'][:6])
    pg.evaluate("() => window.__tbShowMistake('PV04')"); pg.locator('[data-act="mwhy"]').first.click(); pg.wait_for_timeout(150)
    ok(pg.locator('.pad button').count() >= 10, 'PV04: the number pad shows after choosing what went wrong')
    ok(pg.locator('.model table').count() >= 1, 'PV04: the place-value chart shows with the question')
    ok(not errs, 'no page errors: %s' % errs[:3]); b.close()
print('ALL PASS' if not fails else '%d FAILED' % len(fails)); sys.exit(1 if fails else 0)
