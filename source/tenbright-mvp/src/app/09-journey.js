  // ---------- The Tenbright Journey path (Dec 1, 2026): one path through every skill, built from what is already saved ----------
  // Grade by grade, place by place, each skill is a stone: lit, ready or not open yet. The next stop is the engine's own
  // recommendation (E.nextActivity, the same as Pip's idea). Shape Lab is a stone in Geometry Galaxy. Nothing new is stored
  // and the child never sees a count, a score or a percentage: only stones and names (hard rule; no streaks or points).
  const J_HI = 'This is your Tenbright Journey. Follow the stones, one step at a time. The glowing stone is your next stop.';
  function jStone(id) {
    const ch = child(), st = ch.skills[id]; if (!st || st.status === 'locked') return;
    if (E.dueCheck(st, now())) return startSession('check', id);
    if (['learning', 'practiced'].includes(st.status)) return startSession(st.learned ? 'practice' : 'learn', id);
    session = null; startSession('review', id);
  }
  function journeyPathHtml(ch) {
    const fg = focusOf(ch), na = E.nextActivity(ch.skills, now(), fg), grades = fg === 'all' ? [1, 2, 3, 4, 5] : [fg].concat([1, 2, 3, 4, 5].filter((g) => g !== fg));
    const stone = (id) => {
      const st = ch.skills[id], k = LIT.includes(st.status) ? (E.dueCheck(st, now()) ? 'dim' : 'lit') : st.status === 'locked' ? 'locked' : 'open', next = id === na.skill;
      const word = k === 'lit' ? 'Lit' : k === 'dim' ? 'Ready to relight' : k === 'locked' ? 'Not open yet' : 'Ready to learn';
      return `<li><button class="jp-stone jp-${k} ${next ? 'jp-next' : ''}" data-act="jStone" data-id="${id}" ${k === 'locked' ? 'disabled' : ''}><span class="lantern-ico ${k === 'lit' ? '' : k === 'locked' ? 'locked' : 'dim'}" aria-hidden="true"></span><span class="jp-name">${esc(E.SKILLS[id].name)}</span><span class="sr-only">, ${word}${next ? ', next stop' : ''}</span></button></li>`;
    };
    const lab = (g) => (g <= 2 ? `<li><button class="jp-stone jp-lab ${E.slOpen(ch.skills, 'detective') ? 'jp-open' : 'jp-locked'}" data-act="shapeLab" ${E.slOpen(ch.skills, 'detective') ? '' : 'disabled'}><span class="jp-lab-ico" aria-hidden="true">${SL_PIC('hexagon', { color: 'teal', size: 28 })}</span><span class="jp-name">Shape Lab</span></button></li>` : '');
    const stage = (g, open) => {
      const parts = REGIONS.map((R) => {
        const ids = E.SKILL_ORDER.filter((id) => regionOf(id) === R.id && E.gradeOf(id) === g);
        if (!ids.length) return '';
        return `<section class="jp-place"><h3>${esc(R.name)}</h3><ol class="jp-stones">${ids.map(stone).join('')}${R.id === 'shapes' ? lab(g) : ''}</ol></section>`;
      }).join('');
      return `<details class="jp-stage" ${open ? 'open' : ''}><summary><span class="jp-g">Grade ${g}</span></summary><div class="jp-trail">${parts}</div></details>`;
    };
    const idea = PIP_IDEA[na.kind].name;
    return `<section class="panel jp-next-card"><div class="pip-say"><div class="pip-fig">${pipPose(84, 'point', { react: reactNow() })}</div><div class="bubble"><p class="eyebrow">Your next stop</p><p class="speech"><b>${esc(E.SKILLS[na.skill].name)}</b></p><button class="kbtn big" data-act="pipIdea" data-autofocus>${idea}</button></div></div></section>
      ${grades.map((g, i) => stage(g, i === 0 || fg === 'all' && g === E.gradeOf(na.skill))).join('')}`;
  }
  const PATH_ART = '<svg width="96" height="80" viewBox="0 0 96 80" aria-hidden="true"><path d="M10 70 H40 V40 H70 V14" fill="none" stroke="#2D6FD1" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="70" r="8" fill="#2D6FD1"/><rect x="62" y="4" width="16" height="20" rx="5" fill="#FFD45E" stroke="#8A5A12" stroke-width="2.5"/></svg>';
  const SL_THUMB = {
    detective: () => `<span class="sl-th">${SL_PIC('triangle', { color: 'yellow', size: 48 })}${SL_PIC('circle', { color: 'pink', size: 48 })}${SL_PIC('square', { color: 'blue', size: 48 })}</span>`,
    sort: () => `<span class="sl-th">${SL_PIC('hexagon', { color: 'orange', size: 48 })}${SL_PIC('oval', { color: 'green', size: 48 })}</span>`,
    match: () => `<span class="sl-th">${SL_PIC('rhombus', { color: 'purple', size: 48 })}${SL_PIC('trapezoid', { color: 'teal', size: 48 })}</span>`,
    missing: () => `<span class="sl-th">${SL_PIC('circle', { color: 'blue', size: 40 })}${SL_PIC('square', { color: 'yellow', size: 40 })}<b>?</b></span>`,
    real: () => `<span class="sl-th">${SHP.svgObject('can', { size: 56 })}${SHP.svgObject('clock', { size: 56 })}</span>`,
    builder: () => `<span class="sl-th">${SHP.svgCompose('hexRhombuses', 2, { size: 64 })}</span>`,
    explorer: () => `<span class="sl-th">${SHP.svg3d('cube', { size: 60, show: { vertices: true } })}${SHP.svg3d('cone', { size: 60 })}</span>`,
    draw: () => '<span class="sl-th"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false"><polygon points="12,52 32,12 52,52" fill="#CFE6FF" stroke="#1E2A3B" stroke-width="4" stroke-linejoin="round"></polygon><g fill="#0052B5"><circle cx="12" cy="52" r="7"></circle><circle cx="32" cy="12" r="7"></circle><circle cx="52" cy="52" r="7"></circle></g></svg></span>'
  };
  const PATH_REAL = 'Robots, games and delivery drones follow steps like these.';
  function pathGrid(v) {
    const c = 44, x0 = 34, top = 10, N = E.PATH_SIZE, H = (N - 1) * c, X = (x) => x0 + x * c, Y = (y) => top + H - y * c;
    let g = '';
    for (let i = 0; i < N; i++) g += `<line x1="${X(i)}" y1="${top}" x2="${X(i)}" y2="${top + H}" stroke="#7C8490" stroke-width="${i ? 1 : 3}"></line><line x1="${x0}" y1="${Y(i)}" x2="${X(N - 1)}" y2="${Y(i)}" stroke="#7C8490" stroke-width="${i ? 1 : 3}"></line>` + svgT(X(i), top + H + 24, i, 15) + svgT(x0 - 18, Y(i) + 5, i, 15);
    v.pz.rocks.forEach(([rx, ry]) => { g += `<path d="M${X(rx) - 15} ${Y(ry) + 11} q4 -22 15 -24 q14 0 15 24 Z" fill="#8B8F99" stroke="${INK}" stroke-width="2"></path>`; });
    const [gx, gy] = v.pz.goal;
    g += `<g transform="translate(${X(gx)} ${Y(gy)})"><rect x="-9" y="-12" width="18" height="22" rx="5" fill="#FFD45E" stroke="#8A5A12" stroke-width="2.5"></rect><path d="M-6 -12 q6 -9 12 0" fill="none" stroke="#8A5A12" stroke-width="2.5"></path></g>`;
    if (v.res && v.at >= 0) {
      const pts = v.res.path.slice(0, v.at + 1);
      if (pts.length > 1) g += `<polyline points="${pts.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="none" stroke="#2D6FD1" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"></polyline>`;
    }
    const [px, py] = v.res && v.at >= 0 ? v.res.path[v.at] : [0, 0];
    g += `<circle cx="${X(px)}" cy="${Y(py)}" r="13" fill="#2D6FD1" stroke="#FFFFFF" stroke-width="3"></circle>` + svgT(X(px), Y(py) + 5, 'P', 14, 'fill="#FFFFFF"');
    const label = T('A grid from 0 to ' + (N - 1) + ' across and up. Pip starts at 0 across and 0 up. The lantern is at ' + gx + ' across and ' + gy + ' up.') + (v.pz.rocks.length ? ' ' + v.pz.rocks.map(([rx, ry]) => T('A rock at ' + rx + ' across and ' + ry + ' up.')).join(' ') : '');
    return `<svg class="mpic sq pl-grid" viewBox="0 0 ${x0 + H + 20} ${top + H + 36}" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  function openGrowthLab() {
    const ch = child(); if (!glOpen(ch)) return;
    view = { name: 'growlab', gl: (view.gl) || { mode: 'compound', start: 100, t: 1, years: 5 } };
    session = null; render(); const sim = E.growthSim(view.gl.mode, view.gl.start, view.gl.t, view.gl.years); speak(GL_SAY[sim.mode] + ' ' + glSummary(sim));
  }
  function glSet(k, v) {
    const g = Object.assign({}, view.gl); g[k] = k === 'mode' ? v : Number(v); view.gl = g;
    render(); const sim = E.growthSim(g.mode, g.start, g.t, g.years); speak((k === 'mode' ? GL_SAY[g.mode] + ' ' : '') + glSummary(sim));
  }
  function glChart(sim0) {
    // Jar A comes first in the bars, the key, the table and the words (the engine's a is Jar B)
    const sim = sim0.mode === 'compound' ? Object.assign({}, sim0, { rows: sim0.rows.map((r) => ({ y: r.y, a: r.b, b: r.a })) }) : sim0;
    const max = Math.max(...sim.rows.map((r) => Math.max(r.a.cents, r.b.cents))), [na, nb] = GL_NAMES[sim.mode];
    const bars = sim.rows.map((r) => `<div class="gl-col"><div class="gl-bars"><span class="gl-bar a" style="height:${Math.max(3, Math.round(100 * r.a.cents / max))}%"></span><span class="gl-bar b" style="height:${Math.max(3, Math.round(100 * r.b.cents / max))}%"></span></div><span class="gl-year">${r.y}</span></div>`).join('');
    const rounded = sim.rows.some((r) => !r.a.exact || !r.b.exact);
    return `<div class="gl-chart" aria-hidden="true">${bars}</div><p class="gl-axis" aria-hidden="true">Years</p>
      <div class="gl-key"><span><i class="gl-sw a"></i>${esc(GL_KEY[sim.mode][0])}</span><span><i class="gl-sw b"></i>${esc(GL_KEY[sim.mode][1])}</span></div>
      <table class="gl-table"><thead><tr><th scope="col">Year</th><th scope="col">${esc(na)}</th><th scope="col">${esc(nb)}</th></tr></thead><tbody>${sim.rows.map((r) => `<tr><th scope="row" class="num">${r.y}</th><td class="num">${usd(r.a.cents)}</td><td class="num">${usd(r.b.cents)}</td></tr>`).join('')}</tbody></table>
      ${rounded ? '<p class="hint-text">Amounts are rounded to the nearest cent.</p>' : ''}`;
  }
  function startGrowQuiz() {
    const g = view.gl, q = E.growthQuiz(g.mode, g.start, g.t);
    session = { mode: 'game', game: 'adventure', lab: 'growlab', gl: g, intro: q.intro, rounds: q.steps, i: 0, first: 0, tries: 0, picked: null, slices: [], entry: '', fb: null, start: Date.now(), ideaRight: null };
    view = { name: 'game', gl: g }; react('hello'); sfx('start'); render(); speak(q.intro + ' ' + q.steps[0].prompt);
  }
