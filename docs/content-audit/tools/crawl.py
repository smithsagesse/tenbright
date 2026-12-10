import subprocess, sys, time, json
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8772', '--bind', '127.0.0.1'], cwd=root + '/dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
JS = r"""async () => {
  await window.__tbSetLang('es'); const I = window.TBi18n, ORIG = I.DICT.es, hits = {}, miss = {}; let place = null; const errs = [];
  I.DICT.es = new Proxy(ORIG, { get(t, k) { if (place && typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k)) (hits[k] = hits[k] || {})[place] = 1; return t[k]; } });
  const at = (p, fn) => { place = p; I.misses.clear(); try { fn(); } catch (e) { errs.push(p + ': ' + String(e).slice(0, 120)); } for (const m of I.misses) (miss[m] = miss[m] || {})[p] = 1; place = null; };
  const E = window.TBEngine || null;
  at('Lesson walkthrough', () => window.__tbCheckLessons(12));
  at('Question screen', () => window.__tbRenderAll());
  const skills = (window.__tbSkills && window.__tbSkills()) || null;
  return { hits, miss, errs };
}"""
JS2 = r"""async ([ids, games, advs, projs, views, LEVELS]) => {
  const I = window.TBi18n, ORIG = I.DICT.es, hits = {}, miss = {}; let place = null; const errs = [];
  const P = new Proxy(ORIG, { get(t, k) { if (place && typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k)) (hits[k] = hits[k] || {})[place] = 1; return t[k]; } });
  I.DICT.es = P;
  const at = (p, fn) => { place = p; I.misses.clear(); try { fn(); } catch (e) { errs.push(p + ': ' + String(e).slice(0, 120)); } for (const m of I.misses) (miss[m] = miss[m] || {})[p] = 1; place = null; };
  for (const id of ids) for (let r = 0; r < 3; r++) { at('Story question', () => window.__tbShowKind(id, 'transfer')); at('Missing step', () => window.__tbShowKind(id, 'stepfill')); at("Fix Pip's mistake", () => window.__tbShowMistake(id)); at('Where will I use this?', () => window.__tbUseIt(id)); at('Question screen (hint)', () => window.__tbShow(id, 4)); }
  for (const id of ids) for (const lv of LEVELS) { at('Worksheet (printed)', () => window.__tbWorkbook(id, false, lv, 7)); at('Grown-ups: worksheet (grown-ups route, answer key)', () => window.__tbWorkbook(id, true, lv, 7)); }
  for (const g of games) for (const lv of [1, 2, 3]) at('Game | ' + g, () => window.__tbGame(g, lv));
  for (const a of advs) { at('Money adventure | ' + a, () => window.__tbAdventure(a)); at('Money adventure | ' + a, () => window.__tbExplainer(a)); }
  for (const p of projs) at('Build Lab | ' + p, () => window.__tbProject(p));
  for (const k of [0, 1, 2]) at("Pip's Path", () => window.__tbPath(k));
  at('Maker Island', () => window.__tbIsland()); at('Shape Lab', () => window.__tbShapeLab()); at('Pause', () => window.__tbPause());
  at('Growth Lab', () => window.__tbGrowthLab()); at('Loan Lab', () => window.__tbLoanLab());
  for (const v of views) at('View | ' + v, () => window.__tbView(v));
  I.DICT.es = ORIG; return { hits, miss, errs };
}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(); pg.goto('http://127.0.0.1:8772/test.html#selftest')
        r1 = pg.evaluate(JS)
        meta = json.load(open(sys.argv[3]))
        r2 = pg.evaluate(JS2, [meta['ids'], meta['games'], meta['advs'], meta['projs'], meta['views'], meta['levels']])
        b.close()
finally:
    srv.terminate()
hits = r1['hits']
for k, v in r2['hits'].items(): hits.setdefault(k, {}).update(v)
miss = r1['miss']
for k, v in r2['miss'].items(): miss.setdefault(k, {}).update(v)
json.dump({'hits': hits, 'miss': miss, 'errs': r1['errs'] + r2['errs']}, open(out, 'w'))
print('screen keys', len(hits), 'misses', len(miss), 'errors', len(r1['errs'] + r2['errs']))
for e in (r1['errs'] + r2['errs'])[:12]: print('  ', e)
