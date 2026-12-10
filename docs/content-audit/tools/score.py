import json, re, collections, os, glob, sys
SP = sys.argv[1]; ROOT = sys.argv[2]
d = json.load(open(SP + '/audit/inv.json')); sp = json.load(open(SP + '/audit/spoken.json')); H = sp['hits']
SCR = json.load(open(SP + '/audit/screens.json'))
SECT = json.load(open(SP + '/audit/sect.json'))
def lab(p):
    if p.startswith('View | '):
        return SECT.get('28-views.js::' + p[7:], 'Screen | ' + p[7:])
    return p
for k, v in SCR['hits'].items(): SCR['hits'][k] = {lab(p): 1 for p in v}
TECH = set('app apps browser computer computers consent data delete device devices file files privacy reload server session sessions status updated update preview printable select enter pilot sample mastered learner certified fees compensation web download offline online settings pin'.split())
ADULT = set('intelligence financial agreement appear appears certain common flexible historians ignored including logic material materials method operation position quantity rate rates separate several simply strategy suggested surely whether mental placeholder overlaps algebra instructions review notice promise promises ancient progress foundation focus decides collection item items perhaps therefore determine evaluate calculate relationship represent represents'.split())
FIN = set('revenue profit profits dividend dividends investing invest reinvesting entrepreneur innovator budget budgeting loan loans interest owe owed payment payments owner owners owning sales earn earns earning inflation savings business businesses company companies cost costs price prices'.split())
MATH = set('''total totals amount amounts value values estimate exactly equivalent composite elapsed algorithm expressions digit digits tens tenths hundredths thousandths tenth hundredth thousandth decimal decimals fraction fractions numerator denominator multiply multiplying multiplied multiplication divide divided dividing division divides quotient remainder remainders product sum difference subtract subtracting subtraction subtracted addition regroup regrouping regrouped perimeter area rectangle rectangles rectangular triangle triangles triangular square squares quadrilateral quadrilaterals parallelogram parallelograms rhombus rhombuses trapezoid trapezoids hexagon hexagons hexagonal pentagon pentagonal heptagon octagon octagons nonagon decagon polygon prism prisms pyramid pyramids cube cubes cylinder cylinders cone sphere spheres hemisphere octahedron angle angles acute obtuse perpendicular parallel symmetry degrees degree protractor array arrays factor factors multiple multiples prime composite expanded equivalent estimate rounding rounded centimeters meters meter liters liter grams kilograms kilogram inch inches feet yard yards halves thirds fourths fifths sixths eighths twelfths wholes edges faces corners vertex vertices tally graph graphs plot plots scale unit units volume mass length width height elapsed parentheses expressions'''.split())
CRIT = re.compile(r"\b(AI|A\.I\.|artificial|computer[- ]made|made (?:by|with|using) a computer|using a computer|with a computer|by a computer|Tenbright team|the team|our team|developers?|engineering team|programm(?:er|ers|ed)|software|robot helper|machine)\b", re.I)
# source text for keys never reached by sampling
SRC = {}
for f in glob.glob(ROOT + '/src/**/*.js', recursive=True):
    if '/i18n/' in f or f.endswith('/i18n.js') or '31-input-selftest' in f: continue
    SRC[os.path.relpath(f, ROOT)] = open(f, encoding='utf8').read()
def find_src(key):
    frags = [x.strip(' ,.:;') for x in re.split(r'\{[A-Z]\d?\}', key)]
    frags = sorted([x for x in frags if len(x) >= 6], key=len, reverse=True)
    if not frags: return None
    for fn, s in SRC.items():
        if frags[0] in s: return fn
    return None
def sents(t): return [x for x in re.split(r'(?<=[.!?])\s+', t) if x.strip()]
def words(t): return re.findall(r"[A-Za-z][A-Za-z’'\-]*|\d[\d,./:]*|\{[A-Z]\d?\}|\?", t)
rows = []
for r in d['rows']:
    k = r['key']; wh = sorted(set(r['where']) | set(SCR['hits'].get(k, {}).keys())); who = H.get(k, {})
    places = [w for w in wh]
    parent_only = (bool(places) and all(p.startswith('Grown-ups') for p in places) and not who) or (bool(places) and re.search(r"\byour child\b|\bYour child\b", k) is not None) or any(p.startswith('Grown-ups: home activity') for p in places)
    child = (bool(places) and not parent_only) or bool(who)
    src = None
    if not places and not who: src = find_src(k)
    aud = 'Child' if child else ('Grown-ups' if parent_only else 'Not reached')
    if child and any(p.startswith('Grown-ups') and 'worksheet (grown-ups route' not in p for p in places): aud = 'Child and grown-ups'
    text = r['example'] or k
    tl = re.sub(r'\{[A-Z]\d?\}', 'X', k)
    toks = [w.lower().strip("’'") for w in re.findall(r"[A-Za-z][A-Za-z’']+", tl)]
    tech = sorted(set(t for t in toks if t in TECH)); adult = sorted(set(t for t in toks if t in ADULT)); fin = sorted(set(t for t in toks if t in FIN)); math = sorted(set(t for t in toks if t in MATH))
    crit = CRIT.findall(k)
    msw = max([len(words(s)) for s in sents(k)] or [0]); nsent = len(sents(k))
    g = sorted(set(m for p in places for m in re.findall(r'\(G(\d)', p)))
    speaker = ' and '.join(x.capitalize() for x in ['pip', 'zuri'] if x in who)
    mode = 'Written and spoken' if (places and who) else ('Spoken' if who else ('Written' if places else 'Unknown'))
    issues = []
    if child:
        if crit: issues.append('mentions AI / computer / team')
        if msw > 14: issues.append('sentence of %d words' % msw)
        if tech: issues.append('technical words: ' + ', '.join(tech))
        if adult: issues.append('adult words: ' + ', '.join(adult))
    # owner, Dec 10, 2026: no "computer generated" wording anywhere in the app, grown-ups pages included
    if not child and re.search(r'computer|voice model|generated by', k, re.I): issues.append('owner rule: no computer-generated wording')
    if crit and child: status = 'Critical correction'
    elif aud == 'Not reached': status = 'Requires verification'
    elif issues and (child or 'owner rule' in ' '.join(issues)): status = 'Needs revision'
    else: status = 'Reviewed — suitable as written'
    und = '' if not child else ('No' if (crit or tech or msw > 20) else ('Partly' if issues else 'Yes'))
    rows.append(dict(screen=bool(SCR['hits'].get(k)), id='TB-C-%04d' % r['n'], key=k, example=text if r['example'] else '', places=places, nplaces=len(places), aud=aud, grades=','.join(g), speaker=speaker or ('—' if who == {} else ''), mode=mode, crit=sorted(set(c if isinstance(c, str) else c[0] for c in crit)), tech=tech, adult=adult, fin=fin, math=math, msw=msw, nsent=nsent, und=und, issues=issues, status=status, src=src, tr=r['tr']))
json.dump(rows, open(SP + '/audit/scored.json', 'w'))
C = collections.Counter(x['status'] for x in rows); print(C)
print(collections.Counter(x['aud'] for x in rows))
print('child rows', sum(1 for x in rows if x['aud'].startswith('Child')), 'spoken', sum(1 for x in rows if 'poken' in x['mode']))
ch = [x for x in rows if x['aud'].startswith('Child')]
print('child: long>14', sum(x['msw'] > 14 for x in ch), 'tech', sum(bool(x['tech']) for x in ch), 'adult', sum(bool(x['adult']) for x in ch), 'crit', sum(bool(x['crit']) for x in ch))
nr = [x for x in rows if x['aud'] == 'Not reached']; print('not reached: found in source', sum(1 for x in nr if x['src']), 'not found', sum(1 for x in nr if not x['src']))
for x in rows:
    if x['crit']: print('CRIT', x['aud'], x['speaker'], '|', x['key'][:150], '|', x['places'][:2])
