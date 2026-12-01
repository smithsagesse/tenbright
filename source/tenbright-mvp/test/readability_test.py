"""Readability standard (owner, Dec 2, 2026): no child should strain to read Tenbright. Checks, on phone, tablet and desktop
in light and dark mode, across representative screens (welcome, consent, map, a place card, the Journey path, the journal,
the grown-ups page, games, Shape Lab activities and a lesson, question and hint from every place on the map):
- every text passes WCAG 2.2 AAA contrast (axe color-contrast-enhanced: 7:1, large text 4.5:1);
- nothing visible is smaller than 15 px (--fs-min); no text is clipped by its box;
- the design tokens hold (secondary text, accent blue, type scale), so new screens inherit them;
- questions and answer choices keep their sizes; cursive appears only on the map's names and headings;
- the six-place chart fits a phone; icons in crowded top bars keep their size.
Run after build: python3 test/readability_test.py"""
import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
errors, problems = [], []
SCAN = r"""() => {
  const out = [], seen = new Set();
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); /* visually hidden text for screen readers is not on screen */ if (r.width <= 1 || r.height <= 1 || cs.clip === 'rect(0px, 0px, 0px, 0px)') return false; return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) {
    const n = tw.currentNode, t = n.textContent.trim(); if (!t || !/[A-Za-z0-9]/.test(t)) continue;
    const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (el.closest('svg') || el.closest('.sr-only') || el.closest('[aria-hidden="true"]') && !el.closest('.twin') || !vis(el)) continue;
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
    if (fs < 14.9) out.push('small ' + fs + 'px: ' + t.slice(0, 40));
    if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2) out.push('clipped: ' + t.slice(0, 40));
    if (el.closest('.cursive') && !el.closest('.map-universe, .dest-card')) out.push('cursive outside the map: ' + t.slice(0, 40));
  }
  return out;
}"""
AXE_RUN = """async () => (await axe.run(document, { runOnly: ['color-contrast', 'color-contrast-enhanced'] })).violations.flatMap(v => v.nodes.map(n => v.id + ' ' + ((n.any[0] || {}).data || {}).contrastRatio + ': ' + n.html.slice(0, 90)))"""
def check(pg, where):
    pg.wait_for_timeout(60)
    if not pg.evaluate('!!window.axe'): pg.add_script_tag(content=AXE)
    for v in pg.evaluate(AXE_RUN): problems.append(where + ' | ' + v)
    for v in pg.evaluate(SCAN): problems.append(where + ' | ' + v)
def setup(pg):
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); check(pg, 'welcome')
    pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click(); check(pg, 'consent')
    pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
    pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '2'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
    pg.evaluate("""() => { const c = window.__tbChild(), E = window.TBEngine; c.placementDone = true; c.focus = 'all';
      E.SKILL_ORDER.slice(0, 60).forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; c.skills[id].masteredAt = Date.now(); });
      ['GE10','GE11','GE14','GE12','GE13','FN02','FN07','MS03','MS04','GE03'].forEach((id) => { c.skills[id].status = 'mastered'; c.skills[id].learned = true; }); E.refreshUnlocks(c.skills); window.__tbSave(); }""")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for dn, vw, vh, scheme in [('phone', 375, 740, 'light'), ('phone', 412, 870, 'dark'), ('tablet', 820, 1180, 'dark'), ('desk', 1280, 900, 'light')]:
        ctx = b.new_context(viewport={'width': vw, 'height': vh}, color_scheme=scheme, reduced_motion='reduce', is_mobile=dn != 'desk', has_touch=dn != 'desk')
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        setup(pg); tag = lambda w: '%s %d %s %s' % (dn, vw, scheme, w)
        # tokens: the root causes stay fixed
        tok = pg.evaluate("() => { const r = getComputedStyle(document.documentElement); return ['--muted', '--river', '--fs-min', '--fs-question', '--fs-choice'].map((k) => r.getPropertyValue(k).trim()); }")
        assert tok[0].upper() in ('#3C3C43', '#D1D1D6') and tok[1].upper() == '#0052B5' and tok[2] == '15px' and tok[4] == '22px', tok
        for v in ['map', 'journeypath', 'journal', 'games', 'shapelab', 'dashboard', 'adventures', 'buildlab']:
            pg.evaluate("(v) => window.__tbView(v)", v); check(pg, tag(v))
        pg.evaluate("() => window.__tbView('map')"); pg.locator('[data-act="dest"][data-id="falls"]').click(); check(pg, tag('card')); pg.keyboard.press('Escape')
        for a in ['detective', 'sort', 'builder', 'explorer']:
            pg.evaluate("() => window.__tbView('shapelab')"); pg.locator('[data-act="slStart"][data-id="%s"]' % a).click(); check(pg, tag('shapelab ' + a))
        for g in ['bridge', 'pizza', 'zrace']:
            pg.evaluate("(g) => window.__tbGame(g, 1)", g); check(pg, tag('game ' + g))
        # one skill from every place: its lesson, a question and the top hint
        for sid in ['PV03', 'AS07', 'MU03', 'WP05', 'F302', 'F401', 'F419', 'C108', 'MY02', 'TM02', 'MS04', 'GE10', 'GE12', 'DA03', 'FN02']:
            n = pg.evaluate("(id) => { window.__tbLesson(id); return window.__tbSession().frames.length; }", sid)
            pg.evaluate("(f) => window.__tbFrame(f)", max(0, n - 2)); check(pg, tag('lesson ' + sid))
            pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, 0]); check(pg, tag('question ' + sid))
            fs = pg.evaluate("() => { const q = document.querySelector('.prompt'); const c = document.querySelector('.choices button'); return [q ? parseFloat(getComputedStyle(q).fontSize) : 99, c ? parseFloat(getComputedStyle(c).fontSize) : 99]; }")
            assert fs[0] >= 24 and fs[1] >= 22, (tag(sid), 'question or answer text too small', fs)
            pg.evaluate("([s, h]) => window.__tbShow(s, h)", [sid, 4]); check(pg, tag('hint ' + sid))
        # the six-place chart fits a phone; top-bar icons keep their size
        pg.evaluate("() => window.__tbLesson('F401')"); pg.evaluate("() => window.__tbFrame(2)")
        fit = pg.evaluate("() => { const w = document.querySelector('.table-wrap'); return !w || w.scrollWidth <= w.clientWidth + 1; }")
        assert fit, (tag('F401'), 'place-value chart wider than the screen')
        icons = pg.evaluate("() => [...document.querySelectorAll('.topbar .kbtn svg')].map((s) => Math.round(s.getBoundingClientRect().width))")
        assert icons and min(icons) >= 16, (tag('topbar icons'), icons)
        ctx.close()
    b.close()
assert not errors, errors[:3]
assert not problems, '\n'.join(problems[:40]) + '\n(%d problems)' % len(problems)
print('All readability checks passed')
