"""QA performance budgets (TENBRIGHT_QUALITY_STANDARDS.md, section 9), measured in Chromium on this machine: a desktop profile
and a low-end phone profile (CPU slowed 4x). Prints every measurement and fails when a budget is exceeded.
Budgets (phone profile in brackets): first screen 2.5 s (6 s); map render 300 ms (900 ms); question render 150 ms (450 ms,
95th percentile); heap growth from question 100 to 200 at most 25%; no long task over 200 ms (600 ms) while answering.
Network latency is not part of this test: the app is one local page with no server.
Run after build: python3 test/qa_perf_test.py"""
import pathlib, json, statistics
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
SIZE = (ROOT / 'dist' / 'index.html').stat().st_size
results, fails = {}, []
TIME = """async (js) => { const t0 = performance.now(); eval(js); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return performance.now() - t0; }"""
def setup(pg):
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all'; E.SKILL_ORDER.slice(0, 80).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; }); E.refreshUnlocks(c.skills); window.__tbSave(); }")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--enable-precise-memory-info', '--js-flags=--expose-gc'])
    for prof, rate, vw, budget in [('desktop', 1, (1280, 900), dict(first=2500, map=300, q95=150, lt=200)), ('phone (CPU x4)', 4, (390, 844), dict(first=6000, map=900, q95=450, lt=600))]:
        ctx = b.new_context(viewport={'width': vw[0], 'height': vw[1]}, reduced_motion='reduce'); pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        pg.goto(URL); pg.evaluate('localStorage.clear()')
        pg.reload(); pg.wait_for_selector('text=Set up as a parent')
        nav = pg.evaluate("() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, fcp: fcp ? fcp.startTime : null }; }")
        first = max(nav['fcp'] or 0, nav['dcl'])
        setup(pg)
        maps = [pg.evaluate(TIME, "window.__tbView('who'); window.__tbView('map')") for _ in range(5)]
        pg.evaluate("() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(e.duration))).observe({ type: 'longtask', buffered: false }); }")
        ids = pg.evaluate("() => window.TBEngine.SKILL_ORDER")
        qt, heap = [], {}
        for i in range(200):
            qt.append(pg.evaluate(TIME, "window.__tbShow(%s, 0)" % json.dumps(ids[i % len(ids)])))
            if i in (99, 199):
                pg.evaluate("() => window.gc && window.gc()"); heap[i] = pg.evaluate("() => performance.memory ? performance.memory.usedJSHeapSize : 0")
        lt = pg.evaluate("() => window.__lt")
        q95 = sorted(qt)[int(len(qt) * 0.95)]
        r = {'page MB': round(SIZE / 1e6, 2), 'first screen ms': round(first), 'map render ms (median)': round(statistics.median(maps)), 'question render ms (median)': round(statistics.median(qt)),
             'question render ms (95th)': round(q95), 'heap MB at 100 / 200 questions': [round(heap[99] / 1e6, 1), round(heap[199] / 1e6, 1)], 'longest task ms': round(max(lt) if lt else 0)}
        results[prof] = r
        if first > budget['first']: fails.append('%s: first screen %d ms > %d' % (prof, first, budget['first']))
        if statistics.median(maps) > budget['map']: fails.append('%s: map %d ms > %d' % (prof, statistics.median(maps), budget['map']))
        if q95 > budget['q95']: fails.append('%s: question 95th %d ms > %d' % (prof, q95, budget['q95']))
        if heap[99] and heap[199] > heap[99] * 1.25: fails.append('%s: heap grew %.0f%%' % (prof, 100 * (heap[199] / heap[99] - 1)))
        if lt and max(lt) > budget['lt']: fails.append('%s: long task %d ms > %d' % (prof, max(lt), budget['lt']))
        ctx.close()
    b.close()
print(json.dumps(results, indent=1))
assert SIZE <= 6_000_000, 'release page over 6 MB'
assert not fails, fails
print('All QA performance budgets met')
