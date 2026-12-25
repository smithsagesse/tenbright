  // ---------- Shape Lab (Dec 1, 2026): find, sort, match, continue, spot, build and turn shapes with Zuri ----------
  // Every round comes from the engine (E.slRounds), every answer from the shape catalog. Taps only: a shape, then a bin
  // or a name, so no dragging is needed. Like the games, activities never change mastery; a finished one is kept as a
  // play in ch.games['sl-…'] (at, first, rounds), which the 13-month clean-up already covers.
  const SL_HI = 'Welcome to the Shape Lab! Pick an activity. Look at the sides, the corners and the faces.';
  const SL_PIC = (id, o) => SHP.svg2d(id, Object.assign({ size: 96 }, o || {})).replace(' aria-hidden="true"', ' aria-hidden="true" focusable="false"');
  const SL_REAL = { detective: 'Detectives and scientists look closely for clues like these.', sort: 'Shops, libraries and recycling centers sort things into groups.', match: 'Builders and artists use shape names every day.', missing: 'Tiles, fabrics and beadwork use repeating patterns.', real: 'Clocks, doors, cans and boxes are made in these shapes.', builder: 'Small tiles fit together to make a big floor.', explorer: 'Box makers and toy designers count faces, edges and corners.', draw: 'Builders and artists draw a shape before they make it.' };
  const slAct = () => view.sa;
  function openShapeLab() { view = { name: 'shapelab' }; react('hello'); render(); speak(SL_HI); }
  function slStart(act) {
    const ch = child(); if (!E.slOpen(ch.skills, act)) return;
    const level = Math.min(3, Math.max(1, Number(ch.grade) || 1));
    if (act === 'explorer') { view = { name: 'shapeact', sa: { act, solid: 'cube', yaw: 30, pitch: 20, hl: 'faces', seen: ['cube'], fb: null } }; render(); speak(E.SHAPE_ACTS.explorer.goal + ' ' + E.slSolidFacts('cube').say); return; }
    view = { name: 'shapeact', sa: { act, rounds: E.slRounds(act, rng, level), i: 0, first: 0, tries: 0, sel: [], pick: null, done: [], kind: null, placed: 0, fb: null, over: false } };
    render(); speak(E.SHAPE_ACTS[act].goal + ' ' + slPrompt());
  }
  const slPrompt = () => { const v = slAct(), rd = v.rounds && v.rounds[v.i]; return rd ? rd.prompt : ''; };
  function slClue(text) { const v = slAct(); v.tries++; v.fb = { ok: false, text: 'A clue! ' + text }; sfx('clue'); react('tilt'); render(); speak(v.fb.text); }
  function slRight(text) { const v = slAct(); if (v.tries === 0) v.first++; v.fb = { ok: true, text: text || 'Right!' }; v.over = true; sfx('correct'); react('capo'); render(); speak(v.fb.text); }
  function slShow(text) { const v = slAct(); v.fb = { ok: false, final: true, text: 'Here is how. ' + text }; v.over = true; render(); speak(v.fb.text); }
  function slNext() {
    const v = slAct();
    if (v.i + 1 >= v.rounds.length) return slFinish();
    v.i++; v.tries = 0; v.sel = []; v.pick = null; v.done = []; v.kind = null; v.placed = 0; v.fb = null; v.over = false;
    render(); speak(slPrompt());
  }
  function slFinish() {
    const v = slAct(), ch = child(), d = gameData(ch, 'sl-' + v.act), ex = v.act === 'explorer';
    d.plays = d.plays.concat([{ at: now(), first: ex ? 0 : v.first, rounds: ex ? v.seen.length : v.rounds.length }]).slice(-30);
    ch.sessions.push({ start: now() - 60000, end: now(), mode: 'shapelab', items: ex ? 0 : v.rounds.length, correct: ex ? 0 : v.first }); if (ch.sessions.length > 200) ch.sessions.shift();
    save();
    v.end = true; v.fb = null; react('dance'); render(); celebrate({ small: true, badges: [] });
    speak((ex ? 'You explored ' + v.seen.length + ' solid shapes.' : 'You finished ' + E.SHAPE_ACTS[v.act].name + '!') + ' ' + USE_HEAD + ' ' + SL_REAL[v.act]);
  }
  // Shape Detective: tap every shape that matches the clue, then Check
  function slTapCard(i) {
    const v = slAct(); if (v.over) return;
    v.sel = v.sel.includes(i) ? v.sel.filter((x) => x !== i) : v.sel.concat([i]); v.fb = null; sfx('tap'); render();
  }
  function slDetCheck() {
    const v = slAct(), rd = v.rounds[v.i]; if (v.over) return;
    const wrong = v.sel.find((i) => !rd.answer.includes(i)), missed = rd.answer.filter((i) => !v.sel.includes(i));
    if (wrong == null && !missed.length) return slRight('You found them all!');
    if (v.tries >= 1) { v.sel = rd.answer.slice(); return slShow(E.SL_CLUES[rd.clue].found); }
    slClue(wrong != null ? E.slWhy(rd.board[wrong].id) + ' Look at it again.' : 'There is another one. Look at every shape.');
  }
  // Shape Sorting: tap a shape, then the box it belongs in
  function slSortBin(b) {
    const v = slAct(), rd = v.rounds[v.i]; if (v.pick == null || v.over) return;
    const it = rd.items[v.pick];
    if (it.bin !== +b) { if (v.tries >= 2) { v.done.push(v.pick); v.pick = null; v.fb = { ok: false, text: 'Here is how. ' + slSortWhy(rd, it) + ' It goes in: ' + rd.bins[it.bin] + '.' }; render(); speak(v.fb.text); slSortEnd(); return; } slClue(slSortWhy(rd, it)); return; }
    v.done.push(v.pick); v.pick = null; v.fb = null; sfx('tap'); render(); slSortEnd();
  }
  const slSortWhy = (rd, it) => (rd.solid ? E.slSolidFacts(it.id).say.replace(/ It can roll\.$/, '') + (SHP.SHAPES_3D[it.id].rolls ? ' It has a curved surface, so it can roll.' : ' All its faces are flat. It does not roll.') : E.slWhy(it.id));
  function slSortEnd() { const v = slAct(), rd = v.rounds[v.i]; if (v.done.length === rd.items.length) { if (v.tries === 0) v.first++; v.over = true; v.fb = { ok: true, text: 'Every shape is sorted!' }; sfx('correct'); react('capo'); render(); speak(v.fb.text); } }
  // Shape Match: tap a shape, then its name
  function slMatchName(name) {
    const v = slAct(), rd = v.rounds[v.i]; if (v.pick == null || v.over) return;
    const sh = rd.shapes[v.pick];
    if (sh.name !== name) { if (v.tries >= 2) { v.done.push(v.pick); v.pick = null; v.fb = { ok: false, text: 'Here is how. ' + E.slWhy(sh.id) + ' It is ' + (/^[aeiou]/.test(sh.name) ? 'an ' : 'a ') + sh.name + '.' }; render(); speak(v.fb.text); slMatchEnd(); return; } slClue(E.slWhy(sh.id)); return; }
    v.done.push(v.pick); v.pick = null; v.fb = null; sfx('tap'); render(); slMatchEnd();
  }
  function slMatchEnd() { const v = slAct(), rd = v.rounds[v.i]; if (v.done.length === rd.shapes.length) { if (v.tries === 0) v.first++; v.over = true; v.fb = { ok: true, text: 'Every shape has its name!' }; sfx('correct'); react('capo'); render(); speak(v.fb.text); } }
  // Missing Shape and Real-World Geometry: one tap is the answer
  function slChoose(k) {
    const v = slAct(), rd = v.rounds[v.i]; if (v.over) return;
    v.pick = +k;
    const right = v.act === 'missing' ? +k === rd.answer : rd.choices[+k] === rd.answer;
    if (right) return slRight(v.act === 'missing' ? 'Right! The pattern repeats.' : 'Right! ' + rd.how);
    if (v.tries >= 1) { v.pick = v.act === 'missing' ? rd.answer : rd.choices.indexOf(rd.answer); return slShow(rd.how); }
    slClue(v.act === 'missing' ? 'Find the part that repeats. Say the pattern out loud.' : (rd.solid ? 'Look at the faces. Are they flat or curved?' : 'Look at the outline. Count the sides and corners.'));
  }
  // Shape Builder: tap a piece; a piece that fits goes in the next empty spot
  function slPiece(c) {
    const v = slAct(), rd = v.rounds[v.i]; if (v.over) return;
    if (!rd.fits.includes(c)) { slClue('That piece cannot fill the corners of this outline. Try another piece.'); return; }
    if (v.kind && v.kind !== c) { slClue('Use one kind of piece. Finish with the same piece, or tap Start over.'); return; }
    v.kind = c; v.placed++; v.fb = null; sfx('tap');
    const C = SHP.COMPOSE[c];
    if (v.placed >= C.n) { if (v.tries === 0) v.first++; v.over = true; v.fb = { ok: true, text: 'You filled the ' + rd.whole + ' with ' + C.n + ' ' + slPl(c) + '!' }; sfx('correct'); react('capo'); render(); speak(v.fb.text); return; }
    render();
  }
  const slPl = (c) => { const C = SHP.COMPOSE[c]; return (C.piece === C.whole ? 'small ' : '') + SHP.SHAPES_2D[C.piece].plural; };
  function slReset() { const v = slAct(); if (v.over) return; v.kind = null; v.placed = 0; v.fb = null; render(); }
  // Draw a Shape: tap a dot for each corner; tapping the first dot again (or Check) closes the shape
  const DR_N = 5, drPts = (v) => v.sel.map((i) => [i % DR_N, Math.floor(i / DR_N)]);
  function drDot(i) {
    const v = slAct(); if (v.over) return;
    if (v.sel.length >= 3 && v.sel[0] === i) return drCheck();
    if (v.sel.includes(i)) return;
    v.sel = v.sel.concat([i]); v.fb = null; sfx('tap'); render();
  }
  function drUndo(all) { const v = slAct(); if (v.over) return; v.sel = all ? [] : v.sel.slice(0, -1); v.fb = null; render(); }
  function drCheck() {
    const v = slAct(), rd = v.rounds[v.i]; if (v.over || !v.sel.length) return;
    const clue = E.drawClue(rd.goal, drPts(v));
    if (!clue) return slRight('Yes! Your shape has ' + v.sel.length + ' sides and ' + v.sel.length + ' corners.');
    if (v.tries >= 2) { v.sel = E.SL_DRAW[rd.goal].ex.map(([x, y]) => y * DR_N + x); return slShow('This is one shape that works.'); }
    slClue(clue);
  }
  function drBoard(v) {
    const P = drPts(v).map(([x, y]) => [x + .5, y + .5]), pts = P.map((p) => p.join(',')).join(' ');
    const line = v.over ? `<polygon points="${pts}" fill="#CFE6FF" stroke="${INK}" stroke-width=".09" stroke-linejoin="round"></polygon>` : `<polyline points="${pts}" fill="none" stroke="#1F5FBF" stroke-width=".09" stroke-linecap="round" stroke-linejoin="round"></polyline>`;
    const dots = Array.from({ length: DR_N * DR_N }, (_, i) => { const k = v.sel.indexOf(i), say = T('Row ' + (Math.floor(i / DR_N) + 1) + ', dot ' + (i % DR_N + 1) + '.') + (k < 0 ? '' : ' ' + T('Corner ' + (k + 1) + '.')); return `<button class="dr-dot${k < 0 ? '' : ' on'}${k === 0 ? ' first' : ''}" data-notr data-act="drDot" data-i="${i}" aria-pressed="${k >= 0}" ${v.over ? 'disabled' : ''} aria-label="${esc(say)}"><span aria-hidden="true">${k < 0 ? '' : k + 1}</span></button>`; }).join('');
    return `<div class="dr-board" dir="ltr" role="group" aria-label="Dot board"><svg viewBox="0 0 ${DR_N} ${DR_N}" aria-hidden="true" focusable="false">${P.length ? line : ''}</svg>${dots}</div>`
      + (v.over ? '' : `<p class="hint-text">Tap a dot for each corner. Then tap Check.</p><div class="sl-names"><button class="kbtn" data-act="drUndo" ${v.sel.length ? '' : 'disabled'}>Take back</button><button class="kbtn" data-act="drClear" ${v.sel.length ? '' : 'disabled'}>Start over</button></div><button class="checkbtn" data-act="drCheck" ${v.sel.length ? '' : 'disabled'}>Check</button>`);
  }
  // Shape Explorer: turn the solid, pick what to show
  function slTurn(d) { const v = slAct(); if (d === 'L') v.yaw -= 30; if (d === 'R') v.yaw += 30; if (d === 'U') v.pitch = Math.min(60, v.pitch + 20); if (d === 'D') v.pitch = Math.max(-40, v.pitch - 20); v.yaw = (v.yaw + 360) % 360; sfx('tap'); render(); }
  function slSolid(id) { const v = slAct(); v.solid = id; v.yaw = 30; v.pitch = 20; if (!v.seen.includes(id)) v.seen.push(id); render(); speak(E.slSolidFacts(id).name + '. ' + E.slSolidFacts(id).say); }
  function slShowPart(k) { const v = slAct(); v.hl = k; render(); }
  // a pattern-block piece drawn on its own for the palette (its true shape, scaled to fit)
  function slPieceSvg(c) {
    const P = SHP.COMPOSE[c].pieces()[0][1], xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), k = 84 / 130;
    const pts = P.map(([x, y]) => (50 + (x - (Math.min(...xs) + w / 2)) * k).toFixed(1) + ',' + (50 + (y - (Math.min(...ys) + h / 2)) * k).toFixed(1)).join(' ');
    const col = { triangle: '#7FD08A', rhombus: '#6FA8FF', trapezoid: '#FF8A7A', square: '#FFC34D' }[SHP.COMPOSE[c].pieces()[0][0]];
    return `<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true" focusable="false"><polygon points="${pts}" fill="${col}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"></polygon></svg>`;
  }
  const SL_PIECE_SAY = (c) => { const C = SHP.COMPOSE[c], P = C.pieces()[0][1], n = P.length; const kind = C.piece === 'square' ? (C.whole === 'square' ? 'A small square.' : 'A square.') : C.piece === 'triangle' ? (C.whole === 'square' ? 'A triangle with a square corner.' : 'A triangle with 3 sides of the same length.') : C.piece === 'rhombus' ? 'A rhombus.' : 'A trapezoid.'; return kind; };

