#!/usr/bin/env python3
"""Every line Pip and Zuri can say, and every lesson line, has a translation in all six languages (Dec 23, 2026).
Nine changed lesson lines had none and would have been shown and read in English; the recorder only reported them as "skipped"."""
import pathlib, re, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
JS = """async (l) => { const I = TBi18n; await I.ensure(l); const lines = new Set();
  for (const w of ['pip', 'zuri']) { const c = __tbSpeechCorpus(40, w, true, { dataPer: 300, zuriPer: 120 }); c.fixed.concat(c.dynamic).forEach((x) => lines.add(x)); }
  const walk = (o) => { if (typeof o === 'string') { if (/[a-z] /.test(o)) lines.add(o); } else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  [TBContent, TBEngine.USE_REAL, TBEngine.WAYS, TBEngine.PIP_DID].forEach(walk);
  const bad = [], left = []; for (const u of lines) { I.misses.clear(); const out = I.t(u, l); if (I.misses.size) bad.push(u); if (/[{}⟨⟩]|undefined|NaN/.test(out)) left.push(u + ' => ' + out); }
  I.misses.clear(); I.t('Zzyzx wuggle flarp today.', l); return [lines.size, bad, I.misses.size, left]; }"""
fails = 0
def check(name, ok, detail=''):
    global fails
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else ': ' + str(detail)[:600]))
    fails += not ok
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page()
    pg.goto('file://%s/dist/test.html#selftest' % ROOT); pg.wait_for_function('() => !!window.__tbSpeechCorpus')
    for lang in ['es', 'fr', 'ht', 'zh', 'ar', 'ko']:
        n, bad, catches, left = pg.evaluate(JS, lang)
        check('%s: %d lines, every one translated' % (lang, n), not bad and n > 50000, bad[:9])
        check('%s: no leftover marker such as {Q} is ever shown' % lang, not left, left[:5])
        check('%s: an untranslated line would be caught' % lang, catches > 0)
    b.close()
ht = (ROOT / 'src/i18n/ht.js').read_text(encoding='utf8')
check('ht: "kap" is one word everywhere (owner, Dec 24, 2026)', not re.search(r'\bk ap\b', ht, re.I) and 'Kiyès kap jwe?' in ht, re.findall(r'.{0,30}\bk ap\b.{0,20}', ht, re.I)[:5])
print('%d failed' % fails if fails else 'All translation gap checks passed')
sys.exit(1 if fails else 0)
