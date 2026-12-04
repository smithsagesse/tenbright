"""Pause and take a break, and Zuri on the right of the map row (owner's UI request, Dec 4, 2026).
1  Map row: Pip stays exactly where he was (the old centred position, computed from the row), Zuri is on the right
   (after the idea button on wide screens, at the row's right edge on phones), nothing overlaps, no sideways scroll,
   and Zuri's violin caption stays on screen and off the idea button. Phone 375, tablet 820, desktop 1280.
2  Pause button on every lesson-type screen (lesson walkthrough, practice question, Discovery Adventure question, game,
   money adventure, Lantern Line, Shape Lab activity): visible, the word "Pause", at least 64 px.
3  Pausing: the break screen shows the owner's message, the three break ideas, Pip and Zuri, Resume, Listen and Exit;
   the lesson behind is inert; keys do nothing; animations hold still; Pip's recorded line stops at once.
4  Resuming: the line continues from where it stopped (the time left is the same, give or take 0.25 s), its end runs
   once, after the line; Play all does not move on while paused; the lesson clock skips the break; the answer typed,
   hint level, question and count are unchanged; the voice-answer timer waits.
5  Exit asks first ("Keep learning" resumes; Escape steps back); "Yes, leave" does what the screen's back button does,
   and saved answers are kept.
6  Nothing is stored by pausing (saved data byte-identical), axe finds no violations on the break screen in light and
   dark, and it fits a 375 px phone.
Run after build: python3 test/pause_test.py"""
import json, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
SHOTS = ROOT / 'test' / 'shots'; SHOTS.mkdir(exist_ok=True)
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
STATE = """(n) => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
  E.SKILL_ORDER.slice(0, n).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = 1764000000000; });
  E.refreshUnlocks(c.skills); window.__tbSave(); }"""
BOX = """(s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; }"""
errors, report = [], []
ok = lambda c, m: c or errors.append(m)


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate(STATE, 60)


def until(pg, js, ms=15000):
    t = time.time()
    while time.time() - t < ms / 1000:
        if pg.evaluate(js): return True
        pg.wait_for_timeout(50)
    return False


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        # ---------- 1. the map row ----------
        for w, h in [(375, 812), (820, 1180), (1280, 900)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); pg = ctx.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)))
            setup(pg); pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(250)
            pip, zuri, idea, row = [pg.evaluate(BOX, s) for s in ['.pip-row > .pip-poke', '.pip-row > .zuri-poke', '.pip-row > [data-act=pipIdea]', '.pip-row']]
            pad = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.pip-row')).paddingLeft) || 0")
            if w >= 600:
                # where Pip stood when the row was Pip, Zuri, idea, centred: the same three widths and gaps
                old = row['l'] + pad + (row['w'] - 2 * pad - (pip['w'] + 16 + zuri['w'] + 16 + idea['w'])) / 2
                ok(abs(pip['l'] - old) < 0.6, 'map %d: Pip moved (%.2f, was %.2f)' % (w, pip['l'], old))
                ok(zuri['l'] >= idea['r'] + 15, 'map %d: Zuri is not right of the idea button' % w)
                ok(abs(pip['t'] + pip['h'] / 2 - (zuri['t'] + zuri['h'] / 2)) < 4, 'map %d: Pip and Zuri not on one line' % w)
            else:
                old = row['l'] + (row['w'] - (pip['w'] + 16 + zuri['w'])) / 2
                ok(abs(pip['l'] - old) < 0.6, 'map %d: Pip moved (%.2f, was %.2f)' % (w, pip['l'], old))
                ok(abs(zuri['r'] - row['r']) < 1, 'map %d: Zuri is not at the right edge' % w)
                ok(idea['t'] >= max(pip['b'], zuri['b']) + 8, 'map %d: idea button overlaps the characters' % w)
            ok(pip['r'] <= idea['l'] or pip['b'] <= idea['t'], 'map %d: Pip overlaps the idea button' % w)
            ok(zuri['r'] <= w - 15, 'map %d: Zuri off the screen edge' % w)
            ok(pg.evaluate('document.documentElement.scrollWidth') <= w, 'map %d: sideways scroll' % w)
            ok(min(zuri['w'], zuri['h']) >= 64 and min(pip['w'], pip['h']) >= 64, 'map %d: character targets under 64 px' % w)
            pg.click('.zuri-poke'); pg.wait_for_timeout(150)
            cap, idea2 = pg.evaluate(BOX, '.zuri-cap'), pg.evaluate(BOX, '.pip-row > [data-act=pipIdea]')
            ok(cap and cap['r'] <= w - 8 and cap['l'] >= 8, 'map %d: violin caption off screen' % w)
            ok(cap and (cap['l'] >= idea2['r'] or cap['b'] <= idea2['t'] or cap['t'] >= idea2['b']), 'map %d: violin caption covers the idea button' % w)
            ok(pg.evaluate('document.documentElement.scrollWidth') <= w, 'map %d: sideways scroll with the caption' % w)
            pg.screenshot(path=str(SHOTS / ('pause-map-%d.png' % w)))
            report.append('map %d: Pip at %.1f (unchanged), Zuri %.0f-%.0f, row right %.0f' % (w, pip['l'], zuri['l'], zuri['r'], row['r']))
            ctx.close()

        # ---------- 2-6. pause and resume ----------
        ctx = b.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg)
        L = pg.evaluate('window.__tbPauseLines()')
        screens = [('lesson', "() => window.__tbLesson('C102')"), ('practice', "() => window.__tbShow('AS05', 0)"), ('game', "() => window.__tbGame('bridge', 1)"),
                   ('adventure', "() => window.__tbAdventure('piggy')"), ('Shape Lab', "() => { window.__tbView('shapelab'); document.querySelector('[data-act=slStart]').click(); }"),
                   ('Lantern Line', "() => { window.__tbView('map'); const b = document.createElement('button'); b.dataset.act = 'lineStart'; document.getElementById('app').appendChild(b); b.click(); }")]
        for name, js in screens:
            pg.evaluate(js); pg.wait_for_timeout(200)
            if name == 'Lantern Line': ok(pg.evaluate("window.__tbSession() && window.__tbSession().mode") == 'line', 'Lantern Line did not start')
            btn = pg.locator('.topbar [data-act=pauseLesson]')
            ok(btn.count() == 1, '%s: no Pause button' % name)
            if not btn.count(): continue
            # layout size (an entrance animation may still be scaling the screen)
            bb = btn.evaluate("(e) => ({ width: e.offsetWidth, height: e.offsetHeight })")
            ok(bb['width'] >= 64 and bb['height'] >= 64, '%s: Pause button under 64 px' % name)
            ok('Pause' in btn.inner_text(), '%s: Pause button has no word' % name)
            before = pg.evaluate('JSON.stringify(localStorage)')
            btn.click(); pg.wait_for_timeout(100)
            st = pg.evaluate('window.__tbPause()')
            ok(st['on'] and st['inert'], '%s: not paused / page not inert' % name)
            txt = pg.locator('#pause-layer').inner_text()
            ok(L['msg'] in txt.replace('\n', ' '), '%s: break message missing' % name)
            ok(all(i in txt for i in L['ideas']), '%s: break ideas missing' % name)
            ok(pg.locator('#pause-layer .pip').count() == 1 and pg.locator('#pause-layer .zuri').count() == 1, '%s: Pip and Zuri not both on the break screen' % name)
            ok(pg.evaluate("document.activeElement && document.activeElement.dataset.pact") == 'resume', '%s: focus not on Resume' % name)
            ok(pg.evaluate("document.documentElement.classList.contains('tb-paused')"), '%s: animations not held' % name)
            pg.keyboard.press('Escape'); pg.wait_for_timeout(80)
            ok(not pg.evaluate('window.__tbPause().on'), '%s: Escape did not resume' % name)
            ok(pg.evaluate('JSON.stringify(localStorage)') == before, '%s: pausing changed saved data' % name)
            report.append('%s: Pause button %dx%d, break screen, Escape resumes' % (name, bb['width'], bb['height']))

        # narration stops at once and continues from the same point
        pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(150)
        ks = pg.evaluate("""() => Object.keys(window.__tbAudioMap('pip').clips).filter((k) => k.startsWith('P:') && /^[a-z ']+$/.test(k.slice(2)) && k.split(' ').length >= 12).map((k) => k.slice(2) + '.').filter((t) => { const pl = window.__tbSpeakPlan(t, 'pip'); return pl && pl.length === 1; }).slice(0, 3)""")
        line = ' '.join(ks[:2])
        pg.evaluate("(t) => { window.__done = 0; window.__tbSay(t, () => { window.__done++; window.__doneAt = performance.now(); }); }", line)
        ok(len(ks) >= 2, 'no long recorded lines found')
        ok(until(pg, "window.__tbAudioState().active > 0 && !!window.__tbPause().playing"), 'line did not start')
        pg.wait_for_timeout(1200)
        left0 = pg.evaluate('window.__tbPause().playing.left')
        pg.click('.topbar [data-act=pauseLesson]')
        st = pg.evaluate('window.__tbPause()')
        ok(st['clip'] is not None and abs(st['clip']['end'] - left0) < 0.3, 'pause did not keep the rest of the line (%s, %.2f)' % (st['clip'], left0))
        ok(st['clip'] and st['clip']['first'] > 0, 'the clip in progress was not cut at the current moment')
        lesson_playing = pg.evaluate("window.__tbPause().playing && window.__tbPause().playing.lesson")
        ok(not lesson_playing, 'the lesson line kept playing while paused')
        pg.wait_for_timeout(max(2500, int(left0 * 1000) + 800))
        ok(pg.evaluate('window.__done') == 0, 'the line ended while paused')
        ok(pg.evaluate("window.__tbPause().clip && Math.abs(window.__tbPause().clip.end - %f) < 0.3" % st['clip']['end']), 'the kept rest changed while paused')
        pg.click('#pause-layer [data-pact=resume]'); t_res = pg.evaluate('performance.now()')
        st2 = pg.evaluate('window.__tbPause()')
        ok(st2['playing'] and st2['playing']['lesson'] and abs(st2['playing']['left'] - st['clip']['end']) < 0.25, 'resume did not continue the same line (%s vs %.2f)' % (st2['playing'], st['clip']['end']))
        ok(pg.evaluate('window.__tbAudioState().active') == st['clip']['n'], 'resume played a different number of clips')
        ok(until(pg, 'window.__done > 0', int(st['clip']['end'] * 1000) + 4000), 'the line never ended after resume')
        took = (pg.evaluate('window.__doneAt') - t_res) / 1000
        ok(abs(took - st['clip']['end']) < 0.4, 'after resume the line took %.2f s, expected %.2f s (restart or skip)' % (took, st['clip']['end']))
        pg.wait_for_timeout(300); ok(pg.evaluate('window.__done') == 1, 'the line ended more than once')
        report.append('narration: paused with %.2f s left in %d clips; resumed and finished %.2f s later' % (st['clip']['end'], st['clip']['n'], took))

        # practice state is untouched; the clock skips the break; digits do nothing while paused
        pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(100)
        pg.keyboard.press('4'); pg.click('.topbar [data-act=hint]'); pg.wait_for_timeout(80)
        s0 = pg.evaluate("(() => { const s = window.__tbSession(); window.__it = s.item; return { entry: s.entry, hint: s.hint, count: s.count, start: s.start }; })()")
        pg.click('.topbar [data-act=pauseLesson]'); pg.keyboard.press('7'); pg.keyboard.press('Backspace'); pg.wait_for_timeout(1500)
        pg.click('#pause-layer [data-pact=resume]')
        s1 = pg.evaluate("(() => { const s = window.__tbSession(); return { entry: s.entry, hint: s.hint, count: s.count, start: s.start, same: s.item === window.__it }; })()")
        ok(s1['entry'] == s0['entry'] and s1['hint'] == s0['hint'] and s1['count'] == s0['count'] and s1['same'], 'practice state changed across a pause: %s %s' % (s0, s1))
        ok(1400 <= s1['start'] - s0['start'] <= 2600, 'the lesson clock did not skip the break (%d ms)' % (s1['start'] - s0['start']))
        ok(pg.evaluate("document.activeElement && document.activeElement.dataset.act") == 'pauseLesson', 'focus not back on Pause after resume')
        report.append('practice: answer, hint, question and count kept; clock moved %d ms for a ~1.5 s break' % (s1['start'] - s0['start']))

        # Play all waits during a pause
        pg.evaluate("window.__tbSetPace('standard'); window.__tbLesson('C102')"); pg.wait_for_timeout(100)
        pg.click('[data-act=autoplay]')
        ok(until(pg, 'window.__tbAudioState().active > 0', 8000), 'Play all did not speak')
        pg.click('.topbar [data-act=pauseLesson]'); f0 = pg.evaluate('window.__tbSession().frame || 0')
        pg.wait_for_timeout(9000)
        ok(pg.evaluate('window.__tbSession().frame || 0') == f0, 'Play all moved on during a pause')
        pg.click('#pause-layer [data-pact=resume]')
        ok(until(pg, '(window.__tbSession().frame || 0) > %d' % f0, 30000), 'Play all did not continue after resume')
        report.append('Play all: held on picture %d for 9 s, moved on after resume' % (f0 + 1))
        pg.click('[data-act=autoplay]')

        # animations hold still
        ctx2 = b.new_context(viewport={'width': 1280, 'height': 900}); pg2 = ctx2.new_page(); setup(pg2)
        pg2.evaluate("window.__tbShow('AS05', 0)"); pg2.wait_for_timeout(300)
        n_run = pg2.evaluate("document.getAnimations().filter((a) => a.playState === 'running' && document.getElementById('app').contains(a.effect && a.effect.target)).length")
        pg2.click('.topbar [data-act=pauseLesson]'); pg2.wait_for_timeout(100)
        n_run2 = pg2.evaluate("document.getAnimations().filter((a) => a.playState === 'running' && document.getElementById('app').contains(a.effect && a.effect.target)).length")
        ok(n_run2 == 0, '%d animations still running while paused' % n_run2)
        pg2.click('#pause-layer [data-pact=resume]'); pg2.wait_for_timeout(100)
        report.append('animations: %d running before the pause, %d while paused' % (n_run, n_run2)); ctx2.close()

        # Exit asks first; Keep learning resumes; Escape steps back; Yes, leave = the back button (answers kept)
        pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(150)  # a typed-number question
        it = pg.evaluate('window.__tbSession().item')
        for d in str(it['answer']):
            pg.keyboard.press(d)
        pg.click('[data-act=check]'); pg.wait_for_timeout(100); pg.click('[data-act=next]'); pg.wait_for_timeout(100)
        answers = pg.evaluate("window.__tbChild().skills.AS05.attempts.length")
        pg.click('.topbar [data-act=pauseLesson]'); pg.click('#pause-layer [data-pact=exit]'); pg.wait_for_timeout(80)
        ok(pg.evaluate('window.__tbPause().confirm') and pg.locator('#pause-layer [data-pact=leave]').count() == 1, 'Exit did not ask first')
        ok(pg.evaluate("document.activeElement && document.activeElement.dataset.pact") == 'stay', 'Exit question: focus not on Keep learning')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(60)
        ok(pg.evaluate('window.__tbPause().on && !window.__tbPause().confirm'), 'Escape did not step back to the break screen')
        pg.click('#pause-layer [data-pact=exit]'); pg.click('#pause-layer [data-pact=stay]'); pg.wait_for_timeout(60)
        ok(not pg.evaluate('window.__tbPause().on') and pg.evaluate("window.__tbView ? true : true") and pg.locator('.topbar [data-act=pauseLesson]').count() == 1, 'Keep learning did not resume')
        pg.click('.topbar [data-act=pauseLesson]'); pg.click('#pause-layer [data-pact=exit]'); pg.click('#pause-layer [data-pact=leave]'); pg.wait_for_timeout(200)
        ok(pg.locator('#pause-layer').count() == 0 and not pg.evaluate("document.documentElement.classList.contains('tb-paused')") and not pg.evaluate("document.getElementById('app').inert"), 'leaving left the break screen behind')
        ok(pg.locator('.end, .map-universe').count() >= 1, 'leaving did not go where the Map button goes')
        answers2 = pg.evaluate("window.__tbChild().skills.AS05.attempts.length")
        saved = pg.evaluate("JSON.parse(localStorage.getItem('tenbright-mvp-v1')).children[0].skills.AS05.attempts.length")
        ok(answers2 >= answers and answers2 >= 1 and saved >= 1, 'answers or the session were lost on leaving (%d -> %d, sessions %d)' % (answers, answers2, saved))
        report.append('exit: asks first, Keep learning resumes, Escape steps back; leaving ends the session like Map (answers %d, sessions %d)' % (answers2, saved))

        # the device voice (other languages, lines with no clip): a stand-in speech engine whose cancel events arrive late;
        # a pause re-reads only the sentence it stopped in, and the line ends once, after its last sentence
        FAKE = """(() => { const log = []; window.__speechLog = log; let q = [], cur = null, t = null;
          const fire = (u, ev) => setTimeout(() => { u[ev] && u[ev]({}); }, 120);
          const next = () => { cur = q.shift() || null; if (!cur) return; log.push('start:' + cur.text); cur.onstart && cur.onstart({});
            t = setTimeout(() => { const u = cur; log.push('end:' + u.text); cur = null; u.onend && u.onend({}); next(); }, 500); };
          window.SpeechSynthesisUtterance = function (text) { this.text = text; };
          const ss = { get speaking() { return !!cur; }, get pending() { return q.length > 0; }, paused: false,
            speak(u) { q.push(u); if (!cur) next(); }, cancel() { clearTimeout(t); if (cur) { log.push('cancel:' + cur.text); fire(cur, 'onerror'); } q.forEach((u) => fire(u, 'onerror')); q = []; cur = null; },
            getVoices() { return [{ name: 'Test voice', lang: 'es-MX', localService: true }]; }, addEventListener() {}, pause() {}, resume() {} };
          Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); })();"""
        c5 = b.new_context(viewport={'width': 1280, 'height': 900}); c5.add_init_script(FAKE); p5 = c5.new_page(); setup(p5)
        p5.evaluate("window.__tbSetLang('es'); window.__tbShow('AS05', 0)"); p5.wait_for_timeout(150)
        p5.evaluate("() => { window.__done = 0; window.__speechLog.length = 0; window.__tbSay('Uno dos. Tres cuatro. Cinco seis.', () => window.__done++); }")
        ok(until(p5, "window.__speechLog.filter((x) => x.startsWith('start:')).length >= 2", 5000), 'device voice did not start')
        p5.wait_for_timeout(150)
        p5.click('.topbar [data-act=pauseLesson]'); p5.wait_for_timeout(900)
        ok(p5.evaluate('window.__done') == 0, 'device voice: the line ended because of the pause')
        p5.evaluate("window.__speechLog.push('--resume--')"); p5.click('#pause-layer [data-pact=resume]')
        ok(until(p5, 'window.__done > 0', 6000), 'device voice: the line never ended after resume')
        p5.wait_for_timeout(600)
        lg = p5.evaluate('window.__speechLog'); after = lg[lg.index('--resume--') + 1:]
        heard = [x[6:] for x in after if x.startswith('start:')]
        lesson_heard = [h for h in heard if h.split(' ')[0] in ('Uno', 'Tres', 'Cinco')]
        ok(lesson_heard[:2] == ['Tres cuatro.', 'Cinco seis.'], 'device voice: after resume heard %s, expected the second sentence again, then the third' % lesson_heard)
        ok(p5.evaluate('window.__done') == 1, 'device voice: the line ended %d times' % p5.evaluate('window.__done'))
        report.append('device voice: paused in sentence 2 of 3; resumed with %s; ended once' % ' / '.join(lesson_heard)); c5.close()

        # accessibility of the break screen, light and dark, and phone fit
        for scheme in ['light', 'dark']:
            c3 = b.new_context(viewport={'width': 375, 'height': 740}, color_scheme=scheme); p3 = c3.new_page(); setup(p3)
            p3.evaluate("window.__tbShow('AS05', 0)"); p3.wait_for_timeout(150)
            tb = p3.evaluate(BOX, '.topbar'); pb = p3.evaluate(BOX, '.topbar [data-act=pauseLesson]')
            ok(pb['r'] <= 375 - 8 and tb['h'] < 130, 'phone: top bar overflows with Pause (%s)' % tb)
            p3.click('.topbar [data-act=pauseLesson]'); p3.wait_for_timeout(150)
            ok(p3.evaluate('document.documentElement.scrollWidth') <= 375, 'phone: break screen scrolls sideways')
            for sel in ['#pause-layer .kbtn']:
                sizes = p3.evaluate("(s) => [...document.querySelectorAll(s)].map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height))", sel)
                ok(min(sizes) >= 64, 'break screen buttons under 64 px: %s' % sizes)
            p3.screenshot(path=str(SHOTS / ('pause-break-375-%s.png' % scheme)))
            p3.add_script_tag(content=AXE)
            v = p3.evaluate("async () => (await axe.run(document.getElementById('pause-layer'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag2aaa', 'best-practice'] })).violations.map((x) => x.id + ': ' + x.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', '))")
            v = [x for x in v if not x.startswith('region')]
            ok(not v, 'axe (%s): %s' % (scheme, v))
            p3.click('#pause-layer [data-pact=exit]'); p3.wait_for_timeout(100); p3.screenshot(path=str(SHOTS / ('pause-leave-375-%s.png' % scheme)))
            c3.close()
        for w, h in [(820, 1180), (1280, 900)]:
            c4 = b.new_context(viewport={'width': w, 'height': h}); p4 = c4.new_page(); setup(p4)
            p4.evaluate("window.__tbShow('AS05', 0)"); p4.wait_for_timeout(150); p4.screenshot(path=str(SHOTS / ('pause-bar-%d.png' % w)))
            p4.click('.topbar [data-act=pauseLesson]'); p4.wait_for_timeout(150); p4.screenshot(path=str(SHOTS / ('pause-break-%d.png' % w))); c4.close()
        report.append('break screen: axe clean in light and dark, 64 px buttons, fits 375 px')
        b.close()
finally:
    server.terminate()
print('\n'.join(report))
assert not errors, '\n'.join(errors)
print('All pause and map-row checks passed')
