"""'Where will I use this?' (Real-World Math plan, step 1, Nov 28, 2026). The last question of every lesson session is the
same skill set in real life, under a card with the skill's real-life line, which Pip or Zuri says aloud from recorded clips.
It comes once per lesson session, never in other sessions; it is translated in every language; it fits a phone.
Run after build: python3 test/useit_test.py"""
import pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=DIST, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
URL = 'http://127.0.0.1:%d/test.html#selftest' % PORT
errors, outside = [], []

def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload()
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '3'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("() => { const c = window.__tbChild(); c.placementDone = true; c.focus = 'all'; }")

def answer(pg):
    it = pg.evaluate("() => window.__tbSession().item")
    for k in range(3):  # Fix Pip's mistake: say what went wrong first, then the pad appears
        if pg.locator('[data-act="mwhy"]').count() == 0: break
        pg.locator('[data-act="mwhy"]').first.click(); pg.wait_for_timeout(150)
    # Math Tricks & Treats pilot (Dec 4, 2026): Teach Pip (tap Pip's steps in order) and Many names (tap every one that makes n)
    if it['format'] in ('teach', 'names'):
        if it['format'] == 'teach':
            for s in it['way']['steps']: pg.locator('[data-act="tCard"][data-i="%d"]' % it['cards'].index(s)).click()
        else:
            for c in it['truths']: pg.locator('[data-act="nToggle"][data-v="%s"]' % c).click()
        pg.locator('[data-act="check"]').click(); pg.wait_for_timeout(120)
        nxt = pg.locator('[data-act="next"]')
        if nxt.count(): nxt.click(); pg.wait_for_timeout(150)
        return
    if pg.locator('.pad').count() == 0 and pg.locator('.choices').count() == 0:
        raise AssertionError(('no answer controls', it.get('format'), it.get('kind'), pg.evaluate("() => window.__tbSession().mstage"), pg.locator('main').inner_text()[:300]))
    if it['format'] == 'choice':
        pg.locator('[data-act="choose"][data-v="%s"]' % it['answer']).click()
    else:
        for ch in it['answer']:
            loc = pg.locator('.pad [data-act="digit"][data-d="%s"]' % ch)
            if not loc.count() or not loc.first.is_visible():
                pg.screenshot(path='/tmp/claude-0/-home-user-tenbright/785d4f65-b471-52b9-88b8-6efb1aa89d02/scratchpad/useit_fail.png')
                raise AssertionError(('digit missing', ch, it.get('format'), it.get('kind'), loc.count()))
            loc.first.click()
    pg.locator('[data-act="check"]').click(); pg.wait_for_timeout(120)
    nxt = pg.locator('[data-act="next"]')
    if nxt.count(): nxt.click(); pg.wait_for_timeout(150)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 1100, 'height': 900})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: outside.append(r.url) if not r.url.startswith(('http://127.0.0.1:%d' % PORT, 'data:', 'blob:')) else None)
        setup(pg)
        # 1. a real lesson session: the lesson, then guided practice; the last question is set in real life, once
        pg.evaluate("() => { window.__tbLesson('AS05'); window.__tbFrame(window.__tbSession().frames.length - 1); }"); pg.wait_for_timeout(200)
        pg.get_by_role('button', name='Try it with Pip').click(); pg.wait_for_timeout(200)
        seen = []
        for k in range(12):
            s = pg.evaluate("() => { const s = window.__tbSession(); return s && { count: s.count, cap: s.cap, useit: !!(s.item && s.item.useit), mode: s.mode } }")
            if not s or pg.evaluate("() => document.querySelector('.panel') === null"): break
            seen.append(s['useit'])
            if s['useit']:
                assert pg.locator('.useit').count() == 1
                assert 'Where will I use this?' in pg.locator('.useit-h').inner_text()
                line = pg.evaluate("() => window.TBEngine.USE_REAL.AS05")
                assert pg.locator('.useit-p').inner_text() == line
            else:
                assert pg.locator('.useit').count() == 0, 'card on an ordinary question'
            answer(pg)
        assert seen.count(True) == 1 and seen[-1] is True, seen
        # 2. it comes even when time runs out before the last question, but never in practice, review or checks
        pg.evaluate("() => { window.__tbLesson('MU03'); window.__tbFrame(window.__tbSession().frames.length - 1); }"); pg.get_by_role('button', name='Try it with Pip').click(); pg.wait_for_timeout(150)
        answer(pg); answer(pg)
        pg.evaluate("() => { window.__tbSession().start = Date.now() - 60 * 60000; }")
        answer(pg)
        assert pg.evaluate("() => !!window.__tbSession().item.useit"), 'time ran out without the real-life question'
        pg.evaluate("() => window.__tbPractice('AS05')"); pg.wait_for_timeout(150)
        for k in range(8):
            if pg.evaluate("() => !window.__tbSession() || !window.__tbSession().item"): break
            assert not pg.evaluate("() => !!window.__tbSession().item.useit"), 'use-it question in practice'
            answer(pg)
        # 3. every skill: the card, the setting in sign questions, Pip's or Zuri's recorded voice for the line
        ids = pg.evaluate("() => window.TBEngine.SKILL_ORDER")
        for sid in ids:
            it = pg.evaluate("(s) => window.__tbUseIt(s)", sid); pg.wait_for_timeout(30)
            assert it and it['useit'], sid
            assert pg.locator('.useit').count() == 1, sid
            if it.get('setting'):
                shown = pg.evaluate("(t) => window.TBi18n.grammarEn(t)", it['setting'])
                assert shown[:20] in pg.locator('.panel').first.inner_text().replace('\n', ' '), (sid, shown)
            who = pg.evaluate("() => window.__tbGuide()")
            plan = pg.evaluate("([s, w]) => window.__tbSpeakPlan('Where will I use this? ' + window.TBEngine.USE_REAL[s], w)", [sid, who])
            assert plan, ('no recorded clip for the real-life line', sid, who)
        # 4. other languages: the card and its question are translated (no English words left in them)
        for lang in ['es', 'ar', 'zh']:
            pg.evaluate("(l) => window.__tbSetLang(l)", lang); pg.evaluate("() => window.TBi18n.misses.clear()")
            for sid in ids:
                pg.evaluate("(s) => window.__tbUseIt(s)", sid); pg.wait_for_timeout(15)
            miss = pg.evaluate("() => [...window.TBi18n.misses]")
            assert not miss, (lang, miss[:5])
            assert 'Where will I use this?' not in pg.locator('.useit-h').inner_text()
        pg.evaluate("() => window.__tbSetLang('en')")
        # 5. a phone: no sideways scrolling, controls keep their size
        ph = b.new_page(viewport={'width': 360, 'height': 740})
        ph.on('pageerror', lambda e: errors.append(str(e)))
        setup(ph)
        for sid in ['F414', 'AS16', 'F402', 'GE02', 'PV13']:
            ph.evaluate("(s) => window.__tbUseIt(s)", sid); ph.wait_for_timeout(100)
            assert ph.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"), ('sideways scroll', sid)
            box = ph.locator('.useit').bounding_box(); assert box and box['width'] <= 360, sid
            small = ph.evaluate("() => [...document.querySelectorAll('.choices button, .pad button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.width < 63.5 || r.height < 63.5); }).length")
            assert small == 0, ('touch target under 64 px', sid)
        b.close()
    assert not errors, errors
    assert not outside, outside[:3]
    print('All use-it checks passed')
finally:
    server.terminate()
