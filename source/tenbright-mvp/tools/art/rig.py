"""Cut Pip and Zuri into jointed parts for the moving figure (owner's quality directive, Dec 24, 2026).

The still pictures stay as they are (Zuri's is cleaned: the ragged glow patch by her hand, the grey patch at her neck and
the white bits around her hair were left over from cutting her out of the owner's image). For a move the app draws the same
character from parts: head, body, shin and foot come from the owner's art here; sleeves, legs, hands and cape are drawn in
code in the same colours, so arms and legs can really bend (src/app/18a-hero-rig.js).
Output: src/art/pip-rig.webp, src/art/zuri-rig.webp (parts side by side; the boxes are the table RIG_ART in 18a-hero-rig.js),
and src/art/zuri-hero.webp cleaned from art-source/zuri-cutout.webp.
Run from source/tenbright-mvp: python3 tools/art/rig.py
"""
import json, sys, os, shutil
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
SCALE = 0.62

def poly(size, pts, soft=1.0, ss=3):
    m = Image.new('L', (size[0] * ss, size[1] * ss), 0)
    ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    m = m.resize(size, Image.LANCZOS)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(soft)) if soft else m).astype(np.float32) / 255

def ellipse(size, box):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).ellipse(box, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255

def part(a, mask, box):
    b = a.copy(); b[..., 3] = b[..., 3] * mask
    x0, y0, x1, y1 = box
    im = Image.fromarray(np.clip(b[y0:y1, x0:x1], 0, 255).astype(np.uint8), 'RGBA')
    return im.resize((round((x1 - x0) * SCALE), round((y1 - y0) * SCALE)), Image.LANCZOS)

def atlas(parts, out):
    W = sum(p[1].width + 4 for p in parts); H = max(p[1].height for p in parts)
    sheet = Image.new('RGBA', (W, H)); x = 0; table = {}
    for name, im, box in parts:
        sheet.paste(im, (x, 0)); table[name] = [x, 0, im.width, im.height, box[0], box[1], box[2] - box[0], box[3] - box[1]]; x += im.width + 4
    sheet.save(out, quality=90, method=6)
    print(out, sheet.size, os.path.getsize(out), json.dumps(table))

# ---------- Pip ----------
def pip():
    a = np.asarray(Image.open('src/art/pip-hero.webp').convert('RGBA')).astype(np.float32); H, W = a.shape[:2]; sz = (W, H)
    head = poly(sz, [(120, 0), (466, 0), (466, 240), (415, 262), (412, 300), (395, 326), (372, 334), (350, 344), (318, 352), (288, 353), (262, 349), (236, 339), (214, 326), (196, 308), (178, 290), (166, 276), (120, 268)])
    t = a.copy()
    # the small fist lies over the side of the shirt and the belt: paint the shirt and belt on under it
    for y in range(476, 574):
        for x in range(338, 362):
            if a[y, x, 3] > 0 and (x > 340): t[y, x, :3] = a[y, 336 if y < 524 or y > 566 else 344, :3] * (1 - 0.010 * (x - 338))
    # the dark gap between his legs belongs to the still picture; on the moving figure it is the blue of his suit
    yy, xx = np.mgrid[0:H, 0:W]; lum = t[..., :3].max(2); gap = np.clip((112 - lum) / 40, 0, 1) * np.clip((yy - 582) / 8, 0, 1) * (t[..., 3] > 0)
    shade = np.clip(1 - np.abs(xx - 296) / 90, 0, 1)[..., None]; t[..., :3] = t[..., :3] * (1 - gap[..., None]) + (np.array([14, 50, 170]) + np.array([14, 34, 56]) * shade) * gap[..., None]
    body = poly(sz, [(166, 322), (190, 316), (232, 338), (262, 352), (300, 356), (335, 356), (366, 404), (364, 430), (361, 470), (358, 520), (360, 532), (360, 566), (344, 574), (330, 610), (314, 638), (286, 641), (274, 610), (262, 584), (250, 572), (196, 560), (196, 522), (204, 516), (196, 480), (186, 440), (196, 400), (214, 380), (180, 352)])
    shin = poly(sz, [(84, 700), (92, 688), (120, 692), (184, 712), (198, 736), (188, 756), (176, 752), (146, 808), (110, 806), (66, 796), (74, 760), (86, 714)])
    foot = poly(sz, [(66, 786), (100, 784), (138, 794), (150, 812), (153, 896), (22, 896), (26, 850), (40, 818)])
    boxes = {'head': (118, 0, 456, 356), 'body': (160, 314, 372, 644), 'shin': (62, 684, 202, 812), 'foot': (22, 780, 158, 898)}
    masks = {'head': head, 'body': body, 'shin': shin, 'foot': foot}
    atlas([(k, part(t if k == 'body' else a, masks[k], boxes[k]), boxes[k]) for k in boxes], 'src/art/pip-rig.webp')

# ---------- Zuri ----------
def zuri():
    src = 'art-source/zuri-cutout.webp'
    if not os.path.exists(src): shutil.copy('src/art/zuri-hero.webp', src)
    a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32); H, W = a.shape[:2]; sz = (W, H)
    yy, xx = np.mgrid[0:H, 0:W]; rgb = a[..., :3]; mx, mn = rgb.max(2), rgb.min(2); chroma = mx - mn
    c = a.copy()
    # 1. the hair puff behind the glow: curls copied from the clean top of the same puff
    puff = ellipse(sz, (118, 10, 390, 318))
    puff = np.maximum(puff, poly(sz, [(236, 150), (262, 150), (262, 306), (236, 310)]))
    for ang in np.arange(98, 186, 9.5):                 # a curly edge, like the rest of the puff
        cx, cy = 254 + 131 * np.cos(np.radians(ang)), 164 + 149 * np.sin(np.radians(ang)); q = 13 + 3 * np.sin(ang)
        puff = np.maximum(puff, ellipse(sz, (cx - q, cy - q, cx + q, cy + q)))
    puff = puff * (xx < 262)
    glow_zone = (xx > 78) & (xx < 262) & (yy > 150) & (yy < 330)
    curls = np.zeros_like(a)
    for y in range(150, 330):
        sy = 62 + abs(((y - 150) % 176) - 88)          # there and back over the clean curls, so no seam shows
        curls[y, 78:262] = a[sy, 166 + np.abs((np.arange(78, 262) - 78) % 180 - 90)]
    curls = ndimage.gaussian_filter(curls, (0.6, 0.6, 0))
    hand = poly(sz, [(118, 262), (136, 256), (152, 280), (176, 316), (200, 332), (212, 352), (256, 372), (270, 392), (250, 434), (212, 420), (166, 392), (150, 378), (112, 362), (108, 340), (118, 312), (140, 314), (134, 296)], 0.8)
    bluish = np.clip((rgb[..., 2] - rgb[..., 0] - 8) / 30, 0, 1)     # painted glow is blue; hair is brown
    bluish = ndimage.gaussian_filter(np.where(glow_zone, bluish, 0), 2.5); bluish = np.clip(bluish * 1.8, 0, 1)
    k = bluish[..., None] * glow_zone[..., None]
    c[..., :3] = c[..., :3] * (1 - k) + curls[..., :3] * k
    c[..., 3] = np.where(glow_zone, np.maximum(puff * 255 * np.where(xx < 250, 1, a[..., 3] / 255), 0), c[..., 3])
    halo = (hand > .02) & (xx < 214) & (yy < 372) & (rgb[..., 2] > rgb[..., 0] + 25) & (rgb[..., 1] > rgb[..., 0] + 5) & (rgb[..., 1] > 95)
    hand = np.where(ndimage.binary_dilation(halo, iterations=1), 0, hand); hand = ndimage.gaussian_filter(ndimage.binary_opening(hand > .5, iterations=2).astype(np.float32), .7)
    # the glow had tinted her hand violet: back to the brown of her face, light and shade kept
    lum = (rgb * [.3, .59, .11]).sum(2)[..., None]; skin = np.clip(lum * [1.50, .84, .50] + [8, 0, -4], 0, 255)
    gold = (rgb[..., 0] > rgb[..., 2] + 45) & (rgb[..., 1] > rgb[..., 2] + 28)
    tint = ndimage.gaussian_filter(((xx < 206) & (yy < 384) & ~gold).astype(np.float32), 1.0)[..., None]
    warm = rgb * (1 - tint) + skin * tint
    lh, nh = ndimage.label(hand > .3); hand = hand * (lh == 1 + np.argmax(ndimage.sum(np.ones_like(lh), lh, range(1, nh + 1))))
    # 2. light trails and glow scraps outside her: gone
    trail = (xx < 262) & (yy > 300) & (yy < 552) & (hand < .5) & ((a[..., 2] > a[..., 0] + 30) & (mx > 120))
    c[..., 3] = np.where(ndimage.binary_dilation(trail, iterations=2) & (hand < .5), 0, c[..., 3])
    c[..., 3] = np.where((xx < 260) & (yy > 322) & (yy < 440) & (hand < .5) & (xx < 246), 0, c[..., 3])
    # 3. grey checkerboard left at her neck (keep the gold star earring)
    grey = (xx > 236) & (xx < 362) & (yy > 326) & (yy < 380) & (chroma < 60) & (mn > 95)
    c[..., 3] = np.where(ndimage.binary_dilation(grey, iterations=2) & ~((chroma > 90) & (rgb[..., 0] > 170)), 0, c[..., 3])
    scrap = (xx > 214) & (xx < 250) & (yy > 298) & (yy < 330) & (mn > 48)
    c[..., 3] = np.where(ndimage.binary_dilation(scrap, iterations=2), 0, c[..., 3])
    # 4. white bits around the curls: take the colour of the dark hair next to them
    hair = (yy < 330) & ((xx < 400) | (yy < 190)) & (mn > 72) & (chroma < 95) & ~((rgb[..., 0] > 150) & (rgb[..., 0] - rgb[..., 2] > 60)) & ~glow_zone & ~((xx > 285) & (yy > 185))
    near = ndimage.binary_dilation(c[..., 3] < 40, iterations=16) | (yy < 60)
    fix = ndimage.binary_dilation(hair & near, iterations=2) & (yy < 330)
    _, (iy, ix) = ndimage.distance_transform_edt(fix | (c[..., 3] < 200), return_indices=True)
    smooth = ndimage.gaussian_filter(c[iy, ix, :3], (1.2, 1.2, 0))
    c[..., :3] = np.where(fix[..., None], smooth, c[..., :3])
    # her hand goes back on top, its light-blue tint kept only on the fingertip
    c[..., :3] = c[..., :3] * (1 - hand[..., None]) + warm * hand[..., None]; c[..., 3] = np.maximum(c[..., 3], a[..., 3] * hand)
    lab, n = ndimage.label(c[..., 3] > 60); big = 1 + np.argmax(ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)))
    keep = ndimage.binary_dilation(lab == big, iterations=2) | ((xx > 262) & (xx < 304) & (yy > 326) & (yy < 366))
    c[..., 3] = np.where(keep, c[..., 3], 0)
    still = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGBA'); still.save('src/art/zuri-hero.webp', quality=90, method=6)
    print('src/art/zuri-hero.webp', still.size, os.path.getsize('src/art/zuri-hero.webp'))
    # parts: the head without her raised hand, so the puff is whole
    h = c.copy(); k = (hand * glow_zone)[..., None]; k = np.clip(ndimage.gaussian_filter(k, (2, 2, 0)) * 2.2, 0, 1)
    h[..., :3] = h[..., :3] * (1 - k) + curls[..., :3] * k
    h[..., 3] = np.where(glow_zone, np.where(xx < 236, puff * 255, h[..., 3]), h[..., 3])
    head = poly(sz, [(96, 0), (520, 0), (520, 300), (480, 332), (452, 366), (420, 374), (384, 368), (340, 350), (310, 334), (304, 362), (262, 364), (262, 332), (240, 318), (96, 322)])
    body = poly(sz, [(306, 372), (322, 362), (350, 372), (400, 384), (424, 390), (452, 410), (470, 436), (476, 470), (470, 510), (463, 560), (464, 600), (460, 640), (470, 690), (420, 700), (380, 704), (330, 700), (300, 640), (326, 590), (336, 552), (342, 540), (334, 500), (318, 460), (302, 420)])
    shin = poly(sz, [(164, 858), (176, 846), (236, 846), (258, 880), (262, 900), (252, 916), (226, 962), (208, 1004), (140, 1004), (142, 960), (156, 900)])
    foot = poly(sz, [(136, 978), (206, 978), (212, 1010), (222, 1092), (108, 1092), (114, 1040), (134, 1000)])
    knee = None
    boxes = {'head': (100, 0, 512, 378), 'body': (296, 358, 480, 708), 'shin': (134, 842, 266, 1008), 'foot': (106, 974, 224, 1094)}
    masks = {'head': head, 'body': body, 'shin': shin, 'foot': foot}
    atlas([(n_, part(h if n_ == 'head' else c, masks[n_], boxes[n_]), boxes[n_]) for n_ in boxes], 'src/art/zuri-rig.webp')
pip(); zuri()
