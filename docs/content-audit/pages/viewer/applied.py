"""Log entries for the script edits that went into the app. python3 applied.py <edits.jsonl> <folder with viewer.json> <tenbright-mvp> <script-edits .md> <when, ms>
Writes applied.json: one {act 'app', edit, from, to (what the app shows now), line (that line in the new script), note} per edit,
or act 'ask' for an edit that waits for the owner. The page reads them from the `log` collection."""
import json, re, subprocess, sys
edits, folder, root, table, at = sys.argv[1:6]; S = folder.rstrip('/') + '/'
E = [json.loads(l) for l in open(edits, encoding='utf8') if l.strip()]
v = json.load(open(S + 'viewer.json')); T = v['T']; page = {p['i']: p for p in v['pages']}
src = open(root + '/src/app/03a-map-words.js', encoding='utf8').read(); W = json.loads(subprocess.run(['node', '-e', src[src.index('const MAP_WORDS'):src.index('const destWords')] + ';console.log(JSON.stringify(MAP_WORDS))'], capture_output=True, text=True, check=True).stdout)
I = src[src.index('const PIP_IDEA'):src.index('const ideaWords')]; I = json.loads(subprocess.run(['node', '-e', I + ';console.log(JSON.stringify(PIP_IDEA))'], capture_output=True, text=True, check=True).stdout)
KIND = {'mix it up': 'review', 'look closer at a clue': 'remediate', 'relight a lantern': 'check', 'keep practicing': 'practice', 'learn something new': 'learn'}
ID = {'Addition Adventure': 'river', 'Place Value Peaks': 'meadows', 'Multiplication Mountain': 'orchard', 'Word Problem Bridge': 'bridge', 'Decimal Docks': 'docks', 'Measurement Workshop': 'workshop', 'Money Mission': 'market', 'Pattern Palace': 'village', 'Geometry Galaxy': 'shapes', 'Fraction Forest': 'falls', 'Time Tower': 'clock', 'Math Games': 'games', 'Money Adventures': 'adventures', 'Build Lab': 'lab', 'Maker Island': 'island', 'Lantern Line': 'line'}
norm = lambda s: re.sub(r'\s+', ' ', s.replace('\\|', '|')).strip()
rows = [[norm(c) for c in re.split(r'(?<!\\)\|', l)[1:-1]] for l in open(table, encoding='utf8') if re.match(r'\| \d+ \|', l)]; by = {}
for r in rows: by.setdefault(r[1], []).append(r)
# the lines that are not place names: words to look for in the new script
FULL = {r[0]: r[3] for r in rows}
FIND = {'Grades 1 to 5.': 'Grades 1', 'Save, spend and run': 'Save, Spend, and Run', 'Thinking and Discovery': 'Thinking and Exploring', 'Solve problems, play': 'Think, Play, and Solve', 'Watch my capoeira': 'Watch me do capoeira', 'Hi there! I am so glad': 'Hi there, Explorer', 'What is the value of the 2': 'Check: 200 + 30 + 8'}
out, bad = [], []
for d in E:
    e = d['data']; r = by.get(norm(e['old'])); r = r[0] if r and len(r) == 1 else next((x for x in r or [] if x[2][:60] == norm(e['new'])[:60]), None)
    if not r: bad.append(('no row', e['old'])); continue
    here = [T[x[1]] for x in page[e['page']]['x']]; name = next((n for n in ID if n in e['old'][:60]), None); line = to = None
    if name:
        g = re.search(r'Grade (\d)|No Grade (\d)', e['old']); g = g and (g[1] or g[2]); w = W[ID[name]]; x = w.get(g) or w['all']
        tag = x.get('tag', ''); ls = x.get('l', []); to = ' '.join([re.sub(r'(?<![.!?])$', '.', tag)] * bool(tag) + ls + x.get('b', [])); shown = 'Number Line' if name == 'Lantern Line' else name
        c = [t for t in here if shown + tag in t and (not ls or ls[0] in t)]; k = [t for t in c if g and 'Grade ' + g in t] or c; line = k[0] if k else None
    elif e['old'].startswith("Pip's idea") or e['old'].startswith('Pip’s idea'):
        i = I[KIND[e['old'].split(': ', 1)[1].split(',')[0].lower()]]; to = 'Pip’s idea: ' + ' '.join([i['name']] + i['ten']) + ' Pip’s tip: ' + i['tip']
        line = next((t for t in here if i['name'] in t), '-')  # which idea shows depends on the child, so not every one is on the sample map
    else:
        q = next(b for a, b in FIND.items() if e['old'].startswith(a)); line = next((t for t in here + T if q.lower() in t.lower()), None); to = line
        if q.startswith('Check'): to, line = q + ' = 238.', '-'
    n = re.sub(r'As (\d+)\.?', lambda m: FULL[m[1]] + '.', r[3]).replace('**', '').replace(' (edit 11)', '').replace('..', '.').strip(); ask = 'Needs your' in n
    m = re.match(r'“([^”]+)” is the tag', n)
    if m and m[1] not in (to or ''): n = 'As written'
    if not line: bad.append((name, e['old'][:90], to))
    out.append({'act': 'ask' if ask else 'app', 'edit': d['id'], 'from': e['old'], 'to': '' if ask else to or line or '', 'line': '' if line == '-' else line or '', 'note': '' if n == 'As written' else n, 'original': e['old'], 'page': e['page'], 'title': e['title'], 'at': int(at)})
json.dump(out, open(S + 'applied.json', 'w'), ensure_ascii=False, indent=1); print(len(out), 'entries,', sum(x['act'] == 'ask' for x in out), 'waiting for the owner; problems:', bad)
