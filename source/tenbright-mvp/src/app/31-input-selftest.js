  // Number Line: tap anywhere on the line to place the marker; the slider gives keyboard and screen-reader control
  app.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest && e.target.closest('svg.line-svg');
    if (!svg || view.name !== 'line' || session.line.checked) return;
    const r = svg.getBoundingClientRect(), W = +svg.dataset.w, pad = +svg.dataset.pad, lo = +svg.dataset.lo, hi = +svg.dataset.hi;
    const x = ((e.clientX - r.left) / r.width) * W;
    const li = session.line.items[session.line.i], step = (hi - lo) / 100;
    session.line.placed = Math.max(lo, Math.min(hi, Math.round((lo + ((x - pad) / (W - 2 * pad)) * (hi - lo)) / step) * step));
    render();
  });
  app.addEventListener('input', (e) => {
    if (e.target.id === 'strat-q') { view.q = e.target.value; const l = document.getElementById('lib-list'); if (l) l.innerHTML = libraryList(view.q); return; }
    if (e.target.id === 'line-range' && view.name === 'line') { session.line.placed = Number(e.target.value); render(); const el = document.getElementById('line-range'); if (el) el.focus(); }
  });
  // keyboard: number keys work on item screens
  document.addEventListener('keydown', (e) => {
    // while a lesson is paused only the break screen answers keys: Escape resumes (or steps back from "leave?")
    if (PAUSE.on) { if (e.key === 'Escape') { e.preventDefault(); if (PAUSE.confirm) { PAUSE.confirm = false; showPauseLayer(); } else resumeLesson(); } return; }
    if (islandKey(e)) return;
    if (e.key === 'Escape' && view.name === 'map' && view.music) { const c = app.querySelector('.music-card [data-act="musicClose"]'); if (c) c.click(); return; }
    if (e.key === 'Escape' && view.name === 'map' && view.dest) { const c = app.querySelector('.dest-card [data-act="destClose"]'); if (c) c.click(); return; }
    if (view.name === 'learn' && session && session.frames && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const b = app.querySelector(`[data-act="${e.key === 'ArrowRight' ? 'frameNext' : 'framePrev'}"]:not([disabled])`); if (b) b.click(); return;
    }
    if (view.name !== 'item' || !session || !session.item) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if ((/^[0-9]$/.test(e.key) || ((e.key === '.' || (e.key === ',' && lang() === 'fr')) && (/\./.test(session.item.answer) || session.item.decimal) && !session.entry.includes('.'))) && (session.item.format === 'number' || session.item.format === 'stepfill' || (session.item.format === 'mistake' && session.mstage === 'fix'))) { if (!(session.feedback && (session.feedback.ok || session.feedback.final))) { if (session.entry.length < 9) session.entry += (e.key === ',' ? '.' : e.key); session.feedback = null; render(); } }
    else if (e.key === 'Backspace' && (session.item.format === 'number' || session.item.format === 'stepfill')) { session.entry = session.entry.slice(0, -1); render(); }
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { const btn = app.querySelector('.checkbtn:not([disabled])'); if (btn) btn.click(); }
  });

  // the saved language first: the first screen waits for its phrases (a local file), so it never opens in English by mistake
  const BOOT_LANG = applyLang((S.settings && S.settings.lang) || 'en');
  refreshVoiceStatus().then(() => { if (view && ['dashboard', 'item', 'learn'].includes(view.name)) render(); });
  // installable, offline app when served from a website (not when opened as a file or inside a sandboxed frame)
  try {
    if (/^https?:$/.test(location.protocol) && 'serviceWorker' in navigator && window.top === window.self) {
      const ln = document.createElement('link'); ln.rel = 'manifest'; ln.href = 'manifest.webmanifest'; document.head.appendChild(ln);
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  } catch (e) { /* not available here */ }
  /*SELFTEST-START*/
  // render self-test used by the automated browser check (#selftest only)
  if (location.hash === '#selftest') {
    window.__tbStep = (item, k) => stepVisual(item, k);
    window.__tbRenderAll = () => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      else S.activeChild = S.children[0].id;
      const out = [];
      E.SKILL_ORDER.forEach((id) => {
        for (let k = 0; k < 6; k++) {
          session = { mode: 'practice', skill: id, count: 0, cap: 8, start: Date.now(), litBefore: 0, entry: '', feedback: null, tries: 0, soroban: [0, 0, 0] };
          session.item = E.generate(id, rng); session.hint = k % 2 ? 4 : 0; view = { name: 'item' };
          try { render(); out.push({ id, ok: app.querySelector('.panel') !== null && !/undefined|NaN/.test(app.querySelector('.panel').innerText) }); } catch (err) { out.push({ id, ok: false, err: String(err) }); }
        }
      });
      return out.filter((o) => !o.ok);
    };
    // Renders every picture of every lesson walkthrough and checks the math shown in it.
    window.__tbCheckLessons = (perSkill) => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      else S.activeChild = S.children[0].id;
      const bad = []; let frames = 0, checks = 0;
      const ops = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b };
      E.SKILL_ORDER.forEach((id) => {
        for (let r = 0; r < perSkill; r++) {
          session = { mode: 'learn', skill: id, count: 0, cap: 8, start: Date.now(), litBefore: 0, entry: '', hint: 0, feedback: null, tries: 0, soroban: [0, 0, 0] };
          session.demo = E.generate(id, rng);
          if (session.demo.format === 'build') session.demo = E.generate(id, rng);
          if (session.demo.model.type === 'soroban') session.demo.model = { type: 'blocks', h: Math.floor(session.demo.target / 100), t: Math.floor(session.demo.target / 10) % 10, o: session.demo.target % 10 };
          view = { name: 'learn' };
          try {
            render();
            const n = session.frames.length;
            for (let f = 0; f < n; f++) {
              session.frame = f; render(); frames++;
              const panel = app.querySelector('.walk');
              panel.querySelectorAll('.frac').forEach((fr) => fr.replaceWith(document.createTextNode(fr.children[0].textContent + '/' + fr.children[1].textContent)));
              const txt = panel.innerText;
              const fail = (why) => bad.push({ id, frame: f, why, text: txt.slice(0, 300) });
              if (/undefined|NaN|null|\[object/.test(txt)) fail('bad text');
              if (!panel.querySelector('.pip-fig svg')) fail('no Pip');
              if (!panel.querySelector('.step-visual').innerHTML.trim()) fail('no picture');
              // every "a op b = c" written on the page must be true
              const flat = txt.replace(/\s+/g, ' ').replace(/(\d),(?=\d{3})/g, '$1');
              const NUM = '(\\d+(?:\\.\\d+)?)';
              const re = new RegExp(NUM + ' ([+−×÷]) ' + NUM + ' = ' + NUM + '(?![\\d.]*\\d)(?! ?[+−×÷(])', 'g'); let mm;
              while ((mm = re.exec(flat))) {
                const prev = flat.slice(Math.max(0, mm.index - 3), mm.index);
                if (/[+−×÷] $/.test(prev) || /[\d.\/)]$/.test(prev)) continue;
                const nx = flat.slice(mm.index + mm[0].length, mm.index + mm[0].length + 2);
                if (/^\/|^ R/.test(nx)) continue;
                checks++;
                const want = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b }[mm[2]](+mm[1], +mm[3]);
                if (Math.abs(want - +mm[4]) > 1e-9) fail('false equation: ' + mm[0]);
              }
              // blocks shown must match their label
              panel.querySelectorAll('.blocks[aria-label]').forEach((b) => { const lab = b.getAttribute('aria-label'), said = (w) => Number((new RegExp('(\\d+) ' + w).exec(lab) || [0, 0])[1]), h = said('hundreds?'), t = said('tens?'), o = said('ones?'); checks++; if (!/\d+ tens?, \d+ ones?$/.test(lab)) fail('block label'); if (b.querySelectorAll('.hund:not(.gone-b)').length !== h || b.querySelectorAll('.ten:not(.gone-b)').length !== t || b.querySelectorAll('.one:not(.gone-b)').length !== o) fail('block count'); });
              const tfRow = panel.querySelector('.row[aria-label^="Ten-frames with"]');
              if (tfRow) { const want = +tfRow.getAttribute('aria-label').match(/\d+/)[0]; const filled = tfRow.querySelectorAll('b').length; checks++; if (filled !== want) fail('ten-frame count ' + filled + ' vs ' + want); }
              const groups = panel.querySelector('.groups[aria-label]');
              if (groups) { const [g, s2] = groups.getAttribute('aria-label').match(/\d+/g).map(Number); checks++; if (groups.querySelectorAll('.grp').length !== g || groups.querySelectorAll('.grp i, .grp .gi').length !== g * s2) fail('group count'); }
            }
          } catch (err) { bad.push({ id, err: String(err && err.stack || err) }); }
        }
      });
      return { frames, checks, bad: bad.slice(0, 30), badCount: bad.length };
    };
    // Math Tricks & Treats pilot: open a Teach Pip or Many names question, or put an Another way card on the next right answer
    window.__tbExtra = (kind, id) => {
      window.__tbShow(id || 'AS05', 0);
      const it = kind === 'teach' ? E.makeTeach(id || 'AS05', rng) : E.makeNames(id || 'AS05', rng, {});
      session.item = it; session.tpicked = []; session.npicked = []; session.ways = null; session.twhy = null; render(); return it;
    };
    // off-screen workbook: open a sheet (child or grown-up route) with a fixed seed
    // cheat sheets: open one subject at a grade (null = the child's grade)
    window.__tbHack = { open: (id) => { csOpen('river', 2, false); hkOpen(id); return view.hk; }, script: hkScript, fresh: (id, seed) => hkFresh(id, E.makeRng(seed), []), lesson: (id, seed) => hkLesson(id, E.makeRng(seed)), sheet: HK_SHEET, skills: NH_SKILLS, hk: () => view.hk, show: (st, k, o) => { Object.assign(view.hk, { st, k: k || 0, fb: null, pick: null, entry: '', move: false }, o || {}); render(); return hkSay(); } };
    window.__tbCheat = (region, grade, adult) => { csOpen(region, grade, adult); return cheatSheetPlan(view.cs.region, view.cs.grade); };
    window.__tbWorkbook = (id, adult, level, seed) => { wbOpen(id, adult, level); if (seed) { view.wb.seed = seed; render(); } return E.worksheetPlan(view.wb.skill, view.wb.level, view.wb.seed); };
    window.__tbWaysItem = (id, keep) => { if (keep) { session.feedback = null; session.tries = 0; session.entry = ''; session.why = null; } else window.__tbShow(id || 'AS05', 0); for (let k = 0; k < 200; k++) { const it = E.generate(id || 'AS05', rng); if (it.format === 'number' && E.ways(it)) { session.item = it; break; } } session.ways = null; render(); return session.item; };
    window.__tbShow = (id, hint) => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      S.activeChild = S.children[0].id;
      session = { mode: 'practice', skill: id, count: 0, cap: 8, start: Date.now(), litBefore: 0, entry: '', feedback: null, tries: 0, soroban: [0, 0, 0], hint };
      do { session.item = E.generate(id, rng); } while (session.item.format === 'choice' && !session.item.textChoices && id !== 'AS17');
      view = { name: 'item' }; render();
    };
    window.__tbLesson = (id) => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      S.activeChild = S.children[0].id;
      startSession('learn', id);
      return session.frames ? session.frames.length : (render(), session.frames.length);
    };
    window.__tbFrame = (f) => { session.frame = f; render(); };
    window.__tbSetLang = (l) => { S.settings.lang = l; const r = applyLang(l); if (r === true) { render(); return true; } return r; }; // a promise while a language loads
    window.__tbView = (name) => { view = { name }; render(); return app.innerText; };
    window.__tbSave = () => save();
    window.__tbPath = (k) => { view = { name: 'x', pl: { k: k || 0 } }; openPath(); return view.pl ? view.pl.pz : null; };
    window.__tbPathState = () => view.pl;
    window.__tbShapeLab = () => view.sa;
    window.__tbSession = () => session;
    window.__tbChild = () => child();
    window.__tbForceDive = (on) => { FX.forceDive = !!on; };
    window.__tbPip = (size, mood, opts) => pipChar(size, mood, opts);
    window.__tbFlyby = () => flyby();
    window.__tbFinish = () => finishSession();
    window.__tbLocks = { E, esc, lit: LIT, places: () => Object.keys(DEST), state: destState, first: firstLantern, needs: gameNeeds, refresh: E.refreshUnlocks, go: (n) => { view = { name: n }; render(); } };
    window.__tbRig = { acts: () => Object.fromEntries(Object.entries(RIG_ACTS).map(([w, a]) => [w, Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { len: v.len, ts: v.ts, keys: v.keys, fx: v.fx || null }]))])), pose: rigPose, spec: RIG, now: () => (RIGS.run ? { who: RIGS.run.who, act: RIGS.run.act, t: RIGS.run.t, len: RIGS.run.A.len, on: RIGS.run.el.classList.contains('rig-on'), slow: RIGS.slow } : null), stat: () => ({ frames: RIGS.frames, ms: RIGS.ms, count: RIGS.count || 0, slow: RIGS.slow }), play: (sel, who, act) => playRig(document.querySelector(sel), who, act), seek: (t) => { RIGS.run.t = t; }, stop: rigStop, react: (k) => { react(k); render(); } };
    window.__tbLife = () => ({ anim: animLevel(), react: FX.react, settings: S.settings });
    window.__tbShowMistake = (id) => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      S.activeChild = S.children[0].id;
      session = { mode: 'practice', skill: id, count: 0, cap: 8, start: Date.now(), litBefore: 0, entry: '', feedback: null, tries: 0, soroban: [0, 0, 0], hint: 0 };
      session.item = E.makeMistake(id, rng); session.mstage = 'why'; view = { name: 'item' }; render();
    };
    // every sentence Pip can say, built with the app's own wording functions (used to choose what to record)
    // who: 'pip' (default) lists everything Pip says; 'zuri' lists what Zuri says (her skills, her hello, the shared lines)
    // raw: the text exactly as speak() receives it (other languages translate this, before the English agreement pass)
    // opts.dataPer (recorder for other languages only): more random questions for the data skills, whose sentences hold two
    // story things with no number between them in Chinese, so every pair is a sentence of its own (Dec 6, 2026)
    window.__tbSpeechCorpus = (per, who, raw, opts) => {
      const SK = who === 'zuri' ? E.SKILL_ORDER.filter(zuriSkill) : E.SKILL_ORDER, ZU = who === 'zuri';
      const fixed = new Set(), dyn = new Set(), G = raw ? (x) => String(x) : (x) => I.grammarEn(String(x));
      const F = (t) => { if (t) fixed.add(G(t)); }, D = (t) => { if (t) dyn.add(G(t)); };
      F("Hi, I'm Pip! I collect light beads. Ten beads make a lantern. Will you help me light the lanterns?");
      F(ADV.intro); F(ADV.back); F(ADV.rest); D('I found 12 lanterns you can already light. ' + ADV.found); D('I found 1 lanterns you can already light. ' + ADV.found);
      F('Who is playing? Choose your player to start your Tenbright adventure!');
      if (!ZU) { destSayAll().forEach(F); Object.values(PIP_IDEA).forEach((p) => { F(p.any.join(' ')); F(p.ten.join(' ')); F(p.tip); }); F(SOUND_LINE); }
      // the Number Hacks lessons: the hacks, the reasons, and every line of the sheet's problems and of fresh ones
      if (!ZU) {
        F(HK_TOGETHER); F(HK_WHY); F(HK_DONE); HK_NO.forEach(F); Object.values(HK_REASON).forEach((x) => { F(x); F('Here is why: ' + x); }); D('The basket has 10 apples. How many are left?');
        NH_SKILLS.forEach((x) => { F(x.hack); F(x.hack + ' Try again.'); if (x.say) F(x.say); if (x.remember) F(x.remember); if (x.s === 'AS17') D('38 + 42 = ?'); for (let k = 0; k < 30; k++) { const s = k ? hkFresh(x.s, rng, []) : hkScript(x.s, HK_SHEET[x.s]); D(s.ask); s.L.forEach((l) => D(l)); D('Here is how. ' + s.L.join(' ')); D('The missing number is ' + s.gap.v + '.'); } });
        for (let a = 6; a <= 9; a++) for (let b = 3; b <= 9; b++) D(hkApplesSay({ apples: [a, b] }));
      }
      // data and graphs: every pair of things, so each question sentence has Zuri's clip
      if (ZU) { const TH = ['shells', 'leaves', 'acorns', 'beads', 'marbles', 'stamps', 'stickers', 'cards']; TH.forEach((x) => { F('How many ' + x + ' are there?'); F('How many more ' + x + ' are there?'); F('How many fewer ' + x + ' are there?'); TH.forEach((y) => { if (x !== y) { F('Compare the ' + x + ' and the ' + y + '.'); F('Put the ' + x + ' and the ' + y + ' together.'); } }); });  ['leaves', 'shells'].forEach((x) => F('How many ' + x + ' were measured in all?')); ['leaves', 'shells'].forEach((x) => [1, 2, 3].forEach((q) => F('Take the ' + x + ' that are ' + q + '/4 inch long. Put them end to end. How long is that? Write it in quarters: ?/4 inch'))); F('Find the longest and the shortest. How much longer is the longest? Write it in quarters: ?/4 inch'); ['circle', 'rectangle'].forEach((x) => { F('Is this ' + x + ' cut into equal shares?'); F('The ' + x + ' is cut into equal shares. What is each share called?'); ['halves', 'thirds', 'fourths'].forEach((h) => F('How many ' + h + ' make the whole ' + x + '?')); }); F('What kind of angle is this?'); F('Are these lines parallel or perpendicular?'); F('How many liters of water are in the jug?'); ['longest', 'shortest'].forEach((w) => F('Which ribbon is the ' + w + '?')); F('How many degrees is this angle?'); ['a quarter turn', 'a half turn', 'a full turn'].forEach((t) => F('How many degrees are in ' + t + '?')); ['pencil', 'crayon', 'ribbon'].forEach((t) => F('How many paper clips long is the ' + t + '?')); F('What is the best name for this quadrilateral?'); F('Is the dashed line a line of symmetry?'); ['Is every square a rectangle?', 'Is every rectangle a square?', 'Is every square a rhombus?', 'Is a trapezoid a quadrilateral?', 'Is every quadrilateral a rectangle?'].forEach(F); ['square', 'rectangle', 'rhombus', 'trapezoid'].forEach((q) => { F('How many right angles does this ' + q + ' have?'); F('How many pairs of parallel sides does this ' + q + ' have?'); }); ['square', 'rectangle', 'triangle', 'hexagon', 'parallelogram', 'pentagon'].forEach((q) => F('How many lines of symmetry does this ' + q + ' have?')); ['square', 'rectangle', 'rhombus', 'parallelogram'].forEach((q) => F('How many of these names fit every ' + q + ': quadrilateral, parallelogram, rectangle, rhombus?')); ['Is every square a parallelogram?', 'Is every rectangle a parallelogram?', 'Is every rhombus a parallelogram?', 'Is every rhombus a square?', 'Is every parallelogram a rectangle?', 'Is every parallelogram a quadrilateral?', 'Is every rectangle a rhombus?'].forEach(F); ['inches', 'centimeters'].forEach((u) => F('How many ' + u + ' longer is the longest one than the shortest one?')); }
      if (ZU) { F(ZURI_HI); F(GAME_DONE.zrace); F(GAME_CLUE.zrace); F('Right!'); F('Right! You used the clue.'); F('Here is how.'); }
      F(MUSIC_SAY); F(PAUSE_SAY); F(PAUSE_LEAVE); F(PAUSE_MSG); PAUSE_IDEAS.forEach((x) => F(x[1]));
      // Math Tricks & Treats pilot (Pip's adding and taking-away skills): Another way, Teach Pip, Many names, Things I can do
      if (!ZU) {
        F(WAYS_EASY); F(TEACH_ASK); F(TEACH_WHY); Object.values(TEACH_CLUE).forEach((x) => F(x + ' Try again.')); CAN_DO.forEach((x) => F(x[1])); F(CAN_DO.map((x) => x[1]).join(' '));
        Object.values(E.WAYS).forEach((w) => { F(WAYS_HEAD + ' ' + w.name + '. ' + w.why); F('You taught Pip! ' + w.name + '. ' + TEACH_WHY); F('Yes! ' + w.why); F('Here is why: ' + w.why); [1, 2, 3].forEach((n) => { F(wayCount(true, { name: w.name, n }) + ' ' + WAYS_EASY); F(wayCount(false, { name: w.name, n }) + ' ' + WAYS_EASY); }); });
        for (let n = 2; n <= 200; n++) D(WAYS_BOTH(n));
        for (let n = 8; n <= 99; n++) { D('Which ones make ' + n + '? Tap every one.'); D(NAMES_CLUE(n) + ' Try again.'); }
        E.WAYS_PILOT.forEach((id) => { for (let r = 0; r < Math.max(2, per); r++) {
          const tp = E.makeTeach(id, rng); if (tp) { D(tp.problem); D('Here is Pip’s way. ' + tp.way.name + '. ' + tp.way.steps.join(', ') + '.'); }
          const nm = E.makeNames(id, rng, { mul: r % 2 === 1 }); if (nm) { D(nm.prompt); D('Yes! ' + nm.truths.map((e) => e + ' = ' + nm.n).join(', ') + '. Numbers can be split in many ways.'); D('These make ' + nm.n + '. ' + nm.truths.join(', ') + '.'); }
        } });
      }
      F('Watch me do capoeira!'); F('Let me play you a song!'); F(PIP_HELLO);
      F('Got it!'); F('This is how I sound at this pace.'); F("Thanks! Let's keep exploring."); F('That’s how it works! Now it’s your turn.');
      Object.values(PRAISE).forEach((x) => { F(x); F(x + ' You fixed it.'); });
      Object.values(E.MISCONCEPTIONS).forEach((m) => F(m.clue + ' Try again.'));
      SK.forEach((id) => {
        const c = C[id];
        F(c.hook); c.teach.forEach(F); F(c.nudge); F(c.strategy); if (c.history) F(c.history);
        F(c.hook + ' ' + c.teach.join(' '));
        if (c.build) { const b = c.build; b.teach.forEach(F); F(b.nudge); F(b.strategy); F('Nice thinking! ' + b.strategy + ' You fixed it.'); F('A clue! ' + b.nudge + ' Try again.'); F('Yes! ' + b.strategy); F('Here is why: ' + b.strategy); F(X_LABEL.idea + ' ' + b.teach.join(' ')); F('Let’s try it a new way. ' + X_LABEL.idea + ' ' + b.teach.join(' ')); }
        F('Nice thinking! ' + c.strategy); F('Nice thinking! ' + c.strategy + ' You fixed it.'); F('A clue! ' + c.nudge + ' Try again.');
        // opts.zuriPer: more questions for Zuri's skills, which she says in full in each language (recorder only)
        const loops = opts && opts.dataPer && /^DA/.test(id) ? Math.max(per, opts.dataPer) : opts && opts.zuriPer && ZU ? Math.max(per, opts.zuriPer) : per;
        for (let r = 0; r < loops; r++) {
          let it = E.generate(id, rng);
          if (it.format === 'build') it = E.generate(id, rng);
          D(it.prompt); plainSteps(it).forEach(D); if (it.steps) D(joinSteps(plainSteps(it)));
          D("Let's look at how it works together. " + answerSay(it));
          session = { soroban: [0, 0, 0] };
          const demo = Object.assign({}, it);
          if (demo.model.type === 'soroban') demo.model = { type: 'blocks', h: Math.floor(demo.target / 100), t: Math.floor(demo.target / 10) % 10, o: demo.target % 10 };
          lessonFrames(id, demo).forEach((f) => { D(f.text); D(f.text + (f.idea ? ' ' + f.idea.join(' ') : '')); });
          session = { item: it, guide: { i: -1, steps: guideSteps(it), result: null, tries: 0 } };
          D(guideSay());
          for (let i = 0; i <= session.guide.steps.length; i++) { session.guide.i = i; for (const res of [null, 'ok', 'show', 'try']) { session.guide.result = res; D(guideSay()); } }
        }
      });
      // Build Lab: intros, steps, "here is how", the end lines (Pip's and Zuri's projects in their own voices)
      // My Journey: Listen reads an entry's name and idea in Pip's voice
      // Pip's Path: every position Pip can be told, and the fixed lines
      if (!ZU) { for (let x = 0; x < E.PATH_SIZE; x++) for (let y = 0; y < E.PATH_SIZE; y++) { F('Help Pip reach the lantern at ' + x + ' across and ' + y + ' up.'); F('Pip stopped at ' + x + ' across and ' + y + ' up.'); F('The lantern is at ' + x + ' across and ' + y + ' up.'); }
        ['Go around the rocks.', 'Use at most 2 blocks and a repeat.', 'Tap the arrows to give Pip a path.', 'Use at most 4 blocks.', 'Use at most 5 blocks.', 'Use at most 2 blocks. Try the repeat.', 'Pip bumped into a rock. Find a way around it.', 'Pip came to the edge of the grid. Check each arrow.', 'Pip reached the lantern!', 'How many steps did Pip take in all?', 'How many steps does he take in all?', 'Count the squares on each arrow. Try again.', PATH_REAL].forEach(F);
        [2, 3].forEach((r) => F('Your path repeats ' + r + ' times.')); for (let k = 1; k <= 9; k++) F('Each time Pip takes ' + k + ' steps.'); }
      if (!ZU) { Object.values(E.PROJECTS).concat(Object.values(E.ADVENTURES)).forEach((X) => F(X.name + '. ' + X.idea)); }
      Object.keys(E.PROJECTS).forEach((id) => { if ((E.PROJECTS[id].guide === 'zuri') !== ZU) return; F(PROJ_DONE[id]); for (let k = 0; k < 60; k++) { const a = E.project(id, rng); D(a.intro + ' ' + a.steps[0].prompt); a.steps.forEach((st) => { D(st.prompt); D('Here is how. ' + st.how); }); } });
      if (ZU) { F('Right!'); F('Right! You used the clue.'); F(GAME_CLUE.adventure); }
      if (!ZU) F(J_HI); // the Tenbright Journey path
      // Shape Lab: every line Zuri can say there (prompts, clues, "here is how", the end lines), in her voice
      if (ZU) {
        F(SL_HI); F('Right!'); F('You found them all!'); F('Every shape is sorted!'); F('Every shape has its name!'); F('Right! The pattern repeats.'); F('Activity finished!'); F('Great exploring!');
        ['There is another one. Look at every shape.', 'Find the part that repeats. Say the pattern out loud.', 'Look at the faces. Are they flat or curved?', 'Look at the outline. Count the sides and corners.', 'That piece cannot fill the corners of this outline. Try another piece.', 'Use one kind of piece. Finish with the same piece, or tap Start over.'].forEach((t) => F('A clue! ' + t));
        E.SHAPE_ACT_ORDER.forEach((a) => { F('You finished ' + E.SHAPE_ACTS[a].name + '!' + ' ' + USE_HEAD + ' ' + SL_REAL[a]); F(E.SHAPE_ACTS[a].goal); });
        E.SL_CLUES.forEach((c) => { F(c.say); F(E.SHAPE_ACTS.detective.goal + ' ' + c.say); F('Here is how. ' + c.found); });
        Object.values(E.SL_SORTS).forEach((x) => { F(x.say); F(E.SHAPE_ACTS.sort.goal + ' ' + x.say); });
        F('Tap a shape, then tap its name.'); F(E.SHAPE_ACTS.match.goal + ' Tap a shape, then tap its name.'); F(E.SHAPE_ACTS.missing.goal + ' Which shape is missing from the pattern?'); F('Which shape is missing from the pattern?');
        Object.keys(SHP.SHAPES_2D).forEach((id) => { const w = E.slWhy(id); F('A clue! ' + w); F('A clue! ' + w + ' Look at it again.'); const n = SHP.SHAPES_2D[id].name; F('Here is how. ' + w + ' It is ' + (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n + '.'); });
        Object.values(E.SL_SORTS).forEach((S) => S.pool().forEach((id) => { const rd = { solid: !!S.solid }, it = { id, bin: S.bin(id) }; F('A clue! ' + slSortWhy(rd, it)); F('Here is how. ' + slSortWhy(rd, it) + ' It goes in: ' + S.bins[it.bin] + '.'); }));
        for (let k = 0; k < 120; k++) { const m = E.slMissing(rng, 1 + (k % 2)); F('Here is how. ' + m.how); const q = E.slReal(rng); F(q.prompt); F(E.SHAPE_ACTS.real.goal + ' ' + q.prompt); F('Right! ' + q.how); F('Here is how. ' + q.how); }
        Object.keys(E.SL_BUILD).forEach((w) => { const pr = 'Fill the ' + w + '. Use one kind of piece.'; F(pr); F(E.SHAPE_ACTS.builder.goal + ' ' + pr); E.SL_BUILD[w].forEach((c) => F('You filled the ' + w + ' with ' + SHP.COMPOSE[c].n + ' ' + slPl(c) + '!')); });
        Object.values(E.SL_DRAW).forEach((d) => { F(d.say); F(E.SHAPE_ACTS.draw.goal + ' ' + d.say); });
        ['A shape needs 3 corners or more. Tap more dots.', 'Two sides cross or touch. Go around the outside of your shape.', 'One corner is on a straight line. A corner has to turn.', 'All 4 corners must be square corners, like the corners of a page.', 'Make one square corner, like the corner of a page.', 'Your shape has a square corner. Slant the sides more.', 'All 4 sides of a square are the same length. Count the spaces.', 'Parallel sides go the same way and never meet. Make 2 sides like that.'].forEach((t) => F('A clue! ' + t));
        F('Here is how. This is one shape that works.');
        for (let k = 3; k <= 25; k++) { if (k < 7) F('Yes! Your shape has ' + k + ' sides and ' + k + ' corners.'); [3, 4, 5, 6].forEach((g) => { if (g !== k) F('A clue! Your shape has ' + k + ' sides. This one needs ' + g + '.'); }); }
        E.SL_SOLIDS.forEach((id) => { const f = E.slSolidFacts(id); F(f.name + '. ' + f.say); if (id === 'cube') F(E.SHAPE_ACTS.explorer.goal + ' ' + f.say); });
        for (let k = 1; k <= E.SL_SOLIDS.length; k++) F('You explored ' + k + ' solid shapes.' + ' ' + USE_HEAD + ' ' + SL_REAL.explorer);
      }
      // Maker Island: the welcome, every challenge's goal, clue, question and real-life line, in its guide's voice
      { const IZ = (id) => (E.ISLAND_QUESTS[id].guide === 'zuri') === ZU; if (!ZU) F(ISLAND_HI); F('Your build matches the plan!'); F('A clue! Look at your build and count again. Try again.'); F('Right!'); F('Right! You used the clue.');
        E.QUEST_ORDER.forEach((id) => { if (!IZ(id)) return; F(USE_HEAD + ' ' + E.ISLAND_QUESTS[id].real); for (let k = 0; k < 40; k++) { const q = E.islandQuest(id, rng); D(questSay(q)); const g = E.islandNew(); const c = E.islandCheck(q, g); if (c.clue) D(c.clue); } });
        E.QUEST_ORDER.forEach((id) => { if (!IZ(id)) return; for (let k = 0; k < 40; k++) { const q = E.islandQuest(id, rng); const fake = { n: q.p.n || 12, a: 3, b: 4, pairs: 3, len: q.p.len }; if (id === 'floor') { const w = E.rectWays(q.p.n); w.forEach(([a, b]) => { const f = E.islandFollow(q, { n: q.p.n, a, b }); D('Your build matches the plan! ' + f.prompt); D(f.prompt); D('Here is how. ' + f.how); }); continue; } if (id === 'mirror') { [4, 6, 8, 10, 12].forEach((n) => { const f = E.islandFollow(q, { n, pairs: n / 2 }); D('Your build matches the plan! ' + f.prompt); D('Here is how. ' + f.how); }); continue; } const f = E.islandFollow(q, fake); D('Your build matches the plan! ' + f.prompt); D(f.prompt); D('Here is how. ' + f.how); } }); }
      // Loan Lab: Pip's explanation, every summary and the questions for every setting
      if (!ZU) { F(LL_SAY); F(LL_NOTE); F(LAB_DONE.loanlab); F('A smaller payment takes more years and costs more interest.'); E.LOAN_AMOUNTS.forEach((P) => E.LOAN_TENTHS.forEach((t) => E.LOAN_PAYS.forEach((_, k) => { [0, 1].forEach((x) => { const sim = E.loanSim(P, t, k, x); D(LL_SAY + ' ' + llSummary(sim)); D(llSummary(sim)); }); const q = E.loanQuiz(P, t, k); D(q.intro + ' ' + q.steps[0].prompt); q.steps.forEach((x) => { D(x.prompt); D('Here is how. ' + x.how); }); }))); }
      // Growth Lab: Pip's explanations, every summary the chart can give, and the questions for every setting
      if (!ZU) { Object.values(GL_SAY).forEach(F); F(GL_NOTE); F('Nice thinking! You worked out how money grows.'); E.GROWTH_MODES.forEach((m) => E.GROWTH_STARTS.forEach((st) => E.GROWTH_TENTHS.forEach((t) => { [1, 2, 3, 4, 5].forEach((y) => { const sim = E.growthSim(m, st, t, y); D(GL_SAY[m] + ' ' + glSummary(sim)); D(glSummary(sim)); }); const q = E.growthQuiz(m, st, t); D(q.intro + ' ' + q.steps[0].prompt); q.steps.forEach((x) => { D(x.prompt); D('Here is how. ' + x.how); }); }))); }
      // Real-World Math: "Where will I use this?" and its question set in real life
      SK.forEach((id) => { F(USE_HEAD + ' ' + E.USE_REAL[id]); for (let k = 0; k < Math.max(4, per >> 1); k++) { const u = E.useIt(id, rng); if (u) D(u.prompt); } });
      // new learning features
      Object.values(E.PIP_DID).forEach((t) => { F('Yes! ' + t + ' What should the answer be?'); F('Not quite. ' + t + ' What should the answer be?'); });
      SK.forEach((id) => { F('Yes! ' + C[id].strategy); F('Here is why: ' + C[id].strategy); });
      Object.values(LINE_SAY).forEach(F); F('You found 5 spots on the line.');
      // Phase 4: new kinds of questions and explanation variants
      F('One step is missing. What number goes in the box?');
      // Phase 6: trial strategies (children see these only when a parent turns them on)
      if (!ZU) ST.LIST.forEach((sg) => { if (sg.status !== 'trial') return; F(sg.child.join(' ')); sg.child.forEach(F); for (let k = 0; k < 80; k++) { const q = ST.question(sg.id, E, rng); D(q.prompt); q.steps.forEach(D); } });
      F(GAME_DONE.trial); F(GAME_CLUE.trial);
      // Phase 5: games
      Object.values(GAME_DONE).forEach(F); Object.values(GAME_CLUE).forEach(F); F('Right!'); F('Right! You used the clue.');
      if (!ZU) Object.keys(E.GAMES).forEach((g) => E.GAMES[g].levels.forEach((_, i) => { for (let k = 0; k < 60; k++) { const rd = E.gameRound(g, i + 1, rng); D(rd.prompt); D('Here is how. ' + rd.how); } }));
      // Money & Wealth Adventures: what Pip says at the start of each story, each step, "here is how", and the explainers
      if (!ZU) Object.keys(E.ADVENTURES).forEach((id) => { for (let k = 0; k < 60; k++) { const a = E.adventure(id, rng); D(a.intro + ' ' + a.steps[0].prompt); a.steps.forEach((st) => { D(st.prompt); D('Here is how. ' + st.how); }); } if (E.ADVENTURES[id].explainer) for (let k = 0; k < 40; k++) E.adventureExplainer(id, rng).forEach((f) => D(f.say)); });
      Object.values(X_LABEL).forEach((l) => { F(l); F('Let’s try it a new way. ' + l); });
      SK.forEach((id) => {
        F(X_LABEL.idea + ' ' + C[id].teach.join(' ')); F('Let’s try it a new way. ' + X_LABEL.idea + ' ' + C[id].teach.join(' '));
        for (let i = 0; i < Math.max(4, per >> 1); i++) {
          const t = E.makeTransfer(id, rng); if (t) D(t.prompt);
          const f = E.makeStepFill(id, rng); if (f) D(f.prompt);
          const it = E.generate(id, rng), last = (it.steps || [])[(it.steps || []).length - 1];
          const ps = plainSteps(it); if (ps.length) { D(X_LABEL.picture + ' ' + ps[0]); D('Let’s try it a new way. ' + X_LABEL.picture + ' ' + ps[0]); D(X_LABEL.steps + ' ' + joinSteps(ps)); D('Let’s try it a new way. ' + X_LABEL.steps + ' ' + joinSteps(ps)); }
        }
      });
      for (const g of [1, 2, 3, 4, 5]) for (let i = 0; i < 300; i++) { const li = E.lineItem(g, rng); D('The line goes from ' + li.lo + ' to ' + li.hiLabel + '. Where does ' + li.label + ' go?'); D('Where does ' + li.label + ' go?'); }
      SK.forEach((id) => { for (let i = 0; i < 40; i++) { const m = E.makeMistake(id, rng); if (!m) break; D(m.prompt); D('You fixed Pip’s mistake! ' + answerSay(m)); } });
      session = null;
      return { fixed: [...fixed], dynamic: [...dyn] };
    };
    // a question of a given kind for a skill: 'transfer', 'stepfill' or 'mistake'
    window.__tbShowKind = (id, kind) => {
      if (!S.children.length) { const L = makeSample(); S.children.push(L); S.activeChild = L.id; }
      S.activeChild = S.children[0].id;
      session = { mode: 'practice', skill: id, count: 0, cap: 8, start: Date.now(), litBefore: 0, entry: '', feedback: null, tries: 0, soroban: [0, 0, 0], hint: 0, xkind: null, xi: 0 };
      session.item = kind === 'transfer' ? E.makeTransfer(id, rng) : kind === 'stepfill' ? E.makeStepFill(id, rng) : E.generate(id, rng);
      for (let k = 0; k < 20 && kind === 'plain' && session.item.format !== 'number'; k++) session.item = E.generate(id, rng);
      if (!session.item) return false;
      view = { name: 'item' }; render(); return true;
    };
    // open a game at a level for a test (unlocking the skill that opens it)
    window.__tbIsland = () => { openIsland(); return view.name === 'island'; };
    window.__tbIslandSet = (id, params) => { const ch = child(), I = islandData(ch), q = E.islandQuest(id, rng); Object.assign(q.p, params || {}); q.goal = E.questGoal(id, q.p); I.quest = q; islandSave(ch, I); Object.assign(view.isl, { list: false, phase: 'build', fb: null, entry: '', tries: 0, follow: null }); render(); return q; };
    window.__tbIslandState = () => ({ data: islandData(child()), v: view.isl ? { mat: view.isl.mat, tool: view.isl.tool, phase: view.isl.phase, follow: view.isl.follow, fb: view.isl.fb } : null, consent: noticeAtLeast(1.4) });
    window.__tbLoanLab = (ll) => { if (ll) view.ll = ll; openLoanLab(); return view.name === 'loanlab'; };
    window.__tbGrowthLab = (gl) => { if (gl) view.gl = gl; openGrowthLab(); return view.name === 'growlab'; };
    window.__tbProject = (id) => { startProject(id); return session && session.project === id ? session.rounds.length : 0; };
    window.__tbAdventure = (id) => { startAdventureNow(id); return session && session.game === 'adventure' ? session.rounds.length : 0; };
    window.__tbExplainer = (id) => { startExplainer(id, false); return session && session.mode === 'explain' ? session.frames.length : 0; };
    window.__tbGame = (g, level) => {
      const ch = child(); const ids = E.GAMES[g].levels.slice(0, level).map((x) => x[0]);
      ids.forEach((id) => { ch.skills[id].status = 'mastered'; ch.skills[id].learned = true; });
      startGame(g); return session;
    };
    window.__tbSpeechMisses = () => AUDIO.misses.slice();
    window.__tbSpeakPlan = (t, who) => (voiceMap(who) ? TBSpeech.plan(I.grammarEn(t), hasClipFor(who)) : null);
    window.__tbGuide = () => guideId();
    window.__tbAudioMap = (who) => voiceMap(who);
    window.__tbSay = (t, cb) => speak(t, cb);
    window.__tbAudioState = () => ({ clipsPlayed: AUDIO.played || 0, deviceVoice: AUDIO.deviceUsed || 0, misses: AUDIO.misses.length, voice: AUDIO.lastWho || '', active: AUDIO.sources.length, plan: AUDIO.lastPlan || null });
    window.__tbSetPace = (v) => { S.settings.pace = v; };
    window.__tbNarrLog = () => (AUDIO.log || []).slice();
    window.__tbVoiceLangs = () => ({ index: AUDIO.langs, loaded: Object.keys(AUDIO.lmaps) });
    window.__tbClipsLive = () => !!(AUDIO.play && AUDIO.ctx && AUDIO.play.end > AUDIO.ctx.currentTime);
    window.__tbSound = () => ({ seen: Object.keys(SOUND.seen), note: SOUND.note, primed: SOUND.primed, speechReady: SOUND.speechReady, ducked: MUSIC.ducked, blocked: AUDIO.devBlocked || 0, voice: pipVoice ? pipVoice.name + ' ' + pipVoice.lang : null });
    // every child at the storage caps (60 answers on every skill, 200 sessions): the worst case a device can hold
    window.__tbFillAll = () => { const t = Date.now(); S.children.forEach((c) => { E.SKILL_ORDER.forEach((id) => { const st = c.skills[id]; st.attempts = []; for (let i = 0; i < 60; i++) st.attempts.push({ correct: i % 3 > 0, format: 'number', hint: i % 3, mis: i % 5 ? null : 'AS1', at: t - i * 3600000, kind: 'plain' }); }); c.sessions = []; for (let i = 0; i < 200; i++) c.sessions.push({ start: t - i * 86400000, end: t - i * 86400000 + 900000, mode: 'practice', items: 8, correct: 6 }); }); save(); let stored = 0; try { stored = (localStorage.getItem(KEY) || '').length; } catch (e) {} return { failed: !!DATA.saveFailed, chars: stored, inMemory: JSON.stringify(S).length, children: S.children.length }; };
    window.__tbAddKids = (n) => { for (let i = 0; i < n; i++) S.children.push(E.newLearner('Kid' + (S.children.length + 1), 2018, null, '2')); save(); return childCount(); };
    window.__tbAudioMem = () => ({ decoded: AUDIO.decodedBytes, decodedMax: AUDIO.decodedMax || 0, packs: AUDIO.packs.size, clips: AUDIO.clipBufs.size, budget: AUDIO_BUDGET });
    window.__tbMusic = () => { const c = MUSIC.cur; return { status: MUSIC.status, id: c ? c.id : null, env: c ? MUSIC_TRACKS[c.id].env : null, live: MUSIC.live || 0, plays: MUSIC.plays || 0,
      loop: c ? [c.src.loop, c.src.loopStart, c.src.loopEnd] : null, off: c ? c.off : null, pos: Object.assign({}, MUSIC.pos), failed: Object.keys(MUSIC.failed),
      bus: MUSIC.bus ? MUSIC.bus.gain.value : null, duck: MUSIC.duck ? MUSIC.duck.gain.value : null, fade: c ? c.g.gain.value : null, ctx: AUDIO.ctx ? AUDIO.ctx.state : null, tracks: MUSIC_TRACKS }; };
    window.__tbSfx = (n) => { sfx(n); return SND.played || 0; };
    window.__tbTune = (n) => playTune(n);
    window.__tbPause = () => ({ on: PAUSE.on, confirm: PAUSE.confirm, held: PAUSE.held.length, clip: PAUSE.clip ? { n: PAUSE.clip.rest.length, end: PAUSE.clip.end, first: PAUSE.clip.rest.length ? PAUSE.clip.rest[0].off : null } : null, dev: !!PAUSE.dev,
      playing: AUDIO.play && AUDIO.ctx ? { left: AUDIO.play.end - AUDIO.ctx.currentTime, n: AUDIO.play.sched.length, lesson: AUDIO.play.token === speakToken } : null, start: session ? session.start : null, inert: app.inert });
    window.__tbPauseLines = () => ({ say: PAUSE_SAY, msg: PAUSE_MSG, leave: PAUSE_LEAVE, ideas: PAUSE_IDEAS.map((x) => x[1]) });
    window.__tbPractice = (id) => startSession('practice', id);
    window.__tbUseIt = (id) => { startSession('learn', id); child().skills[id].learned = true; session.count = session.cap - 1; nextItem(); return session.item; };
    window.__tbZuriHi = () => ZURI_HI;
    window.__tbViolin = () => ({ src: FX.tuneName ? 'sounds/' + FX.tuneName + '.mp3' : null, plays: FX.tunePlays || 0, webAudio: !!FX.tuneSrc, playing: !!FX.zviolin });
    window.__tbVoice = { parse: (alts, item) => parseVoice(alts, item), num: parseSpokenNumber, status: () => VOICE.status, refresh: refreshVoiceStatus, on: voiceOn };
  }
  /*SELFTEST-END*/
  if (BOOT_LANG === true) render(); // else the language loader renders once the saved language is in
