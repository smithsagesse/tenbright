"""The moving figures (owner's quality directive, Dec 24, 2026): Pip's capoeira and Zuri's Shape Spark.
Anatomy: bones keep their length, planted feet and hands do not slide, nothing jumps between frames, he starts and ends in
the still picture's pose. In the app: right answers, a session's end and the galaxy dive play a move; a redraw does not cut it
short; Pause holds it; Gentle, Still and reduced motion never start it; the canvas is removed after; pages do not move;
Zuri's light never flashes; frames stay cheap, also on a slowed-down processor; no memory is kept. Nothing stored.
Run after build: python3 test/hero_motion_test.py"""
import io, os, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT / 'dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
SHOTS = os.environ.get('SHOTS'); errors, outside = [], []

ANATOMY = """() => { const R = window.__tbRig, acts = R.acts(), out = [], num = {};
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const who in acts) for (const act in acts[who]) { const A = acts[who][act], S = R.spec[who], bad = (m) => out.push(who + ' ' + act + ': ' + m);
    const seg = (t) => { let i = 0; while (i < A.ts.length - 2 && t > A.ts[i + 1]) i++; return i; };
    let prev = null, worst = 0; const dt = 1 / 120;
    for (let t = 0; t <= A.len; t += dt) { const P = R.pose(who, act, t), i = seg(t), k0 = A.keys[i], k1 = A.keys[i + 1];
      const all = [P.p, [P.neck.x, P.neck.y], ...P.legs.flatMap((l) => [l.knee, l.ankle]), ...P.arms.flatMap((a) => [a.elbow, a.hand])];
      if (all.flat().some((v) => !isFinite(v))) { bad('not a number at ' + t); break; }
      P.legs.forEach((l, n) => { const a = d(l.hip, l.knee), b = d(l.knee, l.ankle); if (a > S.thigh * 1.03 || b > S.shin * 1.03) bad('leg stretched at ' + t.toFixed(2));
        if (l.sole[1] > 8) bad('foot under the floor at ' + t.toFixed(2) + ' ' + l.sole[1].toFixed(0));
        const f = n ? 'rf' : 'lf', q0 = k0[f], q1 = k1[f]; // the same planted place in both keys: it must not move at all
        if (q0[4] !== 's' && q1[4] !== 's' && q0[1] === 0 && q1[1] === 0 && q0[0] === q1[0] && l.over < 1 && (Math.abs(l.sole[0] - q0[0]) > 1.5 || Math.abs(l.sole[1]) > 1.5)) bad('planted foot slides at ' + t.toFixed(2)); });
      P.arms.forEach((a, n) => { const m = Math.max(k0.a || 1, k1.a || 1); if (d(a.sh, a.elbow) > S.upper * m * 1.03 || d(a.elbow, a.hand) > S.fore * m * 1.03) bad('arm stretched at ' + t.toFixed(2));
        const f = n ? 'rh' : 'lh', q0 = k0[f], q1 = k1[f]; if (q0[3] === 'w' && q1[3] === 'w' && q0[0] === q1[0] && q0[1] === q1[1] && a.over < 1 && d(a.hand, q0) > 1.5) bad('planted hand slides at ' + t.toFixed(2)); });
      if (prev) all.forEach((q, n) => { const v = d(q, prev[n]) / dt; if (v > worst) worst = v; });
      prev = all; }
    num[who + ' ' + act] = [A.len.toFixed(1), Math.round(worst)]; if (worst > 5200) bad('a joint jumps: ' + Math.round(worst) + ' units a second');
    // starts and ends in the pose of the still picture (whole turns allowed)
    const a = R.pose(who, act, 0), b = R.pose(who, act, A.len), hand = (P) => P.arms.map((x) => [x.hand[0], x.hand[1]]);
    if (d(a.p, b.p) > 1 || Math.abs(((b.headA - a.headA) % 360)) > .5 || hand(a).some((h, n) => d(h, hand(b)[n]) > 1.5)) bad('does not come back to his own pose'); }
  return [out.slice(0, 20), num]; }"""

def setup(pg, motion=None):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

now = lambda pg: pg.evaluate('() => window.__tbRig.now()')
def answer(pg):
    a = pg.evaluate('() => window.__tbSession().item.answer')
    if pg.locator('.choices button[data-v]').count(): pg.locator('.choices button[data-v="%s"]' % a).click()
    else:
        for c in str(a): pg.locator('[data-act="digit"][data-d="%s"]' % c).click()
    pg.locator('[data-act="check"]').click()
def shot(pg, name):
    if SHOTS: pg.screenshot(path='%s/hm-%s.png' % (SHOTS, name))

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        for name, w, h, touch in [('desktop', 1100, 900, False), ('phone', 375, 740, True)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=2)
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
            setup(pg)
            if name == 'desktop':
                bad, num = pg.evaluate(ANATOMY); assert not bad, bad
                assert {'au', 'meia', 'queixada', 'esquiva', 'cocorinha', 'ginga', 'roda'} <= {k.split()[1] for k in num if k.startswith('pip')}
                print('anatomy ok (seconds, fastest joint):', num)
            # a right answer: Pip's move plays, the still picture waits under it, the page does not move
            pg.evaluate("() => { Math.random = () => 0.9; window.__tbShow('AS05', 0); }"); pg.wait_for_timeout(500)
            stored = pg.evaluate('() => Object.keys(localStorage).sort().join()')
            answer(pg); r = now(pg); assert r and r['who'] == 'pip' and r['on'], ('no move after a right answer', r)
            assert pg.evaluate("() => getComputedStyle(document.querySelector('.buddy .pip .p-float')).visibility") == 'hidden'
            cv = pg.evaluate("() => { const c = document.querySelector('.rig-cv').getBoundingClientRect(), f = document.querySelector('.buddy .pip image').getBoundingClientRect(); return [c.left < f.left + 1, c.right > f.right - 1, Math.abs(c.bottom - f.bottom) < 24, document.querySelector('.rig-cv').getAttribute('aria-hidden'), getComputedStyle(document.querySelector('.rig-cv')).pointerEvents, document.documentElement.scrollWidth <= innerWidth + 1]; }")
            assert cv == [True, True, True, 'true', 'none', True], cv
            pg.evaluate("() => window.__tbRig.play('.buddy svg.pip', 'pip', 'meia')"); pg.evaluate('() => window.__tbRig.seek(1.32)'); pg.wait_for_timeout(60); shot(pg, name + '-pip')
            # a redraw goes on with the same move; it is not started again and not cut off
            t1 = now(pg)['t']; n0 = pg.evaluate('() => window.__tbRig.stat().count'); pg.evaluate('() => window.__tbRig.react("x")'); pg.wait_for_timeout(120); r = now(pg)
            assert r and r['t'] > t1 and r['on'] and pg.evaluate('() => window.__tbRig.stat().count') == n0, ('redraw cut the move', r)
            # Pause holds the figure in mid-move; Resume goes on
            if pg.locator('[data-act="pause"]').count():
                pg.locator('[data-act="pause"]').first.click(); pg.wait_for_timeout(120); t1 = now(pg)['t']; pg.wait_for_timeout(350); assert abs(now(pg)['t'] - t1) < .001, 'Pause does not hold the move'
                pg.get_by_role('button', name='Resume').first.click(); pg.wait_for_timeout(200); assert now(pg)['t'] > t1
            pg.wait_for_function('() => !window.__tbRig.now()', timeout=6000)
            assert pg.locator('.rig-cv').count() == 0 and pg.locator('.rig-on').count() == 0, 'canvas left behind'
            assert pg.evaluate("() => getComputedStyle(document.querySelector('.buddy .pip .p-float')).visibility") == 'visible'
            # Zuri: a right answer in her place plays her light
            pg.evaluate("() => window.__tbPractice('MS02')"); pg.wait_for_timeout(300); answer(pg); r = now(pg)
            assert r and r['who'] == 'zuri', ('no Shape Spark after a right answer', r)
            pg.evaluate("() => window.__tbRig.play('.buddy .zuri', 'zuri', 'burst')"); pg.evaluate('() => window.__tbRig.seek(2.05)'); pg.wait_for_timeout(60); shot(pg, name + '-zuri')
            # all moves come round before one is seen again
            seen = pg.evaluate("() => { const s = []; for (let i = 0; i < 10; i++) { window.__tbRig.react('capo'); s.push(window.__tbLife().react.kind); } return s; }")
            assert len(set(seen[:5])) >= 4 and len(set(seen)) == 5 and all(a != c for a, c in zip(seen, seen[1:])), seen
            pg.evaluate('() => window.__tbRig.stop()')
            # the end of a session: Pip's roda
            pg.evaluate("() => { window.__tbShow('AS05', 0); const s = window.__tbSession(); s.mode = 'practice'; s.count = 8; s.correct = 7; s.litBefore = 0; window.__tbFinish(); }")
            r = now(pg); assert r and r['act'] == 'roda', r
            pg.evaluate('() => window.__tbRig.seek(3.2)'); pg.wait_for_timeout(80); shot(pg, name + '-end')
            pg.locator('[data-act="go"][data-to="map"]').first.click(); pg.wait_for_timeout(120); assert not now(pg), 'the move followed the child to another screen'
            assert pg.locator('.rig-cv').count() == 0
            if name == 'desktop':
                # no flashing: the light around Zuri swells and fades (hard rule 8: never above 3 flashes a second)
                pg.evaluate("() => window.__tbPractice('MS02')"); pg.wait_for_timeout(200)
                lum = pg.evaluate("""() => { const out = {}; for (const act of ['burst', 'leap', 'dance']) { window.__tbRig.play('.buddy .zuri', 'zuri', act); const len = window.__tbRig.now().len, c = document.querySelector('.rig-cv'), v = []; }
                  return 1; }""")
                for act in ['burst', 'leap', 'dance']:
                    v = pg.evaluate("""(act) => new Promise((done) => { window.__tbRig.play('.buddy .zuri', 'zuri', act); const v = [], c = document.querySelector('.rig-cv'), o = document.createElement('canvas'); o.width = 40; o.height = 52; const g = o.getContext('2d', { willReadFrequently: true });
                      const f = () => { if (!window.__tbRig.now()) return done(v); g.fillStyle = '#1b2566'; g.fillRect(0, 0, 40, 52); if (c.width) g.drawImage(c, 0, 0, 40, 52); const d = g.getImageData(0, 0, 40, 52).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; v.push([performance.now(), s / (d.length / 4) / 255]); requestAnimationFrame(f); }; f(); })""", act)
                    # a flash = brightness up and down again by a tenth or more
                    turns, ref, way = 0, v[0][1], 0
                    for _, y in v:
                        if y - ref >= .1 and way <= 0: turns += 1; way = 1; ref = y
                        elif ref - y >= .1 and way >= 0: turns += 1; way = -1; ref = y
                        elif (way > 0 and y > ref) or (way < 0 and y < ref): ref = y
                    assert turns <= 2, ('flashing', act, turns)
                    print('light', act, 'brightness %.3f to %.3f' % (min(y for _, y in v), max(y for _, y in v)))
                # the galaxy dive: he lands, plays a whole move, flies off, nothing is left behind
                pg.evaluate("() => { window.__tbForceDive(true); window.__tbShow('AS05', 0); }"); answer(pg); pg.evaluate('() => window.__tbForceDive(false)')
                pg.wait_for_selector('.rig-cv.in-dive', state='attached', timeout=4000); r = now(pg); pg.wait_for_timeout(1000); shot(pg, 'dive')
                assert r['len'] < 2.9, 'the dive leaves before the move is over'
                pg.wait_for_selector('.pip-dive', state='detached', timeout=6000); assert pg.locator('.rig-cv').count() == 0
                # a slow phone (processor slowed 6 times): frames stay cheap
                cdp = ctx.new_cdp_session(pg); cdp.send('HeapProfiler.enable'); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
                pg.evaluate("() => { window.__tbShow('AS05', 0); }"); pg.wait_for_timeout(400)
                for sel, who, act in [('.buddy svg.pip', 'pip', 'meia')]:
                    pg.evaluate("([s, w, a]) => window.__tbRig.play(s, w, a)", [sel, who, act]); pg.wait_for_timeout(1500); st = pg.evaluate('() => window.__tbRig.stat()')
                    print('slowed 6 times:', st['frames'], 'frames in 1.5 s, %.1f ms each' % (st['ms'] / max(1, st['frames']))); assert st['ms'] / max(1, st['frames']) < 16 and st['frames'] > 20, st
                cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1}); pg.evaluate('() => window.__tbRig.stop()')
                # 40 moves leave nothing behind
                def heap(): cdp.send('HeapProfiler.collectGarbage'); return pg.evaluate('() => performance.memory.usedJSHeapSize') / 1e6
                play = "() => { for (let i = 0; i < 20; i++) { window.__tbRig.play('.buddy svg.pip', 'pip', 'au'); window.__tbRig.stop(); } }"
                pg.evaluate(play); h0 = heap(); pg.evaluate(play); pg.evaluate(play); h1 = heap(); assert h1 - h0 < 1.5, ('memory grows', h0, h1); assert pg.locator('canvas.rig-cv').count() == 0
                print('memory after 40 more moves: %+.2f MB' % (h1 - h0))
            assert pg.evaluate('() => Object.keys(localStorage).sort().join()') == stored, 'something new was stored'
            # Gentle and Still: no move, no canvas, the still picture stays visible
            for lvl in ['gentle', 'still']:
                pg.evaluate("(l) => { window.__tbLife().settings.anim = l; window.__tbShow('AS05', 0); }", lvl); answer(pg); assert not now(pg) and pg.locator('.rig-cv').count() == 0, lvl
                assert pg.evaluate("() => getComputedStyle(document.querySelector('.buddy .pip .p-float')).visibility") == 'visible'
            ctx.close()
        ctx = b.new_context(viewport={'width': 820, 'height': 1180}, reduced_motion='reduce'); pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); setup(pg)
        pg.evaluate("() => window.__tbPractice('MS02')"); pg.wait_for_timeout(200); answer(pg); assert not now(pg) and pg.locator('.rig-cv').count() == 0, 'moves with reduced motion'
        b.close()
    assert not errors, errors
    assert not outside, outside
    print('PASS hero motion: anatomy, right answers, redraw, pause, session end, dive, flashing, speed, memory, still settings')
finally:
    server.terminate()
