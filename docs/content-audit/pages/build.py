"""Builds the page inventory workbook and the viewer data from full.json + rec.json.
python3 build.py <tenbright-mvp> <full.json> <rec.json> <out.xlsx> <viewer.json>"""
import sys, json, re, collections, subprocess
from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.styles import Font, PatternFill, Alignment
from wordfreq import zipf_frequency
root, full, rec, out, vout = sys.argv[1:6]
D = json.load(open(full)); R = json.load(open(rec))
GUIDE = {1: 10, 2: 12, 3: 14, 4: 16, 5: 18}  # longest sentence, in words: a starting guideline, not a rule
MATH = set('digit digits numerator denominator fraction fractions decimal decimals hundredths thousandths tenths fourths fifths sixths eighths twelfths halves thirds perimeter area volume rectangle rectangles rhombus rhombuses trapezoid trapezoids parallelogram parallelograms quadrilateral quadrilaterals pentagon hexagon heptagon octagon nonagon decagon prism prisms pyramid cylinder cone sphere hemisphere octahedron octagonal hexagonal pentagonal triangular rectangular symmetry perpendicular parallel obtuse acute protractor degrees multiples multiple quotient remainder regroup regrouping regrouped multiply multiplying multiplied subtract subtracting divide dividing addend rounding rounded equivalent soroban abacus rods centimeters centimeter kilometers kilograms kilogram grams gram liters liter milliliters inches inch feet yards vertices edges tally nikhilam'.split())
NAMES = set('tenbright pip zuri maya kai leo priya elijah amara diego nora omar lucia noah ava mei sofia ben'.split())
order = {k: i for i, k in enumerate(D['order'])}; SEC = {}
def g_of(p):
    n = [int(x) for x in re.findall(r'[1-5]', p.get('grade') or '')]
    return min(n) if n else None
def rank(p):
    k = 'LQSMFUTN'.find(p['id'][0]) if p['section'].startswith('B') else 0
    sk = order.get(p.get('skill'), 999); g = g_of(p) or 9
    return (p['section'], g if p['section'][0] in 'BC' else 0, sk if p['section'][0] in 'BC' else 0, k)
pages = [p for p in D['pages'] if not p['id'].startswith('Z-')]
for w, nm in (('pip', 'Pip'), ('zuri', 'Zuri')):
    pages.append(dict(id='Z-spoken-' + w, title=nm + "'s recorded lines not matched to a page", section='H. Lines not matched to one page', purpose='Lines on the recording list whose exact sentence pattern the page run did not meet. Most join parts that are listed on lesson pages.', grade='Grades 1–5', subject='All', kind='Narration', guide=nm, states=0, errs=[], items=[dict(type='Spoken line', text=t, tpl=t, who=nm, src='recording list', n=1, answer='') for t in R['spoken'][w]]))
src = subprocess.run(['node', '-e', "const fs=require('fs');const r=process.argv[1];process.stdout.write(fs.readdirSync(r+'/src/app').map(f=>fs.readFileSync(r+'/src/app/'+f,'utf8')).join('\\n')+['engine','explain','content','strategies','shapes'].map(f=>fs.readFileSync(r+'/src/'+f+'.js','utf8')).join('\\n'))", root], capture_output=True, text=True).stdout
insrc = [k for k in R['unreached'] if k in src or k.replace("'", "\\'") in src]; notsrc = [k for k in R['unreached'] if k not in set(insrc)]
for i, t, ks, why in (('Z-code', 'Words in the code that no page run showed', insrc, 'Found word for word in the app code, on screens the run could not open (for example an iPhone-only card).'), ('Z-list', 'Phrases in the phrase list with no place found', notsrc, 'In the translated phrase list only. Either the app builds them from parts or they are old. {N} is a number, {P} a name, {T} a thing.')):
    pages.append(dict(id=i, title=t, section='H. Lines not matched to one page', purpose=why, grade='Not known', subject='All', kind='Text', states=0, errs=[], items=[dict(type='Phrase', text=k, tpl=k, who='', src='phrase list', n=0, answer='') for k in ks]))
pages.sort(key=rank)
def sent(t): return [s for s in re.split(r'(?<=[.!?:])\s+', t) if re.search(r'[A-Za-z]', s)]
def words(s): return re.findall(r"[A-Za-z][A-Za-z’'-]*", s)
def wc(s): return len(re.findall(r"[A-Za-z0-9$][A-Za-z0-9’'.,$/-]*", s))
onp = collections.Counter()
for p in pages:
    for i in p['items']: onp[(i['type'], i['tpl'])] += 1
zc = {}
def rare(t):
    o = []
    for w in words(t):
        l = w.lower().replace('’', "'"); b = re.sub(r"'s$", '', l)
        if b in MATH or b in NAMES or len(b) < 5: continue
        if b not in zc: zc[b] = zipf_frequency(b, 'en')
        if zc[b] < 3.7: o.append(b)
    return sorted(set(o))
SKIP = {'Button', 'Screen-reader label', 'Form label or option', 'Short working (on the paper view)', 'Words in a picture', 'Phrase', 'Heading'}
st = collections.Counter(); uniq = set(); uniqx = set()
for p in pages:
    g = g_of(p); p['long'] = 0; p['rarew'] = set(); lim = GUIDE.get(g)
    for k, i in enumerate(p['items'], 1):
        i['id'] = '%s.%03d' % (p['id'], k); i['pages'] = onp[(i['type'], i['tpl'])]; i['max'] = max([wc(s) for s in sent(i['text'])] or [0])
        i['over'] = bool(lim and i['type'] not in SKIP and i['max'] > lim); i['rare'] = rare(i['text']) if g and i['type'] not in SKIP else []
        p['long'] += i['over']; p['rarew'] |= set(i['rare']); uniq.add((i['type'], i['tpl'])); uniqx.add(i['tpl']); st[i['type']] += 1
    H = p['section'][0] == 'H'
    p['full'] = 'Partly: page not found' if H else 'Partly: the page stops working (see Findings)' if p['id'] == 'F-PV04' else 'Yes; questions are made fresh each time, so every pattern met is listed with one example' if p.get('dynamic') else 'Yes'
wb = Workbook(write_only=True); HF, HB, WR = Font(bold=True, color='FFFFFF'), PatternFill('solid', fgColor='1F3A5F'), Alignment(wrap_text=True, vertical='top')
def sheet(name, head, widths, rows, wrap=()):
    ws = wb.create_sheet(name[:31]); ws.freeze_panes = 'A2'
    for c, w in enumerate(widths): ws.column_dimensions[chr(65 + c)].width = w
    ws.append([(lambda c: (setattr(c, 'font', HF), setattr(c, 'fill', HB), setattr(c, 'alignment', WR), c)[-1])(WriteOnlyCell(ws, value=h)) for h in head]); n = 1
    for r in rows:
        o = []
        for j, v in enumerate(r):
            if isinstance(v, str): v = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f]', '', v)[:32000]
            c = WriteOnlyCell(ws, value=v)
            if isinstance(v, str) and v[:1] in '=+-@': c.data_type = 's'
            if j in wrap: c.alignment = WR
            o.append(c)
        ws.append(o); n += 1
    ws.auto_filter.ref = 'A1:%s%d' % (chr(64 + len(head)), n); return n - 1
secs = collections.OrderedDict(); [secs.setdefault(p['section'], []).append(p) for p in pages]
real = [p for p in pages if p['section'][0] != 'H']; tot = sum(len(p['items']) for p in pages)
spoken_u = len({i['tpl'] for p in pages for i in p['items'] if i['type'] == 'Spoken line'})
counts = dict(pages=len(real), items=tot, unique=len(uniqx), spoken=spoken_u, activities=sum(1 for p in real if p['section'][0] in 'DEF' or p['id'][0] in 'TN' and p['section'][0] == 'B'), dynamic=sum(1 for p in real if p.get('dynamic')), phrases=R['keys'], reached=R['byPages'], reachedAll=R['withSpoken'], incode=len(insrc), notfound=len(notsrc), states=sum(p['states'] for p in pages), long=sum(p['long'] for p in pages), corpus=R['corpusTotals'], bysec={k: [len(v), sum(len(p['items']) for p in v)] for k, v in secs.items()}, bytype=dict(st), child=sum(1 for p in real if g_of(p)))
sheet('Read me', ['Topic', 'Details'], [34, 120], [
    ['What this is', 'Stage 1 of the content audit: every page of Tenbright and the exact words on it. No app content was changed. Nothing here has been reviewed or rewritten yet.'],
    ['Page', 'One screen, or one printed sheet. Each skill has its own lesson page, question page, story page and so on.'],
    ['Exact wording', 'Copied from the running app, English, unchanged. A fraction drawn as two stacked numbers is written 3/4.'],
    ['Pattern', 'Questions are made fresh each time, so the same sentence appears with thousands of different numbers. Each pattern is listed once with one real example. {N} = a number, {P} = a name, {T} = a thing.'],
    ['Longest sentence', 'Counted automatically. "Over" compares it with a starting guideline: Grade 1 10 words, Grade 2 12, Grade 3 14, Grade 4 16, Grade 5 18. It is a pointer for the reviewer, not a judgment.'],
    ['Less common words', 'Words that are rare in everyday English, with math words and names left out. Also only a pointer.'],
    ['Review status', 'Every row says "Not reviewed". Stage 2 changes it to reviewed or requires revision.']], (1,))
sheet('Counts', ['Measure', 'Count'], [70, 16], [['Pages and printed sheets', counts['pages']], ['Content items (page by page, shared buttons repeated on each page)', tot], ['Different wordings (patterns)', len(uniqx)], ['Different spoken lines (patterns)', spoken_u], ['Screen states opened', counts['states']], ['Pages with freshly made questions', counts['dynamic']], ['Games, adventures, projects and activities', counts['activities']], ['Phrases in the app phrase list', R['keys']], ['  of these matched to a page', R['byPages']], ['  matched only through the recording list', R['withSpoken'] - R['byPages']], ['  found in the code, page not opened', len(insrc)], ['  no place found', len(notsrc)], ['Items longer than the starting guideline', counts['long']], ['', None]] + [[k + ': pages', v[0]] for k, v in counts['bysec'].items()] + [['', None]] + [[k + ': items', v] for k, v in st.most_common()])
sheet('Page inventory', ['Page ID', 'Page title', 'Section', 'Subject', 'Grade', 'What the page is for', 'Kind', 'Guide', 'Content items', 'Screen states opened', 'Questions made fresh', 'Fully extracted', 'Items over the sentence guideline', 'Less common words', 'Language', 'Review status'], [22, 46, 26, 24, 12, 50, 12, 8, 9, 9, 10, 34, 12, 40, 12, 14], [[p['id'], p['title'], p['section'], p.get('subject'), p.get('grade'), p.get('purpose'), p.get('kind'), p.get('guide') or '', len(p['items']), p['states'], 'Yes' if p.get('dynamic') else 'No', p['full'], p['long'], ', '.join(sorted(p['rarew'])[:25]), 'English (6 translations)' if not p['id'].startswith('P-strategy-') else 'English only', 'Not reviewed'] for p in pages], (1, 5, 11, 13))
head = ['Item ID', 'Page ID', 'Page title', 'Grade', 'Content type', 'Speaker', 'Where it came from', 'Exact wording', 'Answer', 'Pattern', 'Times met', 'On how many pages', 'Longest sentence', 'Over guideline', 'Less common words', 'Review status']
groups = []
for k, v in secs.items():
    if k[0] in 'B':
        gs = collections.OrderedDict(); [gs.setdefault(p['grade'], []).append(p) for p in v]
        groups += [('%s. Lessons %s' % ('B', g), x) for g, x in gs.items()]
    else: groups.append((k, v))
for n, (k, v) in enumerate(groups, 1):
    sheet('%d %s' % (n, re.sub(r'[\\/*?:\[\]]', '', k)), head, [20, 14, 34, 10, 20, 10, 16, 80, 16, 50, 8, 8, 8, 8, 24, 13], ([i['id'], p['id'], p['title'], p.get('grade'), i['type'], i['who'], i['src'], i['text'], i['answer'], i['tpl'] if i['tpl'] != i['text'] else '', i['n'], i['pages'], i['max'], 'Yes' if i['over'] else '', ', '.join(i['rare']), 'Not reviewed'] for p in v for i in p['items']))
tr = json.loads(subprocess.run(['node', '-e', "const fs=require('fs'),r=process.argv[1];const I=require(r+'/src/i18n.js');global.TBi18n=I;const L=['es','fr','ht','zh','ar','ko'];for(const l of L)eval(fs.readFileSync(r+'/src/i18n/'+l+'.js','utf8'));fs.writeFileSync('/dev/stdout',JSON.stringify(Object.keys(I.DICT.es).map(k=>[k].concat(L.map(l=>I.DICT[l][k])))))", root], capture_output=True, text=True).stdout)
sheet('Translations', ['English phrase', 'Spanish', 'French', 'Haitian Creole', 'Chinese (Taiwan)', 'Arabic', 'Korean', 'Review status'], [60] + [44] * 6 + [24], [r + ['Machine-drafted, not reviewed'] for r in tr])
wb.save(out)
# viewer: texts once in a table, pages point at them
T, ix = [], {}
def t(s):
    if s not in ix: ix[s] = len(T); T.append(s)
    return ix[s]
TY = list(st)
json.dump(dict(counts=counts, types=TY, T=T, pages=[dict(i=p['id'], t=p['title'], s=p['section'], j=p.get('subject') or '', g=p.get('grade') or '', p=p.get('purpose') or '', d=1 if p.get('dynamic') else 0, f=p['full'], w=p.get('guide') or '', o=p['long'], x=[[TY.index(i['type']), t(i['text']), {'': 0, 'Pip': 1, 'Zuri': 2, 'Pip or Zuri': 3}[i['who']], t(i['answer']) if i['answer'] else -1, 1 if i['over'] else 0, 1 if i['pages'] >= 40 else 0] for i in p['items']]) for p in pages]), open(vout, 'w'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps(counts, indent=0)); json.dump([dict(p, rarew=sorted(p['rarew'])) for p in pages], open(vout + '.full', 'w'))
