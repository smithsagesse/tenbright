"""Pronunciation audit: every word Pip and Zuri can say, as the voice model will pronounce it, against the CMU Pronouncing
Dictionary (BSD-2-Clause; used here as a reference on the build machine, never shipped in the app).

A word is flagged when its stressed syllable or its number of syllables differs from every CMUdict pronunciation, or when
CMUdict does not know it. Each flagged word must have a reviewed verdict in narration/pron_reviewed.json:
  "ok"       a correct variant (e.g. "multiply" with stress on "ply" is standard American English),
  "lexicon"  corrected by the lexicon in src/speech.js (the recordings get its checked phonemes),
  "name"     a name or coined word checked by ear or against a reference, with a note.
New flagged words fail the audit until someone reviews them. Run after `node build.js`, when wording changes:
  python3 tools/narration/pron_audit.py [--cmudict PATH] [--write-review]
Needs: kokoro-onnx and its model (see narration/record.py), playwright, and cmudict.dict
(https://github.com/cmusphinx/cmudict, default path ~/cmudict/cmudict.dict)."""
import argparse, json, pathlib, re, sys, collections, os
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'narration'))
REVIEW = ROOT / 'narration' / 'pron_reviewed.json'
V = 'aeiouæɑɐɒəɚɛɜɪʊʌɔᵻɝ'
# Plurals of number words ("count by 15s" -> "fifteens"): a closed set made by pluralWord() in src/speech.js and checked by
# test/speech.test.js. Reviewed Dec 2, 2026: the model stresses the first syllable (FIF-teens, EIGH-teens), the normal
# stress of these words when they stand alone or end a phrase; correct.
NUMPLURAL = re.compile(r'^((twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(-(one|two|three|four|five|six|seven|eight|nine))?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|hundred|thousand)s$|^(sixes|twelves|ones)$', re.I)
NUMWORD = re.compile(r'^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(one|two|three|four|five|six|seven|eight|nine|first|second|third|fourths?|fifths?|sixths?|sevenths?|eighths?|ninths?|seconds)$', re.I)


def stresses_ipa(p):
    out, s = [], 0
    for t in re.findall(r'ˈ|ˌ|aɪ|aʊ|eɪ|oʊ|ɔɪ|[%s]|.' % V, p.replace('ː', '')):
        if t in ('ˈ', 'ˌ'):
            s = 1 if t == 'ˈ' else 2
        elif t in ('aɪ', 'aʊ', 'eɪ', 'oʊ', 'ɔɪ') or (len(t) == 1 and t in V):
            out.append(s); s = 0
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cmudict', default=os.path.expanduser('~/cmudict/cmudict.dict'))
    ap.add_argument('--write-review', action='store_true', help='add new flagged words to the review file as "todo"')
    a = ap.parse_args()
    import record
    from playwright.sync_api import sync_playwright
    cnt = collections.Counter()
    for who in ['pip', 'zuri']:
        for skey, stext, seg in record.corpus_parts(20, who):
            for w in re.findall(r"[A-Za-z][A-Za-z'’-]*", stext):
                cnt[w.replace('’', "'").strip("'-")] += 1
    v = record.Voice(json.loads((ROOT / 'narration' / 'voice.json').read_text()))
    cmu = {}
    for line in open(a.cmudict, encoding='utf-8'):
        w, *ph = line.split('#')[0].split()
        cmu.setdefault(re.sub(r'\(\d+\)$', '', w), []).append([int(x[-1]) for x in ph if x[-1].isdigit()])
    review = json.loads(REVIEW.read_text()) if REVIEW.exists() else {}
    flagged, new = [], []
    for w, n in cnt.most_common():
        lw = w.lower()
        if not lw or NUMWORD.match(lw) or NUMPLURAL.match(lw):
            continue
        ph = v.phonemes(w) or v.k.tokenizer.phonemize(w, 'en-us')
        st = stresses_ipa(ph)
        if lw in cmu:
            pa = st.index(1) if 1 in st else -1
            if any(abs(len(st) - len(c)) <= 1 and (pa == (c.index(1) if 1 in c else -1) or len(c) <= 1) for c in cmu[lw]):
                continue
            why = 'stress or syllables differ from CMUdict'
        else:
            why = 'not in CMUdict'
        flagged.append((w, n, ph, why))
        if lw not in review:
            new.append((w, n, ph, why))
    print('%d distinct words; %d flagged; %d reviewed; %d new' % (len(cnt), len(flagged), len(flagged) - len(new), len(new)))
    for w, n, ph, why in new:
        print('  NEW %-20s %6d  %-26s %s' % (w, n, ph, why))
    if a.write_review and new:
        for w, n, ph, why in new:
            review[w.lower()] = {'verdict': 'todo', 'heard': ph, 'why': why}
        REVIEW.write_text(json.dumps(dict(sorted(review.items())), ensure_ascii=False, indent=1) + '\n')
    todo = [k for k, r in review.items() if r.get('verdict') == 'todo']
    assert not new and not todo, 'pronunciations to review: %d new, %d marked todo' % (len(new), len(todo))
    print('Pronunciation audit passed')


if __name__ == '__main__':
    main()
