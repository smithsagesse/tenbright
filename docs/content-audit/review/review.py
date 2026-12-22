"""Stage 2 review: matches the findings and rewrites to every page and scores each page out of 100.
python3 review.py <viewer.json.full> <ids.json> <mis.json> <why.json> <out.json> <facts.json>"""
import sys, json, re, collections
from findings import F, CH
from rewrites import W, KEEP
P = json.load(open(sys.argv[1])); MIS = json.load(open(sys.argv[3])); FACTS = json.load(open(sys.argv[6])); WHY = json.load(open(sys.argv[4]))
CAT = [('voc', 'Vocabulary', 15), ('sen', 'Sentence clarity', 15), ('ins', 'Instructional clarity', 15), ('math', 'Math accuracy', 20), ('exp', 'Explanation', 10), ('vis', 'Visual and verbal match', 10), ('eng', 'Engagement', 5), ('ind', 'Understanding alone', 10)]
LIM = {1: 10, 2: 12, 3: 14, 4: 16, 5: 18}
gr = lambda p: min([int(x) for x in re.findall('[1-5]', p['grade'])] or [0])
sents = lambda t: [s for s in re.split(r'(?<=[.!?:])\s+', t) if re.search('[A-Za-z]', s)]
wc = lambda s: len(re.findall(r"[A-Za-z0-9$][A-Za-z0-9’'.,$/-]*", s))
WR = [(re.compile(a, re.I), b) for a, b in W]; KP = [(re.compile(a), b) for a, b in KEEP]
kind = lambda p: {'W': 'print', 'H': 'print', 'P': 'adult'}.get(p['id'][0], 'screen')
SHARED = {'V11', 'W1', 'W3'}          # one change in the app fixes every page listed
ERR = {'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'W0', 'W4'}   # a confirmed error in the math or the picture: the page cannot score above 79
ADULT = {'A-welcome', 'A-gate', 'A-consent', 'A-privacy', 'A-terms', 'A-addChild', 'A-data', 'A-pin'}
hit = collections.defaultdict(list); wpages = collections.defaultdict(set); wex = {}; kept = collections.defaultdict(set); left = collections.defaultdict(set); wgr = {}
out = []
for p in P:
    if p['id'][0] == 'Z': continue
    g = gr(p); skill = p['id'][2:]; pts = collections.Counter(); found = []; adult = kind(p) == 'adult' or p['id'] in ADULT
    for f in F:
        if f['pages'] == 'MIS': s = MIS.get(skill, 0) if p['id'][0] == 'F' else 0; ok = s > 0
        elif f['pages'] == 'WHY': s = WHY.get(skill, 0) if p['id'][0] == 'Q' else 0; ok = s > 0
        elif f['pages'] == 'FACTS': s = FACTS.get(p['id']); ok = bool(s)
        else: ok = f['pages'](p)
        if not ok: continue
        found.append(f['id']); hit[f['id']].append(p['id'])
        if f['pages'] == 'FACTS': k = min(1, s['each'] / s['of']); pts['ind'] += 3 + round(7 * k); pts['vis'] += 3 + round(7 * k); pts['ins'] += 2 + round(8 * k)
        elif f['pts'] == 'SHARE':
            k = 4 if s >= 75 else 3 if s >= 40 else 2 if s >= 15 else 1; pts['ind'] += k; pts['voc'] += (k + 1) // 2; pts['ins'] += k // 2
        else:
            for c, v in f['pts'].items(): pts[c] += v
    rew = set(); n = lo = 0
    if g and not adult:
        for i in p['items']:
            ss = sents(i['text']); inst = i['type'] not in {'Button', 'Screen-reader label', 'Form label or option', 'Heading', 'Short working (on the paper view)', 'Words in a picture'}
            if inst: n += len(ss)
            if not i['over']: continue
            parts = [x for s in ss for x in (s.split('., ') if '., ' in s else [s])]   # W1: joined steps are read apart
            for s in parts:
                if wc(s) <= LIM[g]: continue
                lo += 1
                for k, (a, b) in enumerate(WR):
                    if a.search(s): rew.add(k); wpages[k].add(p['id']); wex.setdefault(k, s); wgr[k] = min(wgr.get(k, 9), g); break
                else:
                    r = next((b for a, b in KP if a.search(s)), None)
                    if r is None and p['id'][0] in 'WH': r = 'Worksheet: worked steps for the answer key, or a home activity for the grown-up. Judged as grown-up text.'
                    if r is None and 'Because' in s: r = 'See finding L3.'
                    if r is None and wc(s) == LIM[g] + 1: r = 'One word over the guideline, clear, no change.'
                    (kept[r] if r else left[(g, s)]).add(p['id'])
        share = lo / max(n, 1); pts['sen'] += 0 if not lo else 1 if share < .05 else 2 if share < .1 else 3 if share < .2 else 5
        rw = {w for i in p['items'] for w in i['rare']}; pts['voc'] += 0 if len(rw) < 4 else 1 if len(rw) < 8 else 2 if len(rw) < 14 else 3
    sc = {k: max(0, m - pts[k]) for k, _, m in CAT}
    seen = kind(p) != 'adult'
    tot = sum(sc.values()) if seen else round((sum(sc.values()) - sc['vis']) / 90 * 100)
    if ERR & set(found): tot = min(tot, 79)
    pr = min([f['pr'] for f in F if f['id'] in found] or ['']) if found else ''
    status = 'Needs revision' if set(found) - SHARED else 'Only a fix shared by many pages' if found else 'Shorter wording proposed' if rew else 'Reviewed: no change needed'
    how = 'Words read; photographed; measured' if p['id'][0] in 'LQ' else 'Words read; same pictures as the Q- page' if p['id'][0] in 'SMFUTN' else 'Words read; print layout measured; the Practice sheet photographed' if p['id'][0] == 'W' else 'Words read; photographed' if seen else 'Words read; layout not photographed'
    out.append(dict(id=p['id'], title=p['title'], section=p['section'], grade=p['grade'] if not adult else 'Grown-ups', score=tot, cat={k: (sc[k] if seen or k != 'vis' else None) for k in sc}, status=status, pr=pr, found=found, rew=['S%03d' % (k + 1) for k in sorted(rew)], how=how, lines=len(p['items'])))
bad = [(k + 1, wgr[k], b, max(wc(s) for s in sents(b))) for k, (a, b) in enumerate(W) if k in wgr and max(wc(s) for s in sents(b)) > LIM[wgr[k]]]
print('rewrites over the limit:', bad); print('unused:', [W[k][0] for k in range(len(W)) if k not in wgr])
print('left:', len(left)); [print('  ', k, sorted(v)[:2]) for k, v in sorted(left.items())]
band = lambda s: '95–100' if s >= 95 else '90–94' if s >= 90 else '80–89' if s >= 80 else '70–79' if s >= 70 else 'under 70'
print(collections.Counter(o['status'] for o in out), collections.Counter(band(o['score']) for o in out)); 
for g in ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5']: a = [o['score'] for o in out if o['grade'] == g]; print(g, len(a), round(sum(a) / len(a), 1), min(a))
print('lowest', [(o['id'], o['score'], o['found']) for o in sorted(out, key=lambda o: o['score'])[:14]])
for f in F: print(f['id'], len(hit[f['id']]), hit[f['id']][:3])
json.dump(dict(pages=out, findings=[dict({k: v for k, v in f.items() if k not in ('pages', 'pts')}, pages=hit[f['id']]) for f in F],
    rewrites=[dict(id='S%03d' % (k + 1), orig=wex[k], new=W[k][1], grade=wgr[k], limit=LIM[wgr[k]], was=wc(wex[k]), now=max(wc(s) for s in sents(W[k][1])), pages=sorted(wpages[k])) for k in sorted(wgr)],
    kept=[dict(why=k, pages=len(v)) for k, v in kept.items()], cats=[(n, m) for _, n, m in CAT]), open(sys.argv[5], 'w'), ensure_ascii=False)
