  // ---------- Growth Lab (Real-World Math plan, step 3): a self-contained experiment; nothing the child picks is kept ----------
  const glOpen = (ch) => advOn() && investOn() && !!ch.skills.FN07 && LIT.includes(ch.skills.FN07.status);
  const usd = (c) => '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0');
  const GL_NAMES = { compound: ['Jar B', 'Jar A'], early: ['Maya', 'Kai'], each: ['All at once', 'A part each year'] };
  const GL_KEY = { compound: ['Jar B grows on its growth.', 'Jar A adds the same each year.'], early: ['Maya starts now.', 'Kai starts a year later.'], each: ['All the money goes in at the start.', 'A fifth goes in at the start of each year.'] };
  const GL_SAY = {
    compound: 'Jar A adds the same amount each year. Jar B grows by a part of what is in it, so its growth grows too.',
    early: 'Maya and Kai save the same amount. Maya starts a year earlier, so her money has one more year to grow.',
    each: 'Both put in the same money in all. Money put in sooner has more years to grow.'
  };
  const GL_NOTE = 'The money is pretend. Real banks choose their own rates, and rates can change.';
  const glSummary = (sim) => {
    const L = sim.rows[sim.rows.length - 1], a = usd(L.a.cents), b = usd(L.b.cents), y = sim.years;
    if (sim.mode === 'each') return 'After 5 years, all at once gives ' + a + ' and a part each year gives ' + b + '.';
    return sim.mode === 'early' ? 'After ' + y + ' years, Maya has ' + a + ' and Kai has ' + b + '.' : 'After ' + y + ' years, Jar B has ' + a + ' and Jar A has ' + b + '.';
  };
  // ---------- Pip's Path (Real-World plan step 5, Dec 1, 2026): a route for Pip made of arrow blocks, then run ----------
  // Opens with GE03 (points on a grid). Nothing is kept: the first answer to the question is story evidence, as in the labs.
  const PATH_ARROW = { R: '→', U: '↑', L: '←', D: '↓' };
  const PATH_WORD = { R: 'across', U: 'up', L: 'back', D: 'down' };
  const pathOpenOk = (ch) => { const st = ch.skills.GE03; return !!st && ['learning', 'practiced', 'mastered', 'certified', 'placed'].includes(st.status); };
  const pathSay = (pz) => 'Help Pip reach the lantern at ' + pz.goal[0] + ' across and ' + pz.goal[1] + ' up.' + (pz.rocks.length ? ' Go around the rocks.' : '') + (pz.repeat ? ' Use at most ' + pz.maxBlocks + ' blocks and a repeat.' : '');
  function openPath() {
    const ch = child(); if (!pathOpenOk(ch)) return;
    const k = (view.pl && view.pl.k) || 0, pz = E.pathPuzzle(E.PATH_KINDS[k % 3], rng);
    view = { name: 'pathlab', pl: { k, pz, prog: [], rep: 1, phase: 'build', fb: null, entry: '', tries: 0, at: -1, res: null, ask: null } };
    react('hello'); render(); speak(pathSay(pz));
  }
  function pathArrow(d) {
    const v = view.pl; if (v.phase !== 'build') return;
    const last = v.prog[v.prog.length - 1];
    if (last && last[0] === d && last[1] < E.PATH_MAX_N) last[1]++; else v.prog.push([d, 1]);
    v.fb = null; sfx('tap'); render();
  }
  function pathRun() {
    const v = view.pl; if (v.phase !== 'build') return;
    const c = E.pathCheck(v.pz, v.prog, v.rep);
    v.check = c; v.res = c.res || null;
    if (!c.res) { v.fb = { ok: false, text: 'A clue! ' + c.clue }; sfx('clue'); render(); speak(v.fb.text); return; }
    v.phase = 'run'; v.at = 0; render();
    const finish = () => {
      if (c.ok) { v.phase = 'ask'; v.ask = c.ask; v.fb = { ok: true, text: 'Pip reached the lantern!' }; sfx('correct'); react('capo'); render(); speak(v.fb.text + ' ' + c.ask.prompt); }
      else { v.phase = 'build'; v.fb = { ok: false, text: 'A clue! ' + c.clue }; sfx('clue'); react('tilt'); render(); speak(v.fb.text); }
    };
    if (animLevel() === 'still') { v.at = c.res.path.length - 1; finish(); return; }
    const step = () => { if (!view.pl || view.pl !== v) return; if (v.at < c.res.path.length - 1) { v.at++; render(); setTimeout(step, 320); } else finish(); };
    setTimeout(step, 320);
  }
  function pathAnswer() {
    const ch = child(), v = view.pl, res = E.check({ answer: v.ask.answer, predicted: {} }, v.entry);
    if (v.tries === 0) { E.recordAttempt(ch.skills, v.ask.skill, { format: 'number', kind: 'transfer' }, { correct: res.correct, misconception: null }, 0, now()); save(); }
    if (res.correct || v.tries >= 1) {
      v.phase = 'done'; v.fb = res.correct ? { ok: true, text: v.tries ? 'Right! You used the clue.' : 'Right!' } : { ok: false, final: true, text: 'Here is how. ' + v.ask.how };
      if (res.correct) { sfx('correct'); celebrate({ small: true, badges: [] }); }
      render(); speak(v.fb.text + ' ' + USE_HEAD + ' ' + PATH_REAL); return;
    }
    v.tries++; v.entry = ''; v.fb = { ok: false, text: 'A clue! Count the squares on each arrow. Try again.' }; sfx('clue'); render(); speak(v.fb.text);
  }

