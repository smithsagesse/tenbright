"""Haitian Creole (Kreyòl) spelling -> IPA phonemes for Kokoro (narration recordings only; nothing runs in the app).

Kreyòl's official spelling (Òtograf Ofisyèl, 1979, IPN) is phonemic: each letter or letter group stands for one sound,
so the rules below are exact for ordinary words. Kokoro has no Kreyòl voice; its French voice says these phonemes, and
French and Kreyòl share their sounds. Stress falls on the last syllable of a word, as in French.
The output must still be checked by a native speaker (docs/MULTILINGUAL_NARRATION.md).
"""
import re

VOW = {'a': 'a', 'e': 'e', 'è': 'ɛ', 'i': 'i', 'o': 'o', 'ò': 'ɔ', 'à': 'a'}
CONS = {'b': 'b', 'd': 'd', 'f': 'f', 'g': 'ɡ', 'h': 'h', 'j': 'ʒ', 'k': 'k', 'l': 'l', 'm': 'm', 'n': 'n', 'p': 'p',
        'r': 'ʁ', 's': 's', 't': 't', 'v': 'v', 'w': 'w', 'y': 'j', 'z': 'z', 'c': 'k', 'q': 'k', 'x': 'ks'}
VOWEL_PH = set('aeɛioɔuɑ̃')


# names and the brand keep their own sound (not Kreyòl spelling rules)
FIXED = {'tenbright': 'tɛnbʁˈajt', 'pip': 'pˈip', 'zuri': 'zuʁˈi', 'kai': 'kˈaj', 'maya': 'majˈa'}


def word_ipa(w):
    w = w.lower()
    if w in FIXED:
        return FIXED[w]
    out, i = [], 0
    def nxt(k): return w[i + k] if i + k < len(w) else ''
    while i < len(w):
        c = w[i]
        # nasal vowels: an, en, on, oun, unless the n starts the next syllable (a vowel follows) or is doubled (ann = [an])
        for sp, nas in (('oun', 'ũ'), ('an', 'ɑ̃'), ('en', 'ɛ̃'), ('on', 'ɔ̃')):
            if w.startswith(sp, i):
                after = w[i + len(sp):i + len(sp) + 1]
                if after and (after in 'aeèioòu' or after == 'n'):
                    continue
                out.append('un' if nas == 'ũ' else nas); i += len(sp); break
        else:
            # a doubled n after a vowel: the vowel stays oral and one n is heard (ann [an], enn [ɛn], onn [ɔn])
            if c in 'aeo' and w.startswith('nn', i + 1): out.append({'a': 'a', 'e': 'ɛ', 'o': 'ɔ'}[c] + 'n'); i += 3; continue
            if w.startswith('tch', i): out.append('tʃ'); i += 3; continue
            if w.startswith('dj', i): out.append('dʒ'); i += 2; continue
            if w.startswith('ch', i): out.append('ʃ'); i += 2; continue
            if w.startswith('ng', i): out.append('ŋ'); i += 2; continue
            if w.startswith('ou', i): out.append('u'); i += 2; continue
            if w.startswith('ui', i): out.append('ɥi'); i += 2; continue
            if c in VOW: out.append(VOW[c]); i += 1; continue
            if c == 'u': out.append('y'); i += 1; continue
            if c in CONS: out.append(CONS[c]); i += 1; continue
            i += 1  # apostrophes, hyphens and anything else: no sound of their own
            continue
        continue
    ph = ''.join(out).replace('ũ', 'ũ')
    # stress on the last vowel
    idx = max((m.start() for m in re.finditer('[aeɛioɔuyɑ]', ph)), default=-1)
    if idx >= 0:
        # step back over the consonants before that vowel so the mark sits at the syllable start
        j = idx
        while j > 0 and ph[j - 1] not in 'aeɛioɔuyɑ̃': j -= 1
        ph = ph[:j] + 'ˈ' + ph[j:]
    return ph


def to_ipa(text):
    """a Kreyòl sentence (numbers already in words) -> phonemes, keeping punctuation for the pauses"""
    parts = re.findall(r"[A-Za-zÀ-ÿ'’]+|[.,!?;:]", text)
    out = []
    for p in parts:
        if re.match(r'[.,!?;:]', p):
            out[-1:] = [(out[-1] if out else '') + p]
            continue
        for seg in re.split(r"['’-]", p):
            if seg: out.append(word_ipa(seg))
    return ' '.join(out)


if __name__ == '__main__':
    for s in ['Ann konte pa dis.', 'Gade dizèn yo anvan.', 'Ou jwenn li!', 'Chak moun ka aprann.', 'Kounye a, se tou pa w.']:
        print(s, '->', to_ipa(s))
