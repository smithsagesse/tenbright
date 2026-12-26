"""The child of each language (owner, Dec 26, 2026): Xiao Ming (Chinese), Min-jun (Korean), Omar (Arabic), Louis (French),
Hugo (Spanish) and Sabine (Haitian Creole) are added to the first screen and to Who is playing? when that language is chosen.
"Please make sure not to change the cover picture": the cover and the Who is playing? scene keep their files, stay on the
page in every language and are never covered by the child. English shows no child. Checked by tapping the language buttons
at phone, tablet and desktop sizes. Beside each child stands their superhero ("Place the heroes beside the children"):
the same size, in one row, never over the child, the cover, the players or a button. On every screen the picture is whole, square, on the screen and off the players; six players still fit.
Run after build: python3 test/language_children_test.py"""
import hashlib, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / 'dist' / 'test.html').as_uri() + '#selftest'
KEY = 'tenbright-mvp-v1'
AXE = (ROOT / 'test' / 'axe.min.js').read_text()
LANGS = ['zh', 'ko', 'ar', 'fr', 'es', 'ht']
# the owner's cover and scene: a changed file fails until the owner approves the change
LOCKED = {
    'welcome.webp': 'cfe8e34d644a550d7697d0bdb21929f3ad8952cdeed65d064151a63aa35b6fc6',
    'welcome-1600.webp': '0e6d54dd6fb47ce3a6297662ae69e216c879a87cf3ed2b88ddc6bd6297044116',
    'welcome-2560.webp': 'ec96ff938d882c946c8af02ac7f4b91c8d411cf0732099f7c995cea9cb8a2b6d',
    'who-world.webp': '5ebcffa8354d27a4f83a9ac88a2f7f10838b55ca507754666f4fa11ad4ebe047',
    'who-hero.webp': 'e0ef018280942b23aee795cbb088dbe46af5f7ccf25080f08a63311d866e16d5',
}
errors, outside = [], []
for f, h in LOCKED.items():
    assert hashlib.sha256((ROOT / 'dist' / 'art' / f).read_bytes()).hexdigest() == h, ('the cover or scene picture changed', f)
print('cover and scene files unchanged: ok')
sw = (ROOT / 'dist' / 'sw.js').read_text()
for l in LANGS: assert "'./art/child-%s.webp'" % l in sw, ('kept for offline use', l)
assert len({(ROOT / 'dist' / 'art' / ('child-%s.webp' % l)).read_bytes() for l in LANGS}) == 6, 'six different pictures'
PAIRS = {'zh': 'c3aede5f45493692', 'ko': '3e9d994f314bff5b', 'ar': '8cd884e4bf22cc2c', 'fr': 'df679581ee700a25', 'es': 'dd1d792832b1bc5b', 'ht': 'b033242e32ad6e87'}   # each child stays with its own language
for l, x in PAIRS.items(): assert hashlib.sha256((ROOT / 'dist' / 'art' / ('child-%s.webp' % l)).read_bytes()).hexdigest().startswith(x), ('the picture of another child', l)
print('each child paired with its language: ok')
HEROES = {'zh': '547130e509c87dd8', 'ko': '1e5c85ec8c6d9fbe', 'ar': 'a353e5a93684275d', 'fr': '414bf8f3d769bff0', 'es': 'c2ff5db275498970', 'ht': '26681bd46d9b1b08'}   # each hero stays with its own child
for l, x in HEROES.items():
    assert hashlib.sha256((ROOT / 'dist' / 'art' / ('hero-%s.webp' % l)).read_bytes()).hexdigest().startswith(x), ('the hero of another child', l)
    assert "'./art/hero-%s.webp'" % l in sw, ('hero kept for offline use', l)
print('each hero paired with its child, kept for offline use: ok')
print('six pictures, kept for offline use: ok')

STATE = """() => { scrollTo(0, 0); const b = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const k = [...document.querySelectorAll('.child-pic')];
  const o = [...document.querySelectorAll('.kid-hero')];
  return { heroes: o.map((e) => e.getAttribute('src')), hero: o[0] && b(o[0]), hnat: o[0] && [o[0].naturalWidth, o[0].naturalHeight], hflip: o[0] && getComputedStyle(o[0]).transform, srcs: k.map((e) => e.getAttribute('src')), kid: k[0] && b(k[0]), nat: k[0] && [k[0].naturalWidth, k[0].naturalHeight], flip: k[0] && getComputedStyle(k[0]).transform,
    cover: [...document.querySelectorAll('.hero-img')].map((e) => ({ src: e.getAttribute('src'), set: e.getAttribute('srcset'), box: b(e) })),
    scene: [...document.querySelectorAll('.w2-sky img')].map((e) => ({ src: e.getAttribute('src'), box: b(e) })).filter((e) => e.box.w),
    cards: [...document.querySelectorAll('.w2-card, .w2-start, .w2-add, .w2-banner, .w2-top')].map(b), panel: (document.querySelector('.w2-panel') || { getBoundingClientRect: () => ({ top: 0 }) }).getBoundingClientRect().top,
    sw: document.documentElement.scrollWidth, W: innerWidth }; }"""
hit = lambda a, b: a['x'] < b['r'] - 1 and b['x'] < a['r'] - 1 and a['y'] < b['b'] - 1 and b['y'] < a['b'] - 1

def choose(pg, l, who):
    if who: pg.locator('[data-act="whoLang"]').click()
    pg.locator('[data-act="lang"][data-l="%s"]' % l).click()
    pg.wait_for_function("(l) => document.documentElement.lang === TBi18n.HTML_LANG[l]", arg=l, timeout=10000)
    if l != 'en': pg.wait_for_function("() => { const i = [...document.querySelectorAll('.child-pic, .kid-hero')]; return i.length === 2 && i.every((e) => e.complete && e.naturalWidth); }", timeout=10000)
    return pg.evaluate(STATE)

def check(s, l, where, en):
    assert s['srcs'] == ['art/child-%s.webp' % l], (where, l, s['srcs'])
    k = s['kid']
    assert s['nat'] == [760, 760] and abs(k['w'] - k['h']) < 1.5 and s['flip'] == 'none', ('whole, square, not mirrored', where, l, k)
    assert k['w'] >= (190 if s['W'] >= 700 else 0.38 * s['W']) and k['x'] >= -1 and k['r'] <= s['W'] + 1 and s['sw'] <= s['W'] + 1, ('on the screen', where, l, k)
    assert [(c['src'], c['set']) for c in s['cover']] == [(c['src'], c['set']) for c in en['cover']], ('the cover is the same', where, l)
    assert [c['src'] for c in s['scene']] == [c['src'] for c in en['scene']], ('the scene is the same', where, l)
    assert not any(hit(k, c['box']) for c in s['cover']), ('the child does not cover the cover picture', where, l)
    assert abs(s['panel'] - en['panel']) < 1, ('the scene is covered no more than in English', where, l)
    assert not any(hit(k, c) for c in s['cards']), ('off the players and buttons', where, l)
    o = s['hero']
    assert s['heroes'] == ['art/hero-%s.webp' % l] and s['hnat'] == [760, 760] and s['hflip'] == 'none', ('the hero of this child, whole, not mirrored', where, l, s['heroes'])
    assert abs(o['w'] - k['w']) < 1.5 and abs(o['h'] - k['h']) < 1.5 and abs(o['y'] - k['y']) < 1.5, ('beside the child, the same size', where, l, o, k)
    assert not hit(o, k) and o['x'] >= -1 and o['r'] <= s['W'] + 1, ('off the child, on the screen', where, l)
    assert not any(hit(o, c['box']) for c in s['cover']) and not any(hit(o, c) for c in s['cards']), ('the hero is off the cover, players and buttons', where, l)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w, h in [(320, 568), (390, 844), (820, 1180), (1280, 800), (844, 390), (1920, 1080)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('request', lambda r: outside.append(r.url) if r.url.startswith('http') else None)
        pg.goto(URL); en = pg.evaluate(STATE)
        assert not en['srcs'] and not en['heroes'] and en['cover'], ('English: the cover alone', w)
        for l in LANGS: check(choose(pg, l, False), l, 'first screen %d' % w, en)
        assert not choose(pg, 'en', False)['srcs'], 'back to English: no child'
        pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
        for i, nick in enumerate(['Ana', 'Kofi', 'Mei', 'Leo', 'Zed', 'Lou']):
            if i: pg.evaluate("() => window.__tbView('addChild')")
            pg.fill('#nick', nick)
            if pg.locator('#pic-lock').is_checked(): pg.uncheck('#pic-lock')
            pg.get_by_role('button', name='Add child').click()
        for n in (6, 1):
            if n == 1:
                pg.evaluate("(k) => { const S = JSON.parse(localStorage.getItem(k)); S.children.length = 1; S.activeChild = S.children[0].id; localStorage.setItem(k, JSON.stringify(S)); }", KEY); pg.reload()
            pg.evaluate("() => window.__tbView('who')"); en = pg.evaluate(STATE)
            assert not en['srcs'] and not en['heroes'] and en['scene'], ('English: the scene alone', w)
            for l in LANGS:
                check(choose(pg, l, True), l, 'who %d, %d players' % (w, n), en)
                if w in (390, 1280) and n == 6 and l in ('ar', 'fr'):
                    pg.add_script_tag(content=AXE)
                    v = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa'] })).violations.map(v => v.id)")
                    assert not v, (l, w, v)
            choose(pg, 'en', True)
        print('%d x %d, child and hero side by side: ok' % (w, h))
        print('%d x %d, first screen and who is playing, 6 languages, 1 and 6 players: ok' % (w, h))
        ctx.close()
    b.close()
print('outside requests:', outside or 'none'); print('errors:', errors or 'none')
assert not errors and not outside
print('language children: ok')
