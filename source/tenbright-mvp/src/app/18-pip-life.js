  // ---------- small shared pieces ----------
  // ---------- Pip's life: one character rig with moods, one-shot reactions, accessories ----------
  // Pip is Tenbright's superhero kid (art in src/art/pip-hero*). Every Pip on every screen comes from pipChar, so he is
  // always the same. Named groups that CSS moves: p-float (hover), p-body (one-shot reactions such as the capoeira
  // combos), p-pose (mood stance), p-talk (bobs while his voice plays), p-lid (blink). See docs/animation-system.md.
  const PIP_LABEL = { idle: 'Pip the superhero', wave: 'Pip the superhero, waving', think: 'Pip the superhero, thinking', point: 'Pip the superhero, pointing at the picture', cheer: 'Pip the superhero, cheering', proud: 'Pip the superhero, looking proud', encourage: 'Pip the superhero, cheering you on', curious: 'Pip the superhero, curious', surprised: 'Pip the superhero, amazed', dance: 'Pip the superhero, doing capoeira', piano: 'Pip the superhero, playing the piano', fly: 'Pip the superhero, flying' };
  const FX = { react: null, phase0: (typeof performance !== 'undefined' ? performance.now() : 0) };
  // a reaction plays once on the next render, then is spent (re-renders while typing never replay it)
  function react(kind) {
    // every correct answer gets a capoeira combo; three different ones keep it fresh
    if (kind === 'capo') { FX.capo = ((FX.capo || Math.floor(Math.random() * 3)) % 3) + 1; kind = 'capo' + FX.capo; }
    FX.react = { kind, fresh: true };
  }
  const reactNow = () => (FX.react && FX.react.fresh ? FX.react.kind : '');
  // where things sit on the hero, in the 210 x 200 viewBox (image: x 54.2, y 2, 101.5 x 196)
  const HERO = { lx: 111.8, ly: 45.4, rx: 135.3, ry: 53.8, neck: [110, 81] };
  const PIP_ACC = {
    cap: '<g class="p-acc"><path d="M99 13 Q100 -9 118 -10 Q136 -9 137 13 Z" fill="#E0623C" stroke="#A33A36" stroke-width="1.6" stroke-linejoin="round"></path><path d="M134 11 Q150 10 156 16 L136 16 Z" fill="#A33A36"></path><circle cx="118" cy="-10" r="3.4" fill="#FFD27A"></circle></g>',
    hat: '<g class="p-acc"><path d="M101 15 L119 -22 L136 15 Z" fill="#2D6FD1" stroke="#1C4FA8" stroke-width="1.5" stroke-linejoin="round"></path><path d="M107 3 L131 3 M112 -9 L126 -9" stroke="#FFD27A" stroke-width="4" stroke-linecap="round"></path><circle cx="119" cy="-23" r="6" fill="#FFD27A"></circle></g>',
    bowtie: '<g class="p-acc"><path d="M97 76 L110 81 L97 87 Z M123 76 L110 81 L123 87 Z" fill="#D9534F" stroke="#A33A36" stroke-width="1.6" stroke-linejoin="round"></path><circle cx="110" cy="81" r="3.6" fill="#A33A36"></circle></g>',
    scarf: '<g class="p-acc"><path d="M94 74 Q112 86 131 76 L132 85 Q112 97 93 83 Z" fill="#1F8A5B"></path><path d="M99 84 L92 106 L101 108 L107 87 Z" fill="#1F8A5B"></path><path d="M95 99 l9 2 M97 92 l9 2" stroke="#A6DDBF" stroke-width="2"></path></g>',
    glasses: `<g class="p-acc"><circle cx="${HERO.lx}" cy="${HERO.ly}" r="10.5" fill="#FFFFFF" fill-opacity=".14" stroke="#1E2A3B" stroke-width="2.6"></circle><ellipse cx="${HERO.rx}" cy="${HERO.ry}" rx="7.5" ry="10" fill="#FFFFFF" fill-opacity=".14" stroke="#1E2A3B" stroke-width="2.6"></ellipse><path d="M122 47 Q125 46 128 49" stroke="#1E2A3B" stroke-width="2.4" fill="none"></path></g>`,
    flower: '<g class="p-acc">' + [0, 72, 144, 216, 288].map((a) => `<circle cx="${(141 + 6.5 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(14 + 6.5 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="5" fill="#F7A8C4"></circle>`).join('') + '<circle cx="141" cy="14" r="4" fill="#FFD27A"></circle></g>',
    crown: '<g class="p-acc"><path d="M100 14 L100 -3 L109 6 L118 -10 L127 6 L136 -3 L136 14 Z" fill="#FFD27A" stroke="#F4A425" stroke-width="2" stroke-linejoin="round"></path><circle cx="118" cy="7" r="3" fill="#2D6FD1"></circle><circle cx="106" cy="10" r="2.2" fill="#D9534F"></circle><circle cx="130" cy="10" r="2.2" fill="#1F8A5B"></circle></g>'
  };
  const star = (cx, cy, r, fill) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${fill}"></path>`; };
  const PIANO = '<g class="p-piano" transform="translate(16 22) scale(.85)"><path d="M8 128 Q8 116 24 116 L150 116 Q196 116 202 142 L202 156 Q200 166 186 166 L22 166 Q8 166 8 152 Z" fill="#14161C"></path><path d="M14 120 L196 120" stroke="#2E323C" stroke-width="2"></path>'
    + '<rect x="18" y="122" width="170" height="16" rx="2" fill="#FFFFFF"></rect>' + Array.from({ length: 16 }, (_, i) => `<path d="M${(18 + i * 10.6).toFixed(1)} 122 v16" stroke="#C9CDD6" stroke-width="1"></path>`).join('')
    + [1, 2, 4, 5, 6, 8, 9, 11, 12, 13, 15].map((i) => `<rect class="p-key" x="${(18 + i * 10.6 - 3).toFixed(1)}" y="122" width="6" height="9.5" rx="1" fill="#14161C"></rect>`).join('')
    + '<path d="M30 166 v26 M178 166 v26" stroke="#14161C" stroke-width="5" stroke-linecap="round"></path><path d="M150 116 Q186 112 196 132" stroke="#3A3F4B" stroke-width="2" fill="none"></path></g>';
  function pipChar(size, mood, opts) {
    opts = opts || {};
    mood = PIP_LABEL[mood] ? mood : 'idle';
    const ch = opts.look === undefined ? (typeof child === 'function' && S.activeChild ? child() : null) : null;
    const look = opts.look || (ch && ch.look) || {};
    const acc = PIP_ACC[look.acc] ? look.acc : '';
    const face = look.face || 'grin';
    const lid = (cx, cy, rx, ry, cls) => `<ellipse class="${cls || 'p-lid'}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2758DA"></ellipse>`;
    let eyes = lid(HERO.lx, HERO.ly, 7.9, 7.2) + lid(HERO.rx, HERO.ry, 4.6, 6.6);
    if ((mood === 'cheer' || mood === 'dance') && face === 'stars') eyes = star(HERO.lx, HERO.ly, 9.5, '#FFC93C') + star(HERO.rx, HERO.ry, 7.5, '#FFC93C');
    else if ((mood === 'cheer' || mood === 'dance') && face === 'wink') eyes = lid(HERO.lx, HERO.ly, 7.9, 7.2, 'p-shut') + `<path d="M104.5 46 Q111.8 40 119 46" stroke="#1E2A3B" stroke-width="2.4" fill="none" stroke-linecap="round"></path>` + lid(HERO.rx, HERO.ry, 4.6, 6.6);
    const spark = (x, y, s) => `<path class="p-sp" d="M${x} ${y} l${3 * s} ${7 * s} ${7 * s} ${3 * s} -${7 * s} ${3 * s} -${3 * s} ${7 * s} -${3 * s} -${7 * s} -${7 * s} -${3 * s} ${7 * s} -${3 * s} z" fill="#FFD27A"></path>`;
    const note = (x, y) => `<g class="p-note"><path d="M${x} ${y} v-16 l11 -3 v16" stroke="#FFD27A" stroke-width="2.6" fill="none"></path><circle cx="${x - 2.5}" cy="${y}" r="4" fill="#FFD27A"></circle><circle cx="${x + 8.5}" cy="${y - 3}" r="4" fill="#FFD27A"></circle></g>`;
    const extra = {
      think: '<g class="p-bub"><circle cx="152" cy="30" r="4.5" fill="#FFF9EF"></circle><circle cx="165" cy="17" r="6.5" fill="#FFF9EF"></circle><circle cx="182" cy="1" r="9.5" fill="#FFF9EF"></circle></g>',
      point: '<g class="p-ptr"><path class="p-sp" d="M58 62 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1 z" fill="#FFD27A" stroke="#F4A425" stroke-width="2" stroke-linejoin="round"></path></g>',
      wave: '<path class="p-wv" d="M52 60 q-8 6 -4 16 M42 54 q-10 8 -6 20" stroke="#FFD27A" stroke-width="3" fill="none" stroke-linecap="round"></path>',
      cheer: spark(30, 30, 1) + spark(172, 26, 1) + spark(26, 140, 1) + spark(178, 140, 1),
      proud: '<g class="p-rays"><path d="M118 -12 v10 M60 14 l8 7 M176 14 l-8 7 M40 70 h11 M170 70 h11" stroke="#FFD27A" stroke-width="3.5" stroke-linecap="round"></path></g>',
      encourage: '<path class="p-heart" d="M168 52 c-6 -10 -20 -4 -14 8 l14 13 l14 -13 c6 -12 -8 -18 -14 -8 z" fill="#F08BA0"></path>',
      curious: '<text class="p-q" x="160" y="40" font-size="34" font-weight="800" fill="#FFD27A" font-family="ui-rounded, Nunito, sans-serif">?</text>',
      surprised: '<text class="p-q" x="162" y="40" font-size="36" font-weight="800" fill="#FFD27A" font-family="ui-rounded, Nunito, sans-serif">!</text>',
      dance: '<g class="p-notes">' + note(36, 52) + note(168, 36) + '</g>',
      piano: '<g class="p-notes">' + note(30, 60) + note(176, 44) + note(160, 82) + '</g>',
      fly: '<g class="p-trail"><path d="M150 96 h50 M156 110 h40 M150 124 h48" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"></path></g>'
    }[mood] || '';
    // animation phase continues across re-renders, so Pip never jumps when the screen is redrawn
    const t = ((performance.now() - FX.phase0) / 1000).toFixed(2);
    const blink = (2.1 + ((size * 7 + mood.length * 13) % 23) / 10).toFixed(1);
    const label = opts.label || PIP_LABEL[mood];
    const rk = opts.react === undefined ? '' : opts.react;
    const u = 'pip' + (FX.uid = (FX.uid || 0) + 1);
    const body = `<g class="p-talk"><image href="art/pip-hero.webp" x="54.2" y="2" width="101.5" height="196" preserveAspectRatio="xMidYMid meet"></image><g class="p-eyes">${eyes}</g>${acc ? PIP_ACC[acc] : ''}</g>`;
    return `<svg class="pip mood-${mood}${rk ? ' r-' + rk : ''}" width="${size}" height="${size}" viewBox="0 0 210 200" style="--ph:-${t}s;--bk:-${(t * 1 + +blink).toFixed(2)}s" ${opts.hidden ? 'aria-hidden="true"' : `role="img" aria-label="${label}"`}>
      <defs><radialGradient id="${u}g"><stop offset="0" stop-color="#FFE3A3" stop-opacity=".55"></stop><stop offset=".6" stop-color="#F4A425" stop-opacity=".14"></stop><stop offset="1" stop-color="#F4A425" stop-opacity="0"></stop></radialGradient></defs>
      <ellipse class="p-glow" cx="105" cy="104" rx="92" ry="98" fill="url(#${u}g)"></ellipse>
      <ellipse class="p-shadow" cx="105" cy="197" rx="44" ry="5" fill="#000000" fill-opacity=".18"></ellipse>
      <g class="p-float"><g class="p-body"><g class="p-pose">${body}</g></g></g>
      ${mood === 'piano' ? PIANO : ''}
      <g class="p-extra">${extra}</g>
    </svg>`;
  }
  const pipSvg = (size, mood, opts) => pipChar(size, mood || 'idle', opts);
