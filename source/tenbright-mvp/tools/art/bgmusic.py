"""Tenbright background music (owner, Dec 4, 2026: Focus, Explore and Relax environments). Owner's rule (Dec 4, 2026): all
music is created by AI and no person can claim to be its author. Every note and sound here was composed and synthesized by
an AI (Claude, by Anthropic) writing this code at GMIA's request: no human composer, no existing composition, no samples,
no recordings, nothing downloaded. See docs/AUDIO_ASSET_REGISTER.md.

Design rules from the evidence review (docs/background-music-evidence.md): instrumental only (no words or voices), calm and
consonant, slow or moderate tempo, narrow dynamic range, no sudden loud events, mono (so nothing binaural), moderate
loudness all matched, seamless loops. Nothing here claims to improve thinking: these are candidates for testing.

Each file holds the loop with PAD seconds of the loop's own end before it and of its start after it, so the player loops
from PAD to PAD + LOOP seconds and a decoder's start-up delay cannot open a gap (the audio is periodic around the seam).
Output: src/sounds/music/<id>.mp3 (mono, 44.1 kHz, 80 kb/s). Run from source/tenbright-mvp: python3 tools/art/bgmusic.py"""
import json, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy import signal

SR = 44100
PAD = 1.0
OUT = pathlib.Path('src/sounds/music')
NOTE = {'C': -9, 'C#': -8, 'Db': -8, 'D': -7, 'D#': -6, 'Eb': -6, 'E': -5, 'F': -4, 'F#': -3, 'Gb': -3, 'G': -2, 'G#': -1, 'Ab': -1, 'A': 0, 'A#': 1, 'Bb': 1, 'B': 2}
def hz(n): return 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) - 4)) / 12)


class Track:
    """A loop of `loop` seconds; anything that rings past the end wraps round to the start (seamless loop)."""
    def __init__(self, loop):
        self.loop = loop; self.n = int(round(loop * SR)); self.buf = np.zeros(self.n)
    def add(self, x, t, gain=1.0):
        s = int(round(t * SR)) % self.n; x = gain * np.asarray(x)
        while len(x):
            e = min(self.n, s + len(x)); self.buf[s:e] += x[:e - s]; x = x[e - s:]; s = 0


# ---------- instruments ----------
def piano(f, dur, vel=0.6, bright=1.0):
    """A soft piano: stretched partials (string stiffness), two slightly detuned strings, a two-stage decay, a felt hammer
    and a damper at the end of the note."""
    tail = 1.2; n = int((dur + tail) * SR); t = np.arange(n) / SR
    B = 0.00035; out = np.zeros(n)
    base = 3.2 * (220 / f) ** 0.45            # low notes ring longer
    for k in range(1, 13):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 7000: break
        a = vel * (1 / k ** 1.25) * np.exp(-(k - 1) * (0.55 - 0.25 * vel) / bright)
        tau1, tau2 = base / (1 + 0.45 * k), base * 2.2 / (1 + 0.25 * k)
        env = 0.65 * np.exp(-t / tau1) + 0.35 * np.exp(-t / tau2)
        out += a * env * (np.sin(2 * np.pi * fk * t) + np.sin(2 * np.pi * fk * 1.0006 * t + 0.7)) * 0.5
    att = np.minimum(1, t / 0.006)
    damp = np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.22))
    hammer = np.random.default_rng(int(f)).standard_normal(n) * np.exp(-t / 0.004) * 0.02 * vel
    hammer = signal.lfilter(*signal.butter(2, min(0.99, 2 * f * 4 / SR)), hammer)
    return (out * att + hammer) * damp

def marimba(f, vel=0.6):
    n = int(1.4 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / (0.55 * (300 / f) ** 0.3)) + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / 0.09) + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t / 0.025)
    return vel * x * np.minimum(1, t / 0.002)

def kalimba(f, vel=0.6):
    n = int(1.8 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / 0.9) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / 0.06)
    return vel * x * np.minimum(1, t / 0.003)

def pluck(f, dur, vel=0.6, seed=0):
    """Karplus-Strong string (a soft nylon guitar)."""
    n = int((dur + 1.0) * SR); P = int(SR / f); rng = np.random.default_rng(seed)
    buf = signal.lfilter(*signal.butter(2, 0.08), rng.uniform(-1, 1, P)); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % P]; buf[i % P] = 0.4985 * (buf[i % P] + buf[(i + 1) % P])
    t = np.arange(n) / SR
    out = signal.lfilter(*signal.butter(2, 2800 / (SR / 2)), out)  # a nylon string: warm, not bright
    return vel * out * np.where(t < dur, 1, np.exp(-(t - dur) / 0.15))

def pad(freqs, dur, vel=0.3, cutoff=1400):
    """A soft, slow pad: detuned saw voices, low-passed, slow swell in and out."""
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for f in freqs:
        for d in (-0.004, 0.0, 0.0045):
            ph = (f * (1 + d) * t) % 1.0; out += (2 * ph - 1)
    out = signal.lfilter(*signal.butter(2, cutoff / (SR / 2)), out) / (3 * len(freqs))
    swell = np.minimum(1, t / (0.35 * dur)) * np.minimum(1, (dur - t) / (0.35 * dur))
    return vel * out * swell ** 1.5

def shaker(vel=0.2, seed=0):
    n = int(0.09 * SR); t = np.arange(n) / SR
    nz = signal.lfilter(*signal.butter(2, [5000 / (SR / 2), 11000 / (SR / 2)], 'band'), np.random.default_rng(seed).standard_normal(n))
    return vel * nz * np.minimum(1, t / 0.01) * np.exp(-t / 0.03)

def soft_kick(vel=0.5):
    n = int(0.3 * SR); t = np.arange(n) / SR
    f = 55 + 40 * np.exp(-t / 0.03)
    return vel * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12) * np.minimum(1, t / 0.004)


# ---------- nature sounds (synthesized noise, shaped; nothing recorded) ----------
def rain(loop, seed, level=1.0):
    """Light rain: a soft filtered hiss and many tiny, quiet drops. Periodic, so it loops without a seam."""
    rng = np.random.default_rng(seed); n = int(loop * SR)
    hiss = np.real(np.fft.ifft(np.fft.fft(rng.standard_normal(n)) * shape_spectrum(n, 300, 2500)))
    hiss = hiss / np.std(hiss) * 0.05
    tr = Track(loop); tr.buf += hiss
    for _ in range(int(loop * 26)):
        f = rng.uniform(2200, 5200); d = int(0.012 * SR); t = np.arange(d) / SR
        tr.add(np.sin(2 * np.pi * f * t * (1 + 2 * t)) * np.exp(-t / 0.003) * rng.uniform(0.01, 0.035), rng.uniform(0, loop))
    return tr.buf * level

def brook(loop, seed, level=1.0):
    """A small stream: band-passed noise whose brightness moves slowly, plus soft bubbles."""
    rng = np.random.default_rng(seed); n = int(loop * SR)
    base = np.real(np.fft.ifft(np.fft.fft(rng.standard_normal(n)) * shape_spectrum(n, 250, 2600)))
    base /= np.std(base)
    k = np.arange(n) / n
    wob = 1 + 0.25 * np.sin(2 * np.pi * 3 * k) + 0.15 * np.sin(2 * np.pi * 7 * k + 1)  # whole cycles: periodic
    tr = Track(loop); tr.buf += base * wob * 0.05
    for _ in range(int(loop * 5)):
        f0 = rng.uniform(500, 1100); d = int(0.05 * SR); t = np.arange(d) / SR
        tr.add(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * t / 0.05)) / SR) * np.exp(-t / 0.015) * rng.uniform(0.008, 0.02), rng.uniform(0, loop))
    return tr.buf * level

def shape_spectrum(n, lo, hi):
    f = np.abs(np.fft.fftfreq(n, 1 / SR)); g = np.zeros(n)
    band = (f > lo) & (f < hi); g[band] = 1 / np.sqrt(np.maximum(f[band], 1) / lo)
    return g


# ---------- the room and the master ----------
def room(x, seed, secs=1.8, damp=3500):
    L = int(secs * SR); tt = np.arange(L) / SR
    r = np.random.default_rng(seed).standard_normal(L) * np.exp(-tt / (secs / 4))
    r = signal.lfilter(*signal.butter(2, damp / (SR / 2)), r); r[:int(.02 * SR)] = 0; r /= np.sqrt(np.sum(r ** 2))
    # circular convolution: the reverb tail of the last notes rings into the start of the loop
    return np.real(np.fft.ifft(np.fft.fft(x) * np.fft.fft(r, len(x))))

def finish(tr, wet=0.25, extra=None, ident='', extra_db=-16):
    dry = tr.buf
    mix = dry + wet * room(dry, 7)
    # nature sounds sit a set number of dB under the music (a soft bed, never a wall of noise)
    if extra is not None: mix = mix + extra * np.sqrt(np.mean(mix ** 2)) / np.sqrt(np.mean(extra ** 2)) * 10 ** (extra_db / 20)
    # leave room for the voice: a gentle dip where speech carries its meaning (1-3.5 kHz, about -5 dB) and a soft roll-off
    # above 4.5 kHz, so the music never sits on top of Pip's and Zuri's consonants; low rumble below 60 Hz removed
    def peak(x, f0, g, q):
        A = 10 ** (g / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q)
        return signal.lfilter([1 + al * A, -2 * np.cos(w0), 1 - al * A], [1 + al / A, -2 * np.cos(w0), 1 - al / A], x)
    m3 = np.concatenate([mix, mix, mix])
    m3 = signal.lfilter(*signal.butter(1, 60 / (SR / 2), 'high'), m3)
    m3 = peak(m3, 2000, -5, 0.7)
    m3 = signal.lfilter(*signal.butter(2, 4500 / (SR / 2)), m3)
    mix = m3[len(mix):2 * len(mix)]  # filters settled, still periodic
    mix -= np.mean(mix)
    # loudness: every track has the same speech-band-weighted RMS (-27 dBFS) and peaks well under full scale
    rms = np.sqrt(np.mean(mix ** 2)); mix *= 10 ** (-27 / 20) / rms
    pk = np.max(np.abs(mix))
    if pk > 0.5: mix = np.tanh(mix / 0.5) * 0.5
    # the seam goes where the loop is quietest and no note starts (MP3 coding noise at an attack would differ between
    # the two copies around the seam and click); the loop is rotated so that point is its first sample
    hop = int(0.01 * SR); env = np.array([np.sqrt(np.mean(mix[i:i + hop] ** 2)) for i in range(0, len(mix) - hop, hop)])
    hf = signal.lfilter(*signal.butter(2, 3000 / (SR / 2), 'high'), mix)
    att = np.array([np.sqrt(np.mean(hf[i:i + hop] ** 2)) for i in range(0, len(mix) - hop, hop)])
    score = env + 3 * np.maximum.reduce([np.roll(att, k) for k in range(-25, 26)])
    rot = int(np.argmin(score)) * hop
    mix = np.roll(mix, -rot)
    p = int(PAD * SR)
    full = np.concatenate([mix[-p:], mix, mix[:p]])
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, full.astype(np.float32), SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w.name, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '80k', str(OUT / (ident + '.mp3'))], check=True)
    return {'loop': round(tr.loop, 6), 'pad': PAD, 'peak': round(float(np.max(np.abs(mix))), 3), 'rms_db': round(float(20 * np.log10(np.sqrt(np.mean(mix ** 2)))), 2)}


# ---------- Focus A: "Quiet Steps", soft piano (AI-composed), 66 BPM, F major, 16 bars ----------
def focus_a():
    bpm = 66; beat = 60 / bpm; tr = Track(16 * 4 * beat)
    prog = [('F2', ['F3', 'A3', 'C4']), ('D2', ['D3', 'F3', 'A3']), ('Bb1', ['Bb2', 'D3', 'F3']), ('C2', ['C3', 'E3', 'G3']),
            ('F2', ['F3', 'A3', 'C4']), ('A1', ['A2', 'C3', 'E3']), ('Bb1', ['Bb2', 'D3', 'F3']), ('C2', ['C3', 'E3', 'Bb3'])] * 2
    mel = {0: ['A4', None, 'C5', None], 1: ['D5', None, None, 'C5'], 2: ['Bb4', None, 'A4', None], 3: ['G4', None, None, None],
           4: ['A4', None, 'C5', 'F5'], 5: ['E5', None, None, 'C5'], 6: ['D5', None, 'Bb4', None], 7: ['C5', None, None, None],
           8: ['F5', None, 'E5', None], 9: ['D5', None, 'A4', None], 10: ['Bb4', None, 'D5', None], 11: ['C5', None, None, 'G4'],
           12: ['A4', None, 'G4', None], 13: ['E4', None, None, 'A4'], 14: ['G4', None, 'F4', 'E4'], 15: ['F4', None, None, None]}
    for bar, (bass, ch) in enumerate(prog):
        t0 = bar * 4 * beat
        tr.add(piano(hz(bass), 4 * beat, 0.42), t0)
        for i, nm in enumerate(ch): tr.add(piano(hz(nm), 3.6 * beat, 0.22), t0 + beat + i * 0.5 * beat)
        for i, nm in enumerate(mel[bar]):
            if nm: tr.add(piano(hz(nm), 1.8 * beat, 0.4, bright=1.2), t0 + i * beat + 0.012)
    return finish(tr, 0.3, ident='focus-a')

# ---------- Focus B: "Morning Etude", a classical-style piano study of broken chords in 3/4 (AI-composed), 72 BPM, G major ----------
def focus_b():
    bars = [['G2', 'D3', 'G3', 'B3'], ['E2', 'B2', 'E3', 'G3'], ['C3', 'G3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'F#4'],
            ['B2', 'F#3', 'B3', 'D4'], ['E2', 'B2', 'E3', 'G3'], ['A2', 'E3', 'A3', 'C4'], ['D3', 'A3', 'D4', 'F#4'],
            ['G2', 'D3', 'B3', 'G4'], ['C3', 'G3', 'E4', 'G4'], ['A2', 'E3', 'C4', 'E4'], ['D3', 'A3', 'C4', 'F#4'],
            ['E2', 'B2', 'G3', 'E4'], ['C3', 'G3', 'E4', 'A4'], ['A2', 'E3', 'C4', 'F#4'], ['D3', 'A3', 'C4', 'F#4']]
    top = ['D5', 'B4', 'E5', 'C5', 'D5', 'B4', 'C5', 'A4', 'B4', 'C5', 'A4', 'A4', 'G4', 'A4', 'C5', 'A4']
    beat = 60 / 72; eighth = beat / 2
    tr = Track(len(bars) * 3 * beat)
    for b, nts in enumerate(bars):
        t0 = b * 3 * beat
        tr.add(piano(hz(nts[0]), 3 * beat, 0.32), t0)
        for j, k in enumerate([1, 2, 3, 2, 3]):
            tr.add(piano(hz(nts[k]), 1.4 * eighth, 0.2), t0 + (j + 1) * eighth)
        tr.add(piano(hz(top[b]), 2.6 * beat, 0.3, bright=1.15), t0 + 0.015)
    return finish(tr, 0.32, ident='focus-b')

# ---------- Explore A: "Garden Path", marimba and kalimba with a light shaker (AI-composed), 92 BPM, G major ----------
def explore_a():
    bpm = 92; beat = 60 / bpm; bars = 16; tr = Track(bars * 4 * beat)
    prog = [['G2', 'D3'], ['E2', 'B2'], ['C2', 'G2'], ['D2', 'A2']] * 4
    riff = ['G4', 'B4', 'D5', 'B4', 'A4', 'B4', 'G4', 'D4']
    tune = [['B4', 'D5', 'E5', 'D5'], ['B4', 'G4', 'A4', None], ['G4', 'E4', 'G4', 'A4'], ['B4', None, 'A4', None]]
    for bar in range(bars):
        t0 = bar * 4 * beat; root, fifth = prog[bar]
        tr.add(marimba(hz(root), 0.5), t0); tr.add(marimba(hz(fifth), 0.32), t0 + 2 * beat)
        for i, nm in enumerate(riff):
            if bar % 4 == 1 and i == 6: continue
            f = hz(nm) * (1 if bar % 4 in (0, 1) else (2 ** (-2 / 12) if nm in ('G4', 'B4') and bar % 4 == 2 else 1))
            tr.add(marimba(f, 0.18 + (0.05 if i % 2 == 0 else 0)), t0 + i * 0.5 * beat)
        if bar >= 4:
            for i, nm in enumerate(tune[bar % 4]):
                if nm: tr.add(kalimba(hz(nm) * 2, 0.16), t0 + i * beat + 0.02)
        for s in range(8): tr.add(shaker(0.05 if s % 2 else 0.08, bar * 8 + s), t0 + s * 0.5 * beat + (0.03 if s % 2 else 0))
        tr.add(soft_kick(0.22), t0); tr.add(soft_kick(0.14), t0 + 2.5 * beat)
    return finish(tr, 0.18, ident='explore-a')

# ---------- Explore B: "Bright Trail", nylon guitar with a soft electronic arpeggio and pad (AI-composed), 96 BPM, D major ----------
def explore_b():
    bpm = 96; beat = 60 / bpm; bars = 16; tr = Track(bars * 4 * beat)
    prog = [('D3', ['D3', 'A3', 'D4', 'F#4']), ('B2', ['B2', 'F#3', 'B3', 'D4']), ('G2', ['G2', 'D3', 'G3', 'B3']), ('A2', ['A2', 'E3', 'A3', 'C#4'])] * 4
    for bar, (bass, ch) in enumerate(prog):
        t0 = bar * 4 * beat
        tr.add(pluck(hz(bass), 2 * beat, 0.42, bar), t0); tr.add(pluck(hz(bass), 1.5 * beat, 0.3, bar + 50), t0 + 2.5 * beat)
        for i, s in enumerate([1, 1.5, 3, 3.5]): tr.add(pluck(hz(ch[1 + i % 3]), 0.45 * beat, 0.2, bar * 10 + i), t0 + s * beat)
        tr.add(pad([hz(x) for x in ch[1:]], 4 * beat + 0.4, 0.12, 1100), t0)
        if bar >= 4:
            arp = [ch[2], ch[3], ch[2], ch[1]] * 2
            for i, nm in enumerate(arp):
                n = int(0.22 * SR); t = np.arange(n) / SR; f = hz(nm) * 2
                tone = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t / 0.12) * np.minimum(1, t / 0.004)
                tr.add(tone, t0 + i * 0.5 * beat, 0.05)
        for s in range(4): tr.add(shaker(0.05, bar * 4 + s), t0 + (s + 0.5) * beat)
    return finish(tr, 0.2, ident='explore-b')

# ---------- Relax A: "Rain Window", peaceful piano with light rain (AI-composed), 56 BPM, Eb major ----------
def relax_a():
    bpm = 56; beat = 60 / bpm; bars = 12; tr = Track(bars * 4 * beat)
    prog = [('Eb2', ['Eb3', 'G3', 'Bb3', 'D4']), ('C2', ['C3', 'Eb3', 'G3', 'Bb3']), ('Ab1', ['Ab2', 'C3', 'Eb3', 'G3']), ('Bb1', ['Bb2', 'D3', 'F3', 'Ab3'])] * 3
    mel = [['G4', None, 'Bb4', None], ['G4', None, None, None], ['C5', None, 'Bb4', None], ['F4', None, None, None],
           ['G4', None, 'Eb5', None], ['D5', None, None, None], ['C5', None, 'Bb4', None], ['Bb4', None, None, None],
           [None, None, None, None], ['Eb4', None, None, None], ['C4', None, None, None], [None, None, None, None]]
    for bar, (bass, ch) in enumerate(prog):
        t0 = bar * 4 * beat
        tr.add(piano(hz(bass), 4 * beat, 0.32), t0)
        for i, nm in enumerate(ch): tr.add(piano(hz(nm), 3.5 * beat, 0.17), t0 + 0.5 * beat + i * 0.75 * beat)
        for i, nm in enumerate(mel[bar]):
            if nm: tr.add(piano(hz(nm), 2.5 * beat, 0.3, bright=0.9), t0 + i * beat + 0.02)
    return finish(tr, 0.4, extra=rain(tr.loop, 11), ident='relax-a', extra_db=-17)

# ---------- Relax B: "Brookside", a small stream with soft chimes and a slow pad (AI-composed), no beat ----------
def relax_b():
    loop = 64.0; tr = Track(loop); rng = np.random.default_rng(5)
    chords = [['C3', 'G3', 'E4'], ['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['G2', 'D3', 'B3']]
    for i, ch in enumerate(chords): tr.add(pad([hz(x) for x in ch], 18.0, 0.16, 900), i * 16.0 - 1.0)
    chime = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6']
    t = 2.0
    while t < loop - 1:
        f = hz(rng.choice(chime)); n = int(3.5 * SR); tt = np.arange(n) / SR
        bell = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt / 0.4)) * np.exp(-tt / 1.4) * np.minimum(1, tt / 0.005)
        tr.add(bell, t, rng.uniform(0.03, 0.06)); t += rng.uniform(2.2, 4.5)
    return finish(tr, 0.45, extra=brook(loop, 21), ident='relax-b', extra_db=-9)


TRACKS = {
    'focus-a': ('focus', 'Quiet Steps', 'AI-composed, soft piano', focus_a),
    'focus-b': ('focus', 'Morning Etude', 'AI-composed classical-style piano study in broken chords', focus_b),
    'explore-a': ('explore', 'Garden Path', 'AI-composed, marimba, kalimba and shaker', explore_a),
    'explore-b': ('explore', 'Bright Trail', 'AI-composed, nylon guitar, soft synthesizer arpeggio and pad', explore_b),
    'relax-a': ('relax', 'Rain Window', 'AI-composed, peaceful piano with synthesized light rain', relax_a),
    'relax-b': ('relax', 'Brookside', 'AI-composed, synthesized stream, soft chimes and pad', relax_b),
}
if __name__ == '__main__':
    import sys
    only = sys.argv[1:]
    man = json.loads((OUT / 'music.json').read_text()) if (OUT / 'music.json').exists() else {}
    for ident, (env, title, source, fn) in TRACKS.items():
        if only and ident not in only: continue
        info = fn(); info.update({'env': env, 'title': title, 'source': source, 'file': 'sounds/music/%s.mp3' % ident})
        man[ident] = info; print(ident, info)
    (OUT / 'music.json').write_text(json.dumps(man, indent=1) + '\n')
