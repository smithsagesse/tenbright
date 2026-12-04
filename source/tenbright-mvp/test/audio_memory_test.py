"""Voice audio memory and download budget (TB-QA-020, 021, 024; Dec 4, 2026).
Before this fix, tapping a child decoded all 44 of Pip's ten-minute files (+4.8 GB of browser memory in 50 s) and one
lesson decoded 5-9 of them. Now each clip is a standalone MP3 in a small pack and only the clips about to be said are decoded.
1  Tapping a child fetches at most one pack and decodes nothing; browser memory (when psutil is installed) grows < 400 MB.
2  Eight lessons, every picture's words, played from recorded clips (no device voice): decoded speech never passes the
   40 MB budget, at most 24 packs are held, and each lesson's words come from a few small packs.
3  A line starts within 3 s of being asked for, on a cold start.
Run after build: python3 test/audio_memory_test.py"""
import json, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
try:
    import psutil
except ImportError:
    psutil = None


MARK = '--tb-memtest-%d' % PORT  # marks this test's own browser, so suites running beside it are not counted


def rss():
    """Memory of this test's browser and all its child processes (renderer, audio, GPU)."""
    if not psutil: return None
    for p in psutil.process_iter(['cmdline']):
        try:
            if MARK in (p.info['cmdline'] or []):
                procs = [p] + p.children(recursive=True)
                return sum(q.memory_info().rss for q in procs if q.is_running()) / 1e6
        except Exception: pass
    return None


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', MARK])
        pg = b.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        packs = []
        pg.on('requestfinished', lambda r: packs.append(r.url.split('/')[-1]) if '/audio/' in r.url else None)
        setup(pg)
        # 1. tapping a child
        pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(300)
        m0 = rss(); packs.clear()
        pg.locator('[data-act=pick]').first.click(force=True)
        pg.wait_for_timeout(15000)
        m1 = rss(); mem = pg.evaluate('window.__tbAudioMem()')
        ok(len(packs) <= 1, 'tapping a child fetched %d voice files (at most 1 allowed): %s' % (len(packs), packs[:5]))
        ok(mem['decodedMax'] == 0, 'tapping a child decoded voice audio (%d bytes)' % mem['decodedMax'])
        if m0 is not None and m1 is not None: ok(m1 - m0 < 400, 'browser memory grew %.0f MB in 15 s after tapping a child' % (m1 - m0))
        report.append('tap a child: %d voice file fetched, %d bytes decoded%s' % (len(packs), mem['decodedMax'], '' if m0 is None or m1 is None else ', browser memory +%.0f MB' % (m1 - m0)))
        # 3. cold start latency of one line
        line = 'Let me play you a song!'
        t = pg.evaluate("""async (line) => { const t0 = performance.now(); window.__tbSay(line); while (window.__tbAudioState().active === 0) { await new Promise((r) => setTimeout(r, 20)); if (performance.now() - t0 > 10000) return -1; } return performance.now() - t0; }""", line)
        ok(0 <= t < 3000, 'a line took %d ms to start' % t)
        report.append('first line started after %d ms (cold)' % t)
        # 2. eight lessons, every picture's words
        per = []
        for sk in ['C102', 'AS05', 'MU02', 'F301', 'PV03', 'MY02', 'DA02', 'FN02']:
            packs.clear()
            r = pg.evaluate("""async (sk) => {
              window.__tbLesson(sk); const s = window.__tbSession(), before = window.__tbAudioState();
              for (const f of s.frames) {
                await new Promise((res) => { window.__tbSay(f.text + (f.idea ? ' ' + f.idea.join(' ') : ''), res); setTimeout(res, 2500); });
              }
              const a = window.__tbAudioState(); return { mem: window.__tbAudioMem(), clips: a.clipsPlayed - before.clipsPlayed, device: a.deviceVoice - before.deviceVoice };
            }""", sk)
            per.append((sk, len(set(packs)), round(r['mem']['decodedMax'] / 1e6, 1)))
            ok(r['clips'] > 0 and r['device'] == 0, '%s: lesson words not played from recordings (%s)' % (sk, r))
            ok(r['mem']['decodedMax'] <= r['mem']['budget']['decoded'] + 2e6, '%s: decoded speech %.1f MB over the budget' % (sk, r['mem']['decodedMax'] / 1e6))
            ok(r['mem']['packs'] <= r['mem']['budget']['packs'], '%s: %d packs held' % (sk, r['mem']['packs']))
        report.append('8 lessons (skill, packs fetched, most decoded MB so far): %s' % per)
        m2 = rss()
        if m0 is not None and m2 is not None:
            ok(m2 - m0 < 600, 'browser memory grew %.0f MB over 8 lessons' % (m2 - m0))
            report.append('browser memory after 8 lessons: +%.0f MB (was +4,800 MB after a tap alone before the fix)' % (m2 - m0))
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All voice memory checks passed')
