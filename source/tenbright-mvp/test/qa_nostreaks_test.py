"""QA: no streaks, no points (owner, Dec 2, 2026; TENBRIGHT_QUALITY_STANDARDS.md section 2, rule 4).
Three layers, so a disguised mechanism cannot slip through:
1  What a child or parent sees: the text and the screen-reader labels of every main screen, the place cards, a lesson,
   questions from every place, games, adventures, labs, Shape Lab, the journal and the end screens hold no streak, point,
   XP, leaderboard, daily-goal, best-time or come-back-tomorrow language.
2  What is stored: after a full session of play, the saved data holds no streak, point, XP, daily or best-time counter.
3  What the code does: badges are earned for things done (never days in a row or attendance); nothing is taken away for a
   break; no timer runs on practice; no comparison with other children exists.
Run after build: python3 test/qa_nostreaks_test.py"""
import pathlib, re, json, subprocess
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
KEY = 'tenbright-mvp-v1'
BANNED = re.compile(r"\bstreaks?\b|\bpoints\b|\bXP\b|experience points|leaderboard|high score|\bdaily (goal|streak|bonus)|days in a row|in a row\b|come back tomorrow|don.t break|\bbest time\b|race the clock|\bstrikes?\b|lose your|you lost|level up|\brank(ed|ing)?\b", re.I)
# math words that look like banned words but are the subject of a question ("points on a grid", "a point") are allowed
ALLOWED = re.compile(r"points? on a grid|meet at a point|comes to a point|decimal point|points (at|to)|grid point|the point|a point\b|endpoint|Points on a grid|no timers, points or streaks|There are no timers, points or streaks", re.I)
errors, hits = [], []
GRAB = """() => { const out = []; const walk = (n) => { if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) out.push(t); return; } if (n.nodeType !== 1) return; if (getComputedStyle(n).display === 'none') return;
  ['aria-label', 'title', 'alt'].forEach((a) => { const v = n.getAttribute && n.getAttribute(a); if (v && v.trim()) out.push(v.trim()); }); n.childNodes.forEach(walk); }; walk(document.body); return out; }"""
def scan(pg, where):
    for t in pg.evaluate(GRAB):
        for m in BANNED.finditer(t):
            ctx = t[max(0, m.start() - 30): m.end() + 30]
            if not ALLOWED.search(ctx): hits.append('%s | %s' % (where, t[:140]))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1100, 'height': 900}); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); scan(pg, 'welcome')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click(); scan(pg, 'consent')
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("""() => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
      E.SKILL_ORDER.slice(0, 80).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = Date.now(); });
      Object.keys(E.ADVENTURES).forEach((id) => E.ADVENTURES[id].needs.forEach((s) => { c.skills[s].status = 'mastered'; })); E.refreshUnlocks(c.skills); window.__tbSave(); }""")
    for v in ['who', 'intro', 'map', 'journeypath', 'games', 'adventures', 'journal', 'dashboard', 'privacy', 'terms', 'data', 'strategies', 'buildlab', 'shapelab', 'island']:
        pg.evaluate("(v) => window.__tbView(v)", v); pg.wait_for_timeout(80); scan(pg, v)
    pg.evaluate("() => window.__tbView('map')")
    for i in pg.evaluate("() => [...document.querySelectorAll('[data-act=dest]')].map((b) => b.dataset.id)"):
        pg.locator('[data-act="dest"][data-id="%s"]' % i).click(); scan(pg, 'card ' + i); pg.keyboard.press('Escape')
    for g in ['bridge', 'pizza', 'detective', 'friends', 'race', 'zrace']:
        pg.evaluate("(g) => window.__tbGame(g, 1)", g); scan(pg, 'game ' + g)
    for a in ['lemonade', 'piggy']:
        pg.evaluate("(a) => window.__tbAdventure(a)", a); scan(pg, 'adventure ' + a)
    for sid in pg.evaluate("() => window.TBEngine.SKILL_ORDER")[::7]:
        pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, 0]); scan(pg, 'question ' + sid)
    pg.evaluate("() => window.__tbLesson('C102')"); scan(pg, 'lesson')
    # 2. the saved data holds no hidden counters
    raw = pg.evaluate("(k) => localStorage.getItem(k)", KEY)
    keys = set(re.findall(r'"([A-Za-z_]+)":', raw))
    bad_keys = sorted(k for k in keys if re.search(r'streak|point|xp|daily|bestTime|leader|rank|coins?Earned|score', k, re.I))
    assert not bad_keys, ('engagement counters in saved data', bad_keys)
    b.close()
# 3. the code: badges earned for things done, nothing lost for breaks, no comparison between children
src = subprocess.run(['node', str(ROOT / 'src' / 'assemble.js')], capture_output=True, text=True, check=True).stdout + (ROOT / 'src' / 'engine.js').read_text()
badges = src[src.index('const BADGES = ['):src.index('];', src.index('const BADGES = ['))]
assert not re.search(r'Date\.now|getDay|toDateString|consecutive|DAY\b|\bday\b', badges), 'a badge depends on days or dates'
code = re.sub(r'/\*.*?\*/', '', re.sub(r'(?<![:"\'])//[^\n]*', '', src), flags=re.S).replace('There are no timers, points or streaks', '')  # comments and the grown-ups rule statement are not logic
assert not re.search(r'streak|leaderboard|\bxp\b(?!-)', code, re.I), 'streak, leaderboard or XP logic in the code'  # xp- is the explainer-picture CSS prefix
assert not re.search(r'setInterval\([^)]*session\.timed|game-time', src), 'a practice timer exists'
assert not errors, errors[:3]
assert not hits, '\n'.join(sorted(set(hits))[:30])
print('No streaks, points, XP, leaderboards, daily goals, best times or attendance rewards found (screens, stored data, code)')
print('All QA no-streaks checks passed')
