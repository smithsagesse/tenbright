"""Builds the stage 2 workbook from review.json.  python3 report.py <review.json> <out.xlsx>"""
import sys, json, collections
from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.styles import Font, PatternFill, Alignment
R = json.load(open(sys.argv[1])); P, F, S = R['pages'], R['findings'], R['rewrites']
HF, HB, WR = Font(bold=True, color='FFFFFF'), PatternFill('solid', fgColor='1F3A5F'), Alignment(wrap_text=True, vertical='top')
wb = Workbook(write_only=True)
def sheet(name, head, widths, rows, wrap=True):
    ws = wb.create_sheet(name); ws.freeze_panes = 'A2'
    for c, w in enumerate(widths): ws.column_dimensions[chr(65 + c)].width = w
    def cell(v, h=False):
        c = WriteOnlyCell(ws, value=v)
        if isinstance(v, str) and v[:1] == '=': c.data_type = 's'
        if h: c.font, c.fill, c.alignment = HF, HB, WR
        elif wrap: c.alignment = WR
        return c
    ws.append([cell(h, True) for h in head]); n = 1
    for r in rows: ws.append([cell(v) for v in r]); n += 1
    ws.auto_filter.ref = 'A1:%s%d' % (chr(64 + len(head)), n)
band = lambda s: '95–100' if s >= 95 else '90–94' if s >= 90 else '80–89' if s >= 80 else '70–79' if s >= 70 else 'Under 70'
st = collections.Counter(p['status'] for p in P); bd = collections.Counter(band(p['score']) for p in P); pr = collections.Counter(f['pr'] for f in F)
first = {i for f in F if f['pr'][0] == '1' for i in f['pages']}
spoken = sum(f['spoken'].startswith('Yes') for f in F)
def avg(g): a = [p['score'] for p in P if p['grade'] == g]; return len(a), round(sum(a) / len(a), 1), min(a)
rows = [('Counts asked for in the brief', '', ''), ('Pages found', len(P), 'Pages and printed sheets of the app on December 22, 2026.'), ('Pages with every word copied', len(P), 'F-PV04 stopped part-way in stage 1; the freeze is fixed and the page was read.'), ('Pages reviewed', len(P), 'See “How this was checked” for what was read, measured and photographed.'), ('Pages approved', 0, 'Only the owner approves.'),
    ('Pages with a fix or shorter wording proposed', len(P) - st['Reviewed: no change needed'], ''), ('  of these: page needs its own revision', st['Needs revision'], ''), ('  of these: only a fix shared by many pages', st['Only a fix shared by many pages'], 'One change in the app fixes all of them (W1, W3, V11).'), ('  of these: only shorter wording', st['Shorter wording proposed'], ''), ('Pages reviewed, no change needed', st['Reviewed: no change needed'], ''),
    ('Pages touched by a “Fix first” finding', len(first), ''), ('Findings', len(F), 'Fix first %d, Should fix %d, Polish %d.' % (pr['1 Fix first'], pr['2 Should fix'], pr['3 Polish'])), ('Shorter-sentence proposals', len(S), 'Each is one sentence pattern; most appear on many pages.'), ('Findings that change a spoken line', spoken, 'New English recordings, and new recordings in Spanish, French, Kreyòl and Chinese.'),
    ('Items that could not be reached', 4, 'Four lists of lines not matched to a page (stage 1 sheet, section H). They have no page to score.'), ('Changes made to the app in stage 2', 0, 'Wording and pictures are unchanged. The PV04 freeze was fixed separately, as asked.'), ('Pages by score', '', '')]
rows += [('  ' + b, bd[b], '') for b in ('95–100', '90–94', '80–89', '70–79', 'Under 70')] + [('Average score by grade', '', '')]
rows += [('  ' + g, avg(g)[1], '%d pages; lowest %d' % (avg(g)[0], avg(g)[2])) for g in ('Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5')]
sheet('Summary', ['Measure', 'Result', 'Note'], [46, 12, 90], rows)
order = {f['id']: i for i, f in enumerate(F)}
sheet('Correction report', ['ID', 'Priority', 'Area', 'Original', 'Problem', 'Why it is hard', 'Recommended', 'Reason', 'Math check', 'Picture and narration', 'Spoken', 'Pages', 'Page IDs', 'Status', 'Owner decision'], [7, 13, 18, 38, 42, 34, 46, 30, 40, 30, 9, 8, 34, 18, 16],
    [[f['id'], f['pr'], f['area'], f['orig'], f['prob'], f['why'], f['rec'], f['reason'], f['math'], f['media'], f['spoken'], len(f['pages']), ', '.join(f['pages'][:12]) + (' and %d more (filter Page scores)' % (len(f['pages']) - 12) if len(f['pages']) > 12 else ''), f['status'], ''] for f in sorted(F, key=lambda f: (f['pr'], order[f['id']]))])
sheet('Shorter sentences', ['ID', 'Lowest grade', 'Original (one example)', 'Recommended', 'Longest sentence now', 'After', 'Grade guideline', 'Pages', 'Page IDs', 'Status', 'Owner decision'], [8, 9, 60, 60, 10, 8, 10, 8, 34, 26, 16],
    [[s['id'], s['grade'], s['orig'], s['new'], s['was'], s['now'], s['limit'], len(s['pages']), ', '.join(s['pages'][:10]) + (' and %d more' % (len(s['pages']) - 10) if len(s['pages']) > 10 else ''), 'Proposed: waiting for approval', ''] for s in S])
sheet('Page scores', ['Page', 'Title', 'Section', 'Judged as', 'Score /100', 'Band'] + ['%s /%d' % tuple(c) for c in R['cats']] + ['Status', 'Highest priority', 'Findings', 'Shorter sentences', 'Lines', 'How checked'], [18, 34, 24, 12, 8, 10] + [10] * 8 + [28, 13, 24, 24, 7, 40],
    [[p['id'], p['title'], p['section'], p['grade'], p['score'], band(p['score'])] + [v if v is not None else 'Not scored' for v in p['cat'].values()] + [p['status'], p['pr'], ', '.join(p['found']), ', '.join(p['rew']), p['lines'], p['how']] for p in P], wrap=False)
sheet('Long lines kept', ['Why these sentences stay longer than the guideline', 'Pages'], [110, 10], [[k['why'], k['pages']] for k in R['kept']])
M = [('What the score is', 'A guide to where to look first. It is not proof that a child understands the page. Every page starts at 100 and loses points for each finding, for sentences over the guideline and for rare words. A page with a confirmed math or picture error, or a question that cannot be answered, scores 79 at most.'),
 ('Grade used', 'A lesson, question or worksheet is judged at its skill’s grade. Pages every child sees are judged at Grade 1. Games, adventures and projects are judged at the lowest grade that can open them. Grown-ups pages are judged as plain adult English and have no picture score.'),
 ('Sentence guideline', 'Longest sentence: Grade 1 10 words, Grade 2 12, Grade 3 14, Grade 4 16, Grade 5 18. This is our own starting guideline, not a published standard.'),
 ('Read by rule', 'Sentence length, rare words, repeated digits, reasons above the grade, missing pictures on worksheets, label sizes and cut-off pictures were found by scripts over every page and thousands of freshly made questions, then examples of each were read.'),
 ('Read by eye', 'Wording, meaning, pictures and tone were judged by reading the text and looking at photographs: lessons and questions on a phone size, one Practice worksheet for every skill, every cheat sheet and the app screens.'),
 ('Not checked', 'Not every random question and not every screen state was photographed. Grown-ups pages were read but not photographed for this review. The other languages were not reviewed. No child used the app for this review.'),
 ('Who reviewed', 'This is a software-assisted editorial review. It is not a review by a teacher, a math specialist, a speech specialist or a native speaker.'),
 ('Trapezoid (M7)', 'Textbooks define a trapezoid in two ways. This is a choice for the math specialist, not an error we can settle.')]
sheet('How this was checked', ['Topic', 'Detail'], [26, 130], M)
T = [('Who', '2 or 3 children in each grade, 10 to 15 in all, with a parent in the room. Include children who read below grade level and at least one who uses Listen for everything.'), ('Consent', 'A signed parent consent before each session. The approach needs the privacy attorney’s view first. No names, photos or recordings in the notes.'), ('Length', '20 minutes for Grades 1 and 2, 30 minutes for Grades 3 to 5. Stop when the child wants to stop.'),
 ('Pages to test first', 'The lowest-scoring pages in each grade and the pages changed after approval. Show the old and the new wording to different children.'), ('1. Say it back', 'After Listen or reading: “Tell me what Pip wants you to do.” Note: right, partly, not yet.'), ('2. Start alone', 'Does the child make the first correct tap without help within about 20 seconds? The child is not told about the time.'), ('3. Say why', 'After an answer: “How do you know?” Note whether the reason matches the math.'), ('4. Use the hint', 'After a wrong answer: does the clue lead to a right second try?'),
 ('5. Words', 'Which words did the child ask about, skip or misread?'), ('6. Paper', 'Give one printed worksheet. Can the child do every question with only the sheet?'), ('Page passes when', 'At least 4 of 5 children say it back and start alone. With so few children this is a warning sign, not a statistic.'), ('What it cannot show', 'Whether the app improves learning. That needs the pilot study.')]
sheet('Child testing plan', ['Step', 'What to do'], [24, 120], T)
L = [('Spanish (Latin America)', 'Yes', 'Native-speaking elementary teacher'), ('French', 'Yes', 'Native-speaking elementary teacher'), ('Haitian Creole', 'Yes', 'Native-speaking elementary teacher; also listen to the recorded voice'), ('Traditional Chinese (Taiwan)', 'Yes', 'Native-speaking elementary teacher from Taiwan'), ('Arabic', 'No: device voice', 'Native-speaking elementary teacher; right-to-left math layout'), ('Korean', 'No: device voice', 'Native-speaking elementary teacher')]
sheet('Other languages', ['Language', 'Recorded', 'Reviewer needed', 'Order', 'Status'], [30, 18, 60, 60, 40], [[a, b, c, 'Approve the English first, then redraft the changed lines, then native review, then record.', 'Machine-drafted. No native-speaker review yet.'] for a, b, c in L])
D = [('A question must hold all its facts', 'Generate 40 sheets for each worksheet and fail if a question asks about a picture or numbers that are not printed.', 'W0, W11'), ('One right answer', 'Fail if the asked digit appears twice, or if a wrong choice is also right.', 'M1'), ('Halfway rounding', 'Fail if “closer” is said when the number is exactly halfway.', 'M2'), ('Reasons fit the grade', 'Reasons and wrong choices may only name ideas from the skill’s own grade or lower.', 'G1, G2'), ('Grammar with 1 and 0', 'Generate 1 and 0 for every counted noun and check the sentence.', 'L1, L4, L5, W9'), ('Worked examples are complete', 'Printed steps must lead to the printed answer.', 'W4'), ('Pictures match the numbers', 'The number of bars, blocks or parts drawn must equal the number in the question.', 'M4, M6, V7'), ('Picture never gives the answer', 'Fail if the answer is printed in the picture before the child answers.', 'M5'), ('Sentence length', 'Report any new child sentence over the grade guideline.', 'S001 to S146'), ('Every language', 'The same checks run on all 7 languages before a merge.', 'All')]
sheet('Rules for made questions', ['Rule', 'Automatic check to add', 'Findings it prevents'], [34, 100, 26], D)
wb.save(sys.argv[2]); print(st, bd, len(first), pr, spoken)
