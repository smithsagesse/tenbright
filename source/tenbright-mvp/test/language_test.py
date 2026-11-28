"""Language review (owner, Nov 28, 2026): clear, correct, child-friendly English everywhere. This keeps the fixes in place:
every sentence Pip and Zuri can say, and the text of the main screens, every lesson and every question, is checked for
"1 groups"-style mismatches, "There are 1", "hundred" used for the number 100 when breaking or making 100, "one less ten",
Pip claiming to be a friend, the old "Kingdom" name, "borrow"/"carry", broken text (undefined, NaN) and repeated words.
Run after build: python3 test/language_test.py"""
import pathlib, re
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
NOUNS = 'ones|tens|hundreds|thousands|tenths|hundredths|thousandths|shares|groups|rods|boxes|jumps|lanterns|dollars|cents|marks|pieces|parts|rows|cubes|squares|layers|weeks|years|hours|minutes|inches|centimeters|degrees|slices|coins|pennies|nickels|dimes|quarters|beads|dots|pairs|children|steps|units|wholes|halves|items|cups|sides|corners|factors|places|hops|stickers|marbles|shells|stamps|leaves|cards|acorns|bags|baskets|points|adventures|games'
RULES = {
    '1 with a plural noun': r'(?<![\d.,/−-])\b1 (?:decimal |small |more |equal |extra |whole |new )?(?:' + NOUNS + r')\b',
    'There are 1': r'\bThere are 1(?:[.!?]| (?:one|ten|hundred|group|box)\b(?! and))',
    'breaking or making "1 hundred"': r'\b(?:break|broke|make|makes) (?:one|1|a) hundred\b|\bmake 1 hundred\b',
    'one less ten': r'\b(?:one|1) less ten\b',
    'Pip calls the child a friend': r'\bHi, friend\b|\bI am your friend\b|\byour best friend\b',
    'old name Kingdom': r'\bKingdom\b',
    'borrow or carry': r'\b(?:borrow|borrowed|carry|carried)\b',
    'broken text': r'undefined|\bNaN\b|\[object',
    'repeated word': r'\b(the|a|is|to|and|of|in|on|it) \1\b',
    'To times by': r'\bTo times by\b',
}
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1100, 'height': 900})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    texts = set(pg.evaluate("() => { const a = window.__tbSpeechCorpus(10), z = window.__tbSpeechCorpus(10, 'zuri'); return a.fixed.concat(a.dynamic, z.fixed, z.dynamic); }"))
    grab = "() => document.querySelector('main') ? document.querySelector('main').innerText : ''"
    for v in ['welcome', 'who', 'intro', 'map', 'games', 'adventures', 'journal', 'dashboard']:
        pg.evaluate("(v) => window.__tbView(v)", v); texts.add(pg.evaluate(grab))
    for sid in pg.evaluate("() => window.TBEngine.SKILL_ORDER"):
        n = pg.evaluate("(id) => { window.__tbLesson(id); return window.__tbSession().frames.length; }", sid)
        for f in range(n): pg.evaluate("(f) => window.__tbFrame(f)", f); texts.add(pg.evaluate(grab))
        for h in range(5): pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, h]); texts.add(pg.evaluate(grab))
    b.close()
found = {}
for t in texts:
    for k, r in RULES.items():
        m = re.search(r, t)
        if m: found.setdefault(k, []).append(t[max(0, m.start() - 40): m.end() + 40].replace('\n', ' '))
print('texts checked:', len(texts))
for k, v in found.items():
    print('FOUND', k, len(v))
    for x in v[:5]: print('    ', x)
assert not found, 'language problems found'
assert not errors, errors
print('Language checks passed')
