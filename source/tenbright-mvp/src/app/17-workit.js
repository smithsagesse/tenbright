  // ---------- Work it with Pip: the child writes on paper and answers each step ----------
  function guideSteps(item) {
    return plainSteps(item).map((s) => {
      if (item.format !== 'number' && item.format !== 'build') return { ask: s, full: s, answer: null };
      const re = /= (\d[\d,]*(?:\.\d+)?)(?![\d,.]*\d)(?!\/| R)/g; let m, last = null;
      while ((m = re.exec(s))) last = m;
      if (!last) return { ask: s, full: s, answer: null };
      const value = last[1].replace(/,/g, '');
      return { ask: s.slice(0, last.index) + '= ?' + s.slice(last.index + last[0].length), full: s, answer: value };
    });
  }
  const endS = (x) => (/[.?!]$/.test(String(x).trim()) ? String(x).trim() : String(x).trim() + '.');
  function guideSay() {
    const g = session.guide, it = session.item;
    if (!g) return '';
    if (g.i < 0) { const kind = paperKind(it); return 'Get your paper and pencil. ' + (kind === 'math' ? 'Write the problem: ' + endS(paperProblem(it)) + ' ' : kind === 'story' ? 'Draw the story on your paper. ' : '') + 'Tell me when you are ready.'; }
    if (g.i >= g.steps.length) return 'Great work! Now write the answer to the whole problem and check it.';
    const st = g.steps[g.i];
    if (g.result === 'ok') return st.answer === null ? 'Yes!' : 'Yes! Write ' + st.answer + ' on your paper.';
    if (g.result === 'show') return 'Here it is: ' + endS(st.full) + ' Write that down.';
    if (g.result === 'try') return 'Not quite. Look again: ' + st.ask;
    if (st.answer === null) return 'Step ' + (g.i + 1) + ': ' + endS(st.full) + ' Write this on your paper, then say next.';
    return 'Step ' + (g.i + 1) + ': ' + st.ask + ' Work it out on your paper.';
  }
  function startGuide() {
    session.guide = { i: -1, steps: guideSteps(session.item), result: null, tries: 0 };
    session.hint = Math.max(session.hint, 3); // guided work does not count as independent mastery evidence
    session.entry = '';
    render(); speak(guideSay());
  }
  function guideNext() {
    const g = session.guide; if (!g) return;
    const st = g.steps[g.i];
    if (g.i >= 0 && st && st.answer !== null && g.result !== 'ok' && g.result !== 'show') return; // waiting for an answer
    g.i = Math.min(g.i + 1, g.steps.length); g.result = null; g.tries = 0; session.entry = '';
    render(); speak(guideSay());
  }
  function guideBack() { const g = session.guide; if (!g) return; g.i = Math.max(-1, g.i - 1); g.result = null; g.tries = 0; session.entry = ''; render(); speak(guideSay()); }
  function guideCheck(value) {
    const g = session.guide, st = g && g.steps[g.i];
    if (!st || st.answer === null) return;
    const ok = E.check({ answer: st.answer, predicted: {} }, value).correct;
    if (ok) g.result = 'ok';
    else { g.tries++; g.result = g.tries >= 2 ? 'show' : 'try'; }
    session.entry = '';
    render(); speak(guideSay());
  }
  const guideWaiting = () => { const g = session && session.guide; if (!g || g.i < 0 || g.i >= g.steps.length) return false; const st = g.steps[g.i]; return st.answer !== null && g.result !== 'ok' && g.result !== 'show'; };
  function guideHtml() {
    const g = session.guide, it = session.item;
    const pose = g.i < 0 ? 'think' : g.i >= g.steps.length ? 'cheer' : g.result === 'ok' ? 'cheer' : 'point';
    const sheet = paperHtml(Object.assign({}, it, { steps: g.steps.map((x, j) => (j < g.i || (j === g.i && (g.result === 'ok' || g.result === 'show')) ? x.full : x.ask)) }), Math.min(g.i, g.steps.length - 1));
    return `<div class="guide pop" aria-live="polite">
      <div class="pip-say"><div class="pip-fig pose-${pose}">${pipPose(110, pose, { react: reactNow() })}</div><div class="bubble"><p>${escM(guideSay())}</p></div></div>
      ${g.i >= 0 ? sheet : paperCard(it)}
      ${heardLine()}
      <div class="walk-nav">
        <button class="kbtn" data-act="guideBack" ${g.i < 0 ? 'disabled' : ''}>${icoBack} Back</button>
        <button class="kbtn" data-act="guideSay" aria-label="Hear Pip again">${icoSpeaker} Again</button>
        ${micBtn('Talk to ' + guideName())}
        ${g.i < g.steps.length && !guideWaiting() ? `<button class="kbtn big" data-act="guideNext">${g.i < 0 ? (paperKind(it) === 'math' ? 'I wrote it' : 'I am ready') : 'Next'}</button>` : ''}
      </div>
    </div>`;
  }
  // a voice result goes wherever the child is
  function handleVoice(alts) {
    const it = session && session.item;
    const r = lang() === 'en' ? parseVoice(alts, view.name === 'item' ? it : null) : I.parseVoiceL(lang(), alts, view.name === 'item' ? it : null, T);
    VOICE.heard = r.kind === 'unknown' ? (r.value ? '"' + r.value + '" (try a number or "next")' : '') : r.kind === 'command' ? r.value : r.value;
    if (view.name === 'learn' && session && session.frames) {
      if (r.kind === 'command' && (r.value === 'next' || r.value === 'check')) { const b = app.querySelector('[data-act="frameNext"]') || app.querySelector('[data-act="beginPractice"]'); if (b) b.click(); return; }
      if (r.kind === 'command' && r.value === 'back') { const b = app.querySelector('[data-act="framePrev"]:not([disabled])'); if (b) b.click(); return; }
      if (r.kind === 'command' && (r.value === 'repeat' || r.value === 'help')) { render(); speak(session.frames[session.frame || 0].text); return; }
      render(); return;
    }
    if (view.name !== 'item' || !it) { render(); return; }
    const fb = session.feedback;
    if (session.guide && session.guide.i < session.guide.steps.length && !(fb && (fb.ok || fb.final))) {
      if (r.kind === 'number' && guideWaiting()) { session.entry = r.value; return guideCheck(r.value); }
      if (r.kind === 'command') {
        if (r.value === 'next' || r.value === 'check') return guideNext();
        if (r.value === 'back') return guideBack();
        if (r.value === 'repeat' || r.value === 'help') { render(); speak(guideSay()); return; }
      }
      render(); return;
    }
    if (fb && (fb.ok || fb.final || session.mode === 'placement')) { if (r.kind === 'command' && (r.value === 'next' || r.value === 'check')) { const b = app.querySelector('[data-act="next"]'); if (b) b.click(); return; } if (r.kind === 'command' && r.value === 'repeat') { speak(fb.text); } render(); return; }
    if (r.kind === 'number' && (it.format === 'number' || it.format === 'stepfill' || (it.format === 'mistake' && session.mstage === 'fix'))) { session.entry = r.value; session.feedback = null; render(); setTimeout(whenLive(() => { if (session && session.item === it && session.entry === r.value) doCheck(); }), 700); return; }
    if (r.kind === 'choice' && it.format === 'choice') { session.entry = r.value; session.feedback = null; render(); setTimeout(whenLive(() => { if (session && session.item === it && session.entry === r.value) doCheck(); }), 700); return; }
    if (r.kind === 'command') {
      if (r.value === 'repeat') speak(it.prompt);
      else if (r.value === 'help' && session.mode !== 'placement') { const b = app.querySelector('[data-act="hint"]:not([disabled])'); if (b) { b.click(); return; } }
      else if (r.value === 'check' && session.entry) { doCheck(); return; }
      else if (r.value === 'clear') session.entry = '';
    }
    render();
  }

