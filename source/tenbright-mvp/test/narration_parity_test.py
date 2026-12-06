"""Instructional voice parity: every language teaches like English (owner's narration parity directive, Dec 5, 2026).

English is the reference. For each instructional event the app has, this suite triggers it in English and in each other
language and reads the app's own narration record (AUDIO.log: recordings, a device voice, or nothing):
  lesson introduction, step-by-step lesson screens, a question read aloud, a hint, a wrong answer (clue and encouragement),
  a right answer (praise), "Where will I use this?", a game's instructions, a money adventure, a discovery card on the map,
  and the break screen.
Rules, per language and event:
  1 parity: if English narrates the event, the language narrates it too (same event, no tap needed where English needs none);
  2 right language: recordings of that language, or a device voice of that language; never English or another language;
  3 a language with recordings plays them on every event (device-independent), even on a device with no voice for it;
  4 a language with neither recordings nor a device voice shows the child the "no voice" notice (never silent without a word).
Two emulated devices (Chromium, not physical devices): an iPhone (its voice list: no Haitian Creole voice) and a computer
with only English voices installed (common on Windows). Run after build: python3 test/narration_parity_test.py
"""
import json, os, pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = pathlib.Path(os.environ.get('TB_DIST', str(ROOT / 'dist')))
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
LANGS = os.environ.get('LANGS', 'en,es,fr,ht,zh,ar,ko').split(',')
VPREFIX = {'es': 'es', 'fr': 'fr', 'ht': 'ht', 'zh': 'zh', 'ar': 'ar', 'ko': 'ko', 'en': 'en'}
IPHONE = [('Samantha', 'en-US'), ('Aaron', 'en-US'), ('Paulina', 'es-MX'), ('Jorge', 'es-ES'), ('Thomas', 'fr-FR'), ('Amélie', 'fr-CA'),
          ('Meijia', 'zh-TW'), ('Majed', 'ar-001'), ('Yuna', 'ko-KR')]
ENGLISH_ONLY = [('Microsoft David', 'en-US'), ('Microsoft Zira', 'en-US')]

# a device: its voices, speech that iOS-style needs a first tap, and an audio context that resumes only inside a tap
EMU = r"""(voices) => {
  const L = window.__emu = { log: [], unlocked: false, gesture: false };
  ['click', 'touchend', 'keydown', 'pointerup'].forEach((ev) => window.addEventListener(ev, () => { L.gesture = true; setTimeout(() => { L.gesture = false; }, 0); }, true));
  L.voices = voices.map(([name, lang]) => ({ name, lang, localService: true, default: false, voiceURI: name }));
  class U { constructor(t) { this.text = String(t == null ? '' : t); this.lang = ''; this.voice = null; this.rate = 1; this.pitch = 1; this.volume = 1; this.onstart = this.onend = this.onerror = null; } }
  window.SpeechSynthesisUtterance = U;
  const q = []; let cur = null, tm = 0;
  const next = () => { if (cur || !q.length) return; const u = cur = q.shift();
    setTimeout(() => { if (cur !== u) return; if (u.onstart) u.onstart({}); tm = setTimeout(() => { if (cur !== u) return; cur = null; if (u.onend) u.onend({}); next(); }, Math.min(900, 100 + u.text.length * 8)); }, 10); };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { get speaking() { return !!cur; }, get pending() { return q.length > 0; }, paused: false,
    getVoices: () => L.voices.slice(), speak(u) { if (!L.unlocked) { if (L.gesture) L.unlocked = true; else return; } q.push(u); next(); },
    cancel() { q.length = 0; cur = null; clearTimeout(tm); }, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} } });
}"""
STATE = """(n) => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
  E.SKILL_ORDER.slice(0, n).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = 1764000000000; });
  E.refreshUnlocks(c.skills); window.__tbSave(); }"""
errors, report = [], []
ok = lambda c, m: c or errors.append(m)


def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_selector('text=Set up as a parent')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate(STATE, 70)


def answer(pg, right):
    it = pg.evaluate("() => { const s = window.__tbSession(); return s && s.item ? { a: String(s.item.answer) } : null; }")
    if not it: return False
    if pg.locator('.choices button[data-act="choose"]').count():
        vals = pg.evaluate("() => [...document.querySelectorAll('.choices button[data-act=\"choose\"]')].map((b) => b.dataset.v)")
        pick = it['a'] if right and it['a'] in vals else next((v for v in vals if v != it['a']), vals[0])
        pg.locator('.choices button[data-act="choose"][data-v="%s"]' % pick.replace('"', '\\"')).first.click()
    elif pg.locator('.pad button').count():
        for d in (it['a'] if right else ('9' if it['a'] != '9' else '8')):
            if pg.locator('.pad button[data-d="%s"]' % d).count(): pg.locator('.pad button[data-d="%s"]' % d).first.click()
    if not pg.locator('.checkbtn').count(): return False
    pg.locator('.checkbtn').first.click()
    return True


# the instructional events: (name, action). Each action brings the event about the way a child would meet it.
def ev_lesson(pg): pg.evaluate("window.__tbLesson('AS05')")
def ev_steps(pg):
    pg.evaluate("window.__tbLesson('AS05')"); pg.wait_for_timeout(400); mark(pg)
    pg.locator('[data-act="frameNext"]').first.click()  # the child taps Next, as in a real lesson
def ev_question(pg): pg.evaluate("window.__tbShow('AS05', 0)")
def ev_hint(pg):
    pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(300); mark(pg)
    pg.locator('[data-act="hint"]').first.click()
def ev_wrong(pg):
    pg.evaluate("window.__tbShow('MU02', 0)"); pg.wait_for_timeout(300); mark(pg); answer(pg, False)
def ev_right(pg):
    pg.evaluate("window.__tbShow('MU02', 0)"); pg.wait_for_timeout(300); mark(pg); answer(pg, True)
def ev_useit(pg): pg.evaluate("window.__tbUseIt('AS05')")
def ev_game(pg): pg.evaluate("window.__tbGame('bridge', 1)")
def ev_adventure(pg): pg.evaluate("window.__tbAdventure('piggy')")
def ev_card(pg):
    pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(300); mark(pg)
    pg.locator('[data-act="dest"]').first.click()
def ev_break(pg):
    pg.evaluate("window.__tbShow('AS05', 0)"); pg.wait_for_timeout(300); mark(pg)
    pg.locator('[data-act="pauseLesson"]').first.click()
EVENTS = [('lesson introduction', ev_lesson), ('lesson steps', ev_steps), ('question read aloud', ev_question), ('hint', ev_hint),
          ('wrong answer: clue and encouragement', ev_wrong), ('right answer: praise', ev_right), ('Where will I use this?', ev_useit),
          ('game instructions', ev_game), ('money adventure', ev_adventure), ('discovery card on the map', ev_card), ('break screen', ev_break)]
MARK = {}


def mark(pg):
    MARK['n'] = len(pg.evaluate('window.__tbNarrLog()')); MARK['at'] = pg.evaluate('Date.now()')


def run_event(pg, fn):
    """the event, then what was heard: entries of the narration record made after it (auto), else after a Listen tap"""
    pg.evaluate("window.__tbView('map')"); pg.wait_for_timeout(150)
    mark(pg)
    fn(pg)
    pg.wait_for_timeout(2600)
    log = [e for e in pg.evaluate('window.__tbNarrLog()') if e['at'] >= MARK['at']]
    auto = bool(log)
    if not log and pg.locator('#pause-layer [data-pact="say"], main [data-act="say"]').count():
        pg.locator('#pause-layer [data-pact="say"], main [data-act="say"]').first.click(); pg.wait_for_timeout(2200)
        log = [e for e in pg.evaluate('window.__tbNarrLog()') if e['at'] >= MARK['at']]
    if pg.locator('#pause-layer [data-pact="resume"]').count():
        pg.locator('#pause-layer [data-pact="resume"]').first.click(); pg.wait_for_timeout(200)
    return auto, log


def run(device, voices):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844})
        ctx.add_init_script('(%s)(%s)' % (EMU, json.dumps(voices)))
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append('page error: %s' % e))
        setup(pg)
        pg.evaluate("window.__tbView('who')"); pg.wait_for_timeout(200)
        pg.locator('[data-act=pick]').first.click(); pg.wait_for_timeout(400)  # the first tap: sound unlocked, as on a phone
        recorded = pg.evaluate('Object.keys(window.__tbVoiceLangs().index)')
        ref = {}
        table = {}
        for l in LANGS:
            pg.evaluate("(l) => window.__tbSetLang(l)", l); pg.wait_for_timeout(800)
            has_voice = any(v[1].lower().startswith(VPREFIX[l]) for v in voices)
            row = {}
            for name, fn in EVENTS:
                auto, log = run_event(pg, fn)
                routes = sorted({e['route'] for e in log})
                row[name] = ('auto ' if auto else 'tap ') + ('+'.join(routes) if routes else 'silent')
                if l == 'en':
                    ref[name] = auto and bool(log)
                    ok(any(e['route'] == 'rec' for e in log), '[%s] en %s: English recordings did not play (%s)' % (device, name, log[-2:]))
                    continue
                # 1 parity with English
                if ref.get(name):
                    ok(auto, '[%s] %s %s: English narrates this on its own, %s does not (%s)' % (device, l, name, l, log[-2:]))
                # 2 the right language only
                for e in log:
                    ok(e['lang'] == l, '[%s] %s %s: a line was spoken for language %s' % (device, l, name, e['lang']))
                    if e['route'] == 'device':
                        ok(e.get('vlang', '').lower().startswith(VPREFIX[l]), '[%s] %s %s: device voice of another language: %s %s' % (device, l, name, e.get('voice'), e.get('vlang')))
                    if e['route'] == 'rec':
                        ok(e['who'].endswith(':' + l), '[%s] %s %s: recordings of another language: %s' % (device, l, name, e['who']))
                # 3 recorded languages play their recordings, whatever the device has
                if l in recorded and ref.get(name):
                    ok(any(e['route'] == 'rec' for e in log), '[%s] %s %s: has recordings but played %s' % (device, l, name, routes))
                # 4 no recordings and no voice: the child is told
                if l not in recorded and not has_voice and ref.get(name):
                    ok(all(e['route'] in ('none', 'blocked') for e in log) and log, '[%s] %s %s: expected the no-voice notice route, got %s' % (device, l, name, routes))
            table[l] = row
        b.close()
        report.append('%s (recorded languages: %s)' % (device, ', '.join(['en'] + recorded)))
        for name, _ in EVENTS:
            report.append('  %-38s %s' % (name, '  '.join('%s: %s' % (l, table[l][name]) for l in LANGS)))


COVER = 0.995  # share of everything Pip and Zuri say (a fresh sample) that a recorded language plays fully from recordings


def coverage():
    """5 every recorded language covers what the app says: a wording change that is not re-recorded fails here"""
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(); pg.goto(URL)
        res = pg.evaluate("""async () => { const I = window.TBi18n, S = window.TBSpeech, idx = window.__tbVoiceLangs().index, out = {};
          for (const l of Object.keys(idx)) for (const who of ['pip', 'zuri']) {
            await I.ensure(l);  // phrases load on demand
            const m = await (await fetch(idx[l][who])).json(), has = (k) => !!m.clips[k];
            const c = window.__tbSpeechCorpus(8, who, true), all = c.fixed.concat(c.dynamic);
            let ok = 0; const miss = [];
            for (const u of all) { const sp = I.speakableL(l, I.t(u, l)); if (I.planL(l, sp, has, S.PAUSE)) ok++; else if (miss.length < 5) miss.push(sp.slice(0, 100)); }
            // 6 a story line plays from recordings whichever name the story picked (names are clips of their own)
            const NRE = new RegExp('\\b(?:' + I.NAMES.join('|') + ')\\b', 'g'); let nameBad = 0; const nameMiss = [];
            for (const u of all) { NRE.lastIndex = 0; if (!NRE.test(u)) continue;
              if (!I.planL(l, I.speakableL(l, I.t(u, l)), has, S.PAUSE)) continue;
              for (const nm of I.NAMES) { const v = u.replace(NRE, nm), sp = I.speakableL(l, I.t(v, l));
                if (!I.planL(l, sp, has, S.PAUSE)) { nameBad++; if (nameMiss.length < 3) nameMiss.push(sp.slice(0, 100)); } } }
            out[l + ' ' + who] = { n: all.length, ok, miss, nameBad, nameMiss };
          }
          return out; }""")
        b.close()
    for k, r in res.items():
        share = r['ok'] / max(1, r['n'])
        report.append('coverage %s: %d of %d utterances fully recorded (%.2f%%)' % (k, r['ok'], r['n'], 100 * share))
        ok(r['nameBad'] == 0, 'coverage %s: %d story lines lose their recording with another name, e.g. %s' % (k, r['nameBad'], r['nameMiss']))
        ok(share >= COVER, 'coverage %s %.2f%% < %.1f%%: re-record (narration/record_lang.py); e.g. %s' % (k, 100 * share, 100 * COVER, r['miss'][:3]))


try:
    coverage()
    run('emulated iPhone', IPHONE)
    run('emulated computer with English voices only', ENGLISH_ONLY)
finally:
    server.kill()
for r in report: print(r)
if errors:
    seen = []
    [seen.append(e) for e in errors if e not in seen]
    print('FAIL narration_parity_test: %d problems' % len(errors)); [print('  - ' + e[:300]) for e in seen[:80]]; sys.exit(1)
print('PASS narration_parity_test (emulated devices in Chromium; not physical devices)')
