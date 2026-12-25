#!/usr/bin/env python3
"""No screen shows an English phrase in another language (Dec 25, 2026).
translation_gaps_test.py checks what Pip and Zuri say; buttons, bubbles and headings were not covered, and "Thank you for fixing
my mistake!" had shown in English since v22. This opens every screen in Spanish with the page-script extractor and lists each phrase
the app could not translate. The other five languages are checked for the same phrase list."""
import http.server, pathlib, shutil, sys, tempfile, threading, functools
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
KNOWN = {'Consent recorded': 'the sample parent record in this run has a made-up notice version ("old")'}
fails = 0
def check(name, ok, detail=''):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ': ' + str(detail)[:900])); fails += not ok
tmp = pathlib.Path(tempfile.mkdtemp()); shutil.copytree(ROOT / 'dist', tmp / 'd', ignore=shutil.ignore_patterns('audio', 'sounds'))
f = tmp / 'd/test.html'; h = f.read_text(encoding='utf8')
a = 'function speak(text, onDone, force) {'; b = 'if (BOOT_LANG === true) render();'; b = '/*SELFTEST-END*/' if h.count('/*SELFTEST-END*/') == 1 else b
assert h.count(a) == 1 and h.count(b) == 1
f.write_text(h.replace(a, a + ' if (text && window.__xSpoke) { window.__xSpoke(text); I.t(text); }').replace(b, (ROOT.parent.parent / 'docs/content-audit/pages/extract.js').read_text(encoding='utf8') + '\n' + b), encoding='utf8')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, *x): pass  # a closed tab drops its last download
srv = Srv(('127.0.0.1', 0), functools.partial(Q, directory=str(tmp / 'd'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/test.html#selftest' % srv.server_port
def run(job):
    part, ids = job
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = br.new_page(); pg.set_default_timeout(560000); pg.goto(URL)
        if part == 'ids': r = pg.evaluate("async () => { for (const l of ['es','fr','ht','zh','ar','ko']) await TBi18n.ensure(l); const D = TBi18n.DICT, es = Object.keys(D.es); return [window.__xIds(), Object.fromEntries(['fr','ht','zh','ar','ko'].map((l) => [l, es.filter((k) => !D[l][k]).concat(Object.keys(D[l]).filter((k) => !D.es[k]))]))]; }")
        else:
            lang = pg.evaluate("() => window.__xLang('es')"); n = pg.evaluate('([p, i]) => JSON.parse(window.__xRun(p, i)).length', [part, ids])
            r = [lang, n, pg.evaluate('() => window.__gap'), pg.evaluate("() => { TBi18n.t('Zzyzx wuggle flarp today.'); return 'Zzyzx wuggle flarp today.' in window.__gap; }")]
        br.close(); return r
try:
    ids, other = run(('ids', None))
    for l, d in other.items(): check('%s has the same phrases as Spanish' % l, not d, d[:6])
    jobs = [('other', None)] + [('skills', ids[i::12]) for i in range(12)]
    with ThreadPoolExecutor(3) as ex: res = list(ex.map(run, jobs))
finally: srv.shutdown(); shutil.rmtree(tmp)
gap = {}
for r in res:
    for k, v in r[2].items(): gap.setdefault(k, v[1])
real = {k: v for k, v in gap.items() if not any(k.startswith(x) for x in KNOWN)}; pages = sum(r[1] for r in res)
check('every screen ran in Spanish (%d pages)' % pages, all(r[0] == 'es' for r in res) and pages > 1400, [r[:2] for r in res])
check('a phrase with no translation would be caught', all(r[3] for r in res))
check('no phrase on any screen is left in English', not real, list(real.items())[:15])
print('%d failed' % fails if fails else 'All screen translation checks passed'); sys.exit(1 if fails else 0)
