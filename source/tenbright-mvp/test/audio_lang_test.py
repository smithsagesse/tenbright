"""Multilingual audio: narration and music in every language, on an emulated iPhone (owner's audio directive, Dec 5, 2026).

Why: on the owner's iPhone, music and narration played in English and both went silent after switching to Haitian Creole.
This suite is permanent: it must pass whenever the language system, the narrator, the lesson engine or the music changes
(TENBRIGHT_QUALITY_STANDARDS.md, the multilingual audio rule). It runs in the QA gate.

The iPhone is EMULATED in Chromium (this is not a physical device test). The emulation copies the iOS Safari rules that
caused the failure, as documented by WebKit and MDN:
  - an AudioContext starts suspended and resume() works only inside a tap (click, touchend, keydown);
  - iOS can put the AudioContext in the non-standard state "interrupted" (screen locked, another app's sound, a call);
  - speechSynthesis stays silent until its first speak() comes inside a tap; until then speak() is dropped and no
    onstart, onend or onerror event ever arrives; cancel() fires no events either;
  - the device voices of an iPhone in the US: English, Spanish, French, Chinese (Taiwan), Arabic, and no Haitian Creole
    voice (pass 2 adds one, because iOS 26.4 added Haitian Creole as a system language).

Checks, for each language en, es, fr, ht, zh, ar, separately for music and narration:
 1 Cold start in that language (the reported case): after the first tap the music plays and is not held down.
 2 Narration: English plays Pip's recordings; es, fr, zh, ar use a device voice of that language only; Haitian Creole
   never uses an English, French or other voice. With no voice for the language the child sees a plain notice and the
   words, and the music is not lowered for a voice that is not heard.
 3 Lesson navigation: three lesson screens and two questions each narrate in the language (or show the notice).
 4 An interruption (locked screen, a call): the next tap brings the music and the voice back.
 5 Switching stress test: en > es > fr > ht > zh > ar > en through the grown-ups language menu, 5 times, with a lesson,
   a question and the map each time: no silence where sound is possible, no wrong language, no two voices at once,
   no reload needed.
 6 "Turn on sound" retry: when the voice was blocked, the notice's button brings it back in a tap.
Run after build: python3 test/audio_lang_test.py
"""
import json, os, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = pathlib.Path(os.environ.get('TB_DIST', str(ROOT / 'dist')))
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
LANGS = os.environ.get('LANGS', 'en,es,fr,ht,zh,ar,ko').split(',')  # LANGS=en,ht limits a quick look; the gate runs all
QUICK = os.environ.get('TB_QUICK') == '1'  # skips the stress test and pass 2 (quick looks only, never the gate)
VOICE_LANG = {'es': 'es', 'fr': 'fr', 'ht': 'ht', 'zh': 'zh-TW', 'ar': 'ar', 'ko': 'ko'}

# ---------- the emulated iPhone (installed before the page's own script runs) ----------
IOS = r"""(withHt) => {
  const L = window.__ios = { log: [], dropped: 0, unlocked: false, blocked: 0, interrupted: new Set(), contexts: [], gesture: false, maxQueue: 0 };
  // a tap: true only while the tap's own handlers run (iOS counts click, touchend and keydown)
  ['click', 'touchend', 'keydown', 'pointerup', 'mouseup'].forEach((ev) => window.addEventListener(ev, () => { L.gesture = true; setTimeout(() => { L.gesture = false; }, 0); }, true));
  const V = (name, lang) => ({ name, lang, localService: true, default: false, voiceURI: 'com.apple.voice.' + name });
  L.voices = [V('Samantha', 'en-US'), V('Aaron', 'en-US'), V('Daniel', 'en-GB'), V('Paulina', 'es-MX'), V('Jorge', 'es-ES'), V('Thomas', 'fr-FR'), V('Amélie', 'fr-CA'),
    V('Meijia', 'zh-TW'), V('Tingting', 'zh-CN'), V('Sinji', 'zh-HK'), V('Majed', 'ar-001'), V('Yuna', 'ko-KR')];
  if (withHt) L.voices.push(V('Kreyol', 'ht-HT'));
  class Utterance { constructor(t) { this.text = String(t == null ? '' : t); this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1; this.onstart = this.onend = this.onerror = null; } }
  window.SpeechSynthesisUtterance = Utterance;
  const queue = []; let cur = null, tmr = 0;
  const next = () => {
    if (cur || !queue.length) return;
    const u = cur = queue.shift();
    setTimeout(() => {
      if (cur !== u) return;
      L.log.push({ text: u.text, voice: u.voice ? u.voice.name : null, vlang: u.voice ? u.voice.lang : u.lang, app: document.documentElement.lang, vol: u.volume, at: Date.now(),
        clips: !!(window.__tbClipsLive && window.__tbClipsLive()) });
      if (u.onstart) u.onstart({});
      tmr = setTimeout(() => { if (cur !== u) return; cur = null; if (u.onend) u.onend({}); next(); }, Math.min(1200, 120 + u.text.length * 12));
    }, 15);
  };
  const synth = {
    get speaking() { return !!cur; }, get pending() { return queue.length > 0; }, paused: false,
    getVoices: () => L.voices.slice(),
    speak(u) { if (!L.unlocked) { if (L.gesture) L.unlocked = true; else { L.dropped++; return; } } queue.push(u); L.maxQueue = Math.max(L.maxQueue, queue.length); next(); },
    cancel() { queue.length = 0; cur = null; clearTimeout(tmr); }, // iOS: no events for what was cancelled
    pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  const NAC = window.AudioContext, P = NAC.prototype, nResume = P.resume, nSuspend = P.suspend;
  const desc = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state');
  Object.defineProperty(BaseAudioContext.prototype, 'state', { configurable: true, get() { return L.interrupted.has(this) ? 'interrupted' : desc.get.call(this); } });
  P.resume = function () { if (!L.gesture) { L.blocked++; return Promise.reject(new DOMException('a tap is needed', 'NotAllowedError')); } L.interrupted.delete(this); return nResume.call(this); };
  window.AudioContext = class extends NAC { constructor(o) { super(o); L.contexts.push(this); nSuspend.call(this); } };
  window.webkitAudioContext = undefined;
  L.suspend = () => { L.contexts.forEach((c) => { L.interrupted.delete(c); nSuspend.call(c); }); };
  L.interrupt = () => { L.contexts.forEach((c) => { L.interrupted.add(c); nSuspend.call(c); try { c.dispatchEvent(new Event('statechange')); } catch (e) {} }); synth.cancel(); };
}"""

STATE = """(n) => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
  E.SKILL_ORDER.slice(0, n).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = 1764000000000; });
  E.refreshUnlocks(c.skills); window.__tbSave(); }"""
errors, report = [], []
ok = lambda c, m: c or errors.append(m)
M = lambda pg: pg.evaluate('window.__tbMusic()')
IOSS = lambda pg: pg.evaluate("({ log: __ios.log.length, dropped: __ios.dropped, unlocked: __ios.unlocked, blocked: __ios.blocked, ctx: __ios.contexts.map((c) => c.state), maxQueue: __ios.maxQueue })")


def until(pg, js, ms=8000):
    t = time.time()
    while time.time() - t < ms / 1000:
        if pg.evaluate(js): return True
        pg.wait_for_timeout(60)
    return False


def tap(pg, sel):
    """a real tap: Playwright's click is trusted input, as a finger on the screen"""
    pg.locator(sel).first.click()


def setup(pg, l):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate(STATE, 60)
    # the grown-up turned music on and chose the language on an earlier day: both are saved device settings
    pg.evaluate("(l) => { const s = JSON.parse(localStorage.getItem('tenbright-mvp-v1')); s.settings.music = true; s.settings.lang = l; localStorage.setItem('tenbright-mvp-v1', JSON.stringify(s)); }", l)


def cold_start(pg, l):
    """the app opened fresh in language l (no tap yet), then the child taps their name"""
    pg.reload(); pg.wait_for_timeout(400)
    pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(200)
    tap(pg, '[data-act=pick]'); pg.wait_for_timeout(300)


def voice_done(pg, ms=30000):
    """the guide's line has finished: recordings in every recorded language last several seconds, as in English, and the
    music rightly stays lowered under them (since Dec 5, 2026 Spanish and Kreyòl are recorded, not 1-second device lines)"""
    return until(pg, "!window.__tbClipsLive() && !(window.speechSynthesis && window.speechSynthesis.speaking)", ms)


def music_heard(pg, ms=9000):
    """music is audible: a track playing, the audio running and the music not held down"""
    return until(pg, "(() => { const m = window.__tbMusic(); return m.status === 'playing' && m.ctx === 'running' && m.fade > 0.5 && m.duck > 0.9; })()", ms)


def narration(pg, l, before, where):
    """what the guide did since `before` (a log length and a clip count)"""
    st = pg.evaluate('window.__tbAudioState()')
    log = pg.evaluate('(n) => __ios.log.slice(n)', before['log'])
    clips = st['clipsPlayed'] - before['clips']
    notice = pg.evaluate("(() => { const n = document.querySelector('#sound-note'); return n ? n.innerText : ''; })()")
    if l == 'en':
        ok(clips > 0, '%s en: Pip\'s recordings did not play (%s)' % (where, st))
        ok(all(e['vlang'].startswith('en') for e in log), '%s en: a non-English device voice spoke %s' % (where, log))
    else:
        # since Dec 5, 2026 a language can have its own recordings (narration/record_lang.py): those play, on any device
        recorded = l in pg.evaluate('Object.keys(window.__tbVoiceLangs().index)')
        heard = [e for e in pg.evaluate('window.__tbNarrLog()') if e['at'] >= before.get('at', 0)]
        ok(all(e['lang'] == l and (e['route'] != 'rec' or e['who'].endswith(':' + l)) for e in heard),
           '%s %s: recordings of another language played: %s' % (where, l, [e['who'] for e in heard if e['route'] == 'rec'][:3]))
        if not recorded:
            ok(clips == 0, '%s %s: English recordings played in %s (%d clips)' % (where, l, l, clips))
        wrong = [e for e in log if not e['vlang'].lower().startswith(VOICE_LANG[l].lower())]
        ok(not wrong, '%s %s: wrong-language voice %s' % (where, l, wrong[:2]))
        has_voice = pg.evaluate("(l) => __ios.voices.some((v) => v.lang.toLowerCase().startsWith(l))", VOICE_LANG[l].lower())
        if recorded:
            ok(clips > 0 and any(e['route'] == 'rec' for e in heard), '%s %s: its recordings did not play (%s)' % (where, l, heard[-2:]))
        elif has_voice:
            ok(log, '%s %s: no narration in %s although the device has a voice (%s)' % (where, l, l, IOSS(pg)))
        else:
            ok(not log, '%s %s: something spoke with no voice for the language: %s' % (where, l, log[:2]))
            ok(('novoice:' + l) in pg.evaluate('window.__tbSound().seen'), '%s %s: no notice that the voice is not on this device' % (where, l))
    return {'clips': clips, 'log': log, 'notice': notice}


def mark(pg):
    return {'log': pg.evaluate('__ios.log.length'), 'clips': pg.evaluate('window.__tbAudioState().clipsPlayed'), 'at': pg.evaluate('Date.now()')}


def run(withHt):
    tag = 'with a Kreyòl voice' if withHt else 'iPhone voices (no Kreyòl)'
    with sync_playwright() as p:
        # no autoplay flag: like iOS, audio needs a tap
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
        ctx.add_init_script('(%s)(%s)' % (IOS, 'true' if withHt else 'false'))
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append('page error: %s' % e))
        pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)

        for l in LANGS:
            setup(pg, l)
            # 1 cold start in that language: the first tap starts the music
            cold_start(pg, l)
            ok(pg.evaluate('document.documentElement.lang').lower().startswith({'zh': 'zh', 'ar': 'ar', 'ht': 'ht', 'ko': 'ko'}.get(l, l)), '%s: page language not set' % l)
            ok(music_heard(pg), '[%s] %s cold start: music not heard after the first tap (%s; %s)' % (tag, l, M(pg), IOSS(pg)))
            # 2 a question: the guide reads it on its own, then again on Listen
            m0 = mark(pg)
            pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(1800)
            tap(pg, 'main [data-act=say]'); pg.wait_for_timeout(2500)
            n = narration(pg, l, m0, '[%s] question' % tag)
            ok(voice_done(pg), '[%s] %s: the guide never finished speaking' % (tag, l))
            ok(music_heard(pg, 6000), '[%s] %s: music held down after the question was read (%s)' % (tag, l, M(pg)))
            # 3 lesson navigation: three screens of a lesson, then two questions
            m1 = mark(pg)
            frames = pg.evaluate("window.__tbLesson('AS05')")
            for f in range(min(3, frames)):
                pg.evaluate('(f) => window.__tbFrame(f)', f); pg.wait_for_timeout(900)
            for sk in ('PV03', 'MU02'):
                pg.evaluate("(s) => window.__tbShow(s, 0)", sk); pg.wait_for_timeout(900)
            tap(pg, 'main [data-act=say]'); pg.wait_for_timeout(2000)
            narration(pg, l, m1, '[%s] lesson' % tag)
            # 4 an interruption (locked screen, a call), then the child taps
            pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(400)
            pg.evaluate('__ios.interrupt()'); pg.wait_for_timeout(300)
            ok(pg.evaluate('__ios.contexts.every((c) => c.state === "interrupted")'), '%s: emulator could not interrupt' % l)
            tap(pg, '.stage'); pg.wait_for_timeout(200)
            ok(music_heard(pg), '[%s] %s: music did not come back after an interruption and a tap (%s)' % (tag, l, M(pg)))
            m2 = mark(pg)
            pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(400); tap(pg, 'main [data-act=say]'); pg.wait_for_timeout(2000)
            narration(pg, l, m2, '[%s] after interruption' % tag)
            # 4b iOS "suspended" (the app was in the background): the child taps Listen on a question. Before Dec 5, 2026
            # this tap woke the audio only in English, because only English narration touched the audio context
            pg.evaluate('__ios.suspend()'); pg.wait_for_timeout(300)
            ok(pg.evaluate('__ios.contexts.every((c) => c.state === "suspended")'), '%s: emulator could not suspend' % l)
            tap(pg, 'main [data-act=say]')
            ok(music_heard(pg), '[%s] %s: music did not come back after the app was suspended and Listen was tapped (%s)' % (tag, l, M(pg)))
            rec = l != 'en' and l in pg.evaluate('Object.keys(window.__tbVoiceLangs().index)')
            report.append('%s %s: music heard; narration %s' % (tag, l, 'recordings' if l == 'en' else ('its own recordings' if rec else (('device voice ' + n['log'][0]['voice']) if n['log'] else 'none on this device, notice shown: ' + repr(n['notice'][:60])))))

        if QUICK: b.close(); return
        # 5 switching stress test, 5 rounds, through the grown-ups language menu
        setup(pg, 'en'); cold_start(pg, 'en')
        order = ['en', 'es', 'fr', 'ht', 'zh', 'ar', 'ko', 'en']
        overlaps = 0
        for rnd in range(5):
            for l in order:
                pg.evaluate("window.__tbView('dashboard')"); pg.wait_for_timeout(150)
                pg.select_option('#app-lang', l)
                # the language's phrases load on demand (Dec 6, 2026): wait until the page has switched
                ok(until(pg, "document.documentElement.lang.toLowerCase().startsWith('%s')" % l, 5000), 'round %d: %s did not load' % (rnd + 1, l))
                tap(pg, 'main'); pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(150)
                ok(music_heard(pg, 7000), '[%s] round %d %s: map music not heard after switching (%s)' % (tag, rnd + 1, l, M(pg)))
                m = mark(pg)
                frames = pg.evaluate("window.__tbLesson('AS05')"); pg.wait_for_timeout(700)
                pg.evaluate('(f) => window.__tbFrame(f)', min(1, frames - 1)); pg.wait_for_timeout(500)
                pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(300)
                tap(pg, 'main [data-act=say]'); pg.wait_for_timeout(1500)
                narration(pg, l, m, '[%s] round %d' % (tag, rnd + 1))
                overlaps += pg.evaluate('(n) => __ios.log.slice(n).filter((e) => e.clips).length', m['log'])
                ok(voice_done(pg), '[%s] round %d %s: the guide never finished speaking' % (tag, rnd + 1, l))
                ok(music_heard(pg, 6000), '[%s] round %d %s: music held down after narration (%s)' % (tag, rnd + 1, l, M(pg)))
        ok(overlaps == 0, '[%s] a device voice spoke while recordings played (%d times)' % (tag, overlaps))
        ok(pg.evaluate('__ios.maxQueue') <= 40, '[%s] speech piled up: %d lines queued at once' % (tag, pg.evaluate('__ios.maxQueue')))
        report.append('%s: 5 rounds en>es>fr>ht>zh>ar>en: music heard after every switch, narration in the right language, no overlap' % tag)

        # 6 the retry: a voice blocked by iOS (no tap ever reached it) is brought back by "Turn on sound"
        if not withHt:
            setup(pg, 'ar'); pg.reload(); pg.wait_for_timeout(300)  # Arabic: a device-voice language (never recorded)
            pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(300)
            # a line said without any tap yet (as a screen that speaks on its own after a reload): iOS drops it
            pg.evaluate("window.__tbSay('Let us count.')"); pg.wait_for_timeout(3500)
            ok(pg.evaluate('__ios.dropped') > 0, 'emulator: the line was not dropped (%s)' % IOSS(pg))
            ok(M(pg)['duck'] is None or M(pg)['duck'] > 0.9, 'a dropped line held the music down (%s)' % M(pg))
            note = pg.locator('#sound-note')
            ok(note.is_visible(), 'blocked voice: no notice offering to turn on sound (%s)' % IOSS(pg))
            if note.is_visible():
                btn = pg.locator('#sound-note [data-act=soundRetry]')
                ok(btn.is_visible() and btn.bounding_box()['height'] >= 64, 'retry button missing or smaller than 64 px')
                m = mark(pg); btn.click(); pg.wait_for_timeout(2500)
                ok(pg.evaluate('(n) => __ios.log.slice(n).some((e) => e.vlang.startsWith("ar"))', m['log']), 'retry did not bring the Arabic voice back')
                ok(not pg.locator('#sound-note').is_visible() or 'not on this device' in pg.locator('#sound-note').inner_text(), 'notice stayed after the voice came back')
                report.append('retry: a blocked voice shows "Turn on sound"; one tap brings the voice back')
        b.close()


try:
    run(False)
    if not QUICK: run(True)
finally:
    server.kill()

for r in report: print('  ' + r)
if errors:
    seen = []
    for e in errors:
        if e not in seen: seen.append(e)
    print('FAIL audio_lang_test: %d problems' % len(errors)); [print('  - ' + e[:400]) for e in seen[:60]]; sys.exit(1)
print('PASS audio_lang_test (emulated iPhone in Chromium; not a physical device)')
