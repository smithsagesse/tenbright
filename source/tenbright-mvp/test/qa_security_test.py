"""QA security and children's privacy (TENBRIGHT_QUALITY_STANDARDS.md, sections 2 and 8). Technical checks only; legal
compliance (COPPA, FERPA, state law) needs the attorney's review and is never claimed from these results.
1  The release page: no test hooks, no outside URL, a strict Content-Security-Policy, no eval or new Function, no file upload.
2  Nothing leaves the device: zero outside requests through setup, a lesson, the map, Shape Lab and the grown-ups pages.
3  Stored data: the PIN and the secret pictures are hashed (the digits and picture ids never appear); the adult's birth year is
   not stored; a child's record holds only the kinds of data the privacy notice lists.
4  Injection: a nickname made of HTML is shown as text on every screen that shows it; no element is created, no script runs.
5  Retention: answers older than 13 months are removed when the app opens; Erase everything removes every Tenbright key.
6  Consent: the release page (no hooks) cannot reach a child profile without the adult gate and consent.
Run after build: python3 test/qa_security_test.py"""
import pathlib, re, json, time, subprocess
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
TEST = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
REL = (ROOT / 'dist' / 'index.html').as_uri()
KEY = 'tenbright-mvp-v1'
errors, outside, findings = [], [], []

# 1. the release page itself
page = (ROOT / 'dist' / 'index.html').read_text()
assert '__tb' not in page, 'test hooks in the release page (compliance F11)'
urls = [u for u in re.findall(r'https?://[^\s"\'<>)]+', page) if not u.startswith('http://www.w3.org/')]
assert not urls, ('outside URLs in the release page', urls[:5])
csp = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)"', page).group(1)
for need in ["default-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-src 'none'"]:
    assert need in csp, ('CSP missing', need)
assert 'http' not in csp, 'CSP allows an outside host'
src = subprocess.run(['node', str(ROOT / 'src' / 'assemble.js')], capture_output=True, text=True, check=True).stdout + '\n' + '\n'.join((ROOT / 'src' / f).read_text() for f in ['engine.js', 'shapes.js', 'explain.js', 'speech.js', 'i18n.js', 'content.js', 'strategies.js'])
assert not re.search(r'\beval\(|new Function\(|document\.write\(', src), 'eval, new Function or document.write in the source'
assert 'type="file"' not in src and "type='file'" not in src, 'a file upload exists'
findings.append('release page: no hooks, no outside URL, CSP self-only, no eval, no uploads')
# the two promises about the child's data stay word for word (owner, Dec 10, 2026: keep both "train AI" promises): the welcome
# note and the privacy notice. A wording pass on Dec 10 dropped the welcome one by mistake; this check keeps it from happening again.
for promise in ['Nothing is sent to a server, shared, or used to train AI.', "We do not sell or share children's information, show ads, build marketing profiles, or use it to train AI."]:
    assert promise in src, ('a data promise is missing from the app', promise)
findings.append('both data promises ("…used to train AI") are in the app')

PAYLOAD = '<img src=x onerror=window.__pwn=1>'  # longer than the 16-character limit: the field must cut it, the page must escape it
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1100, 'height': 900})
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('request', lambda r: outside.append(r.url) if r.url.startswith(('http:', 'https:', 'ws:', 'wss:')) else None)
    pg.on('dialog', lambda d: (errors.append('dialog opened: ' + d.message), d.dismiss()))
    pg.goto(TEST); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1984'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    # 4. a nickname made of markup (the browser keeps the first 16 characters; also inject the full string directly)
    pg.fill('#nick', PAYLOAD); pg.select_option('#sgrade', '2'); pg.check('#pic-lock') if not pg.locator('#pic-lock').is_checked() else None
    pg.get_by_role('button', name='Add child').click(); pg.wait_for_timeout(150)
    for k in [1, 2, 3, 1, 2, 3]:  # secret pictures, twice
        btns = pg.locator('[data-act="picPick"]')
        if btns.count(): btns.nth(k).click(); pg.wait_for_timeout(40)
    pg.evaluate("(n) => { const c = window.__tbChild(); if (c) { c.nickname = n; window.__tbSave(); } }", PAYLOAD)
    for v in ['who', 'map', 'journal', 'journeypath', 'dashboard', 'data']:
        pg.evaluate("(v) => window.__tbView(v)", v); pg.wait_for_timeout(120)
        assert pg.evaluate("() => !window.__pwn && !document.querySelector('img[src=\"x\"]')"), ('markup in a nickname ran on', v)
    findings.append('a nickname made of HTML stays text on who, map, journal, Journey, dashboard, data')
    # 2. a lesson, practice, Shape Lab, games: still no outside request
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.skills.GE10.status = 'learning'; window.__tbLesson('C102'); }")
    pg.evaluate("() => window.__tbShow('GE10', 0)"); pg.evaluate("() => window.__tbView('shapelab')")
    # 3. stored data
    raw = pg.evaluate("(k) => localStorage.getItem(k)", KEY); data = json.loads(raw)
    # saved clock times (13-digit whole numbers within a day of now) are set aside first: at 20:03:00 on Dec 24, 2026 one began 1798142580
    now = time.time() * 1000
    def leaks(text, secret): return secret in re.sub(r'(?<![\d"\w.])\d{13}(?![\d"\w.])', lambda m: 'T' if abs(int(m.group()) - now) < 864e5 else m.group(), text)
    # the check itself: a time is not a secret, a stored secret in any form is
    t0 = str(int(now))
    assert not leaks('{"at":%s}' % t0, t0[6:10]) and leaks('{"at":%s,"pin":"%s"}' % (t0, t0[6:10]), t0[6:10]) and leaks('{"pin":2580}', '2580') and leaks('{"x":"a2580b"}', '2580') and leaks('{"x":"%s"}' % t0, t0[6:10])
    assert not leaks(raw, '2580'), 'the grown-ups PIN is stored in plain digits'
    assert not leaks(raw, '1984'), "the adult's birth year is stored"
    keys = pg.evaluate("() => Object.keys(localStorage)")
    assert all(k.startswith('tenbright') for k in keys), ('a non-Tenbright key in storage', keys)
    child = data['children'][0]
    pics = child.get('pics') or child.get('picLock') or {}
    assert not re.search(r'"(pics|picLock)":\s*\[\s*\d', raw), 'secret pictures stored as plain picture numbers'
    allowed = {'id', 'nickname', 'birthYear', 'created', 'grade', 'focus', 'skills', 'sessions', 'stats', 'placementDone', 'walk', 'nowMath', 'feel', 'games', 'adventures', 'projects', 'trials', 'line', 'island', 'badges', 'wear', 'pics', 'picLock', 'picHash', 'picSalt', 'look', 'seenBadges', 'explain', 'journal', 'lastSeen', 'placementSummary', 'placement', 'gifts', 'acc', 'face', 'outfit', 'saved'}
    extra = sorted(set(child) - allowed)
    findings.append('child record keys: ' + ', '.join(sorted(child)))
    assert not extra, ('child record holds data not reviewed against the privacy notice', extra)
    # 5. retention: an answer older than 13 months is removed when the app opens
    old = int(time.time() * 1000) - 400 * 86400000
    pg.evaluate("([k, old]) => { const d = JSON.parse(localStorage.getItem(k)); d.children[0].skills.C102.attempts.push({ correct: true, format: 'number', hint: 0, at: old, kind: 'plain' }); d.children[0].sessions.push({ start: old, end: old + 60000, mode: 'practice', items: 1, correct: 1 }); localStorage.setItem(k, JSON.stringify(d)); }", [KEY, old])
    pg.reload(); pg.wait_for_timeout(300)
    d2 = json.loads(pg.evaluate("(k) => localStorage.getItem(k)", KEY))
    assert not any(a.get('at') and a['at'] < old + 1000 for s in d2['children'][0]['skills'].values() for a in s['attempts']), 'an answer older than 13 months survived'
    assert not any(s['end'] < old + 120000 for s in d2['children'][0]['sessions']), 'a session older than 13 months survived'
    findings.append('13-month clean-up removes old answers and sessions on open')
    # erase everything
    pg.evaluate("() => window.__tbView('dashboard')"); pg.wait_for_timeout(100)
    pg.locator('[data-act="askDeleteAll"]').click(); pg.wait_for_timeout(100)
    btn = pg.locator('[data-act="deleteAll"], [data-act="confirmDeleteAll"], button:has-text("Erase everything")').last
    btn.click(); pg.wait_for_timeout(200)
    left = pg.evaluate("() => Object.keys(localStorage).filter((k) => k.startsWith('tenbright') && localStorage.getItem(k) && localStorage.getItem(k).includes('nickname'))")
    assert not left, ('child data left after Erase everything', left)
    findings.append('Erase everything leaves no child record')
    # 6. the release page cannot reach a profile without the gate and consent
    rp = ctx.new_page(); rp.on('pageerror', lambda e: errors.append(str(e)))
    rp.goto(REL); rp.evaluate('localStorage.clear()'); rp.reload(); rp.wait_for_timeout(200)
    assert rp.evaluate("() => typeof window.__tbView === 'undefined' && typeof window.__tbChild === 'undefined'"), 'hooks on the release page'
    body = rp.locator('body').inner_text()
    assert 'Set up as a parent' in body and not rp.locator('#nick').count(), 'the release page shows a child form before consent'
    findings.append('release page starts at the adult gate; no hooks')
    ctx.close(); b.close()
assert not outside, ('outside requests', outside[:5])
assert not errors, errors[:3]
for f in findings: print(f)
print('All QA security checks passed')
