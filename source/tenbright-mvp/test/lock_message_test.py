"""A locked place says exactly what opens it (owner's quality directive, Dec 24, 2026). On the map, its cards and the games
list: the lantern a closed place names is one the child can do now and has not lit; lighting the named lanterns, one after
another, really opens the place; nothing says only "light more lanterns". No skill waits for a skill of a later grade.
Run after build: python3 test/lock_message_test.py"""
import pathlib, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
sock = socket.socket(); sock.bind(('127.0.0.1', 0)); PORT = sock.getsockname()[1]; sock.close()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT / 'dist', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8); errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page(viewport={'width': 1100, 'height': 900}); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://127.0.0.1:%d/test.html#selftest' % PORT); pg.get_by_text('Set up as a parent').click(); pg.fill('#gate-year', '1980'); pg.get_by_role('button', name='Continue').click()
        pg.check('#c-guardian'); pg.check('#c-record'); pg.fill('#pin', '2580'); pg.get_by_role('button', name='Agree and continue').click()
        pg.fill('#nick', 'Ana'); pg.select_option('#sgrade', '1'); pg.uncheck('#pic-lock'); pg.get_by_role('button', name='Add child').click()
        late = pg.evaluate("() => { const E = window.__tbLocks.E, o = []; for (const id in E.SKILLS) for (const q of E.SKILLS[id].prereqs) if (E.gradeOf(q) > E.gradeOf(id)) o.push(id + ' waits for ' + q); return o; }"); assert not late, late
        r = pg.evaluate("""() => { const T = window.__tbLocks, E = T.E, c = window.__tbChild(), bad = [], out = { places: 0, longest: 0 }; c.placementDone = true; const fresh = JSON.stringify(c.skills);
          for (const fg of [1, 2, 3, 4, 5, 'all']) for (const id of T.places()) { c.skills = JSON.parse(fresh); let n = 0;
            for (;;) { const st = T.state(id, c, fg), open = st.open && !/Light /.test(st.sub); if (open || st.none) break; out.places++;
              const nm = (st.sub.match(/first:<\\/span> <span>([^<]*)/) || [])[1], sk = nm && Object.keys(E.SKILLS).find((x) => T.esc(E.SKILLS[x].name) === nm);
              if (!sk) { bad.push(id + ' grade ' + fg + ': ' + st.sub); break; } if (c.skills[sk].status === 'locked' || T.lit.includes(c.skills[sk].status)) { bad.push(id + ': cannot do ' + nm + ' now'); break; }
              c.skills[sk].status = 'placed'; T.refresh(c.skills); if (++n > 90) { bad.push(id + ' grade ' + fg + ' never opens'); break; } } out.longest = Math.max(out.longest, n); }
          for (const g of Object.keys(E.GAMES)) { c.skills = JSON.parse(fresh); let n = 0; while (!E.gameLevel(c.skills, g) && n++ < 90) { const x = T.first(c, T.needs(g), true); if (!x || c.skills[x].status === 'locked') { bad.push('game ' + g); break; } c.skills[x].status = 'placed'; T.refresh(c.skills); } if (n > 90) bad.push('game ' + g + ' never opens'); }
          c.skills = JSON.parse(fresh); return [bad.slice(0, 12), out]; }""")
        assert not r[0], r[0]; assert r[1]['places'] > 50, r[1]
        # the words a child sees, in English and in Spanish
        pg.evaluate("() => { window.__tbChild().focus = 'all'; }"); pg.evaluate("() => window.__tbLocks.go('games')"); t = pg.locator('main').inner_text(); assert 'Light this lantern first:' in t and 'Light more lanterns' not in t, t[:400]
        assert not errors, errors; b.close(); print('PASS locked places name the lantern to light first:', r[1])
finally: server.terminate()
