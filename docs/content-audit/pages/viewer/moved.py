"""Edits are kept under the original words. When the app rewords a line, its edit would no longer show beside it, so this
matches the old line to the new one (same page, same place on the map, same grade) and writes moved.json: {edit id: new words}.
Usage: python3 moved.py <edits, one JSON document a line> <folder with viewer.json>"""
import json, re, sys
E = [json.loads(l) for l in open(sys.argv[1], encoding='utf8') if l.strip().startswith('{')]
S = sys.argv[2].rstrip('/') + '/'
v = json.load(open(S + 'viewer.json')); T = v['T']; have = set(T); P = {p['i']: p for p in v['pages']}
split = lambda t: re.match(r'(.*?[!?.]) ?(?:(Grade \d) · )?((?:Light this|Light more|Opens later|Finish more|\d+ of|No Grade).*)$', t, re.S)
out = {}; left = []
for d in E:
    e = d['data']
    if e['old'] in have: continue
    a = split(e['old']); new = None
    if a and e['page'] in P:
        c = {T[x[1]] for x in P[e['page']]['x']}
        m = [t for t in c for b in [split(t)] if b and b[1] == a[1] and b[2] == a[2] and ('lantern' in b[3])]
        new = m[0] if len(m) == 1 else None
        if not new: left.append((e['old'], m))
    if new: out[d['id']] = new
json.dump(out, open(S + 'moved.json', 'w'), ensure_ascii=False)
print(len(E), 'edits;', sum(d['data']['old'] not in have for d in E), 'reworded;', len(out), 'matched; not matched:'); [print('  ', x) for x in left]
