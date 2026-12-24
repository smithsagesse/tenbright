  // ---------- The Tenbright Discovery Universe (owner, Nov 28, 2026): every place on the map says what it teaches ----------
  // Three categories, only where the app has real lessons (no percentages, bonds, banking, science or technology yet).
  // Each destination: subject, a short child-friendly line, a real-life line, its guide and a picture of its subject.
  // The topics on its discovery card come from the engine (skill names), the adventures or the games, never invented.
  const DEST_CATS = [
    { id: 'math', name: 'Mathematics', sub: 'Numbers, shapes, measuring and time' },
    { id: 'money', name: 'Money Smarts', sub: 'Save, Spend, and Run Your Own Shop!' },
    { id: 'think', name: 'Thinking and Exploring', sub: 'Think, Play, and Solve Problems!' }
  ];
  const DEST = {
    meadows: { cat: 'math', subject: 'Counting and Place Value', desc: 'Count, build and read numbers!', real: 'Read big numbers on signs, prices and scoreboards.' },
    river: { cat: 'math', subject: 'Addition and Subtraction', desc: 'See how numbers come together and come apart!', real: 'Add up scores and find how many are left.' },
    orchard: { cat: 'math', subject: 'Multiplication and Division', desc: 'Discover the power of equal groups!', real: 'Count things in rows and share snacks fairly.' },
    falls: { cat: 'math', subject: 'Fractions', desc: 'Explore how a whole splits into equal parts!', real: 'Share a pizza or follow a recipe.' },
    docks: { cat: 'math', subject: 'Decimals', desc: 'Sail past the ones place into tenths and hundredths!', real: 'Read prices like $2.50 and race times.' },
    shapes: { cat: 'math', subject: 'Geometry', desc: 'Discover shapes, angles and grids with Zuri!', real: 'Spot shapes in buildings and read maps.', guide: 'zuri' },
    shapelab: { cat: 'math', subject: 'Shapes, Hands On', desc: 'Find, sort, match, build and turn shapes with Zuri!', real: 'Spot shapes in signs, boxes, tiles and buildings.', guide: 'zuri', act: 'shapeLab' },
    workshop: { cat: 'math', subject: 'Measurement', desc: 'Measure lengths and find perimeter and area with Zuri!', real: 'Measure a room, a garden or a drawing.', guide: 'zuri' },
    clock: { cat: 'math', subject: 'Time', desc: 'Read clocks and find how much time has passed!', real: 'Know when lunch or the bus is coming.' },
    village: { cat: 'math', subject: 'Patterns and Mystery Numbers', desc: 'Solve mystery numbers, patterns and Pip’s puzzles!', real: 'You find patterns and work out what is missing.' },
    market: { cat: 'money', subject: 'Money Math and Business Math', desc: 'Count coins, make change and work with prices!', real: 'Pay at a shop and check your change.' },
    adventures: { cat: 'money', subject: 'Saving, Spending and Business', desc: 'Run a pretend lemonade stand and save for a goal!', real: 'You save, you spend, and shops sell.', go: 'adventures' },
    bridge: { cat: 'think', subject: 'Problem Solving', desc: 'Turn stories into math and solve real problems!', real: 'Plan a party or share things fairly.' },
    island: { cat: 'think', subject: 'Building and Inventing', desc: 'Build your own island with Zuri and Pip!', real: 'Builders, farmers and designers plan with math before they build.', act: 'islandOpen' },
    lab: { cat: 'think', subject: 'Building with Math', desc: 'Build a bridge, a house, a garden and a lemonade stand!', real: 'Builders and shop owners use math like this.', go: 'buildlab' },
    games: { cat: 'think', subject: 'Thinking Puzzles and Math in Your Head', desc: 'Play math games and race with Pip and Zuri!', real: 'You look for patterns and work out what is missing.', go: 'games' },
    line: { cat: 'think', subject: 'Number Sense', desc: 'Guess where numbers live on a number line!', real: 'You see about how big a number is.', act: 'lineStart' }
  };
  const DEST_NAME = { shapelab: 'Shape Lab', adventures: 'Money Adventures', island: 'Maker Island', lab: 'Build Lab', games: 'Math Games', line: 'Number Line' };
  const destName = (id) => DEST_NAME[id] || (REGIONS.find((r) => r.id === id) || {}).name || id;
  // the money adventures by what they teach (investing stories show only when a grown-up turns them on)
  const ADV_GROUPS = [
    ['Saving and budgeting', ['piggy', 'kite', 'jar', 'twenty', 'shopping']],
    ['Spending wisely', ['shelf', 'change', 'better', 'split', 'cents', 'prices']],
    ['Running a business', ['stall', 'lemonade', 'pricetest', 'rainy', 'bulk']],
    ['Growing money and investing', ['growth', 'early', 'company', 'dividend', 'updown', 'twoshops']]
  ];
  // pictures of each subject: drawn here, or the app's own 3D-style object art (art/obj, Microsoft Fluent Emoji, MIT)
  const oimg = (k, w, x, y) => `<img class="da-img" src="art/obj/${k}.svg" alt="" width="${w}" height="${w}" style="left:${x}%;top:${y}%;width:${w}%" decoding="async" draggable="false">`;
  const DEST_ART = {
    meadows: '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#0B3D25" stroke-width="2">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<rect x="18" y="${12 + i * 7.2}" width="13" height="7" fill="#7EE2A8"></rect>`).join('') + [0, 1, 2].map((i) => `<rect x="${40 + i * 12}" y="76" width="9" height="9" fill="#FFD45E"></rect>`).join('') + '</g><text x="66" y="52" text-anchor="middle" font-size="26" font-weight="800" fill="#FFFFFF">123</text></svg>',
    river: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M6 80 Q28 70 50 80 T94 80" fill="none" stroke="#9FD3FF" stroke-width="5" stroke-linecap="round"></path><text x="22" y="56" font-size="30" font-weight="800" fill="#FFD45E">2</text><text x="40" y="54" font-size="28" font-weight="800" fill="#FFFFFF">+</text><text x="60" y="56" font-size="30" font-weight="800" fill="#7EE2A8">3</text><text x="44" y="30" font-size="26" font-weight="800" fill="#FF9AB5">−</text></svg>',
    orchard: '<svg viewBox="0 0 100 100" aria-hidden="true">' + [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${22 + c * 15}" cy="${30 + r * 18}" r="6" fill="#FF6B6B" stroke="#7A1E1E" stroke-width="1.5"></circle>`).join('')).join('') + '<text x="84" y="50" text-anchor="middle" font-size="28" font-weight="800" fill="#FFD45E">×</text><text x="84" y="80" text-anchor="middle" font-size="26" font-weight="800" fill="#FFFFFF">÷</text></svg>',
    falls: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="44" cy="52" r="32" fill="#FFF3DA" stroke="#0B3D45" stroke-width="3"></circle><path d="M44 52 L44 20 A32 32 0 1 1 12 52 Z" fill="#F4A425" stroke="#0B3D45" stroke-width="3"></path><path d="M44 20 V84 M12 52 H76" stroke="#0B3D45" stroke-width="3"></path><text x="86" y="40" text-anchor="middle" font-size="18" font-weight="800" fill="#FFFFFF">3</text><path d="M78 46 H94" stroke="#FFFFFF" stroke-width="3"></path><text x="86" y="66" text-anchor="middle" font-size="18" font-weight="800" fill="#FFFFFF">4</text></svg>',
    docks: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 66 H82 L72 82 H28 Z" fill="#C97B3E" stroke="#5A3214" stroke-width="2.5"></path><path d="M50 14 V66 M50 18 L76 58 H50" fill="#FFFFFF" stroke="#E9EEF8" stroke-width="2"></path><text x="32" y="56" text-anchor="middle" font-size="24" font-weight="800" fill="#FFD45E">0.5</text><path d="M6 88 Q28 80 50 88 T94 88" fill="none" stroke="#9FD3FF" stroke-width="4" stroke-linecap="round"></path></svg>',
    shapes: '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="dsph" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#FFE8F0"></stop><stop offset="1" stop-color="#D23B74"></stop></radialGradient></defs><path d="M14 44 L34 34 L54 44 L54 68 L34 78 L14 68 Z" fill="#5FD0FF" stroke="#0B3D5A" stroke-width="2"></path><path d="M14 44 L34 54 L54 44 M34 54 V78" fill="none" stroke="#0B3D5A" stroke-width="2"></path><path d="M14 44 L34 54 L34 78 L14 68 Z" fill="#3BA8DE"></path><circle cx="72" cy="66" r="15" fill="url(#dsph)"></circle><path d="M66 14 L86 46 L46 46 Z" fill="#FFD45E" stroke="#7A5A00" stroke-width="2"></path></svg>',
    workshop: oimg('ruler', 70, 15, 18),
    clock: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="36" fill="#FFFDF6" stroke="#3A1E46" stroke-width="5"></circle>' + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(50 + 28 * Math.sin(a)).toFixed(1)}" cy="${(52 - 28 * Math.cos(a)).toFixed(1)}" r="2.6" fill="#3A1E46"></circle>`; }).join('') + '<path d="M50 52 V30 M50 52 L66 60" stroke="#3A1E46" stroke-width="5" stroke-linecap="round"></path><circle cx="50" cy="52" r="4" fill="#E0623C"></circle></svg>',
    village: '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="45" y="10" width="10" height="8" rx="2" fill="#6B5A3A"></rect><path d="M34 20 H66 L60 58 H40 Z" fill="#FFD45E" stroke="#6B5A3A" stroke-width="3" stroke-linejoin="round"></path><rect x="36" y="58" width="28" height="7" rx="3" fill="#6B5A3A"></rect><text x="50" y="88" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF">? + 3 = 7</text></svg>',
    market: oimg('piggy-bank', 64, 4, 24) + '<img class="da-img da-coin" src="art/coin-quarter.webp" alt="" width="40" height="40" style="left:56%;top:12%;width:40%" decoding="async" draggable="false">',
    adventures: oimg('lemonade', 52, 4, 30) + oimg('chart-up', 50, 46, 10),
    bridge: oimg('book', 60, 6, 26) + '<svg viewBox="0 0 100 100" aria-hidden="true"><text x="78" y="44" text-anchor="middle" font-size="34" font-weight="800" fill="#FFD45E">?</text></svg>',
    island: '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="70" rx="44" ry="16" fill="#4FA3E3"></ellipse><path d="M14 66 Q50 44 86 66 Q50 80 14 66 Z" fill="#F6E7BF"></path><rect x="30" y="40" width="14" height="22" fill="#B9773A" stroke="#7A4A1E" stroke-width="2"></rect><rect x="46" y="48" width="12" height="14" fill="#A7B0BC" stroke="#6B7584" stroke-width="2"></rect><circle cx="68" cy="50" r="9" fill="#2E8B4E"></circle><rect x="66" y="56" width="4" height="8" fill="#7A4A1E"></rect><path d="M37 40 V24 L50 30 L37 34" fill="#FFD45E" stroke="#8A5A12" stroke-width="2"></path></svg>',
    shapelab: '<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="28,14 48,48 8,48" fill="#FFE7A3" stroke="#1E2A3B" stroke-width="4" stroke-linejoin="round"></polygon><circle cx="72" cy="32" r="18" fill="#F7C6D4" stroke="#1E2A3B" stroke-width="4"></circle><polygon points="50,58 66,52 82,58 82,84 66,90 50,84" fill="#BDEBE6" stroke="#1E2A3B" stroke-width="4" stroke-linejoin="round"></polygon><path d="M50 58 L66 64 L82 58 M66 64 V90" fill="none" stroke="#1E2A3B" stroke-width="3"></path><rect x="12" y="60" width="28" height="28" fill="#CFE6FF" stroke="#1E2A3B" stroke-width="4"></rect></svg>',
    lab: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 72 H90" stroke="#9FD3FF" stroke-width="5" stroke-linecap="round"></path><path d="M14 62 H86 M14 62 L26 38 L38 62 L50 38 L62 62 L74 38 L86 62 M26 38 H74" fill="none" stroke="#FFD45E" stroke-width="4" stroke-linejoin="round"></path><path d="M60 14 L74 14 L74 30 L60 30 Z" fill="#7EE2A8" stroke="#0B3D25" stroke-width="2"></path><path d="M57 16 L67 7 L77 16" fill="none" stroke="#FF8A65" stroke-width="3" stroke-linejoin="round"></path></svg>',
    games: oimg('game', 72, 14, 14),
    line: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M10 62 H90 M10 54 V70 M90 54 V70 M50 57 V67" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"></path><text x="10" y="86" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFFFF">0</text><text x="90" y="86" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFFFF">100</text><path d="M66 20 L76 20 L74 44 L68 44 Z" fill="#FFD45E" stroke="#6B5A3A" stroke-width="2.5"></path><path d="M71 46 V58" stroke="#FFD45E" stroke-width="3"></path></svg>'
  };
  const destArt = (id) => `<span class="dest-art da-${id}" aria-hidden="true">${DEST_ART[id] || ''}</span>`;
  const guideFace = (g) => `<img class="guide-face" src="art/${g === 'zuri' ? 'zuri' : 'pip'}-face.webp" alt="" width="160" height="160" decoding="async" draggable="false">`;

  // ---------- map destinations: tiles, and the discovery card a tap opens ----------
  const LIT = ['mastered', 'certified', 'placed'];
  const destShown = (id) => id !== 'adventures' || advOn();
  function destSkills(id, ch, fg) {
    const all = E.SKILL_ORDER.filter((x) => regionOf(x) === id);
    const onGrade = all.filter((x) => fg === 'all' || E.gradeOf(x) === fg);
    return { all, onGrade };
  }
  const advVisible = () => Object.keys(E.ADVENTURES).filter((a) => !E.ADVENTURES[a].investing || investOn());
  // the lantern to light first (owner's quality directive, Dec 24, 2026: a locked place says exactly what opens it). ids: skills
  // of which any one is enough; lit: it must be lit itself, not only open. Picks the closest and names a skill the child can do now
  function firstLantern(ch, ids, lit) {
    const isLit = (x) => LIT.includes(ch.skills[x].status); let best = null;
    ids.forEach((id) => { const todo = new Set(), walk = (x) => { if (todo.has(x) || isLit(x)) return; todo.add(x); E.SKILLS[x].prereqs.forEach(walk); }; if (lit) walk(id); else E.SKILLS[id].prereqs.forEach(walk); if (todo.size && (!best || todo.size < best.size)) best = todo; });
    return best ? [...best].find((x) => ch.skills[x].status !== 'locked') || null : null;
  }
  const lightFirst = (ch, ids, lit) => { const x = firstLantern(ch, ids, lit); return x ? `<span>Light this lantern first:</span> <span>${esc(E.SKILLS[x].name)}</span>` : 'Light more lanterns to open it.'; };
  const gameNeeds = (g) => E.GAMES[g].levels[0];
  // open, and the line under the title, for any destination
  // a place with nothing in the chosen grade says where its lessons are (owner's script edit, Dec 24, 2026)
  function notHere(id, fg) {
    const gs = E.SKILL_ORDER.filter((x) => regionOf(x) === id).map(E.gradeOf), up = gs.filter((g) => g > fg);
    return up.length && Math.min(...gs) > fg ? `<span>For Grade ${Math.min(...gs)} and up</span> · <span>Not part of Grade ${fg} yet.</span>` : `<span>Find it in Grade ${Math.max(...gs.filter((g) => g < fg))}.</span>`;
  }
  function destState(id, ch, fg) {
    if (REGIONS.some((r) => r.id === id)) {
      const { onGrade } = destSkills(id, ch, fg);
      if (!onGrade.length) return { open: false, none: true, sub: notHere(id, fg), ids: [] };
      const open = onGrade.some((x) => ch.skills[x].status !== 'locked');
      const lit = onGrade.filter((x) => LIT.includes(ch.skills[x].status)).length;
      const dim = onGrade.filter((x) => E.dueCheck(ch.skills[x], now())).length;
      return { open, ids: onGrade, sub: open ? `<span>${fg !== 'all' ? `Grade ${fg} · ` : ''}${lit} of ${onGrade.length} lanterns glowing</span>${dim ? ` · <span>${dim} to relight</span>` : ''}` : (fg !== 'all' ? `<span>Grade ${fg}</span> · ` : '') + lightFirst(ch, onGrade, false) };
    }
    if (id === 'adventures') { const n = openAdventures(ch).length, t = advVisible().length; return { open: n > 0, sub: n ? `${n} of ${t} adventures open` : lightFirst(ch, advVisible().filter((a) => E.ADVENTURES[a].needs.length === 1).map((a) => E.ADVENTURES[a].needs[0]), true) }; }
    if (id === 'island') { const I = islandData(ch), n = Object.keys(I.done || {}).length; return { open: true, sub: n ? `${n} of ${E.QUEST_ORDER.length} challenges done` : 'Start building!' }; }
    if (id === 'shapelab') { const n = E.SHAPE_ACT_ORDER.filter((x) => E.slOpen(ch.skills, x)).length; return { open: n > 0, sub: n ? `${n} of ${E.SHAPE_ACT_ORDER.length} activities open` : lightFirst(ch, E.SHAPE_ACT_ORDER.map((x) => E.SHAPE_ACTS[x].needs), false) }; }
    if (id === 'lab') { const t = Object.keys(E.PROJECTS), n = t.filter((x) => E.projectOpen(ch.skills, x)).length; return { open: true, sub: n ? `${n} of ${t.length} projects open` : lightFirst(ch, t.filter((x) => E.PROJECTS[x].needs.length === 1).map((x) => E.PROJECTS[x].needs[0]), true) }; }
    // the games list is always worth a look: it shows what each game needs
    if (id === 'games') { const g = Object.keys(E.GAMES), n = g.filter((x) => E.gameLevel(ch.skills, x)).length; return { open: true, sub: n ? `${n} of ${g.length} games unlocked!` : lightFirst(ch, [].concat(...g.filter((x) => E.GAMES[x].levels).map(gameNeeds)), true) }; }
    return { open: true, sub: 'A quick 1-minute warm-up!' };
  }
  function destTile(id, ch, fg) {
    const d = DEST[id], w = destWords(id, fg), st = destState(id, ch, fg), region = REGIONS.some((r) => r.id === id);
    // one calm meter per place: how much of it is lit (the card lists every skill with its own lantern)
    const litN = region ? st.ids.filter((x) => LIT.includes(ch.skills[x].status)).length : 0;
    const lanterns = region && st.ids.length ? `<span class="dest-meter" aria-hidden="true"><span style="width:${Math.round(100 * litN / st.ids.length)}%"></span></span>` : '';
    return `<button class="dest-tile ${region ? 'region ' : ''}${id} ${st.open ? '' : 'locked'} ${view.dest === id ? 'sel' : ''}" data-act="dest" data-id="${id}" aria-haspopup="dialog">
      ${destArt(id)}<span class="dest-body"><h3 class="cursive">${destName(id)}</h3><span class="twin" aria-hidden="true">${destName(id)}</span><span class="dest-subject">${w.tag}</span><span class="dest-desc">${w.l[0]}</span>${lanterns}<span class="sub">${st.sub}</span></span>${d.guide === 'zuri' ? `<span class="dest-guide">${guideFace('zuri')}</span>` : ''}
    </button>`;
  }
  const statusIco = (k) => `<span class="lantern-ico ${k === 'lit' ? '' : k === 'locked' ? 'locked' : 'dim'}" aria-hidden="true"></span><span class="sr-only">${k === 'lit' ? 'Lit' : k === 'locked' ? 'Not open yet' : 'Ready to learn'}</span>`;
  function destTopics(id, ch, fg) {
    if (REGIONS.some((r) => r.id === id)) {
      const { all, onGrade } = destSkills(id, ch, fg), ids = onGrade.length ? onGrade : all;
      return `<ul class="dest-topics">${ids.map((x) => { const k = ch.skills[x]; return `<li>${statusIco(LIT.includes(k.status) ? 'lit' : k.status === 'locked' ? 'locked' : 'open')}<span class="dt-name">${esc(E.SKILLS[x].name)}</span>${fg === 'all' ? `<span class="dt-grade">Grade ${E.gradeOf(x)}</span>` : ''}</li>`; }).join('')}</ul>`;
    }
    if (id === 'adventures') {
      const vis = new Set(advVisible());
      return ADV_GROUPS.map(([g, list]) => { const ids = list.filter((a) => vis.has(a)); return ids.length ? `<h4>${g}</h4><ul class="dest-topics">${ids.map((a) => `<li>${statusIco(advOpen(ch, a) ? 'open' : 'locked')}<span class="dt-name">${esc(E.ADVENTURES[a].name)}</span><span class="dt-grade">${esc(E.ADVENTURES[a].idea)}</span></li>`).join('')}</ul>` : ''; }).join('') + (investOn() ? '' : '<p class="hint-text">Investing stories: a grown-up can turn these on.</p>');
    }
    if (id === 'island') { const I = islandData(ch); return `<ul class="dest-topics">${E.QUEST_ORDER.map((x) => `<li>${statusIco((I.done || {})[x] ? 'lit' : E.questOpen(ch.skills, x) ? 'open' : 'locked')}<span class="dt-name">${esc(E.ISLAND_QUESTS[x].name)}</span><span class="dt-grade">${esc(E.SKILLS[E.ISLAND_QUESTS[x].open].name)}</span></li>`).join('')}</ul>`; }
    if (id === 'shapelab') return `<ul class="dest-topics">${E.SHAPE_ACT_ORDER.map((x) => `<li>${statusIco(E.slOpen(ch.skills, x) ? 'open' : 'locked')}<span class="dt-name">${esc(E.SHAPE_ACTS[x].name)}</span></li>`).join('')}</ul>`;
    if (id === 'lab') return `<ul class="dest-topics">${Object.keys(E.PROJECTS).map((x) => `<li>${statusIco(E.projectOpen(ch.skills, x) ? 'open' : 'locked')}<span class="dt-name">${esc(E.PROJECTS[x].name)}</span><span class="dt-grade">${esc(E.PROJECTS[x].idea)}</span></li>`).join('')}</ul>`;
    if (id === 'games') return `<ul class="dest-topics">${Object.keys(E.GAMES).map((g) => `<li>${statusIco(E.gameLevel(ch.skills, g) ? 'open' : 'locked')}<span class="dt-name">${esc(E.GAMES[g].name)}</span><span class="dt-grade">${esc(GAME_PURPOSE[g])}</span></li>`).join('')}</ul>`;
    return '<ul class="dest-topics"><li>' + statusIco('open') + '<span>Place numbers on a number line.</span></li><li>' + statusIco('open') + '<span>Find the place for 5 numbers.</span></li></ul>';
  }
  function destCard(id, ch, fg) {
    const d = DEST[id], w = destWords(id, fg), st = destState(id, ch, fg), cat = DEST_CATS.find((c) => c.id === d.cat);
    const go = !st.open ? `<p class="speech">${st.none ? st.sub : st.sub.replace(/^(<span>)?Grade \d+(<\/span>)? · /, '')}</p>`
      : REGIONS.some((r) => r.id === id) ? `<button class="kbtn big dest-go" data-act="region" data-region="${id}" data-autofocus>Start exploring</button>`
      : d.go ? `<button class="kbtn big dest-go" data-act="go" data-to="${d.go}" data-autofocus>Start exploring</button>`
      : `<button class="kbtn big dest-go" data-act="${d.act}" data-autofocus>Start exploring</button>`;
    return `<button class="dest-scrim" data-act="destClose" tabindex="-1" aria-label="Close"></button>
      <section class="dest-card dc-${d.cat}" role="dialog" aria-modal="true" aria-labelledby="dest-title">
        <div class="dest-card-head">${destArt(id)}<div><span class="dest-cat-chip">${cat.name}</span><h2 id="dest-title" class="cursive">${destName(id)}</h2><span class="twin" aria-hidden="true">${destName(id)}</span><p class="dest-subject">${w.tag}</p></div>${d.guide ? `<span class="dest-guide big">${guideFace(d.guide)}</span>` : ''}</div>
        <p class="dest-desc">${w.l.map((x) => `<span>${x}</span>`).join(' ')}</p>${w.b.length ? `<ul class="dest-list">${w.b.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
        <p class="dest-real"><b>In real life:</b> <span>${d.real}</span></p>
        <h3>What you will learn</h3>
        ${destTopics(id, ch, fg)}
        <div class="dest-actions">${go}${REGIONS.some((r) => r.id === id) && csGrades(id).length ? `<button class="kbtn" data-act="csOpen" data-region="${id}">Cheat sheet</button>` : ''}<button class="kbtn" data-act="say" data-text="${esc(destSay(id, fg))}">${icoSpeaker} Listen</button><button class="kbtn" data-act="destClose">Close</button></div>
      </section>`;
  }
