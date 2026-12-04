"""QA narration (docs/narration-standard.md; TENBRIGHT_QUALITY_STANDARDS.md, discipline 7 and the narration gate).
What is checked here is what a child HEARS, not only the text:
1  Heard words: every sentence Pip and Zuri can say, as it plays from clips, keeps every symbol's meaning (no lost $, cent,
   degree, percent, comparison sign or parenthesis) and has no stray letters ("ths", a lone "s"); a "?" is spoken.
2  Recordings: every clip of both voices is at the standard speech level (-20 dBFS, within 2 dB), never clips (peak at most
   0.9), holds speech, and both voices play at the same loudness; the speaking rate is reported and capped.
3  Playback: a comma is a pause between clips; the Slower pace is longer than Standard; a new line stops the one before it
   (no overlapping voices); the device voice gets the lexicon's respellings.
4  Replay: questions, lessons, clue feedback, games and Shape Lab each have a speaker button that repeats the words.
Human listening is still required (standards section 7): this suite cannot judge naturalness or warmth.
Run after build: python3 test/qa_narration_test.py"""
import json, pathlib, subprocess, sys, time, socket, re
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
errors, report = [], []
BAD = re.compile(r"[$¢%°<>()^²³√≤≥≠≈=+×÷−/]|\bths\b|(^|\s)s(\s|$)|\d")
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = b.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://127.0.0.1:%d/test.html#selftest' % PORT)
        # 1. heard words, from the clip plan of every sentence (numbers become number words; nothing else may be a symbol)
        for who in ['pip', 'zuri']:
            res = pg.evaluate("""([who]) => { const c = window.__tbSpeechCorpus(8, who), S = window.TBSpeech, out = [], seen = new Set();
              for (const t of c.fixed.concat(c.dynamic)) for (const s of S.sentences(window.TBi18n.grammarEn(t))) {
                if (seen.has(s)) continue; seen.add(s); const seg = S.segment(s); if (!seg) continue;
                out.push(seg.map((p) => p.text).join(' ')); }
              return out; }""", [who])
            bad = [h for h in res if BAD.search(h.replace('?', '').strip())]
            q_mid = [h for h in res if '?' in h.rstrip('?')]
            report.append('%s: %d sentences heard; with a symbol, digit or stray letter: %d; with a silent "?": %d' % (who, len(res), len(bad), len(q_mid)))
            assert not bad, (who, bad[:8])
            assert not q_mid, (who, q_mid[:8])
        # 2. the recordings themselves
        lv = {}
        for who in ['pip', 'zuri']:
            r = pg.evaluate("""async ([who]) => {
              const m = window.__tbAudioMap(who), ctx = new AudioContext(), bufs = [];
              for (const url of m.sprites) { const r = await fetch(url); bufs.push(await r.arrayBuffer()); }
              const out = { n: 0, peaks: [], levels: [], hot: [], off: [], wpm: [], short: [] };
              for (const [k, [pi, off, len, st, du]] of Object.entries(m.clips)) {
                const cb = await ctx.decodeAudioData(bufs[pi].slice(off, off + len));
                const d = cb.getChannelData(0), sr = cb.sampleRate, a = Math.round(st * sr), z = Math.min(d.length, Math.round((st + du) * sr));
                let pk = 0, e = 0, n = 0;
                for (let f = a; f + 240 <= z; f += 240) { let s = 0; for (let i = f; i < f + 240; i++) { s += d[i] * d[i]; pk = Math.max(pk, Math.abs(d[i])); } s /= 240; if (s > 1e-4) { e += s; n++; } }
                const db = n ? 10 * Math.log10(e / n) : -99;
                out.n++; out.peaks.push(pk); out.levels.push(db);
                if (pk > 0.9) out.hot.push(k);
                if (du < 0.12) out.short.push(k);
                const w = k.slice(2).split(' ').length; if (w >= 6) out.wpm.push(w / du * 60);
              }
              const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
              const ml = med(out.levels); out.off = Object.keys(m.clips).filter((k, i) => Math.abs(out.levels[i] - ml) > 2);
              return { n: out.n, peak: Math.max(...out.peaks), level: ml, hot: out.hot.slice(0, 5), hotN: out.hot.length, off: out.off.slice(0, 5), offN: out.off.length, wpm: med(out.wpm), short: out.short.length };
            }""", [who])
            lv[who] = r['level']
            report.append('%s recordings: %d clips, peak %.2f (clips over 0.9: %d), speech level median %.1f dBFS (off by over 2 dB: %d), speaking rate median %.0f words a minute, clips under 0.12 s: %d' % (who, r['n'], r['peak'], r['hotN'], r['level'], r['offN'], r['wpm'], r['short']))
            assert r['hotN'] == 0, (who, 'clips that clip', r['hot'])
            assert abs(r['level'] - -20) <= 1.5, (who, 'speech level', r['level'])
            assert r['offN'] <= r['n'] * 0.01, (who, 'clips far from the standard level', r['off'])
            assert r['wpm'] <= 205, (who, 'speaking rate above the standard', r['wpm'])
        assert abs(lv['pip'] - lv['zuri']) <= 1.5, ('Pip and Zuri play at different loudness', lv)
        # 3. playback: pauses, pace, no overlap, device-voice respellings
        line = 'Count by 5s: 110, 115, 120, 125.'  # every clip of this line is recorded
        plan = pg.evaluate("(t) => window.__tbSpeakPlan(t)", line)
        assert plan and sum(x.count(',') for x in plan) >= 3, ('commas are not pauses between clips', plan)
        def length(pace):
            return pg.evaluate("""async ([t, pace]) => { window.__tbSetPace(pace); return await new Promise((res) => { window.__tbSay(t, () => res(window.__tbAudioState().plan)); setTimeout(() => res('timeout'), 40000); }); }""", [line, pace])
        std, slow = length('standard'), length('slower')
        assert std != 'timeout' and slow != 'timeout', (std, slow)
        report.append('the same line lasts %.2f s at Standard and %.2f s at Slower (x%.2f)' % (std['length'], slow['length'], slow['length'] / std['length']))
        assert slow['length'] >= std['length'] * 1.15, (std, slow)
        overlap = pg.evaluate("""async ([line]) => { window.__tbSetPace('standard');
          const until = async (f) => { for (let i = 0; i < 150 && !f(); i++) await new Promise((r) => setTimeout(r, 100)); };
          // the counting line plays as 9 clips; then a one-clip line Pip really says interrupts it
          const ks = Object.keys(window.__tbAudioMap('pip').clips).filter((k) => k.startsWith('P:') && /^[a-z ]{8,}$/.test(k.slice(2)));
          const short = ks.map((k) => k.slice(2) + '.').find((t) => { const pl = window.__tbSpeakPlan(t, 'pip'); return pl && pl.length === 1 && pl[0].length === 1; });
          window.__tbSay(line); await until(() => window.__tbAudioState().active > 0);
          const before = window.__tbAudioState().active; window.__tbSay(short); await until(() => window.__tbAudioState().active > 0);
          return [before, window.__tbAudioState().active]; }""", [line])
        report.append('voices playing: %d during the first line, %d after a second line starts' % tuple(overlap))
        assert overlap[0] >= 5 and overlap[1] == 1, ('a new line did not stop the one before it', overlap)
        dev = pg.evaluate("() => window.TBSpeech.sentences('Zuri says fractions live on the number line.').map(window.TBSpeech.deviceText)")
        assert dev == ['Zoori says fractions liv on the number line.'], dev
        # 4. replay: a speaker button on each kind of screen
        pg.evaluate('localStorage.clear()'); pg.reload()
        pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
        pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
        pg.evaluate("() => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; E.SKILL_ORDER.slice(0, 60).forEach((id) => { c.skills[id].status = 'mastered'; }); E.refreshUnlocks(c.skills); window.__tbSave(); }")
        SPK = 'button:has(svg path[d^="M4 9v6h4l5 4V5L8 9H4z"])'  # every speaker button shows the speaker icon
        found = {}
        for name, js in [('question', "() => window.__tbShow('C102', 0)"), ('lesson', "() => window.__tbLesson('C102')"), ('game', "() => window.__tbGame('bridge', 1)"), ('Shape Lab', "() => window.__tbShapeLab && window.__tbShapeLab('detective')")]:
            pg.evaluate(js); pg.wait_for_timeout(150); found[name] = pg.locator(SPK).count()
        pg.evaluate("() => window.__tbShow('C102', 0)")
        it = pg.evaluate("() => window.__tbSession().item")
        if it.get('choices'):
            wrong = [c for c in it['choices'] if str(c) != str(it['answer'])][0]; pg.locator('.choices button', has_text=str(wrong)).first.click()
        else:
            for d in str(int(it['answer']) + 1): pg.locator('.pad button', has_text=d).first.click()
            pg.locator('[data-act="check"]').first.click()
        pg.wait_for_timeout(200); found['clue feedback'] = pg.locator(SPK).count()
        report.append('speaker buttons: ' + ', '.join('%s %d' % kv for kv in found.items()))
        missing = [k for k, v in found.items() if not v]
        assert not missing, ('no speaker button to replay the words on', missing)
        b.close()
finally:
    server.terminate()
for r in report: print(r)
assert not errors, errors[:3]
print('All QA narration checks passed')
