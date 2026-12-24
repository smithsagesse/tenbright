  // ---------- Zuri (owner, Nov 27, 2026): Pip's teammate, guide of Geometry Galaxy and the Measurement Workshop ----------
  // Art: art/zuri-hero.webp, cut out of the owner's image by tools/art/zuri.py. Her superpower, Shape Spark: she draws glowing
  // shapes in the air. The shapes are drawn here in code, so they stay sharp and can move (only when animation allows).
  // Like Pip she never mentions a computer, AI or the team (owner, Dec 10, 2026) and never claims to be a friend (hard rule 6).
  const ZURI = { met: false };
  const ZURI_HI = "Hi, I'm Zuri! I draw shapes with light. Let's measure and build together!";
  const zuriSkill = (id) => /^(GE|MS|DA)\d/.test(id || '');
  // the guide on screen now: Zuri for her skills (a "Fix Pip's mistake" question stays Pip's), Pip everywhere else
  // (on the welcome screen both say hello: view.voice is whose Hear button was tapped last)
  function guideId() {
    if (view.name === 'intro') return view.voice === 'zuri' ? 'zuri' : 'pip';
    if (view.name === 'learn' && session && zuriSkill(session.skill)) return 'zuri';
    if (view.name === 'shapelab' || view.name === 'shapeact') return 'zuri';
    if (view.name === 'item' && session && session.item && session.item.format !== 'mistake' && zuriSkill(session.item.skill)) return 'zuri';
    if ((view.name === 'game' || view.name === 'gameEnd') && session && session.game === 'zrace') return 'zuri';
    if ((view.name === 'game' || view.name === 'gameEnd') && session && session.project && E.PROJECTS[session.project].guide === 'zuri') return 'zuri';
    if (view.name === 'island') { const I = S.children && S.activeChild && child() ? islandData(child()) : null, id = (I && I.quest && I.quest.id) || (view.isl && view.isl.doneId); if (id && E.ISLAND_QUESTS[id].guide === 'zuri') return 'zuri'; }
    return 'pip';
  }
  // the sound of the move that is playing: a berimbau for Pip's capoeira, chimes for Zuri's light
  function moveSound() { sfx(guideId() === 'zuri' ? 'spark' : 'berimbau'); }
  const guideName = () => (guideId() === 'zuri' ? 'Zuri' : 'Pip');
  const ZURI_MOOD = { violin: 'violin', cheer: 'spark', proud: 'spark', dance: 'spark', wave: 'wave', encourage: 'calm', think: 'calm', curious: 'calm', point: 'point', idle: 'calm' };
  const sparkShape = (k) => k === 0 ? '<path d="M50 14 L84 74 L16 74 Z"></path>'
    : k === 1 ? '<rect x="22" y="22" width="56" height="56" rx="3"></rect>'
    : '<path d="M50 12 L83 31 L83 69 L50 88 L17 69 L17 31 Z"></path>';
  // Zuri's violin (owner, Nov 28, 2026), drawn over her picture in its own 620 x 1100 coordinates: the scroll in her raised
  // hand, the body under her chin, the bow across the strings by the bridge. The bow and the notes move only with motion on.
  const VIOLIN = '<svg class="zv-art" viewBox="0 0 620 1100" aria-hidden="true"><defs><linearGradient id="vwood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D98A3D"></stop><stop offset=".55" stop-color="#A4521A"></stop><stop offset="1" stop-color="#6E300C"></stop></linearGradient></defs>'
    + '<g transform="translate(398 442) rotate(-66)">'
    + '<path d="M0 -75 C40 -75 52 -55 46 -30 C42 -15 34 -8 34 0 C34 8 44 18 56 38 C66 70 40 92 0 92 C-40 92 -66 70 -56 38 C-44 18 -34 8 -34 0 C-34 -8 -42 -15 -46 -30 C-52 -55 -40 -75 0 -75 Z" fill="url(#vwood)" stroke="#4A2208" stroke-width="4"></path>'
    + '<path d="M-20 -6 c-6 10 6 18 0 30 M20 -6 c6 10 -6 18 0 30" fill="none" stroke="#2A1206" stroke-width="4" stroke-linecap="round"></path>'
    + '<rect x="-9" y="-205" width="18" height="160" rx="5" fill="#1E1410"></rect><circle cx="0" cy="-214" r="12" fill="#6E300C" stroke="#4A2208" stroke-width="3"></circle>'
    + '<path d="M-14 -196 h-10 M14 -196 h10 M-14 -180 h-10 M14 -180 h10" stroke="#2A1206" stroke-width="5" stroke-linecap="round"></path>'
    + '<rect x="-17" y="20" width="34" height="5" rx="2" fill="#F3E3C3"></rect><path d="M-14 58 h28 l-4 22 h-20 Z" fill="#1E1410"></path>'
    + '<path d="M-6 -200 V60 M-2 -200 V60 M2 -200 V60 M6 -200 V60" stroke="#F4EBDD" stroke-width="1.6"></path></g>'
    + '<g class="z-bow"><path d="M372 610 L488 372" stroke="#5A2E12" stroke-width="7" stroke-linecap="round"></path><path d="M380 606 L494 376" stroke="#F4EBDD" stroke-width="3"></path><rect x="362" y="596" width="22" height="30" rx="5" transform="rotate(26 373 611)" fill="#1E1410"></rect></g>'
    + '<g class="z-notes" fill="#FFD45E"><text x="120" y="250" font-size="70">♪</text><text x="60" y="380" font-size="56">♫</text><text x="170" y="150" font-size="52">♪</text></g></svg>';
  function zuriChar(size, mood) {
    const m = ZURI_MOOD[mood] || 'calm';
    const sparks = [0, 1, 2].map((k) => `<svg class="zs zs${k}" viewBox="0 0 100 100" aria-hidden="true">${sparkShape(k)}</svg>`).join('');
    return `<div class="zuri z-${m}" style="--zs:${size}px" aria-hidden="true"><img class="z-img" src="art/zuri-hero.webp" alt="" width="620" height="1100" decoding="async" draggable="false">${m === 'violin' ? VIOLIN : sparks}</div>`;
  }
  // the guide's figure: Pip's rig, or Zuri for her skills
  const guideChar = (size, mood, opts) => (guideId() === 'zuri' ? zuriChar(size, mood) : pipChar(size, mood, opts));
  const pipPose = (size, pose, opts) => pipChar(size, pose, opts);

