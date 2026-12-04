"""Record Pip's English narration with Kokoro and pack it into the audio sprites the app plays.

Every clip key comes from the app itself: the built test page lists everything Pip can say
(window.__tbSpeechCorpus) and src/speech.js splits each sentence into whole-sentence ("S:"),
phrase ("P:") and number ("N:") clips. So the recordings always match the app's wording.

Usage (from source/tenbright-mvp, after `node build.js`):
  python3 narration/record.py                 record only the clips the app needs but does not have yet
  python3 narration/record.py --drop KEY ...  also remove clips that are no longer used (exact keys)
  python3 narration/record.py --all           re-record every clip (e.g. after changing the voice); about 40 minutes
  python3 narration/record.py --say "Text"    write one test sentence to narration/say.wav and stop
  python3 narration/record.py --speaker zuri  the same for Zuri's voice (narration/voice-zuri.json, narration/audio-zuri)
  python3 narration/record.py --jobs 3        record with 3 processes (faster on a 4-core machine)

Pronunciation: words in the lexicon of src/speech.js (LEXICON) get their checked phonemes; every clip is levelled to
-20 dBFS speech with a ceiling, so no clip clips and Pip and Zuri play at the same loudness (docs/narration-standard.md).

Settings come from narration/voice.json: kokoro_voice, speed, lang.
Needs: pip install kokoro-onnx soundfile playwright; ffmpeg; the Kokoro v1.0 model files
(kokoro-v1.0.onnx, voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases "model-files-v1.0")
in $KOKORO_MODEL_DIR (default ~/kokoro-model). Everything runs on this machine; nothing is sent anywhere.
"""
import argparse, json, os, pathlib, socket, subprocess, sys, tempfile, time
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
NARR = ROOT / 'narration'
# each speaker has a voice file, a clip folder and a sprite name: Pip (narration/voice.json, audio/, pip-N.mp3) and
# Zuri (narration/voice-zuri.json, audio-zuri/, zuri-N.mp3); set by --speaker
SPEAKERS = {'pip': ('voice.json', 'audio', 'pip'), 'zuri': ('voice-zuri.json', 'audio-zuri', 'zuri')}
SPEAKER = 'pip'
AUDIO = NARR / 'audio'
MAP = AUDIO / 'map.json'
SR = 24000
CORPUS_PER_SKILL = 60  # random items per skill when listing what Pip can say


def corpus_parts(per, who='pip'):
    """Every utterance Pip can say, split the way the app will play it: [(sentenceKey, sentenceText, [(key, text), ...]), ...]."""
    from playwright.sync_api import sync_playwright
    sock = socket.socket(); sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]; sock.close()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=ROOT / 'dist',
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pg = b.new_page()
            pg.goto('http://127.0.0.1:%d/test.html#selftest' % port)
            out = pg.evaluate("""([per, who]) => {
              const c = window.__tbSpeechCorpus(per, who), S = window.TBSpeech, seen = new Set(), out = [];
              for (const t of c.fixed.concat(c.dynamic)) for (const s of S.sentences(t)) {
                if (seen.has(s)) continue; seen.add(s);
                const seg = S.segment(s);
                out.push([S.sentenceKey(s), s, seg ? seg.map((p) => [p.key, p.text]) : null]);
              }
              return out;
            }""", [per, who])
            b.close()
            return out
    finally:
        srv.terminate()


def needed_clips(parts, have):
    """Clips the app would look for and not find, with the text to record for each."""
    need = {}
    for skey, stext, seg in parts:
        if skey in have:
            continue
        if seg is None:
            continue  # numbers too large to split; the app reads these with the device voice
        for key, text in seg:
            if key not in have and key not in need:
                need[key] = text
    return need


def all_clips(parts, have):
    """Text for every clip in the current map (for --all)."""
    text = {}
    for skey, stext, seg in parts:
        if skey in have and skey not in text:
            text[skey] = stext
        for key, t in (seg or []):
            if key in have and key not in text:
                text[key] = t
    missing = [k for k in have if k not in text]
    for k in missing:
        text[k] = k.split(':', 1)[1]  # fallback: the key itself (lower case, no punctuation)
    return text, missing


def load_lexicon():
    """The pronunciation lexicon lives in src/speech.js (one source for the app and the recordings)."""
    import re
    out = subprocess.run(['node', '-e', "process.stdout.write(JSON.stringify(require('./src/speech.js').LEXICON))"],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [(re.compile(e['match'], re.I), e) for e in json.loads(out)]


class Voice:
    def __init__(self, cfg):
        from kokoro_onnx import Kokoro
        d = pathlib.Path(os.environ.get('KOKORO_MODEL_DIR', pathlib.Path.home() / 'kokoro-model'))
        self.k = Kokoro(str(d / 'kokoro-v1.0.onnx'), str(d / 'voices-v1.0.bin'))
        self.voice, self.speed, self.lang = cfg['kokoro_voice'], float(cfg['speed']), cfg.get('lang', 'en-us')
        # pauses Kokoro leaves at a comma, colon or semicolon (clause) and between sentences: narration-standard.md
        self.clause, self.sentence = float(cfg.get('clause_pause', 0.1)), float(cfg.get('sentence_pause', 0.25))
        self.lex = load_lexicon()

    def phonemes(self, text):
        """Kokoro's own phonemes for the whole sentence, with each lexicon word given its checked pronunciation; None if no
        lexicon word occurs. Each lexicon word is first replaced by a placeholder ("Tobber", always phonemized tˈɑːbɚ), so
        every other word keeps its context (a lone "A" would otherwise be read as the letter)."""
        import re
        hits, used = [], []
        for rx, e in self.lex:
            for m in rx.finditer(text):
                hits.append((m.start(), m.end(), e, m.group(0)))
        if not hits:
            return None
        hits.sort(key=lambda h: h[0])
        out, pos, ipas = '', 0, []
        for s, e_, ent, word in hits:
            if s < pos:
                continue
            out += text[pos:s] + 'Tobber'
            ipas.append(ent['plural'] if ent.get('plural') and word.lower().endswith('s') else ent['ipa'])
            pos = e_
        ph = self.k.tokenizer.phonemize(out + text[pos:], self.lang)
        it = iter(ipas)
        ph, n = re.subn(r't[ˈˌ]?ɑːbɚ', lambda m: next(it), ph)
        assert n == len(ipas), ('lexicon placeholder lost', text, ph)
        return ph

    def say(self, text):
        ph = self.phonemes(text)
        a, sr = self.k.create(ph if ph else text, voice=self.voice, speed=self.speed, lang=self.lang, is_phonemes=bool(ph),
                              clause_pause=self.clause, sentence_pause=self.sentence)
        assert sr == SR, sr
        return level(trim(np.asarray(a, dtype=np.float32)))


TARGET_DB, PEAK = -20.0, 0.84  # speech level of every clip (Pip's measured median) and its ceiling (about -1.5 dBFS)


def level(a):
    """Every clip at the same speech level, never clipping: gain to -20 dBFS over the frames that hold speech, then a ceiling."""
    fr = a[: len(a) // 240 * 240].reshape(-1, 240)
    if not len(fr):
        return a
    e = np.sqrt((fr * fr).mean(1))
    act = e[e > 0.01]
    if not len(act):
        return a
    g = 10 ** (TARGET_DB / 20) / float(np.sqrt((act ** 2).mean()))
    p = float(np.abs(a).max()) * g
    if p > PEAK:
        g *= PEAK / p
    return (a * g).astype(np.float32)


_V = None


_CACHE = None


def cache_dir(cfg):
    """Each recorded clip is also kept as a file outside the repository, named by a hash of the voice settings, the lexicon
    and the text, so a recording run that stops (time limit, crash) resumes where it stopped instead of starting again."""
    import hashlib
    h = hashlib.sha1(json.dumps([cfg, load_lexicon()], sort_keys=True, ensure_ascii=False, default=str).encode()).hexdigest()[:12]
    d = pathlib.Path(os.environ.get('TENBRIGHT_NARR_CACHE', os.path.expanduser('~/.cache/tenbright-narration'))) / h
    d.mkdir(parents=True, exist_ok=True)
    return d


def cache_file(d, text):
    import hashlib
    return d / (hashlib.sha1(text.encode()).hexdigest() + '.npy')


def _init(cfg, cdir=None):
    global _V, _CACHE
    _V, _CACHE = Voice(cfg), cdir


def _say(item):
    key, text = item
    a = _V.say(text)
    if _CACHE is not None:
        np.save(cache_file(_CACHE, text), a)
    return key, a


def trim(a, thresh=0.01, keep=0.04):
    """Cut leading and trailing silence, keeping a short natural edge."""
    win = int(0.01 * SR)
    env = np.sqrt(np.convolve(a * a, np.ones(win) / win, mode='same'))
    on = np.nonzero(env > thresh)[0]
    if not len(on):
        return a
    s, e = max(0, on[0] - int(keep * SR)), min(len(a), on[-1] + int(keep * SR))
    return a[s:e]


CLIP_LEAD, CLIP_TRAIL = 0.1, 0.12  # silence kept before and after each clip inside its own small MP3
PACK_BYTES = 600_000                # a pack file holds about 2.5 minutes of speech


def encode_clip(a):
    """One clip as a complete, standalone MP3 (its own header, no bit reservoir shared with a neighbour), so the app can
    cut its bytes out of a pack and decode just that clip."""
    audio = np.concatenate([np.zeros(int(CLIP_LEAD * SR), np.float32), a, np.zeros(int(CLIP_TRAIL * SR), np.float32)])
    pcm = (np.clip(audio, -1, 1) * 32767).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-ac', '1',
                           '-ar', str(SR), '-codec:a', 'libmp3lame', '-b:a', '32k', '-f', 'mp3', 'pipe:1'],
                          input=pcm, capture_output=True, check=True).stdout


def write_sprites(clips, first_index):
    """Pack clips into small files (TB-QA-020/021, Dec 4, 2026). Each clip is its own standalone MP3; a pack is those MP3s
    back to back, about 0.6 MB. The map gives each clip [pack, byte offset, byte length, lead, duration] so the app fetches a
    small pack and decodes only the clips it is about to say, never ten minutes of audio. Returns (entries, pack paths)."""
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=max(2, os.cpu_count() or 2)) as ex:
        encoded = list(ex.map(lambda kv: (kv[0], encode_clip(kv[1]), len(kv[1]) / SR), clips))
    entries, sprites, buf, idx = {}, [], bytearray(), first_index
    def flush():
        nonlocal buf, idx
        if not buf:
            return
        name = '%s-c%d.mp3' % (SPEAKERS[SPEAKER][2], idx)
        (AUDIO / name).write_bytes(bytes(buf))
        sprites.append('audio/' + name)
        buf, idx = bytearray(), idx + 1
    for key, mp3, dur in encoded:
        if len(buf) + len(mp3) > PACK_BYTES:
            flush()
        entries[key] = [idx, len(buf), len(mp3), CLIP_LEAD, round(dur, 3)]
        buf += mp3
    flush()
    return entries, sprites


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--drop', nargs='*', default=[])
    ap.add_argument('--say')
    ap.add_argument('--per', type=int, default=CORPUS_PER_SKILL)
    ap.add_argument('--speaker', choices=sorted(SPEAKERS), default='pip')
    ap.add_argument('--jobs', type=int, default=1, help='record with this many processes (each loads the model)')
    args = ap.parse_args()
    global SPEAKER, AUDIO, MAP
    SPEAKER = args.speaker
    vfile, adir, _ = SPEAKERS[SPEAKER]
    AUDIO = NARR / adir
    MAP = AUDIO / 'map.json'
    AUDIO.mkdir(exist_ok=True)
    if not MAP.exists():
        MAP.write_text(json.dumps({'voice': '', 'sprites': [], 'clips': {}}))
    cfg = json.loads((NARR / vfile).read_text())
    voice = Voice(cfg)
    if args.say:
        import soundfile as sf
        sf.write(str(NARR / 'say.wav'), voice.say(args.say), SR)
        print('wrote narration/say.wav')
        return
    m = json.loads(MAP.read_text())
    for k in args.drop:
        if m['clips'].pop(k, None) is None:
            sys.exit('not in map: ' + k)
    print('listing everything %s can say...' % SPEAKER.capitalize(), flush=True)
    parts = corpus_parts(args.per, SPEAKER)
    if args.all:
        todo, fallback = all_clips(parts, m['clips'])
        print(len(todo), 'clips to re-record;', len(fallback), 'recorded from their key text (not found in this corpus sample)')
        first = 0
    else:
        todo = needed_clips(parts, m['clips'])
        print(len(todo), 'new clips needed')
        first = len(m['sprites'])
    cdir, done = cache_dir(cfg), {}
    for key, text in todo.items():
        f = cache_file(cdir, text)
        if f.exists():
            done[key] = np.load(f)
    rest = [(k, t) for k, t in todo.items() if k not in done]
    print('%d clips already recorded in %s; %d to record' % (len(done), cdir, len(rest)), flush=True)
    t0 = time.time()
    if args.jobs > 1 and rest:
        import multiprocessing as mp
        with mp.get_context('spawn').Pool(args.jobs, initializer=_init, initargs=(cfg, cdir)) as pool:
            for i, (k, a) in enumerate(pool.imap(_say, rest, chunksize=8), 1):
                done[k] = a
                if i % 200 == 0 or i == len(rest):
                    print('  %d/%d recorded (%.0f s)' % (i, len(rest), time.time() - t0), flush=True)
    else:
        _init(cfg, cdir)
        for i, item in enumerate(rest, 1):
            k, a = _say(item)
            done[k] = a
            if i % 100 == 0 or i == len(rest):
                print('  %d/%d recorded (%.0f s)' % (i, len(rest), time.time() - t0), flush=True)
    recorded = [(k, done[k]) for k in todo]
    if args.all:  # only now, with every clip in hand, are the old sprites replaced
        for f in pathlib.Path(AUDIO).glob(SPEAKERS[SPEAKER][2] + '-*.mp3'):
            f.unlink()
        m['clips'], m['sprites'] = {}, []
    entries, sprites = write_sprites(recorded, first)
    m['clips'].update(entries)
    m['sprites'] += sprites
    m['voice'] = 'Kokoro-82M %s (Apache-2.0)' % cfg['kokoro_voice']
    m['format'] = 2  # [pack, byte offset, byte length, lead, duration]
    MAP.write_text(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
    print('map.json: %d clips in %d sprite files; added %d, dropped %d' % (len(m['clips']), len(m['sprites']), len(entries), len(args.drop)))
    for key, a in recorded[:20]:
        print('   ', key, round(len(a) / SR, 2), 's')


if __name__ == '__main__':
    main()
