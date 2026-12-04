  // ---------- Build Lab: projects built from the child's own answers (Real-World Math plan, step 2) ----------
  function startProject(id) {
    const ch = child(); if (!E.projectOpen(ch.skills, id)) return;
    const a = E.project(id, rng);
    session = { mode: 'game', game: 'adventure', project: id, plan: a.plan, intro: a.intro, rounds: a.steps, i: 0, first: 0, tries: 0, picked: null, slices: [], entry: '', fb: null, start: Date.now(), ideaRight: null };
    view = { name: 'game' }; react('hello'); sfx('start'); render(); speak(a.intro + ' ' + a.steps[0].prompt);
  }
  // the thing being built, with one part for each step done (n); the newest part fades in unless animation is Still
  function projPic(id, P, n, fresh) {
    const nw = (k) => (fresh && k === n - 1 && animLevel() !== 'still' ? ' class="bl-new"' : '');
    if (id === 'bridge') {
      const x0 = 40, x1 = 280, w = (x1 - x0) / P.k, xs = Array.from({ length: P.k + 1 }, (_, i) => x0 + i * w), dy = 110, ty = 62;
      let g = '<path d="M0 110 H40 V160 H0 Z M280 110 H320 V160 H280 Z" fill="#7A5A3A"></path><path d="M40 122 Q100 114 160 122 T280 122 V160 H40 Z" fill="#5FA8E8"></path>';
      if (n >= 1) g += `<g${nw(0)}>` + xs.slice(0, -1).map((x, i) => `<rect x="${x + 1}" y="104" width="${w - 2}" height="8" rx="2" fill="#C98A4A" stroke="#6B4520" stroke-width="1.5"></rect><text x="${x + w / 2}" y="135" text-anchor="middle" font-size="15" font-weight="800" fill="#FFFFFF">${P.s} m</text>`).join('') + '</g>';
      if (n >= 2) g += `<g${nw(1)}><path d="M${xs[0]} ${dy} L${xs[0] + w / 2} ${ty} L${xs[1]} ${dy} Z" fill="#FFD45E" fill-opacity="0.35" stroke="#E07A10" stroke-width="3" stroke-linejoin="round"></path></g>`;
      if (n >= 3) g += `<g${nw(2)}>` + xs.slice(0, -1).map((x) => `<path d="M${x} ${dy} L${x + w / 2} ${ty} L${x + w} ${dy}" fill="none" stroke="#2D6FD1" stroke-width="4" stroke-linejoin="round"></path>`).join('') + '</g>';
      if (n >= 4) g += `<g${nw(3)}><path d="M${x0} ${dy + 1} H${x1}" stroke="#1E2A3B" stroke-width="4"></path><path d="M${x0 + w / 2} ${ty} H${x1 - w / 2}" stroke="#1E2A3B" stroke-width="4" stroke-linecap="round"></path></g>`;
      if (n >= 5) g += `<g${nw(4)}><path d="M${x0} ${dy} V${ty - 16}" stroke="#7A3E8C" stroke-width="4"></path><path d="M${x0} ${dy - 26} L${x0 + 18} ${dy}" stroke="#7A3E8C" stroke-width="3"></path><path d="M${x0 + 10} ${dy} V${dy - 10} H${x0}" fill="none" stroke="#7A3E8C" stroke-width="2"></path></g>`;
      if (n >= 6) g += `<g${nw(5)}><path d="M${x1} ${dy} V30" stroke="#1E2A3B" stroke-width="3"></path><path d="M${x1} 30 L${x1 - 26} 38 L${x1} 46 Z" fill="#E0623C"></path></g>`;
      return `<div class="bl-pic" aria-hidden="true"><svg viewBox="0 0 320 160">${g}</svg></div>`;
    }
    if (id === 'house') {
      const u = 14, X = 20, Y = 14, ha = P.b * u, hb = P.d * u, xb = X + P.a * u, gy = Y + Math.max(ha, hb) + 22;
      const grid = (x, y, cw, chh) => { let l = ''; for (let i = 1; i < cw; i++) l += `<path d="M${x + i * u} ${y} V${y + chh * u}"></path>`; for (let j = 1; j < chh; j++) l += `<path d="M${x} ${y + j * u} H${x + cw * u}"></path>`; return `<g stroke="#1E2A3B" stroke-opacity="0.25" stroke-width="1">${l}</g>`; };
      let g = `<rect x="${X}" y="${Y}" width="${P.a * u}" height="${ha}" fill="none" stroke="#9AA6B8" stroke-width="2" stroke-dasharray="4 4"></rect><rect x="${xb}" y="${Y}" width="${P.c * u}" height="${hb}" fill="none" stroke="#9AA6B8" stroke-width="2" stroke-dasharray="4 4"></rect>`;
      if (n >= 1) g += `<g${nw(0)}><rect x="${X}" y="${Y}" width="${P.a * u}" height="${ha}" fill="#FFE7A8" stroke="#1E2A3B" stroke-width="3"></rect>${grid(X, Y, P.a, P.b)}</g>`;
      if (n >= 2) g += `<g${nw(1)}><rect x="${xb}" y="${Y}" width="${P.c * u}" height="${hb}" fill="#CFE6FF" stroke="#1E2A3B" stroke-width="3"></rect>${grid(xb, Y, P.c, P.d)}</g>`;
      if (n >= 3) g += `<g${nw(2)}><text x="${X + 4}" y="${Y + Math.max(ha, hb) + 15}" font-size="12" font-weight="800" fill="#1E2A3B">${P.a * P.b + P.c * P.d} m²</text></g>`;
      if (n >= 4) g += `<g${nw(3)}><rect x="${X}" y="${gy}" width="${P.e * u}" height="${P.f * u}" fill="#BFE8C8" stroke="#2E7D4F" stroke-width="4" stroke-dasharray="2 5" stroke-linecap="round"></rect></g>`;
      if (n >= 5) g += `<g${nw(4)}><rect x="${xb + 4}" y="${Y + 4}" width="${P.c * u - 8}" height="${hb - 8}" fill="#B5473A" fill-opacity="0.45"></rect></g>`;
      if (n >= 6) g += `<g${nw(5)}><path d="M246 ${gy + 6} H300 V${gy + 30} H246 L238 ${gy + 18} Z" fill="#FFD45E" stroke="#8A5A12" stroke-width="2"></path><circle cx="250" cy="${gy + 18}" r="3" fill="#8A5A12"></circle><text x="276" y="${gy + 23}" text-anchor="middle" font-size="15" font-weight="800" fill="#1E2A3B">$${P.left}</text></g>`;
      if (n >= 7) g += `<g${nw(6)}><path d="M${X + P.a * u / 2 - 10} ${Y + ha / 2} l7 7 l13 -14" fill="none" stroke="#1F8A5B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"></path></g>`;
      return `<div class="bl-pic" aria-hidden="true"><svg viewBox="0 0 320 ${gy + P.f * u + 12}">${g}</svg></div>`;
    }
    if (id === 'garden') {
      // the bed (L × W meters at 26 px), its fence, the split into parts, the tomato rows, the tomatoes and the water
      const u = Math.min(26, 260 / P.L), X = 30, Y = 22, BW = P.L * u, BH = P.W * u, pw = BW / P.k;
      let g = `<rect x="${X}" y="${Y}" width="${BW}" height="${BH}" fill="none" stroke="#9AA6B8" stroke-width="2" stroke-dasharray="4 4"></rect>`;
      if (n >= 1) g += `<g${nw(0)}><rect x="${X}" y="${Y}" width="${BW}" height="${BH}" fill="#C79A6B" stroke="#6B4520" stroke-width="3"></rect></g>`;
      if (n >= 2) g += `<g${nw(1)}><rect x="${X - 8}" y="${Y - 8}" width="${BW + 16}" height="${BH + 16}" fill="none" stroke="#2E7D4F" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round"></rect></g>`;
      if (n >= 3) g += `<g${nw(2)}>` + Array.from({ length: P.k - 1 }, (_, i) => `<path d="M${X + (i + 1) * pw} ${Y} V${Y + BH}" stroke="#FFFDF6" stroke-width="4"></path>`).join('') + '</g>';
      const pos = []; for (let i = 0; i < P.rows; i++) for (let j = 0; j < P.per; j++) pos.push([X + 8 + (j + 0.5) * ((pw - 16) / P.per), Y + 8 + (i + 0.5) * ((BH - 16) / P.rows)]);
      if (n >= 4) g += `<g${nw(3)}>` + pos.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#2E9E4F"></circle>`).join('') + '</g>';
      if (n >= 5) g += `<g${nw(4)}>` + pos.map(([x, y]) => `<circle cx="${(x + 3).toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="2.6" fill="#E0623C"></circle>`).join('') + '</g>';
      if (n >= 6) g += `<g${nw(5)}>` + Array.from({ length: P.rows }, (_, i) => `<path d="M${X + pw + 10} ${Y + 8 + (i + 0.5) * ((BH - 16) / P.rows) - 6} q5 7 0 10 q-5 -3 0 -10 Z" fill="#4FA3E3"></path>`).join('') + '</g>';
      return `<div class="bl-pic" aria-hidden="true"><svg viewBox="0 0 320 ${Y + BH + 24}">${g}</svg></div>`;
    }
    // the lemonade company: one stand, its money bars, then a second stand bought with saved profit
    const stand = ADV_ART.lemonade, bars = [];
    if (n >= 1) bars.push(['Revenue', P.R, '#2D6FD1', 0]);
    if (n >= 2) bars.push(['Costs', P.C, '#D9534F', 1]);
    if (n >= 3) bars.push(['Day 1 profit', P.R - P.C - P.S, '#1F8A5B', 2]);
    if (n >= 6) bars.push(['Profit a day', 2 * P.G, '#1F8A5B', 5]);
    const max = Math.max(P.R, 2 * P.G);
    return `<div class="bl-pic bl-co" aria-hidden="true"><div class="bl-stands"><span>${stand}</span>${n >= 4 ? `<span class="bl-check${fresh && n === 4 && animLevel() !== 'still' ? ' bl-new' : ''}">✓</span>` : ''}${n >= 5 ? `<span${nw(4)}>${stand}</span>` : ''}</div>${bars.length ? `<div class="xp-pic xp-bars">${bars.map((b) => `<div class="xp-row${fresh && b[3] === n - 1 && animLevel() !== 'still' ? ' bl-new' : ''}"><span class="xp-lab">${esc(b[0])}</span><span class="xp-track"><span class="xp-bar" style="width:${Math.max(4, Math.round(100 * b[1] / max))}%;background:${b[2]}"></span></span><span class="xp-val num">$${b[1]}</span></div>`).join('')}</div>` : ''}</div>`;
  }
  function startExplainer(id, thenPlay) {
    const frames = E.adventureExplainer(id, rng);
    if (!frames) { startAdventure(id); return; }
    session = { mode: 'explain', adv: id, frames, i: 0, thenPlay: !!thenPlay };
    view = { name: 'explain' }; react('hello'); render(); speak(frames[0].say);
  }
  // explainer pictures: drawn from the engine's numbers; bars grow unless animation is Still
  function xpPic(pic) {
    const anim = animLevel() !== 'still' ? ' xp-anim' : '';
    if (pic.type === 'stand') return `<div class="xp-pic" aria-hidden="true">${ADV_ART.lemonade.replace('width="96" height="80"', 'width="192" height="160"')}</div>`;
    if (pic.type === 'cups') {
      const cup = '<svg width="26" height="32" viewBox="0 0 26 32" aria-hidden="true"><path d="M3 4 L23 4 L20 30 L6 30 Z" fill="#F4C542" stroke="#8A5A12" stroke-width="2"></path></svg>';
      return `<div class="xp-pic xp-cups${anim}" role="img" aria-label="${esc(pic.n + ' cups of lemonade.')}">${cup.repeat(pic.n)}</div>`;
    }
    if (pic.type === 'bars') {
      const max = Math.max(...pic.bars.map((b) => b[1])), COL = { Revenue: '#2D6FD1', Costs: '#D9534F', Profit: '#1F8A5B', 'Jar A': '#7A3E8C', 'Jar B': '#1F6E5A', 'Your part': '#C98A12' };
      return `<div class="xp-pic xp-bars${anim}" role="img" aria-label="${esc(pic.bars.map((b) => b[0] + ': ' + b[1] + '.').join(' '))}">${pic.bars.map((b) => `<div class="xp-row"><span class="xp-lab">${esc(b[0])}</span><span class="xp-track"><span class="xp-bar" style="width:${Math.max(4, Math.round(100 * b[1] / max))}%;background:${COL[b[0]] || '#2D6FD1'}"></span></span><b class="num">$${b[1]}</b></div>`).join('')}</div>`;
    }
    if (pic.type === 'pie') {
      const R = 70, sl = [];
      for (let i = 0; i < pic.n; i++) { const a0 = (i / pic.n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / pic.n) * 2 * Math.PI - Math.PI / 2; sl.push(`<path d="M0 0 L${(R * Math.cos(a0)).toFixed(1)} ${(R * Math.sin(a0)).toFixed(1)} A${R} ${R} 0 0 1 ${(R * Math.cos(a1)).toFixed(1)} ${(R * Math.sin(a1)).toFixed(1)} Z" fill="${i < pic.own ? '#E0623C' : '#F4C542'}" stroke="#8A5A12" stroke-width="2"></path>`); }
      const lab = pic.own ? 'A company in ' + pic.n + ' equal shares. You own ' + pic.own + ' of them.' : 'A company in ' + pic.n + ' equal shares.';
      return `<div class="xp-pic"><svg width="180" height="180" viewBox="-80 -80 160 160" role="img" aria-label="${esc(lab)}">${sl.join('')}</svg></div>`;
    }
    return '';
  }
  // a wrong answer that matches a known pattern gets that pattern's clue (math or money idea)
  function advMis(rd, value) { return rd.choices ? null : E.check({ answer: rd.answer, predicted: rd.predicted || {} }, String(value)).misconception; }
  function gameData(ch, g) { ch.games = ch.games || {}; return (ch.games[g] = ch.games[g] || { plays: [], done: {}, best: {} }); }
  function startGame(g) {
    const ch = child(), level = E.gameLevel(ch.skills, g);
    if (!level) return;
    const race = g === 'race' || g === 'zrace';
    const rounds = race ? E.raceRounds(g, ch.skills, rng) : Array.from({ length: E.GAME_ROUNDS }, () => E.gameRound(g, level, rng));
    if (!rounds.length) return;
    if (race) rounds.forEach((rd) => { const pw = plainSteps(rd.item); if (pw && pw.length) rd.how = pw.slice(-2).join(' '); });
    session = { mode: 'game', game: g, level, rounds, i: 0, first: 0, tries: 0, picked: null, slices: [], entry: '', fb: null, start: Date.now() };
    view = { name: 'game' }; react('hello'); sfx('start'); render(); speak(rounds[0].prompt);
  }
  function gameCheck(value) {
    const ch = child(), rd = session.rounds[session.i];
    if (session.fb && (session.fb.ok || session.fb.final)) return;
    const raceCheck = rd.item ? E.check(rd.item, String(value)) : null;
    const right = raceCheck ? raceCheck.correct : rd.game === 'adventure' && !rd.choices ? E.check({ answer: rd.answer, predicted: {} }, String(value)).correct : String(value) === rd.answer;
    if (rd.game === 'adventure' && session.tries === 0) {
      // the first answer to a math step counts as story evidence for its skill; the idea check is kept with the adventure
      if (rd.skill) E.recordAttempt(ch.skills, rd.skill, { format: 'number', kind: 'transfer' }, { correct: right, misconception: right ? null : advMis(rd, value) }, 0, now());
      else session.ideaRight = right;
      save();
    }
    if (right) {
      if (session.tries === 0) session.first++;
      session.fb = { ok: true, text: session.tries === 0 ? 'Right!' : 'Right! You used the clue.' };
      react('capo'); sfx('correct'); setTimeout(() => sfx('berimbau'), 260);
    } else {
      session.tries++;
      react('tilt'); sfx('clue');
      const mis = rd.game === 'adventure' ? advMis(rd, value) : raceCheck ? raceCheck.misconception : null;
      session.fb = session.tries >= 2 ? { ok: false, final: true, text: 'Here is how. ' + rd.how } : { ok: false, text: mis ? E.MISCONCEPTIONS[mis].clue + ' Try again.' : GAME_CLUE[rd.game] };
    }
    // a race: the racer runs to the next stop once the answer is right, or after "here is how" (never sent back)
    if (rd.item && (session.fb.ok || session.fb.final)) session.justMoved = true;
    speak(session.fb.text); render();
  }
  function gameNext() {
    session.justMoved = false;
    session.i++; session.tries = 0; session.picked = null; session.slices = []; session.entry = ''; session.fb = null;
    if (session.i < session.rounds.length) { render(); speak(session.rounds[session.i].prompt); return; }
    if (session.lab) {
      const ch = child(), ms = Date.now() - session.start;
      ch.sessions.push({ start: now() - ms, end: now(), mode: 'adventure', items: session.rounds.length, correct: session.first });
      if (ch.sessions.length > 200) ch.sessions.shift();
      save();
      session.result = { ms, badges: [] };
      view = { name: 'gameEnd', gl: session.gl, ll: session.ll }; react('dance'); render(); celebrate({ small: true, badges: [] }); speak(LAB_DONE[session.lab]);
      return;
    }
    if (session.project) {
      const ch = child(), ms = Date.now() - session.start, maths = session.rounds.filter((x) => x.skill).length;
      ch.projects = ch.projects || {};
      // kept like an adventure result: when, steps right on the first try, and the idea check; nothing the child chose
      ch.projects[session.project] = (ch.projects[session.project] || []).concat([{ at: now(), first: session.first - (session.ideaRight ? 1 : 0), steps: maths, idea: !!session.ideaRight }]).slice(-30);
      ch.sessions.push({ start: now() - ms, end: now(), mode: 'project', items: session.rounds.length, correct: session.first });
      if (ch.sessions.length > 200) ch.sessions.shift();
      save();
      session.result = { ms, badges: awardBadges(ch) };
      view = { name: 'gameEnd' }; react('dance'); render(); celebrate({ small: true, badges: session.result.badges }); speak(PROJ_DONE[session.project]);
      return;
    }
    if (session.game === 'adventure') {
      const ch = child(), ms = Date.now() - session.start, maths = session.rounds.filter((x) => x.skill).length;
      ch.adventures = ch.adventures || {};
      // kept like a game result: when, steps right on the first try, and the idea check; never any spending choice
      ch.adventures[session.adv] = (ch.adventures[session.adv] || []).concat([{ at: now(), first: session.first - (session.ideaRight ? 1 : 0), steps: maths, idea: !!session.ideaRight }]).slice(-30);
      ch.sessions.push({ start: now() - ms, end: now(), mode: 'adventure', items: session.rounds.length, correct: session.first });
      if (ch.sessions.length > 200) ch.sessions.shift();
      save();
      session.result = { ms, badges: awardBadges(ch) };
      view = { name: 'gameEnd' }; react('dance'); render(); celebrate({ small: true, badges: session.result.badges }); speak(GAME_DONE.adventure);
      return;
    }
    if (session.trial) {
      const ch = child(), ms = Date.now() - session.start;
      ch.trials = ch.trials || {};
      ch.trials[session.trial] = (ch.trials[session.trial] || []).concat([{ at: now(), right: session.first, n: session.rounds.length }]).slice(-20);
      ch.sessions.push({ start: now() - ms, end: now(), mode: 'trial', items: session.rounds.length, correct: session.first });
      if (ch.sessions.length > 200) ch.sessions.shift();
      save();
      session.result = { ms, trialPass: session.first >= ST.MASTERY_TEST.pass };
      view = { name: 'gameEnd' }; react('dance'); render(); celebrate({ small: true, badges: [] }); speak(GAME_DONE.trial);
      return;
    }
    const ch = child(), d = gameData(ch, session.game), ms = Date.now() - session.start;
    d.plays = d.plays.concat([{ at: now(), level: session.level, first: session.first, rounds: session.rounds.length }]).slice(-30);
    d.done[session.level] = true;
    ch.sessions.push({ start: now() - ms, end: now(), mode: 'game', items: session.rounds.length, correct: session.first });
    if (ch.sessions.length > 200) ch.sessions.shift();
    save();
    session.result = { ms };
    view = { name: 'gameEnd' }; react('dance'); render(); celebrate({ small: true, badges: [] });
    speak(GAME_DONE[session.game]);
  }
