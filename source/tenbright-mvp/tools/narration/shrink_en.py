"""A smaller copy of Pip's and Zuri's English recordings for a family link that also carries a large recorded language
(the claude.ai link holds 256 MB in all; Chinese at 16 kb/s plus English at 32 kb/s did not fit, Dec 7, 2026).

  python3 tools/narration/shrink_en.py --bitrate 24k --out <dir>
  TB_EN_VOICE_SRC=<dir> node build.js

Each clip is cut from its pack, decoded and encoded again at the new bitrate; packs keep their names and clips keep their
pack, lead and duration, so the map changes only in byte offsets and lengths. The repository's recordings are not touched.
"""
import argparse, json, pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]


def recode(mp3, bitrate):
    return subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'mp3', '-i', 'pipe:0', '-ac', '1', '-ar', '24000',
                           '-codec:a', 'libmp3lame', '-b:a', bitrate, '-f', 'mp3', 'pipe:1'],
                          input=mp3, capture_output=True, check=True).stdout


def shrink(src, dst, bitrate):
    m = json.loads((src / 'map.json').read_text())
    assert m.get('format') == 2, 'map format 2 expected'
    dst.mkdir(parents=True, exist_ok=True)
    packs = {i: (src / pathlib.Path(rel).name).read_bytes() for i, rel in enumerate(m['sprites'])}
    keys = sorted(m['clips'], key=lambda k: (m['clips'][k][0], m['clips'][k][1]))
    with ThreadPoolExecutor(max_workers=8) as ex:
        out = list(ex.map(lambda k: recode(packs[m['clips'][k][0]][m['clips'][k][1]:m['clips'][k][1] + m['clips'][k][2]], bitrate), keys))
    bufs = {i: bytearray() for i in packs}
    for k, mp3 in zip(keys, out):
        e = m['clips'][k]
        m['clips'][k] = [e[0], len(bufs[e[0]]), len(mp3)] + e[3:]
        bufs[e[0]] += mp3
    for i, rel in enumerate(m['sprites']):
        (dst / pathlib.Path(rel).name).write_bytes(bytes(bufs[i]))
    (dst / 'map.json').write_text(json.dumps(m, ensure_ascii=False, separators=(',', ':')))
    return sum(len(b) for b in bufs.values()), sum(len(b) for b in packs.values()), len(keys)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--bitrate', default='24k')
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    for name in ('audio', 'audio-zuri'):
        new, old, n = shrink(ROOT / 'narration' / name, pathlib.Path(a.out) / name, a.bitrate)
        print('%s: %d clips, %.1f MB -> %.1f MB' % (name, n, old / 1e6, new / 1e6))


if __name__ == '__main__':
    main()
