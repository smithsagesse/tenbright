"""Builds the Tenbright content inventory workbook from the audit data (Dec 10, 2026)."""
import json, re, sys, collections
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
from openpyxl.utils import get_column_letter
SP, OUT, ROOT = sys.argv[1], sys.argv[2], sys.argv[3]
sys.path.insert(0, SP + '/audit'); import proposals as PR
rows = json.load(open(SP + '/audit/scored.json'))
inv = json.load(open(SP + '/audit/inv.json')); scr = json.load(open(SP + '/audit/screens.json')); spk = json.load(open(SP + '/audit/spoken.json'))
meta = json.load(open(SP + '/audit/meta.json'))
READ = set(l.split(' ')[0] for l in open(SP + '/audit/charlines.txt')) | set(l.split(' |')[0] for l in open(SP + '/audit/revise2.txt'))
LANGS = [('es', 'Spanish'), ('fr', 'French'), ('ht', 'Haitian Creole'), ('zh', 'Chinese (Taiwan)'), ('ar', 'Arabic'), ('ko', 'Korean')]
ALLP = dict(PR.P); ALLP.update(PR.EXTRA)

def section(r):
    ps = [p for p in r['places'] if not p.startswith('Grown-ups')] or r['places']
    if not ps and r['speaker']: return ('Spoken line', 'said by ' + r['speaker'] + ' (speech list)')
    if not ps: return ('(not reached by sampling)', r.get('src') or 'no source text found')
    a, _, b = ps[0].partition(' | ')
    return (a, b)

out = []
for r in rows:
    pk = ALLP.get(r['id'])
    status = r['status']; method = 'Read in full' if r['id'] in READ else 'Automated checks'
    rec = ''
    if pk:
        kind, text, why = pk
        if kind == 'change': status = 'Critical correction' if r['crit'] and r['aud'].startswith('Child') else 'Needs revision'; rec = text
        elif kind == 'decision': status = 'Needs revision'; rec = 'Your decision: ' + text
        elif kind in ('keep', 'grown-ups'): status = 'Reviewed — suitable as written'; rec = 'No change. ' + why
        if kind in ('change', 'decision'): rec = rec + '  [Why: ' + why + ']'
    if status == 'Requires verification':
        rec = ('Found in ' + r['src'] + ' but not reached by any sampled lesson, question or screen: check that a child can reach it, then review.') if r['src'] else 'No source text found for this phrase: probably retired wording kept in the translation files. Confirm and remove.'
    und = r['und'] if r['aud'].startswith('Child') else '—'
    if pk and pk[0] in ('keep', 'grown-ups'): und = 'Yes' if pk[0] == 'keep' else '—'
    if pk and pk[0] in ('change', 'decision') and not und: und = 'Partly'
    sec, scr_ = section(r)
    out.append(dict(r, status=status, method=method, rec=rec, und=und, sec=sec, scr=scr_))

# untranslated sentences: node sources plus the screen crawl
untr = {}
for x in inv['nokey']:
    t = x['text']
    if not re.search(r'[a-z]{3}', t) or re.fullmatch(r'[A-Z]{1,3}\d{1,2}|\d\.[A-Z]+\.[A-D]\.\d+[a-z]?', t): continue
    untr.setdefault(t, set()).update(x['where'])
for t, v in scr['miss'].items(): untr.setdefault(t, set()).update(v.keys())
untr_rows = []
for i, (t, w) in enumerate(sorted(untr.items()), 1):
    w = sorted(w); gu = all(p.startswith('Grown-ups') for p in w)
    untr_rows.append(dict(id='TB-U-%04d' % i, text=t, where='; '.join(w[:4]) + (' …' if len(w) > 4 else ''), aud='Grown-ups' if gu else 'Child', status='Requires verification' if gu else 'Needs revision'))
strat = [dict(id='TB-S-%04d' % i, **x) for i, x in enumerate(inv['strat'], 1)]

wb = Workbook()
H = Font(bold=True, color='FFFFFF'); HF = PatternFill('solid', fgColor='1F3A5F'); WR = Alignment(wrap_text=True, vertical='top')
FILL = {'Critical correction': 'F8D7DA', 'Needs revision': 'FFF3CD', 'Requires verification': 'E2E3E5', 'Reviewed — suitable as written': 'FFFFFF'}
def sheet(title, header, data, widths, first=False, fillcol=None):
    ws = wb.active if first else wb.create_sheet()
    ws.title = title; ws.append(header)
    for c in ws[1]: c.font = H; c.fill = HF; c.alignment = WR
    for d in data:
        ws.append(d)
        if fillcol is not None and d[fillcol] in FILL and FILL[d[fillcol]] != 'FFFFFF':
            ws.cell(row=ws.max_row, column=fillcol + 1).fill = PatternFill('solid', fgColor=FILL[d[fillcol]])
    for i, w in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = WR
    ws.freeze_panes = 'C2'; ws.auto_filter.ref = ws.dimensions
    return ws

# counts
child = [o for o in out if o['aud'].startswith('Child')]
C = collections.Counter(o['status'] for o in out)
spoken = sum(1 for o in out if 'poken' in o['mode']); written = sum(1 for o in out if o['mode'].startswith('Written'))
ai_child = [o for o in out if o['crit'] and o['aud'].startswith('Child')]; ai_gu = [o for o in out if o['crit'] and not o['aud'].startswith('Child')]
simpl = [o for o in out if o['id'] in ALLP and ALLP[o['id']][0] in ('change', 'decision') and not o['crit']]
nr = [o for o in out if o['aud'] == 'Not reached']
summary = [
 ('Phrase templates (every translated sentence, label and line pattern)', len(out)),
 ('  For children', len([o for o in out if o['aud'] == 'Child'])),
 ('  For children and grown-ups', len([o for o in out if o['aud'] == 'Child and grown-ups'])),
 ('  For grown-ups only', len([o for o in out if o['aud'] == 'Grown-ups'])),
 ('  Not reached by any sampled screen, lesson or line', len(nr)),
 ('Sentences shown without a translation (untranslated)', len(untr_rows)),
 ('Strategy library text (grown-ups, English only)', len(strat)),
 ('TOTAL CONTENT ITEMS IN THE INVENTORY', len(out) + len(untr_rows) + len(strat)),
 ('', ''),
 ('Written items (shown on screen or on paper)', written),
 ('Spoken items (said by Pip or Zuri; also captioned)', spoken),
 ('Lines Pip can say, generated from these templates (sample)', spk['counts']['pip']['fixed'] + spk['counts']['pip']['dynamic']),
 ('Lines Zuri can say, generated from these templates (sample)', spk['counts']['zuri']['fixed'] + spk['counts']['zuri']['dynamic']),
 ('', ''),
 ('Lessons (one per skill, Grades 1–5)', len(meta['ids'])),
 ('Screens (views)', len(meta['views'])),
 ('Games (including the two races)', len(meta['games'])),
 ('Money adventures', len(meta['advs'])),
 ('Build Lab projects', len(meta['projs'])),
 ('Other activities: Growth Lab, Loan Lab, Pip\'s Path, Maker Island (7 challenges), Shape Lab (7 activities), Math Tricks (3), Lantern Line, Pause', 'all inspected'),
 ('Worksheets (every skill × 3 levels, child and grown-ups routes)', len(meta['ids']) * 3 * 2),
 ('', ''),
 ('AI / computer / team references, child-facing (critical)', len(ai_child)),
 ('AI / software references on grown-ups pages (allowed, transparency)', len(ai_gu)),
 ('Child-facing items needing age-level simplification (proposed)', len(simpl)),
 ('Owner decisions among them', sum(1 for o in out if o['id'] in ALLP and ALLP[o['id']][0] == 'decision')),
 ('Untranslated sentences a child sees (worksheets, two labels)', sum(1 for u in untr_rows if u['aud'] == 'Child')),
 ('Requires verification (not reached + untranslated grown-ups text)', len(nr) + sum(1 for u in untr_rows if u['aud'] == 'Grown-ups')),
 ('', ''),
 ('Status: Reviewed — suitable as written', C['Reviewed — suitable as written']),
 ('Status: Needs revision', C['Needs revision']),
 ('Status: Critical correction', C['Critical correction']),
 ('Status: Requires verification', C['Requires verification']),
 ('Read in full by Claude (character lines, screens, every flagged item)', sum(1 for o in out if o['method'] == 'Read in full')),
]
ws = sheet('Summary', ['Measure', 'Count'], summary, [90, 14], first=True)
ws.freeze_panes = None

hdr = ['Content ID', 'Application section', 'Screen, lesson, game or activity', 'All places it appears', 'Audience', 'Grades', 'Character / narrator', 'Written or spoken',
       'Existing wording (English; {N} = a number, {P} = a name, {T} = a thing)', 'Example as shown', 'Technical language', 'Mentions AI / team', 'Longest sentence (words)',
       'Adult words', 'Math words (curriculum, kept)', 'Money words (taught)', 'Understandable by a 5–6-year-old', 'Recommended correction', 'Review status', 'Review method'] + [n for _, n in LANGS]
data = []
for o in out:
    data.append([o['id'], o['sec'], o['scr'], '; '.join(o['places'][:6]) + (' …' if len(o['places']) > 6 else ''), o['aud'], o['grades'], o['speaker'] or 'On-screen text', o['mode'],
                 o['key'], o['example'] if o['example'] != o['key'] else '', ('Yes: ' + ', '.join(o['tech'])) if o['tech'] else 'No', ('Yes: ' + ', '.join(o['crit'])) if o['crit'] else 'No', o['msw'],
                 ', '.join(o['adult']), ', '.join(o['math']), ', '.join(o['fin']), o['und'] or '—', o['rec'], o['status'], o['method']] + [o['tr'].get(l, '') for l, _ in LANGS])
sheet('Inventory', hdr, data, [12, 24, 34, 40, 14, 8, 14, 14, 60, 40, 16, 16, 10, 18, 22, 18, 14, 60, 22, 16] + [40] * 6, fillcol=18)

prop_hdr = ['Content ID', 'Location', 'Existing wording', 'Proposed wording', 'Reason', 'Character / narrator', 'Language', 'Status']
pd = []
for o in out:
    pk = ALLP.get(o['id'])
    if not pk or pk[0] not in ('change', 'decision'): continue
    pd.append([o['id'], (o['sec'] + ' — ' + o['scr']).strip(' —'), o['key'], pk[1], pk[2], o['speaker'] or 'On-screen text', 'English; then the 6 translations re-drafted and the 4 recorded languages re-recorded', 'Your decision' if pk[0] == 'decision' else 'Pending approval'])
pd.sort(key=lambda x: (0 if 'AI' in x[4] or 'computer' in x[4] else 1, x[1]))
sheet('Proposed corrections', prop_hdr, pd, [12, 40, 50, 55, 55, 14, 30, 16])

crit_hdr = ['Content ID', 'Audience', 'Where', 'Existing wording', 'Assessment']
cd = []
for o in out:
    if not o['crit']: continue
    ch = o['aud'].startswith('Child')
    cd.append([o['id'], o['aud'], '; '.join(o['places'][:3]), o['key'], ('Critical: remove from child-facing content. ' + ALLP[o['id']][1]) if ch and o['id'] in ALLP else 'Grown-ups page: accurate disclosure, allowed by directive section 1. No change.'])
sheet('AI and team references', crit_hdr, cd, [12, 16, 40, 70, 70])

sheet('Untranslated text', ['ID', 'Text shown in English when another language is chosen', 'Where', 'Audience', 'Status'], [[u['id'], u['text'], u['where'], u['aud'], u['status']] for u in untr_rows], [12, 70, 50, 12, 22])
sheet('Requires verification', ['Content ID', 'Existing wording', 'Found in source file', 'What to do'], [[o['id'], o['key'], o.get('src') or '—', o['rec']] for o in nr], [12, 70, 30, 70])
sheet('Strategy library (grown-ups)', ['ID', 'Strategy', 'Part', 'Text (English only)'], [[s['id'], s['name'], s['field'], s['text']] for s in strat], [12, 30, 14, 100])

media = [
 ['Videos', 'None in the app.', 'No video files or video scripts exist in the build.', 'Reviewed'],
 ['Animations', 'Living Pip moves, Zuri\'s Shape Spark, explainers', 'No words of their own; explainer captions are in the inventory (Money adventure … explainer).', 'Reviewed'],
 ['Pictures', 'Lesson pictures, coins, bills, objects, shapes', 'Decorative (aria-hidden) or described in words; every description is in the inventory (Picture descriptions, Lesson walkthrough).', 'Reviewed'],
 ['Background music', '6 loops (Focus, Explore, Relax)', 'Instrumental, no words. The music card text is in the inventory.', 'Reviewed'],
 ['Pip\'s piano and Zuri\'s violin tunes', '2 tunes, 10 s each', 'Instrumental, no words.', 'Reviewed'],
 ['Sound effects', 'Chime, clue sound, berimbau and others', 'No words.', 'Reviewed'],
 ['Recorded narration', 'English (Pip 9,287 and Zuri 3,313 clips) plus Spanish, French, Kreyòl and Chinese', 'The clips are recorded from the same phrase list as this inventory (narration/record.py, record_lang.py). Any wording change needs re-recording.', 'Reviewed (scripts); listening review pending'],
 ['Captions', 'Speech bubbles under Pip and Zuri', 'Show the same sentence the voice says (checked by test/qa_narration_test.py).', 'Reviewed'],
 ['Error and recovery messages', 'Saved-data card, Reload card, sound notices, music errors', 'In the inventory (Screen titles and shared parts, Sound notices, Music card).', 'Reviewed'],
 ['Loading, offline, network', 'No loading screens or network errors: the app has no server and works offline', '"Getting the voice ready." is the only loading message (in the inventory).', 'Reviewed'],
 ['Permission requests', 'Microphone (voice answers, opt-in), storage persistence', 'The microphone prompt is the browser\'s own text, not Tenbright\'s; it appears only when a grown-up turns voice answers on.', 'Requires verification on a real device'],
]
sheet('Media and other content', ['Kind', 'What exists', 'Finding', 'Status'], media, [26, 50, 90, 26])

dev = [
 ['English', 'Recorded', 'Emulated iPhone (Safari profile, Chromium) and English-only computer', 'Every event plays (test/narration_parity_test.py, test/audio_lang_test.py)', 'Physical iPhone, Android, iPad not tested in this audit'],
 ['Spanish', 'Recorded', 'Same', 'Pip 99.86%, Zuri 100% of lines recorded', 'Native-speaker review pending'],
 ['French', 'Recorded', 'Same', 'Pip 99.83%, Zuri 99.81%', 'Native-speaker review pending'],
 ['Haitian Creole', 'Recorded', 'Same', 'Pip 99.85%, Zuri 100%', 'Native-speaker review pending'],
 ['Chinese (Taiwan)', 'Recorded', 'Same', 'Pip 99.88%, Zuri about 99.8%', 'Native-speaker review pending'],
 ['Arabic', 'Device voice', 'Same', 'Speaks only where the device has an Arabic voice; otherwise a notice tells the child', 'Licensed voice not bought (your decision, Dec 7)'],
 ['Korean', 'Device voice', 'Same', 'Speaks only where the device has a Korean voice', 'Licensed voice not bought'],
 ['All 6 translations', 'Machine-drafted', '—', 'Every child-facing template has a translation; 226 worksheet lines and 2 labels print in English (sheet Untranslated text)', 'Translations mirror the English, so every proposed change needs new drafts'],
 ['Screen sizes', '—', '375, 820 and 1280 px wide (existing visual and readability suites)', 'Passed in the last full test run (64 suites, Dec 7)', 'Android phones and tablets: not tested on real devices'],
]
sheet('Languages and devices', ['Language / check', 'Narration', 'Tested on', 'Result', 'Open'], dev, [20, 16, 50, 60, 50])

readme = [
 ['What this is', 'The complete inventory of Tenbright\'s written and spoken content, extracted from the source on Dec 10, 2026 (main b27b514). Nothing in the app was changed.'],
 ['Unit of the inventory', 'A phrase template: one sentence, label or line as the app writes it, with {N} for a number, {P} for a story name, {T} for a story thing. The engine fills these in, so one template covers every question of that kind (e.g. 300 generated questions per skill were checked). Templates are the unit the app translates and records, so a correction to a template corrects every instance.'],
 ['How it was extracted', '1) Every phrase in the translation files (7,665). 2) Where each appears: 300 generated questions, steps, plain-words lessons, story questions, missing steps, Pip\'s mistakes and worksheets per skill; every game, race, adventure, Build Lab project, lab, island challenge, Shape Lab activity and Math Tricks card; every literal in the 32 screen files, with its file and function. The app\'s own translator was instrumented, so a phrase counts as "appearing" only when the app really looks it up. 3) Spoken: everything Pip and Zuri can say (about 179,000 generated lines). 4) A browser crawl in Spanish of every lesson walkthrough, every question with and without hints, every view, game, adventure, project, lab and worksheet, recording each phrase displayed and each sentence shown untranslated.'],
 ['How it was reviewed', 'Automated checks on every item: AI / computer / team words (also in all 6 translations), sentence length (over 14 words), technical words, adult words, math and money vocabulary. Read in full by Claude: all 980 character and screen lines (greetings, praise, clues, games, pause, music, badges, map, island, Shape Lab, journey) and every flagged item. Math vocabulary (perimeter, regroup, equivalent, total, value, estimate…) is curriculum and is kept, not treated as a fault.'],
 ['Statuses', 'Reviewed — suitable as written; Needs revision; Critical correction (AI / team reference in child-facing content); Requires verification (not reached by any sampled screen or line, or grown-ups text without a translation).'],
 ['Limits', 'Age-of-acquisition word norms (Kuperman et al. 2012) could not be downloaded (the host is blocked by this session\'s network settings), so word difficulty uses the project\'s formal-word list, a hand-sorted list of adult and technical words, and sentence length. Devices are emulated; no physical iPhone, Android or tablet was used. Translations were scanned for AI / team words but not judged for age level by a native speaker.'],
]
sheet('Read me', ['Topic', 'Details'], readme, [24, 140])
wb.move_sheet('Read me', offset=-(len(wb.sheetnames) - 1))
wb.save(OUT)
json.dump(dict(summary=summary, props=pd, crit=cd, untr=untr_rows[:5], nr=len(nr)), open(SP + '/audit/report.json', 'w'))
for k, v in summary: print(k, v)
