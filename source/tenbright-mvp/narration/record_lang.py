"""Record Pip's and Zuri's narration in Spanish, French, Haitian Creole and Chinese (owner's narration parity directive,
Dec 5, 2026), the same way as English (narration/record.py): everything the app can say, taken from the app itself, in the
exact words speak() uses in that language (I.speakableL(lang, I.t(text))), split by the same functions the app plays
them with (I.sentencesL, I.segmentL in src/i18n.js), recorded on this machine with Kokoro, levelled and packed.

Usage (from source/tenbright-mvp, after `node build.js`):
  python3 narration/record_lang.py --lang ht --count        list the clips and minutes, record nothing
  python3 narration/record_lang.py --lang ht --jobs 3       record what is missing (resumes from the cache)
  python3 narration/record_lang.py --lang ht --say "Bonjou"  write narration/say.wav and stop

Voices: narration/voice-<lang>.json. Spanish and Chinese: a male voice for Pip and a female voice for Zuri. French and
Haitian Creole: Kokoro has one French voice (ff_siwis, female), so Pip and Zuri share it (owner decision, see
docs/MULTILINGUAL_NARRATION.md). Haitian Creole has no Kokoro voice: its phonemes come from narration/kreyol.py (the
official spelling is phonemic) and the French voice says them. Chinese phonemes come from misaki's Mandarin G2P.
Arabic is not recorded: no voice available here reads it correctly (written Arabic leaves out short vowels).
Nothing is sent anywhere.
"""
import argparse, hashlib, json, os, pathlib, socket, subprocess, sys, time
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
NARR = ROOT / 'narration'
sys.path.insert(0, str(NARR))
import record  # level(), trim(), SR, CLIP_LEAD/TRAIL: the same sound standard as English
SR = record.SR
LANGS = ('es', 'fr', 'ht', 'zh')
PER = 60                 # random items per skill, as for English
PACK_BYTES = 1_500_000   # bigger packs than English: fewer files on the family link (511 files per version)
BITRATE = '24k'          # mono speech; English is 32k (--bitrate changes it for a smaller copy, e.g. a family link)


def corpus(lang, per):
    """{'fixed': [...], 'dynamic': [...]} spoken sentences (exactly as the app will say them) and every clip they need."""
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
            out = pg.evaluate("""async ([lang, per]) => {
              const I = window.TBi18n, res = {};
              await I.ensure(lang);  // the language's phrases load on demand (Dec 6, 2026)
              for (const who of ['pip', 'zuri']) {
                const c = window.__tbSpeechCorpus(per, who, true, { dataPer: 600, zuriPer: 240 }), clips = {}, skipped = [];
                const say = (u) => { const n = I.misses.size; const t = I.t(u, lang); return [I.speakableL(lang, t), I.misses.size > n]; };
                for (const [list, fixed] of [[c.fixed, true], [c.dynamic, false]]) for (const u of list) {
                  const [spoken, untranslated] = say(u);
                  if (untranslated) { skipped.push(u); continue; }   // never record English words in another voice
                  for (const s of I.sentencesL(lang, spoken)) {
                    if (fixed) { clips[I.sentenceKeyL(s)] = s; continue; }
                    const seg = I.segmentL(lang, s);
                    if (!seg) { skipped.push(s); continue; }
                    seg.forEach((p) => { if (!clips[p.key]) clips[p.key] = p.text; });
                  }
                }
                // every number a question can hold: 0-999 whole, then the thousands (the app splits bigger numbers this way)
                for (let n = 0; n < 1000; n++) for (const w of I.numberChunksL(lang, String(n))) clips['N:' + I.keyOfL(w)] = w;
                for (let th = 1; th < 1000; th++) { const ch = I.numberChunksL(lang, String(th * 1000)); if (ch) ch.forEach((w) => { clips['N:' + I.keyOfL(w)] = w; }); }
                for (let mi = 1; mi < 10; mi++) { const ch = I.numberChunksL(lang, String(mi * 1000000)); if (ch) ch.forEach((w) => { clips['N:' + I.keyOfL(w)] = w; }); }
                // every story name, said on its own (segmentL makes names their own clip, like numbers)
                (I.NAMES || []).forEach((nm) => { const w = I.nameL(lang, nm); clips['P:' + I.keyOfL(w)] = w; });
                I.thingClips(lang).forEach((w) => { clips['P:' + I.keyOfL(w)] = w; });  // data things, said on their own
                ['0.5'].forEach((x) => I.numberChunksL(lang, x).forEach((w) => { clips['N:' + I.keyOfL(w)] = w; }));
                res[who] = { clips, skipped: skipped.slice(0, 50), nskipped: skipped.length };
              }
              return res;
            }""", [lang, per])
            b.close()
            return out
    finally:
        srv.terminate()


class Voice:
    def __init__(self, lang, cfg):
        from kokoro_onnx import Kokoro
        d = pathlib.Path(os.environ.get('KOKORO_MODEL_DIR', pathlib.Path.home() / 'kokoro-model'))
        # one thread per process: several processes each using every core only slow each other down
        import onnxruntime as ort
        so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get('TB_THREADS', '1')); so.inter_op_num_threads = 1
        sess = ort.InferenceSession(str(d / 'kokoro-v1.0.onnx'), sess_options=so, providers=['CPUExecutionProvider'])
        self.k = Kokoro.from_session(sess, str(d / 'voices-v1.0.bin'))
        self.lang, self.voice, self.speed = lang, cfg['kokoro_voice'], float(cfg['speed'])
        self.clause, self.sentence = float(cfg.get('clause_pause', 0.1)), float(cfg.get('sentence_pause', 0.25))
        if lang == 'zh':
            try:
                import jieba  # noqa
            except ImportError:
                import jieba_next; sys.modules['jieba'] = jieba_next
            from misaki import zh
            self.g2p = zh.ZHG2P()
        elif lang == 'ht':
            import kreyol
            self.g2p = kreyol.to_ipa

    ZH_NAMES = {'pip': 'pˈip', 'zuri': 'zˈuɹi', 'tenbright': 'tˈɛnbɹaɪt'}

    @staticmethod
    def zh_number(n):
        d = '零一二三四五六七八九'
        if n < 10: return d[n]
        if n < 20: return '十' + (d[n % 10] if n % 10 else '')
        if n < 100: return d[n // 10] + '十' + (d[n % 10] if n % 10 else '')
        if n < 1000: r = n % 100; return d[n // 100] + '百' + ('' if not r else ('零' + d[r] if r < 10 else ('一' + Voice.zh_number(r) if r < 20 else Voice.zh_number(r))))
        if n < 10000: r = n % 1000; return d[n // 1000] + '千' + ('' if not r else ('零' if r < 100 else '') + Voice.zh_number(r))
        return str(n)

    def zh_phonemes(self, text):
        # Chinese runs go to misaki; Latin words (names) keep their own sound; digits become Chinese number words
        import re
        text = re.sub(r'\d+', lambda m: Voice.zh_number(int(m.group(0))), text)
        out = []
        for run in re.findall(r'[A-Za-z]+|[^A-Za-z]+', text):
            if re.match(r'[A-Za-z]', run):
                out.append(self.ZH_NAMES.get(run.lower()) or self.k.tokenizer.phonemize(run, 'en-us'))
            elif run.strip():
                r = self.g2p(run)
                out.append(r[0] if isinstance(r, tuple) else r)
        return ' '.join(x for x in out if x)

    def phonemes(self, text):
        if self.lang == 'zh':
            return self.zh_phonemes(text)
        if self.lang == 'ht':
            return self.g2p(text)
        return self.k.tokenizer.phonemize(text, {'es': 'es', 'fr': 'fr-fr'}[self.lang])

    def say(self, text):
        a, sr = self.k.create(self.phonemes(text), voice=self.voice, speed=self.speed, is_phonemes=True,
                              clause_pause=self.clause, sentence_pause=self.sentence)
        assert sr == SR, sr
        return record.level(record.trim(np.asarray(a, dtype=np.float32)))


_V, _C = None, None


def _init(lang, cfg, cdir):
    global _V, _C
    _V, _C = Voice(lang, cfg), cdir


def _say(item):
    key, text = item
    f = _C / (hashlib.sha1(text.encode()).hexdigest() + '.npy')
    if f.exists():
        return key, np.load(f)
    a = _V.say(text)
    np.save(f, a)
    return key, a


def encode(a):
    lead, trail = np.zeros(int(record.CLIP_LEAD * SR), np.float32), np.zeros(int(record.CLIP_TRAIL * SR), np.float32)
    pcm = (np.clip(np.concatenate([lead, a, trail]), -1, 1) * 32767).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-ac', '1',
                           '-ar', str(SR), '-codec:a', 'libmp3lame', '-b:a', BITRATE, '-f', 'mp3', 'pipe:1'],
                          input=pcm, capture_output=True, check=True).stdout


def pack(lang, name, clips, outdir):
    """[(key, audio)] -> packs <name>-cN.mp3 in outdir and the map (format 2, as English): [pack, offset, length, lead, dur]"""
    from concurrent.futures import ThreadPoolExecutor
    for f in outdir.glob(name + '-c*.mp3'):
        f.unlink()
    with ThreadPoolExecutor(max_workers=max(2, os.cpu_count() or 2)) as ex:
        enc = list(ex.map(lambda kv: (kv[0], encode(kv[1]), len(kv[1]) / SR), clips))
    entries, sprites, buf, idx = {}, [], bytearray(), 0
    def flush():
        nonlocal buf, idx
        if buf:
            (outdir / ('%s-c%d.mp3' % (name, idx))).write_bytes(bytes(buf))
            sprites.append('audio/%s/%s-c%d.mp3' % (lang, name, idx)); buf, idx = bytearray(), idx + 1
    for key, mp3, dur in enc:
        if len(buf) + len(mp3) > PACK_BYTES:
            flush()
        entries[key] = [idx, len(buf), len(mp3), record.CLIP_LEAD, round(dur, 3)]
        buf += mp3
    flush()
    return entries, sprites


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', choices=LANGS, required=True)
    ap.add_argument('--count', action='store_true')
    ap.add_argument('--say')
    ap.add_argument('--per', type=int, default=PER)
    ap.add_argument('--jobs', type=int, default=1)
    ap.add_argument('--bitrate', help='e.g. 16k: a smaller copy for the 256 MB family link (with --out)')
    ap.add_argument('--out', help='write the packs and maps here instead of narration/audio-<lang> (build with TB_VOICE_SRC)')
    args = ap.parse_args()
    global BITRATE
    if args.bitrate:
        BITRATE = args.bitrate
    cfg = json.loads((NARR / ('voice-%s.json' % args.lang)).read_text())
    if args.say:
        import soundfile as sf
        v = Voice(args.lang, cfg['pip'])
        sf.write(str(NARR / 'say.wav'), v.say(args.say), SR)
        print('wrote narration/say.wav'); return
    print('listing everything Pip and Zuri say in', args.lang, flush=True)
    c = corpus(args.lang, args.per)
    # speakers that share a voice share one recording
    voices = {}
    for who in ('pip', 'zuri'):
        voices.setdefault(json.dumps(cfg[who], sort_keys=True), []).append(who)
    outdir = (pathlib.Path(args.out) if args.out else NARR) / ('audio-' + args.lang); outdir.mkdir(parents=True, exist_ok=True)
    maps = {}
    for vkey, whos in voices.items():
        vc = json.loads(vkey)
        clips = {}
        for who in whos:
            clips.update(c[who]['clips'])
        chars = sum(len(t) for t in clips.values())
        print('%s voice %s for %s: %d clips, %d characters (about %.0f minutes); %s skipped as untranslated' % (
            args.lang, vc['kokoro_voice'], '+'.join(whos), len(clips), chars, chars / 13.5 / 60 / float(vc['speed']) * 0.8,
            '+'.join(str(c[w]['nskipped']) for w in whos)), flush=True)
        if args.count:
            continue
        cdir = pathlib.Path(os.path.expanduser('~/.cache/tenbright-narration')) / ('%s-%s' % (args.lang, hashlib.sha1(vkey.encode()).hexdigest()[:10]))
        cdir.mkdir(parents=True, exist_ok=True)
        items, done, t0 = sorted(clips.items()), {}, time.time()
        if args.jobs > 1:
            import multiprocessing as mp
            with mp.get_context('spawn').Pool(args.jobs, initializer=_init, initargs=(args.lang, vc, cdir)) as pool:
                for i, (k, a) in enumerate(pool.imap(_say, items, chunksize=8), 1):
                    done[k] = a
                    if i % 500 == 0 or i == len(items):
                        print('  %d/%d (%.0f s)' % (i, len(items), time.time() - t0), flush=True)
        else:
            _init(args.lang, vc, cdir)
            for i, it in enumerate(items, 1):
                k, a = _say(it); done[k] = a
                if i % 200 == 0 or i == len(items):
                    print('  %d/%d (%.0f s)' % (i, len(items), time.time() - t0), flush=True)
        name = whos[0] if len(whos) == 1 else 'both'
        entries, sprites = pack(args.lang, name, [(k, done[k]) for k, _ in items], outdir)
        m = {'voice': 'Kokoro-82M %s (Apache-2.0)' % vc['kokoro_voice'], 'lang': args.lang, 'format': 2, 'sprites': sprites, 'clips': entries}
        (outdir / (name + '.json')).write_text(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
        for who in whos:
            maps[who] = 'audio/%s/%s.json' % (args.lang, name)
        print('  %s: %d clips in %d packs, %.1f MB, %.0f minutes' % (name, len(entries), len(sprites),
              sum((outdir / pathlib.Path(s).name).stat().st_size for s in sprites) / 1e6, sum(e[4] for e in entries.values()) / 60), flush=True)
    if maps:
        (outdir / 'index.json').write_text(json.dumps(maps))


if __name__ == '__main__':
    main()
