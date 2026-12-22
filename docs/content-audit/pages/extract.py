"""Page-by-page extraction: opens every page of a private copy of the test build in 6 browser tabs at once.
Usage: python3 extract.py <tenbright-mvp folder> <out.json>. Never writes to the app: the copy is in a temp folder."""
import sys, os, json, shutil, tempfile, subprocess, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
src, out = os.path.abspath(sys.argv[1]), sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__)); only = sys.argv[3:] 
tmp = tempfile.mkdtemp(); subprocess.run(['node', 'build.js'], cwd=src, check=True, stdout=subprocess.DEVNULL)
shutil.copytree(src + '/dist', tmp + '/d', ignore=shutil.ignore_patterns('audio', 'sounds')); f = tmp + '/d/test.html'; h = open(f, encoding='utf8').read()
a = 'function speak(text, onDone, force) {'; b = '/*SELFTEST-END*/'
assert h.count(a) == 1, h.count(a)
b = b if h.count(b) == 1 else 'if (BOOT_LANG === true) render();'; assert h.count(b) == 1, b
h = h.replace(a, a + ' if (text && window.__xSpoke) window.__xSpoke(text);').replace(b, open(here + '/extract.js', encoding='utf8').read() + '\n' + b)
open(f, 'w', encoding='utf8').write(h)
port = '8791'; srv = subprocess.Popen([sys.executable, '-m', 'http.server', port, '--bind', '127.0.0.1'], cwd=tmp + '/d', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
def job(args):
    part, ids = args; t = time.time()
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = br.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.set_default_timeout(560000)
        pg.goto(f'http://127.0.0.1:{port}/test.html#selftest'); r = json.loads(pg.evaluate('([p, i]) => window.__xRun(p, i)', [part, ids])); br.close()
    print(part, len(ids or []), len(r), round(time.time() - t), 's', errs[:3], flush=True); return part, r
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = br.new_page(); pg.goto(f'http://127.0.0.1:{port}/test.html#selftest'); ids = pg.evaluate('window.__xIds()'); br.close()
    n = 8; jobs = [('other', None), ('pip', None), ('zuri', None)] + [('skills', ids[i::n]) for i in range(n)]
    if only: jobs = [j for j in jobs if j[0] in only]; jobs = [(a, b[:2] if b and 'few' in only else b) for a, b in jobs]
    with ThreadPoolExecutor(min(6, os.cpu_count() or 4)) as ex: res = list(ex.map(job, jobs))
finally: srv.terminate(); shutil.rmtree(tmp)
order = {k: i for i, k in enumerate(ids)}; pages = [p for part, r in res if part in ('other', 'skills') for p in r]
json.dump({'pages': pages, 'corpus': {part: r for part, r in res if part in ('pip', 'zuri')}, 'order': ids}, open(out, 'w'))
print('pages', len(pages), 'items', sum(len(p['items']) for p in pages), 'pages with errors', sum(1 for p in pages if p['errs']))
for p in pages:
    if p['errs']: print(p['id'], sorted(set(p['errs']))[:3])
