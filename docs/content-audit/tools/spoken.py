import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8771', '--bind', '127.0.0.1'], cwd=root + '/dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(); pg.goto('http://127.0.0.1:8771/test.html#selftest')
        res = pg.evaluate("""async () => { const I = window.TBi18n; await I.ensure('es');
          const ORIG = I.DICT.es, hits = {}; let who = null;
          I.DICT.es = new Proxy(ORIG, { get(t, k) { if (who && typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k)) { (hits[k] = hits[k] || {})[who] = 1; } return t[k]; } });
          const res = { counts: {}, misses: {}, samples: {} };
          for (const w of ['pip', 'zuri']) {
            const c = window.__tbSpeechCorpus(80, w, true); res.counts[w] = { fixed: c.fixed.length, dynamic: c.dynamic.length };
            
            for (const u of c.fixed.concat(c.dynamic)) { who = w; I.misses.clear(); I.t(u, 'es'); who = null; for (const m of I.misses) (res.misses[m] = res.misses[m] || {})[w] = 1; }
          }
          I.DICT.es = ORIG; res.hits = hits; return res; }""")
        b.close()
finally:
    srv.terminate()
json.dump(res, open(out, 'w'))
print('spoken keys', len(res['hits']), 'counts', res['counts'], 'misses', len(res['misses']))
