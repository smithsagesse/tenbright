"""The child of each language (owner, Dec 26, 2026): cuts the six pictures out of his line-up sheet
(art-source/language-children.webp, 2440 x 1835) into art/child-<lang>.webp, 760 x 760 each, unchanged.
Run from the project root: python3 tools/art/language_children.py"""
import pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
sheet = Image.open(ROOT / 'art-source' / 'language-children.webp').convert('RGB')
LANGS = [['zh', 'ko', 'ar'], ['fr', 'es', 'ht']]   # Xiao Ming, Min-jun, Omar / Louis, Hugo, Sabine
for row, top in zip(LANGS, (95, 945)):
    for l, left in zip(row, (40, 840, 1640)):
        out = ROOT / 'src' / 'art' / f'child-{l}.webp'
        sheet.crop((left, top, left + 760, top + 760)).save(out, quality=90, method=6)
        print(out.name, out.stat().st_size)
