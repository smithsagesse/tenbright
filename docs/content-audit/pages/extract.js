// Page-by-page extraction (Dec 22, 2026). Runs inside a PRIVATE COPY of the test build: it opens every page, taps through
// its states and writes down every word shown, read by a screen reader or spoken. It changes nothing in the app.
// Loaded inside the app's own closure by extract.py, so it can use view, session, render, E, C, I, S.
(() => {
  const PAGES = {}; let P = null; Object.assign(rng, E.makeRng(20261222)); // the same questions on every run
  const JS_ERR = []; window.addEventListener('error', (e) => { if (P && e.error) P.errs.push('click: ' + String(e.error.stack).slice(0, 260)); });
  const key = (t) => { try { return I.patternOf(t).key; } catch (e) { return t; } };
  const clean = (s) => String(s || '').replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
  const page = (id, title, section, o) => { P = PAGES[id] || (PAGES[id] = Object.assign({ id, title, section, items: {}, nodes: {}, states: 0, errs: [] }, o || {})); return P; };
  const add = (type, text, who, src, answer) => { if (window.__gap) return;
    text = clean(text); if (!P || !text || !/[\p{L}\p{N}]/u.test(text)) return;
    if (/^[\d.,/]+$/.test(text) && type !== 'Answer choice') return; // keypad digits and bare numbers in pictures
    const k = type + '|' + key(text); const it = P.items[k];
    if (it) { it.n++; if (answer && !it.answer) it.answer = clean(answer); return; }
    P.items[k] = { type, text, tpl: key(text), who: who || '', src: src || 'screen', n: 1, answer: answer ? clean(answer) : '' };
  };
  // fractions are drawn as two stacked numbers: write them as 3/4 again
  const textOf = (el) => { const c = el.cloneNode(true); c.querySelectorAll('.frac').forEach((f) => { const s = f.querySelectorAll('span'); if (s.length === 2) f.replaceWith(s[0].textContent + '/' + s[1].textContent); }); c.querySelectorAll('.twin').forEach((x) => x.remove()); c.querySelectorAll('span,b,br,div,p,li').forEach((x) => { x.after(' '); }); return clean(c.textContent).replace(/ ([.,!;:)])/g, '$1').replace(/([\p{L}’']) \?/gu, '$1?').replace(/\( /g, '('); };
  const typeOf = (el) => {
    const c = (q) => el.closest(q), t = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(t)) return 'Heading';
    if (c('.choices,.plank-row,.sl-names,.sl-bins')) return 'Answer choice';
    if (c('button,a,[role="button"]')) return 'Button';
    if (c('.useit')) return 'Real-life note';
    if (c('.prompt,.race-q,.why-q')) return 'Question';
    if (c('.feedback,.why-a,.mnote')) return 'Feedback or hint';
    if (c('.bubble,.speech')) return 'Character speech (on screen)';
    if (c('.learn-steps,.steps,.paper-sheet,.xway')) return 'Explanation or worked step';
    if (c('svg,.model,.step-visual')) return 'Words in a picture';
    if (c('label,legend,option')) return 'Form label or option';
    if (c('.error')) return 'Error message';
    if (c('table')) return 'Table text';
    return 'Text';
  };
  const speaker = () => { try { return guideId() === 'zuri' ? 'Zuri' : 'Pip'; } catch (e) { return 'Pip'; } };
  const LEAF = new Set(['BUTTON', 'A', 'LABEL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'TD', 'TH', 'SUMMARY', 'LEGEND', 'OPTION', 'FIGCAPTION', 'text', 'TEXTAREA', 'DT', 'DD', 'CAPTION']);
  // the app translates text node by text node: keep each one, to match the pages against the app's phrase list
  const nodesOf = (el) => { const w = document.createTreeWalker(el, 4); let n; while ((n = w.nextNode())) { const t = clean(n.textContent); if (/\p{L}{2}/u.test(t) && !(n.parentElement && n.parentElement.closest('.twin'))) P.nodes[key(t)] = t; } el.querySelectorAll('[aria-label],[alt],[title],[placeholder],[data-text]').forEach((x) => ['aria-label', 'alt', 'title', 'placeholder', 'data-text'].forEach((a) => { const t = clean(x.getAttribute(a)); if (/\p{L}{2}/u.test(t)) P.nodes[key(t)] = t; })); };
  const BLOCK = 'div,p,ol,ul,li,table,section,h1,h2,h3,h4,form,fieldset,details,svg';
  function walk(el) { if (window.__gap) return; if (el.nodeType === 1 && P) nodesOf(el); walk1(el); }
  function walk1(el) {
    if (el.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(el.tagName) || el.classList.contains('twin')) return;
    const al = el.getAttribute('aria-label'), who = speaker();
    if (al) add('Screen-reader label', al, '', 'screen');
    ['alt', 'title', 'placeholder'].forEach((a) => { const v = el.getAttribute(a); if (v && el.tagName !== 'TITLE') add('Screen-reader label', v); });
    if (el.dataset && el.dataset.act === 'say' && el.dataset.text) add('Spoken line', el.dataset.text, who, 'Listen button');
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && /\p{L}|\d/u.test(n.textContent)), li = el.tagName === 'LI' && !el.querySelector('p,ul,ol,div,button');
    // words mixed with blocks (a clue followed by worked steps): each run of words is its own line, then each block
    if (own && !LEAF.has(el.tagName) && !li && [...el.children].some((c) => c.matches(BLOCK) && c.textContent.trim())) {
      const ty = typeOf(el); let run = document.createElement('span'); const flush = () => { if (run.textContent.trim()) add(ty, textOf(run), /Character/.test(ty) ? who : ''); run = document.createElement('span'); };
      [...el.childNodes].forEach((n) => { if (n.nodeType === 1 && n.matches(BLOCK)) { flush(); walk1(n); } else run.appendChild(n.cloneNode(true)); }); flush(); return;
    }
    if (LEAF.has(el.tagName) || own || li) {
      if (el.tagName === 'TEXTAREA') { add('Text', '[the full stored record, as data]'); return; }
      const ty = typeOf(el); add(ty, textOf(el), /Character/.test(ty) ? who : '');
      [...el.querySelectorAll('[aria-label],[alt]')].forEach((x) => { if (!x.classList.contains('frac')) add('Screen-reader label', x.getAttribute('aria-label') || x.getAttribute('alt')); });
      if (!own && el.tagName === 'LABEL') [...el.children].forEach((c) => { if (c.tagName === 'SELECT') walk1(c); });
      if (own) [...el.querySelectorAll('option')].forEach((x) => add('Form label or option', textOf(x)));
      return;
    }
    [...el.children].forEach(walk1);
  }
  const cap = () => { P.states++; [...app.children].forEach(walk); ['pause-layer', 'sound-note'].forEach((id) => { const e = document.getElementById(id); if (e && !e.hidden && e.textContent) walk(e); }); };
  window.__xSpoke = (t) => { if (P) add('Spoken line', t, speaker(), 'spoken automatically'); };
  const go = (q) => { const b = typeof q === 'string' ? app.querySelector(`[data-act="${q}"]:not([disabled])`) : q; if (!b) return false; b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return true; };
  const attempt = (f) => { try { return f(); } catch (e) { if (P) P.errs.push(String(e).slice(0, 160)); return null; } };
  const wrongOf = (a) => { const s = String(a); if (/^\d+$/.test(s)) return String(+s + 1); if (/^[\d.]+$/.test(s)) return String((+s + 1).toFixed((s.split('.')[1] || '').length)); return '1'; };
  const G = (id) => E.gradeOf(id);
  const REG = {}; REGIONS.forEach((r) => { REG[r.id] = r.name; }); const DN = (d) => DEST[d].name || REG[d] || d;
  const fresh = () => { S.children = [makeSample()]; const c = S.children[0]; c.sample = false; c.grade = '3'; c.focus = 'all'; c.placementDone = true; S.activeChild = c.id; S.parent = { name: '', salt: 's', pinHash: hashPin('1234', 's'), consentAt: Date.now(), notice: NOTICE_VERSION }; S.settings = Object.assign({ sessionMin: 15 }, { sfx: false, music: false, adventures: true, investing: true, loans: true, invites: true, trials: true }); return c; };
  const lightAll = (c) => { E.SKILL_ORDER.forEach((id) => { const st = c.skills[id]; st.status = 'mastered'; st.learned = true; st.masteredAt = Date.now() - 40 * E.DAY; }); };
  const answered = (n, skill) => { // answer n questions of the current question screen in every way
    const it = session.item; if (!it) return;
    if (it.format === 'build') { session.soroban = [0, 0, 1]; go('check'); cap(); return; }
    if (it.format === 'mistake') { const w = it.options.find((o) => (n % 2 ? o.k === it.mis : o.k !== it.mis)) || it.options[0]; go([...app.querySelectorAll('[data-act="mwhy"]')].find((b) => b.dataset.k === w.k)); cap(); }
    if (n % 2) { session.entry = it.format === 'choice' ? String((it.choices.find((c) => !E.check(it, String(c)).correct)) || '') : wrongOf(it.answer); if (!session.entry) return; doCheck(); cap();
      if (n % 4 === 3 && session.item === it) { session.entry = it.format === 'choice' ? String(it.choices.find((c) => !E.check(it, String(c)).correct)) : wrongOf(it.answer) + (/^\d+$/.test(it.answer) ? '1' : ''); session.feedback = null; doCheck(); cap(); for (let k = 0; k < 6 && go('xNext'); k++) cap(); }
      else { session.entry = String(it.answer); session.feedback = null; doCheck(); cap(); } }
    else { session.entry = String(it.answer); doCheck(); cap(); if (session.why) { go('why'); cap(); } if (session.ways) { go(app.querySelectorAll('[data-act="wFewer"]')[n % 4 ? 1 : 0]); cap(); go('wEasy'); cap(); } }
  };
  const qInfo = (it, src) => { if (!it) return; add('Question', (it.setting && !it.prompt.startsWith(it.setting) ? it.setting + ' ' : '') + it.prompt, '', src, it.answer); if (it.textChoices) (it.choices || []).forEach((x) => add('Answer choice', String(x), '', src)); };

  // ---------- skills ----------
  function skillPages(ids) {
    const c = fresh();
    for (const id of ids) {
      const K = E.SKILLS[id], base = { subject: REG[K.region] || K.region, grade: 'Grade ' + G(id), skill: id, guide: zuriSkill(id) ? 'Zuri' : 'Pip' }, sec = 'B. Lessons and questions';
      page('L-' + id, 'Lesson: ' + K.name, sec, Object.assign({ purpose: 'Teach the idea step by step with pictures, then invite the child to try. Skill: ' + K.name + '.', kind: 'Lesson' }, base));
      for (let r = 0; r < 4; r++) attempt(() => { const n = window.__tbLesson(id); for (let f = 0; f < session.frames.length; f++) { if (f) go('frameNext'); cap(); } if (r === 0) { session.autoplay = true; render(); cap(); session.autoplay = false; } });
      page('Q-' + id, 'Questions: ' + K.name, sec, Object.assign({ purpose: 'Practise the skill on questions made by the math engine, with hints, clues and an explanation after a second miss.', kind: 'Question', dynamic: true }, base));
      for (let r = 0; r < 10; r++) attempt(() => { window.__tbShow(id, 0); cap(); if (r < 4) for (let h = 0; h < 4; h++) { go('hint'); cap(); } for (let k = 0; r < 4 && k < 6 && go('xNext'); k++) cap(); answered(r, id); });
      for (const kind of E.EXPLAIN_KINDS) attempt(() => { window.__tbShow(id, 4); session.xkind = kind; session.xnew = true; render(); cap(); });
      attempt(() => { window.__tbShow(id, 0); for (let r = 0; r < 3; r++) { if (go('startGuide')) { cap(); for (let k = 0; k < 14; k++) { if (guideWaiting()) { const g = session.guide, st = g.steps[g.i]; if (r === 1) { session.entry = '99999'; guideCheck('99999'); cap(); if (guideWaiting()) { session.entry = '99998'; guideCheck('99998'); cap(); } } if (guideWaiting()) { const a = String(st.answer !== undefined ? st.answer : st.result !== undefined ? st.result : ''); guideCheck(a); cap(); } } if (!go('guideNext')) break; cap(); } } window.__tbShow(id, 0); } });
      for (let i = 0; i < 220; i++) attempt(() => { const it = E.generate(id, rng); qInfo(it, 'question maker'); plainSteps(it).forEach((s) => add('Explanation or worked step', s, '', 'question maker')); if (i < 60) (it.steps || []).forEach((s) => add('Short working (on the paper view)', s, '', 'question maker')); });
      if (window.__tbHack.skills.some((x) => x.s === id)) { const H = window.__tbHack, X = H.skills.find((x) => x.s === id);
        page('K-' + id, 'Hack lesson: ' + K.name, sec, Object.assign({ purpose: 'Learn one Number Hack in seven steps: meet it, find the hack, watch it, try it together, take a turn, explain it, use it in real life.', kind: 'Lesson', dynamic: true }, base));
        for (let r = 0; r < 4; r++) attempt(() => { H.open(id); const h = H.hk(); for (let st = 0; st < 8; st++) for (let k = 0; k <= (st === 2 ? h.A.L.length : 0); k++) { const s = H.show(st, k); if (s) add('Spoken line', s, 'Pip', 'spoken automatically'); cap(); }
          for (const st of [3, 4, 5, 6]) { H.show(st, 0, { moved: 9 }); const right = String(st === 3 ? h.B.gap.v : st === 4 ? h.turn.ans : st === 5 ? h.why.ans : h.M.ans), opts = [...app.querySelectorAll('[data-act=hkPick]')].map((b) => b.dataset.v), wrong = opts.find((x) => x !== right) || String((+right || 1) + 1); (r % 2 ? [right] : [wrong, wrong]).forEach((v) => { hkCheck(v); cap(); }); } }); }
      if (E.canOffer(id).transfer || attempt(() => E.makeTransfer(id, rng))) { page('S-' + id, 'Story question: ' + K.name, sec, Object.assign({ purpose: 'Use the same math in a new story.', kind: 'Question', dynamic: true }, base));
        for (let r = 0; r < 6; r++) attempt(() => { window.__tbShowKind(id, 'transfer'); if (!session.item) return; render(); cap(); answered(r, id); }); for (let i = 0; i < 80; i++) attempt(() => qInfo(E.makeTransfer(id, rng), 'question maker')); }
      if (attempt(() => E.makeStepFill(id, rng))) { page('M-' + id, 'Missing step: ' + K.name, sec, Object.assign({ purpose: 'Find the number missing from one worked step.', kind: 'Question', dynamic: true }, base));
        for (let r = 0; r < 5; r++) attempt(() => { window.__tbShowKind(id, 'stepfill'); if (!session.item) return; render(); cap(); answered(r, id); }); }
      if (attempt(() => Array.from({ length: 10 }).some(() => E.makeMistake(id, rng)))) { page('F-' + id, "Fix Pip's mistake: " + K.name, sec, Object.assign({ purpose: 'Find what went wrong in worked steps, then give the right answer.', kind: 'Question', dynamic: true }, base));
        for (let r = 0; r < 8; r++) attempt(() => { try { window.__tbShowMistake(id); } catch (e) { return; } /* no mistake to show this time: the app asks an ordinary question */ if (!session.item) return; cap(); answered(r, id); }); }
      page('U-' + id, 'Where will I use this? ' + K.name, sec, Object.assign({ purpose: 'The last lesson question: the skill set in real life.', kind: 'Question', dynamic: true }, base));
      for (let r = 0; r < 4; r++) attempt(() => { window.__tbUseIt(id); cap(); answered(r, id); }); for (let i = 0; i < 40; i++) attempt(() => qInfo(E.useIt(id, rng), 'question maker'));
      if (E.WAYS_PILOT.includes(id)) {
        page('T-' + id, 'Teach Pip: ' + K.name, 'B. Lessons and questions', Object.assign({ purpose: "Put the steps of Pip's way in order and say why it works.", kind: 'Activity', dynamic: true }, base));
        for (let r = 0; r < 12; r++) attempt(() => { const it = window.__tbExtra('teach', id); if (!it) return; cap(); const ix = (x) => it.cards.indexOf(x), right = it.orders[0].map(ix), tryIt = (p) => { session.tpicked = p.slice(); session.feedback = null; render(); go('check'); cap(); };
            if (r % 4 === 0) tryIt([ix(it.bad)]); if (r % 4 === 1) tryIt(right.slice().reverse()); if (r % 4 === 2) tryIt(right.slice(0, 1)); if (r % 4 === 3) { tryIt([ix(it.bad)]); tryIt([ix(it.bad)]); return; } tryIt(right); const n = session.twhy ? it.whyAnswer : 0; go([...app.querySelectorAll('[data-act="tWhy"]')][r % 2 ? n : (n + 1) % it.whys.length]); cap(); });
        page('N-' + id, 'Many names: ' + K.name, 'B. Lessons and questions', Object.assign({ purpose: 'Tap every sum that makes the number.', kind: 'Activity', dynamic: true }, base));
        for (let r = 0; r < 4; r++) attempt(() => { const it = window.__tbExtra('names', id); if (!it) return; cap(); session.npicked = [((it.cards || it.choices || []).find((x) => !it.truths.includes(x)))].filter(Boolean); render(); go('check'); cap(); if (r % 2) { go('check'); cap(); } session.npicked = it.truths.slice(); session.feedback = null; render(); go('check'); cap(); });
      }
      for (const lv of E.WB_LEVELS.map((x) => x.id || x)) { page('W-' + id + '-' + lv, 'Worksheet: ' + K.name + ' (' + lv + ')', 'C. Printed worksheets', Object.assign({ purpose: 'Practise on paper, with a worked example, stories, drawing and a grown-up answer key.', kind: 'Worksheet', dynamic: true }, base));
        for (let sd = 1; sd <= 3; sd++) attempt(() => { window.__tbWorkbook(id, false, lv, sd); cap(); window.__tbWorkbook(id, true, lv, sd); view.wb.key = true; render(); cap(); }); }
    }
  }

  // ---------- everything else ----------
  const playGame = (rounds) => { let g = 0; while (view.name === 'game' && session && session.rounds && g++ < rounds) { const rd = session.rounds[session.i], i = session.i; cap(); const wrongs = i % 3;
      const put = (v) => { if (session.game === 'pizza') { session.slices = Array.from({ length: +v || 1 }, (_, k) => k); } else { session.picked = String(v); session.entry = String(v); } session.fb = null; render(); };
      const val = session.game === 'pizza' ? (rd.need !== undefined ? rd.need : rd.answer) : rd.answer;
      const bad = rd.choices ? rd.choices.map(String).find((x) => x !== String(rd.answer)) : rd.item && rd.item.format === 'choice' ? rd.item.choices.map(String).find((x) => !E.check(rd.item, x).correct) : wrongOf(val);
      for (let w = 0; w < wrongs; w++) { put(bad); go('gameCheck'); cap(); }
      if (!(session.fb && session.fb.final)) { put(val); go('gameCheck'); cap(); } if (!go('gameNext')) break; } if (view.name !== 'game') cap(); };
  const monkey = (n, acts) => { for (let i = 0; i < n; i++) { const bs = [...app.querySelectorAll('[data-act]:not([disabled])')].filter((b) => acts.test(b.dataset.act)); if (!bs.length) break; go(bs[Math.floor(rng.next() * bs.length)]); cap(); } };
  function otherPages() {
    let c = fresh(); const A = 'A. App screens', K = 'Screen';
    const scr = (id, t, purpose, aud, f, extra) => { page(id, t, A, Object.assign({ purpose, grade: aud, subject: 'All', kind: K }, extra || {})); attempt(f); };
    const GU = 'Grown-ups', KIDS = 'Grades 1–5';
    scr('A-welcome', 'Welcome', 'First screen: what Tenbright is, choose a language, set up or try a sample.', GU, () => { S.children = []; S.parent = null; view = { name: 'welcome' }; render(); cap(); });
    scr('A-gate', 'Grown-ups only (birth year)', 'Keep children out of setup.', GU, () => { view = { name: 'gate', next: 'consent' }; render(); cap(); document.getElementById('gate-year').value = '2018'; app.querySelector('#gate-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); cap(); });
    scr('A-consent', 'Before your child plays (consent)', 'A parent agrees and sets a PIN.', GU, () => { view = { name: 'consent' }; render(); cap(); const f = () => { app.querySelector('#consent-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); cap(); }; f(); document.getElementById('c-guardian').checked = document.getElementById('c-record').checked = true; document.getElementById('pin').value = '12'; f(); });
    c = fresh();
    scr('A-privacy', 'Privacy notice', 'What is kept and why.', GU, () => { view = { name: 'privacy' }; render(); cap(); });
    scr('A-terms', 'Terms of use', 'The rules for using Tenbright.', GU, () => { view = { name: 'terms' }; render(); cap(); });
    scr('A-addChild', 'Add a child', 'A parent adds a child: nickname, birth year, grade, two optional questions.', GU, () => { view = { name: 'addChild' }; render(); cap(); app.querySelector('#child-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); cap(); const s = document.getElementById('sgrade'); if (s) [...s.options].forEach((o) => { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); cap(); }); });
    scr('A-data', 'Everything stored', 'A parent reads the full record.', GU, () => { view = { name: 'data', childId: c.id }; render(); cap(); });
    scr('A-pin', 'Grown-ups PIN', 'Keep children out of the grown-ups page.', GU, () => { view = { name: 'pin' }; render(); cap(); view = { name: 'pin', pinError: true }; render(); cap(); S.parent.sampleOnly = true; render(); cap(); delete S.parent.sampleOnly; });
    scr('A-who', 'Who is playing?', 'The child picks their profile.', KIDS, () => { view = { name: 'who' }; render(); cap(); go('whoLang'); cap(); go('whoLang'); const k = S.children; S.children = []; render(); cap(); S.children = k; const n = E.newLearner('Leo', 2018, null, '2'); n.picLock = { salt: 'a', hash: 'b' }; S.children.push(n); render(); cap(); });
    scr('A-picSet', 'Choose secret pictures', 'The child sets 3 pictures to open their profile.', KIDS, () => { view = { name: 'picSet', childId: c.id, entry: [], first: null, from: 'who' }; render(); cap(); for (let i = 0; i < 3; i++) { go('picPick'); cap(); } const b = app.querySelectorAll('[data-act="picPick"]'); for (let i = 0; i < 3; i++) { go(app.querySelectorAll('[data-act="picPick"]')[i + 3]); cap(); } });
    scr('A-picUnlock', 'Tap your secret pictures', 'The child opens their profile.', KIDS, () => { const k = S.children[1]; view = { name: 'picUnlock', childId: k.id, entry: [], miss: 0 }; render(); cap(); for (let i = 0; i < 9; i++) { go('picTap'); cap(); } S.children = [c]; });
    scr('A-intro', 'Hello from Pip (before the Discovery Adventure)', 'Start the first number adventure.', KIDS, () => { delete c.walk; view = { name: 'intro' }; render(); cap(); c.walk = E.newPlacement('3', {}); render(); cap(); delete c.walk; });
    scr('A-discovery', 'Discovery Adventure questions', 'Find where each child should start. No score or grade is shown.', KIDS, () => { for (const g of ['K', '1', '2', '3', '4', '5']) { c.grade = g; delete c.walk; startSession('placement', 'PV04'); for (let q = 0; q < 34 && session && session.mode === 'placement'; q++) { if (view.name === 'rest') { cap(); go('restGo'); continue; } if (view.name !== 'item') break; cap(); const it = session.item; qInfo(it); if (it.format === 'build') { session.soroban = [0, 0, 1]; } else session.entry = q % 4 === 3 && it.format !== 'choice' ? wrongOf(it.answer) : String(it.answer); doCheck(); cap(); go('next'); } } c.grade = '3'; }, { dynamic: true });
    scr('A-rest', 'Rest stop', 'Take a break in the Discovery Adventure or keep going.', KIDS, () => { session = { mode: 'placement', ps: E.newPlacement('3', {}) }; [1, 2, 3].forEach(() => { view = { name: 'rest' }; render(); cap(); }); add('Spoken line', ADV.rest, 'Pip', 'spoken automatically'); });
    c = fresh();
    scr('A-end-discovery', 'End of the Discovery Adventure', 'Say what was found and go to the map.', KIDS, () => { startSession('placement', 'PV04'); finishSession(); cap(); });
    c = fresh();
    scr('A-map', 'Map: Tenbright Discovery Universe', 'Choose where to learn next.', KIDS, () => { view = { name: 'map' }; render(); cap(); for (let i = 0; i < 3; i++) { go('pipPoke'); cap(); } go('zuriPoke'); cap(); ['all', 1, 2, 3, 4, 5].forEach((g) => { c.focus = g; view = { name: 'map' }; render(); cap(); }); c.focus = 'all'; ['learn', 'practice', 'check', 'remediate', 'review'].forEach((k) => { const o = E.nextActivity; E.nextActivity = () => ({ kind: k, skill: 'AS05' }); render(); cap(); E.nextActivity = o; }); });
    Object.keys(DEST).forEach((d) => { page('D-' + d, 'Map card: ' + DN(d), 'A. App screens', { purpose: 'Say what this place teaches and start.', grade: KIDS, subject: DN(d), kind: K }); [1, 2, 3, 4, 5, 'all'].forEach((g) => attempt(() => { c.focus = g; view = { name: 'map', dest: d }; render(); P.states++; const e = app.querySelector('.dest-card'); if (e) walk(e); })); attempt(() => add('Spoken line', destSay(d), 'Pip', 'spoken automatically')); });
    c.focus = 'all';
    scr('A-music', 'Music card', 'Turn background music on and choose it.', KIDS, () => { [true, false].forEach((m) => { S.settings.music = m; view = { name: 'map', music: true }; render(); P.states++; walk(app.querySelector('.music-card')); }); S.settings.music = false; add('Spoken line', MUSIC_SAY, 'Pip', 'spoken automatically'); });
    scr('A-pause', 'Pause: take a break', 'Stop a lesson, rest, then come back.', KIDS, () => { window.__tbLesson('AS05'); go('pauseLesson'); P.states++; const pl = () => { const e = document.getElementById('pause-layer'); if (e) walk(e); }; pl(); PAUSE.confirm = true; showPauseLayer(); pl(); PAUSE.confirm = false; showPauseLayer(); [PAUSE_SAY, PAUSE_MSG, PAUSE_LEAVE].concat(PAUSE_IDEAS.map((x) => x[1])).forEach((x) => add('Spoken line', x, 'Pip or Zuri', 'spoken automatically')); resumeLesson(); });
    scr('A-sound-note', 'Sound notices', 'Tell the child why there is no sound.', KIDS, () => { ['blocked', 'novoice', 'loading'].forEach((n) => { SOUND.seen = {}; soundNote(n); const e = document.getElementById('sound-note'); if (e) { P.states++; walk(e); } }); soundNote(null); });
    scr('A-modes', 'Question screen: other session names', 'Labels when a question comes from a recheck, a closer look or a mixed review.', KIDS, () => { ['placement', 'learn', 'practice', 'check', 'remediate', 'review'].forEach((m) => { window.__tbShow('AS05', 0); session.mode = m; if (m === 'placement') session.ps = E.newPlacement('3', {}); render(); cap(); }); S.settings.voice = true; VOICE.status = 'available'; ['', 'twelve'].forEach((h) => { window.__tbShow('AS05', 0); VOICE.heard = h; render(); cap(); }); S.settings.voice = false; VOICE.heard = ''; });
    scr('A-end', 'End of a session', 'Say what was done and offer the next step.', KIDS, () => { for (const [cor, lit] of [[8, 0], [5, 1], [6, 3]]) { window.__tbPractice('AS05'); session.correct = cor; session.count = 8; session.litBefore = litCount(c) - lit; finishSession(); session.result.newLit = lit; session.result.badges = []; render(); cap(); } session.result.invite = { adv: 'piggy', skill: 'AS05' }; render(); cap(); });
    page('A-badges', 'Badges', 'A. App screens', { purpose: 'Name what the child did to earn a badge.', grade: KIDS, subject: 'All', kind: K });
    attempt(() => { const B = typeof BADGES !== 'undefined' ? BADGES : []; (Array.isArray(B) ? B : Object.values(B)).forEach((b) => Object.values(b).forEach((v) => { if (typeof v === 'string' && / |^[A-Z][a-z]+/.test(v) && !/[<{]/.test(v)) add('Text', v); })); E.MAKER_BADGES.forEach && E.MAKER_BADGES.forEach((b) => Object.values(b).forEach((v) => { if (typeof v === 'string' && /[A-Z]/.test(v)) add('Text', v); })); });
    attempt(() => BADGES.forEach((b) => { const d = document.createElement('div'); d.innerHTML = badgeNews([b.id]); P.states++; walk(d); }));
    c = fresh(); lightAll(c);
    scr('A-journal', 'My journal', 'Look back at what I made, can do and earned.', KIDS, () => { view = { name: 'journal' }; render(); cap(); c.adventures = { piggy: { at: now(), first: 3, steps: 4, idea: true } }; c.projects = { bridge: { at: now(), first: 3, steps: 5, idea: true } }; Object.keys(E.PROJECTS).forEach((p) => { c.projects[p] = { at: now(), first: 3, steps: 5, idea: true }; }); Object.keys(E.ADVENTURES).forEach((p) => { c.adventures[p] = { at: now(), first: 3, steps: 4, idea: true }; }); render(); cap(); c.badges = {}; BADGES.forEach((b) => { c.badges[b.id] = now(); }); render(); cap(); app.querySelectorAll('[data-act="look"]').forEach((b) => { go(app.querySelector(`[data-act="look"][data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`)); }); cap(); });
    scr('A-journey', 'Tenbright Journey (path)', 'See every skill as a stone on a path.', KIDS, () => { view = { name: 'journeypath' }; render(); cap(); });
    scr('A-warmup', 'Lantern Line warm-up', 'Place a number on a line by its size.', KIDS, () => { ['1', '2', '3', '4', '5'].forEach((g) => { c.grade = g; for (let r = 0; r < 3; r++) { view = { name: 'map' }; const b = document.createElement('button'); b.dataset.act = 'lineStart'; app.appendChild(b); go(b); cap(); for (let i = 0; i < 5; i++) { const L = session.line, li = L.items[L.i], span = li.hi - li.lo; L.placed = Math.max(li.lo, Math.min(li.hi, li.target + span * [0.01, 0.07, 0.3, 0, 0.08][i] * (li.target > (li.lo + li.hi) / 2 ? -1 : 1))); render(); cap(); go('lineCheck'); cap(); go('lineNext'); cap(); } } }); c.grade = '3'; }, { dynamic: true });
    // games
    const GD = { bridge: 'Grades 1–5', pizza: 'Grades 3–5', detective: 'Grades 1–5', friends: 'Grades 1–3', race: 'Grades 1–5', zrace: 'Grades 1–5' };
    scr('A-games', 'Games list', 'Choose a game.', KIDS, () => { view = { name: 'games' }; render(); cap(); const k = fresh(); view = { name: 'games' }; render(); cap(); c = fresh(); lightAll(c); });
    Object.keys(E.GAMES).forEach((g) => { page('G-' + g, 'Game: ' + E.GAMES[g].name, 'D. Games', { purpose: E.GAMES[g].what || 'Play with a skill already learned.', grade: GD[g], subject: 'Games', kind: 'Game', dynamic: true, guide: g === 'zrace' ? 'Zuri' : 'Pip' });
      const n = (E.GAMES[g].levels || []).length || 4; for (let lv = 1; lv <= Math.max(1, n); lv++) for (let r = 0; r < 4; r++) attempt(() => { if (E.GAMES[g].levels) window.__tbGame(g, lv); else startGame(g); playGame(12); if (r === 0) go('gameStart'); });
      if (E.GAMES[g].levels) E.GAMES[g].levels.forEach((_, i) => { for (let k = 0; k < 120; k++) attempt(() => { const rd = E.gameRound(g, i + 1, rng); add('Question', rd.prompt + (rd.clue ? ' [clue card: ' + rd.clue + ']' : rd.seq ? ' [clue card: ' + rd.seq.join(', ') + ']' : ''), '', 'question maker', rd.answer !== undefined ? rd.answer : rd.need); add('Feedback or hint', 'Here is how. ' + rd.how, '', 'question maker'); }); }); });
    // money adventures
    c = fresh(); lightAll(c); c.grade = '5';
    scr('A-adventures', 'Money adventures list', 'Choose a money story.', KIDS, () => { view = { name: 'adventures' }; render(); cap(); c.grade = '2'; render(); cap(); const k = fresh(); view = { name: 'adventures' }; render(); cap(); c = fresh(); lightAll(c); c.grade = '5'; });
    const gr = (needs) => { const g = (needs || []).map(G); const a = Math.min(...g), b = Math.max(...g); return g.length ? (a === b ? 'Grade ' + a : 'Grades ' + a + '–' + b) : KIDS; };
    Object.keys(E.ADVENTURES).forEach((a) => { const X = E.ADVENTURES[a]; page('V-' + a, 'Money adventure: ' + X.name, 'E. Money adventures', { purpose: X.idea, grade: gr(X.needs), subject: 'Money Smarts', kind: 'Adventure', dynamic: true, guide: 'Pip' });
      for (let r = 0; r < 6; r++) attempt(() => { startAdventureNow(a); playGame(12); }); if (X.explainer) for (let r = 0; r < 3; r++) attempt(() => { startExplainer(a, r % 2 === 0); for (let k = 0; k < 8; k++) { cap(); if (!go('xpNext')) break; } });
      for (let k = 0; k < 60; k++) attempt(() => { const q = E.adventure(a, rng); add('Text', q.intro, '', 'question maker'); q.steps.forEach((s) => { add('Question', s.prompt, '', 'question maker', s.answer); add('Feedback or hint', 'Here is how. ' + s.how, '', 'question maker'); }); }); });
    // build lab
    scr('A-buildlab', 'Build Lab list', 'Choose a project.', KIDS, () => { view = { name: 'buildlab' }; render(); cap(); });
    Object.keys(E.PROJECTS).forEach((a) => { const X = E.PROJECTS[a]; page('J-' + a, 'Build Lab: ' + X.name, 'F. Build and explore', { purpose: X.idea, grade: gr(X.needs), subject: 'Build Lab', kind: 'Project', dynamic: true, guide: X.guide === 'zuri' ? 'Zuri' : 'Pip' });
      for (let r = 0; r < 6; r++) attempt(() => { startProject(a); playGame(12); }); for (let k = 0; k < 60; k++) attempt(() => { const q = E.project(a, rng); add('Text', q.intro, '', 'question maker'); q.steps.forEach((s) => { add('Question', s.prompt, '', 'question maker', s.answer); add('Feedback or hint', 'Here is how. ' + s.how, '', 'question maker'); }); }); });
    const F = (id, t, pu, gd, f, guide) => { page(id, t, 'F. Build and explore', { purpose: pu, grade: gd, subject: t.split(':')[0], kind: 'Activity', dynamic: true, guide }); attempt(f); };
    F('X-growth', 'Growth Lab', 'See how money can grow year by year.', 'Grades 4–5', () => { E.GROWTH_MODES.forEach((m) => E.GROWTH_STARTS.forEach((st) => [1, 2].forEach((t) => [1, 2, 5].forEach((y) => { window.__tbGrowthLab({ mode: m, start: st, t, years: y }); cap(); })))); E.GROWTH_MODES.forEach((m) => [1, 2].forEach((t) => { for (let r = 0; r < 2; r++) { window.__tbGrowthLab({ mode: m, start: 100, t, years: 5 }); go('glQuiz'); playGame(8); } })); }, 'Pip');
    F('X-loan', 'Loan Lab', 'See what a loan costs.', 'Grades 4–5', () => { E.LOAN_AMOUNTS.forEach((A1) => [1, 2].forEach((t) => [0, 1, 2].forEach((k) => [0, 1].forEach((x) => { window.__tbLoanLab({ P: A1, t, k, extra: x }); cap(); })))); [1, 2].forEach((t) => [0, 1, 2].forEach((k) => { window.__tbLoanLab({ P: 500, t, k, extra: 0 }); go('llQuiz'); playGame(8); })); }, 'Pip');
    F('X-path', "Pip's Path", 'Give Pip a path on a grid with arrows and a repeat.', 'Grade 5', () => { for (let k = 0; k < 9; k++) { window.__tbPath(k); cap(); go('plRun'); cap(); monkey(26, /^pl(Arrow|Rep|Run|Block)$/); view.pl.prog = []; }
      S.settings.anim = 'still'; for (let k = 0; k < 24; k++) attempt(() => { window.__tbPath(k); const v = view.pl; v.prog = v.pz.sol.prog.map((x) => x.slice()); v.rep = v.pz.sol.rep; render(); go('plRun'); cap(); if (v.phase !== 'ask') return; add('Question', v.ask.prompt, 'Pip', 'question maker', v.ask.answer); for (let w = 0; w < k % 3; w++) { v.entry = wrongOf(v.ask.answer); pathAnswer(); cap(); } if (v.phase === 'ask') { v.entry = String(v.ask.answer); pathAnswer(); cap(); } }); S.settings.anim = 'full'; }, 'Pip');
    F('X-island', 'Maker Island', 'Build on an island and check the build with math.', 'Grades 1–5', () => { window.__tbIsland(); cap(); go('isList'); cap(); E.QUEST_ORDER.forEach((q) => { for (let r = 0; r < 3; r++) { window.__tbIslandSet(q); cap(); go('isCheck'); cap(); go('isList'); cap(); } }); E.ISLAND_MATS && 0; const k = fresh(); window.__tbIsland(); cap(); S.parent.notice = 'Notice v1.3'; render(); cap(); c = fresh(); lightAll(c); }, 'Pip');
    E.QUEST_ORDER.forEach((q) => F('X-island-' + q, 'Maker Island challenge: ' + E.ISLAND_QUESTS[q].name, E.ISLAND_QUESTS[q].idea || 'Build to match a plan, then answer one question about it.', gr([].concat(E.ISLAND_QUESTS[q].needs || E.ISLAND_QUESTS[q].skill || [])), () => { const guide = E.ISLAND_QUESTS[q].guide === 'zuri' ? 'Zuri' : 'Pip'; P.guide = guide; add('Real-life note', E.ISLAND_QUESTS[q].real, guide, 'app text'); for (let i = 0; i < 60; i++) attempt(() => { const Q = E.islandQuest(q, rng); add('Spoken line', questSay(Q), guide, 'spoken automatically'); const ck = E.islandCheck(Q, E.islandNew()); if (ck.clue) add('Feedback or hint', ck.clue, guide, 'question maker');
      const W = q === 'floor' ? E.rectWays(Q.p.n) : [[3, 4]]; W.forEach(([a, b]) => { const f = E.islandFollow(Q, { n: Q.p.n || 12, a, b, pairs: 2 + (i % 6), len: Q.p.len }); if (f) { add('Question', f.prompt, guide, 'question maker', f.answer); add('Feedback or hint', 'Here is how. ' + f.how, guide, 'question maker'); } }); });
      for (let r = 0; r < 4; r++) attempt(() => { window.__tbIslandSet(q); cap(); const Q = islandData(child()).quest, f = E.islandFollow(Q, { n: Q.p.n || 12, a: 3, b: 4, pairs: 3, len: Q.p.len }); if (!f) return; Object.assign(view.isl, { phase: 'ask', follow: f, fb: null, entry: '', tries: 0 }); render(); cap(); view.isl.entry = wrongOf(f.answer); islandAnswer(); cap(); if (r % 2) { view.isl.entry = wrongOf(f.answer); islandAnswer(); cap(); } else { view.isl.entry = String(f.answer); islandAnswer(); cap(); } }); }, 'Pip'));
    c = fresh(); lightAll(c);
    F('X-shapelab', 'Shape Lab list', 'Choose a shape activity.', KIDS, () => { openShapeLab(); cap(); }, 'Zuri');
    E.SHAPE_ACT_ORDER.forEach((a) => F('X-shape-' + a, 'Shape Lab: ' + E.SHAPE_ACTS[a].name, E.SHAPE_ACTS[a].goal, KIDS, () => { for (let r = 0; r < 8; r++) attempt(() => { openShapeLab(); slStart(a); cap(); monkey(a === 'explorer' ? 40 : 30, /^sl(?!Finish|Start|Reset)/); if (r === 7) { slFinish(); cap(); } }); if (a === 'detective') { E.SL_CLUES.forEach((x) => { add('Question', x.say, 'Zuri', 'app text'); add('Feedback or hint', 'Here is how. ' + x.found, 'Zuri', 'app text'); }); } if (a === 'sort') Object.values(E.SL_SORTS).forEach((x) => { add('Question', x.say, 'Zuri', 'app text'); }); if (a === 'real') for (let k = 0; k < 150; k++) { const q = E.slReal(rng); add('Question', q.prompt, 'Zuri', 'question maker', q.answer); add('Feedback or hint', 'Here is how. ' + q.how, 'Zuri', 'question maker'); } if (a === 'draw') Object.keys(E.SL_DRAW).forEach((k) => { add('Question', E.SL_DRAW[k].say, 'Zuri', 'app text'); const say = new Set(), dr = E.makeRng(7); for (let t = 0; t < 4000; t++) { const m = 2 + Math.floor(dr.next() * 6), P = []; while (P.length < m) { const q = [Math.floor(dr.next() * 5), Math.floor(dr.next() * 5)]; if (!P.some((z) => z[0] === q[0] && z[1] === q[1])) P.push(q); } const w = E.drawClue(k, P); if (w) say.add(w); } say.forEach((w) => add('Feedback or hint', w, 'Zuri', 'question maker')); }); if (a === 'explorer') E.SL_SOLIDS.forEach((s) => { slSolid(s); cap(); }); }, 'Zuri'));
    // trials (extra ways to solve)
    scr('A-trials', 'Extra ways to solve (list)', 'Choose a trial method (only if a parent turns it on).', KIDS, () => { view = { name: 'trials' }; render(); cap(); });
    ST.LIST.filter((x) => x.status === 'trial').forEach((x) => F('X-trial-' + x.id, 'Extra way to solve: ' + x.name, 'Try another method and take a short check.', KIDS, () => { for (let r = 0; r < 4; r++) { startTrialLesson(x.id); for (let k = 0; k < 10; k++) { cap(); if (!(go('frameNext') || go('xpNext') || go('tlNext'))) break; } startTrialTest(x.id); playGame(8); } x.child.forEach((l) => add('Spoken line', l, 'Pip', 'spoken automatically')); }, 'Pip'));
    // cheat sheets
    const CS = Object.keys(DEST).filter((r) => E.SKILL_ORDER.some((id) => E.SKILLS[id].region === r || regionOf(id) === r));
    CS.forEach((r) => [1, 2, 3, 4, 5].forEach((g) => { if (!E.SKILL_ORDER.some((id) => regionOf(id) === r && G(id) === g)) return; page('H-' + r + '-' + g, 'Cheat sheet: ' + DN(r) + ', Grade ' + g, 'C. Printed worksheets', { purpose: 'One printed page of the Number Hacks for this subject and grade.', grade: 'Grade ' + g, subject: DN(r), kind: 'Cheat sheet' }); attempt(() => { window.__tbCheat(r, g, false); cap(); if (go('csKey')) cap(); window.__tbCheat(r, g, true); cap(); }); }));
    page('H-river-2-short', 'Cheat sheet: ' + DN('river') + ', Grade 2 (short list)', 'C. Printed worksheets', { purpose: 'The earlier Grade 2 sheet. The child can choose it in place of the hacks with pictures.', grade: 'Grade 2', subject: DN('river'), kind: 'Cheat sheet' }); attempt(() => { NH_PICK[nhWho()] = 'short'; window.__tbCheat('river', 2, false); cap(); delete NH_PICK[nhWho()]; });
    // clues shared by all lessons
    page('A-clues', 'Clues after a wrong answer (shared by all lessons)', 'B. Lessons and questions', { purpose: 'A kind clue that matches the mistake the child made.', grade: KIDS, subject: 'All', kind: 'Feedback', dynamic: true });
    Object.entries(E.MISCONCEPTIONS).forEach(([k, m]) => { add('Feedback or hint', m.clue + ' Try again.', '', 'app text'); add('Text', E.PIP_DID[k] || '', 'Pip', 'app text'); });
    Object.values(PRAISE).forEach((x) => add('Feedback or hint', x, '', 'app text'));
    // grown-ups
    const GS = 'G. Grown-ups pages', gp = (id, t, pu, f) => { page(id, t, GS, { purpose: pu, grade: GU, subject: 'All', kind: K }); attempt(f); };
    c = fresh();
    gp('P-dashboard', 'Grown-ups page (dashboard)', 'Progress, settings, privacy and data controls.', () => { view = { name: 'dashboard', childId: c.id }; render(); cap(); const k = E.newLearner('Leo', 2018, null, '2'); S.children.push(k); view = { name: 'dashboard', childId: k.id }; render(); cap(); lightAll(k); k.sessions = c.sessions; k.adventures = { piggy: { at: now(), first: 3, steps: 4, idea: true } }; k.saved = [{ s: 'AS05', l: 'practice', seed: 5, at: now() }]; k.picLock = { salt: 'a', hash: 'b' }; k.feel = { enjoy: 'no', confidence: 'low' }; confirmDelete = k.id; attempt(() => { render(); cap(); }); confirmDelete = 'ALL'; attempt(() => { render(); cap(); }); confirmDelete = null; S.parent.notice = 'old'; attempt(() => { render(); cap(); }); S.parent.notice = NOTICE_VERSION; ['unsupported', 'available', 'downloadable', 'downloading', 'unavailable'].forEach((s) => { VOICE.status = s; attempt(() => { render(); cap(); }); }); for (let i = 0; i < 6; i++) S.children.push(E.newLearner('K' + i, 2018, null, '2')); attempt(() => { render(); cap(); }); });
    gp('P-notices', 'Grown-ups page: sound check and data-safety cards', 'Check the sound; warn when progress cannot be saved.', () => { view = { name: 'dashboard', childId: S.children[0].id }; const o = Object.assign({}, DATA); DATA.saveFailed = true; DATA.unreadable = true; render(); cap(); DATA.otherTab = true; render(); cap(); Object.assign(DATA, o);
      for (const x of [{ busy: true }, { file: false, browser: true, clips: true, music: true, voice: 'ready', bg: true, voiceVol: 80, sfxVol: 80 }, { file: false, browser: false, clips: false, music: false, voiceVol: 0, sfxVol: 0 }, { file: true, browser: true, clips: false, voiceVol: 80, sfxVol: 80 }]) attempt(() => { SOUNDCHECK = x; render(); cap(); }); SOUNDCHECK = null; render(); });
    c = fresh();
    gp('P-dashboard-discovery', 'Grown-ups page after a Discovery Adventure', 'What the Discovery Adventure found.', () => { for (const m of [2, 3, 5]) { c = fresh(); startSession('placement', 'PV04'); for (let q = 0; q < 34 && session && session.mode === 'placement'; q++) { if (view.name === 'rest') { go('restGo'); continue; } if (view.name !== 'item') break; const it = session.item; if (it.format === 'build') session.soroban = [0, 0, 1]; else session.entry = q % m === m - 1 && it.format !== 'choice' ? wrongOf(it.answer) : String(it.answer); doCheck(); go('next'); } view = { name: 'dashboard', childId: c.id }; render(); cap(); } });
    gp('P-worksheets', 'All worksheets (list)', 'A parent finds and prints any worksheet.', () => { [1, 2, 3, 4, 5].forEach((g) => { view = { name: 'workbookLib', wbGrade: g }; render(); cap(); }); });
    gp('P-strategies', 'Strategy library (list)', 'A parent reads how every method works.', () => { view = { name: 'library' }; render(); P.states++; walk(app.querySelector('h1')); [...app.querySelectorAll('p,label')].slice(0, 6).forEach(walk); view.q = 'zzzz'; render(); walk(document.getElementById('lib-list')); });
    ST.LIST.forEach((x) => { page('P-strategy-' + x.id, 'Strategy: ' + x.name, GS, { purpose: 'The 14 parts of one method, with its history and research.', grade: GU, subject: 'Strategy library', kind: 'Article' }); attempt(() => { view = { name: 'library', q: x.name }; render(); const ds = [...document.getElementById('lib-list').children]; const e = ds.find((d) => d.textContent.trim().startsWith(x.name)) || ds[0]; P.states++; e && walk(e); }); });
    page('P-mistakes', 'Mistake patterns (shown to parents)', GS, { purpose: 'Tell a parent what a repeated mistake means.', grade: GU, subject: 'All', kind: 'Text' }); Object.values(E.MISCONCEPTIONS).forEach((m) => { add('Text', m.name, '', 'app text'); add('Text', m.parent, '', 'app text'); });
    page('P-home', 'Home activities (shown to parents)', GS, { purpose: 'One thing to do at home for each skill.', grade: GU, subject: 'All', kind: 'Text' }); E.SKILL_ORDER.forEach((id) => add('Text', C[id].home, '', 'app text')); Object.values(E.ADVENTURES).forEach((a) => add('Text', a.home, '', 'app text'));
    page('A-titles', 'Page names read by screen readers', 'A. App screens', { purpose: 'The name of each page, for screen readers and the browser tab.', grade: KIDS, subject: 'All', kind: 'Text' }); Object.values(VIEW_TITLES).forEach((v) => add('Screen-reader label', v, '', 'app text'));
    // everything spoken: the recorder's own list, to find any line no page showed
    page('Z-spoken-pip', "Pip's lines not seen on a page above", 'H. Lines not tied to one page', { purpose: 'Spoken lines from the recording list that the page run did not reach.', grade: KIDS, subject: 'All', kind: 'Narration', guide: 'Pip' }); PAGES['Z-spoken-zuri'] = null;
  }
  function corpus(who) { const c = fresh(); const r = window.__tbSpeechCorpus(12, who, false); const o = {}; r.fixed.concat(r.dynamic).forEach((t) => { t = clean(t); const k = key(t); if (!o[k]) o[k] = { t, n: 0 }; o[k].n++; }); return { total: r.fixed.length + r.dynamic.length, lines: o }; }
  // test/screens_translated_test.py: open every screen in another language and note each phrase the app could not translate
  window.__xLang = (l) => I.ensure(l).then(() => { const o = I.misses.add; window.__gap = {}; I.misses.add = function (x) { const g = window.__gap[x] = window.__gap[x] || [0, '']; g[0]++; g[1] = g[1] || (P && P.id) || '?'; return o.call(this, x); }; S.settings.lang = l; applyLang(l); return I.getLang(); });
  window.__xRun = (part, ids) => { try { S.settings.narrate = false; } catch (e) {} if (part === 'skills') skillPages(ids); else if (part === 'other') otherPages(); else return JSON.stringify(corpus(part)); return JSON.stringify(Object.values(PAGES).filter(Boolean).map((p) => Object.assign({}, p, { items: Object.values(p.items), nodes: Object.values(p.nodes) }))); };
  window.__xIds = () => E.SKILL_ORDER;
})();
