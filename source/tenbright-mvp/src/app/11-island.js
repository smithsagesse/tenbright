  // ---------- Tenbright Maker Island (owner, Dec 1, 2026) ----------
  // The island is kept on this device under privacy notice v1.4 (ch.island: the tiles, finished challenges and floor shapes
  // found). Before a parent agrees to v1.4 the island works but lives in memory only.
  const ISLAND_MEM = {};
  const TILE_ART = {
    grass: '<rect width="64" height="64" fill="#7CC86B"/><path d="M12 44 l3 -8 l3 8 M30 22 l3 -8 l3 8 M46 48 l3 -8 l3 8" stroke="#3F8A3A" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
    path: '<rect width="64" height="64" fill="#E8CFA0"/><circle cx="16" cy="18" r="4" fill="#C9A66B"/><circle cx="44" cy="30" r="5" fill="#C9A66B"/><circle cx="24" cy="48" r="4" fill="#C9A66B"/>',
    wood: '<rect width="64" height="64" fill="#B9773A"/><path d="M0 16 H64 M0 32 H64 M0 48 H64" stroke="#7A4A1E" stroke-width="2.5"/><path d="M20 0 V16 M44 16 V32 M14 32 V48 M40 48 V64" stroke="#7A4A1E" stroke-width="2.5"/>',
    stone: '<rect width="64" height="64" fill="#A7B0BC"/><path d="M0 21 H64 M0 43 H64 M22 0 V21 M44 21 V43 M18 43 V64 M48 43 V64" stroke="#6B7584" stroke-width="3"/>',
    flower: '<rect width="64" height="64" fill="#7CC86B"/><circle cx="32" cy="22" r="7" fill="#FF7AB6"/><circle cx="22" cy="32" r="7" fill="#FF7AB6"/><circle cx="42" cy="32" r="7" fill="#FF7AB6"/><circle cx="32" cy="42" r="7" fill="#FF7AB6"/><circle cx="32" cy="32" r="6" fill="#FFD45E"/>',
    tree: '<rect width="64" height="64" fill="#7CC86B"/><circle cx="32" cy="30" r="22" fill="#2E8B4E"/><circle cx="24" cy="24" r="9" fill="#3FA862"/><circle cx="40" cy="34" r="8" fill="#26774A"/>',
    water: '<rect width="64" height="64" fill="#4FA3E3"/><path d="M6 22 q8 -6 16 0 t16 0 t16 0 M10 44 q8 -6 16 0 t16 0 t16 0" stroke="#D6EEFF" stroke-width="3" fill="none" stroke-linecap="round"/>',
    crop: '<rect width="64" height="64" fill="#8B5A2B"/><path d="M0 21 H64 M0 43 H64" stroke="#6B421C" stroke-width="2"/><path d="M14 18 v-8 M14 12 l-4 -3 M14 12 l4 -3 M38 18 v-8 M38 12 l-4 -3 M38 12 l4 -3 M26 40 v-8 M26 34 l-4 -3 M26 34 l4 -3 M50 40 v-8 M50 34 l-4 -3 M50 34 l4 -3 M14 62 v-8 M14 56 l-4 -3 M14 56 l4 -3 M38 62 v-8 M38 56 l-4 -3 M38 56 l4 -3" stroke="#6FD15A" stroke-width="3" stroke-linecap="round"/>',
    fence: '<rect width="64" height="64" fill="#7CC86B"/><path d="M6 26 H58 M6 42 H58" stroke="#8A5A2B" stroke-width="5"/><path d="M12 16 V52 M32 16 V52 M52 16 V52" stroke="#6B421C" stroke-width="6" stroke-linecap="round"/>',
    glass: '<rect width="64" height="64" fill="#BFE6FF"/><path d="M10 50 L50 10 M24 54 L54 24" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".8"/><rect x="2" y="2" width="60" height="60" fill="none" stroke="#7FB8DA" stroke-width="4"/>',
    lantern: '<rect width="64" height="64" fill="#233A5E"/><circle cx="32" cy="34" r="20" fill="#FFD45E" opacity=".35"/><rect x="24" y="22" width="16" height="22" rx="4" fill="#FFD45E" stroke="#8A5A12" stroke-width="2"/><path d="M28 18 H36" stroke="#8A5A12" stroke-width="3"/>'
  };
  const tileSvg = (m) => `<svg viewBox="0 0 64 64" aria-hidden="true">${m ? TILE_ART[m] : '<rect width="64" height="64" fill="#F6E7BF"/><circle cx="20" cy="20" r="2" fill="#E2CC94"/><circle cx="44" cy="40" r="2" fill="#E2CC94"/>'}</svg>`;
  const islandOn = () => true;
  function islandData(ch) {
    if (noticeAtLeast(1.4) && ch.island) return ch.island;
    return (ISLAND_MEM[ch.id] = ISLAND_MEM[ch.id] || (ch.island && noticeAtLeast(1.4) ? ch.island : { g: E.islandEncode(E.islandNew()), done: {}, ways: {}, quest: null }));
  }
  function islandSave(ch, I) { if (noticeAtLeast(1.4)) { ch.island = I; save(); } else ISLAND_MEM[ch.id] = I; }
  function openIsland() {
    const ch = child(), I = islandData(ch);
    view = { name: 'island', isl: { grid: E.islandDecode(I.g), mat: 'grass', tool: 'place', cur: [0, 0], list: false, phase: I.quest ? 'build' : null, fb: null, entry: '', tries: 0, follow: null } };
    session = null; render();
    speak(I.quest ? questSay(I.quest) : ISLAND_HI);
  }
  const ISLAND_HI = 'Welcome to Maker Island! Pick a material and tap the island to build. Tap Challenges when you want a building challenge.';
  const questSay = (q) => E.ISLAND_QUESTS[q.id].name + '. ' + q.goal;
  function islandTap(r, c) {
    const ch = child(), I = islandData(ch), v = view.isl;
    if (v.tool === 'erase') E.islandRemove(v.grid, r, c); else E.islandPlace(v.grid, r, c, v.mat);
    v.cur = [r, c]; v.fb = null;
    I.g = E.islandEncode(v.grid); islandSave(ch, I);
    sfx(v.tool === 'erase' ? 'hint' : 'tap');
    render(); focusTile(r, c);
  }
  function focusTile(r, c) { const t = app.querySelector(`.it-tile[data-r="${r}"][data-c="${c}"]`); if (t) t.focus({ preventScroll: false }); }
  function islandStart(id) {
    const ch = child(), I = islandData(ch);
    if (!E.questOpen(ch.skills, id)) return;
    I.quest = E.islandQuest(id, rng); islandSave(ch, I);
    Object.assign(view.isl, { list: false, phase: 'build', fb: null, entry: '', tries: 0, follow: null });
    render(); speak(questSay(I.quest));
  }
  function islandCheckBuild() {
    const ch = child(), I = islandData(ch), v = view.isl, res = E.islandCheck(I.quest, v.grid);
    if (!res.ok) { v.fb = { ok: false, text: res.clue }; sfx('clue'); render(); speak(res.clue); return; }
    if (I.quest.id === 'floor') { const k = String(res.found.n), w = res.found.a + 'x' + res.found.b; I.ways = I.ways || {}; I.ways[k] = I.ways[k] || []; if (!I.ways[k].includes(w)) I.ways[k].push(w); islandSave(ch, I); }
    v.follow = E.islandFollow(I.quest, res.found); v.phase = 'ask'; v.fb = { ok: true, text: 'Your build matches the plan!' }; v.entry = ''; v.tries = 0;
    sfx('correct'); react('cheer'); render(); speak(v.fb.text + ' ' + v.follow.prompt);
  }
  function islandAnswer() {
    const ch = child(), I = islandData(ch), v = view.isl, f = v.follow, res = E.check({ answer: f.answer, predicted: {} }, v.entry);
    if (v.tries === 0) { E.recordAttempt(ch.skills, f.skill, { format: 'number', kind: 'transfer' }, { correct: res.correct, misconception: null }, 0, now()); save(); }
    if (res.correct || v.tries >= 1) {
      const Q = E.ISLAND_QUESTS[I.quest.id];
      I.done = I.done || {}; I.done[I.quest.id] = (I.done[I.quest.id] || 0) + 1;
      const before = v.badges || [];
      v.phase = 'done'; v.doneId = I.quest.id; v.fb = res.correct ? { ok: true, text: v.tries ? 'Right! You used the clue.' : 'Right!' } : { ok: false, final: true, text: 'Here is how. ' + f.how };
      I.quest = null; islandSave(ch, I);
      ch.sessions.push({ start: now() - 60000, end: now(), mode: 'island', items: 1, correct: res.correct && v.tries === 0 ? 1 : 0 }); if (ch.sessions.length > 200) ch.sessions.shift(); save();
      if (res.correct) { sfx('correct'); setTimeout(() => sfx('berimbau'), 260); react('capo'); celebrate({ small: true, badges: [] }); }
      render(); speak(v.fb.text + ' ' + USE_HEAD + ' ' + Q.real); return;
    }
    v.tries++; v.entry = ''; v.fb = { ok: false, text: 'A clue! Look at your build and count again. Try again.' }; sfx('clue'); react('tilt'); render(); speak(v.fb.text);
  }
  const makerBadges = (ch) => E.MAKER_BADGES.map((b) => ({ id: b.id, name: b.name, how: b.how, got: !!b.test(islandData(ch), ch) }));
  function islandKey(e) {
    const t = e.target.closest && e.target.closest('.it-tile'); if (!t || view.name !== 'island') return false;
    const r = Number(t.dataset.r), c = Number(t.dataset.c), mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (mv) { e.preventDefault(); const rtl = document.documentElement.dir === 'rtl' && mv[1] ? -1 : 1; const nr = Math.max(0, Math.min(E.ISLAND_H - 1, r + mv[0])), nc = Math.max(0, Math.min(E.ISLAND_W - 1, c + mv[1] * rtl)); view.isl.cur = [nr, nc]; app.querySelectorAll('.it-tile').forEach((x) => x.setAttribute('tabindex', '-1')); const n = app.querySelector(`.it-tile[data-r="${nr}"][data-c="${nc}"]`); if (n) { n.setAttribute('tabindex', '0'); n.focus(); } return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const keep = view.isl.tool; view.isl.tool = 'erase'; islandTap(r, c); view.isl.tool = keep; render(); focusTile(r, c); return true; }
    return false;
  }
