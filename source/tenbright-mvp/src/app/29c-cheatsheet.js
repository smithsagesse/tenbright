  // ---------- Cheat sheets (owner, Dec 11, 2026: "a cheat sheet hack for each individual subject ... easily accessible and
  // printable") ----------
  // One printable page per subject (the 11 places on the map) and grade: every skill's hack (its strategy line from
  // content.js, already in every language), a short worked example from the engine (fixed seed, so a sheet prints the same
  // each time) and the Number Hacks that subject teaches. Opened from the subject's map card and from the grown-ups page;
  // printed like a worksheet (the browser's print window, or a file on the family link). Nothing is stored.
  const CS_SEED = 20261211;
  const csSkills = (region, grade) => E.SKILL_ORDER.filter((id) => E.SKILLS[id].region === region && E.gradeOf(id) === grade && !E.SKILLS[id].strategy);
  const csGrades = (region) => [1, 2, 3, 4, 5].filter((g) => csSkills(region, g).length);
  function csExample(id) {
    const r = E.makeRng(CS_SEED + id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 100000);
    // every step is printed: an example with a step left out does not add up (content review W4, Dec 23, 2026)
    let best = null;
    for (let k = 0; k < 40; k++) {
      const it = E.generate(id, r);
      if (it.format === 'build' || !(it.steps || []).length || it.prompt.length > 90) continue;
      if (!best || it.steps.length < best.steps.length) best = it;
      if (best.steps.length <= 4) break;
    }
    return best && { prompt: wbAsk(best.prompt), sign: wbIsSign(best) ? [best.a, best.b] : null, steps: best.steps, it: best };
  }
  function cheatSheetPlan(region, grade) {
    const ids = csSkills(region, grade), seen = new Set(), ways = [];
    ids.forEach((id) => { const w = E.SKILL_WAY[id]; if (w && !seen.has(w)) { seen.add(w); ways.push({ name: E.WAYS[w].name, why: E.WAYS[w].why }); } });
    return { region, grade, rows: ids.map((id) => ({ id, name: E.SKILLS[id].name, hack: (C[id] || {}).strategy || '', ex: csExample(id) })), ways };
  }
  function cheatSheetHtml(p) {
    const R = regionInfo(p.region);
    const rows = p.rows.map((x) => `<li class="cs-row"><p class="cs-name"><b>${esc(x.name)}</b></p><p class="cs-hack">${esc(x.hack)}</p>${x.ex ? `<p class="cs-ex"><span class="cs-tag">Example</span>: <span>${escM(x.ex.prompt)}</span>${x.ex.sign ? ` <span class="num">${escM(String(x.ex.sign[0]))} <span class="ws-ring" aria-label="missing sign"></span> ${escM(String(x.ex.sign[1]))}</span>` : ''} ${wbNeedsPic(x.ex.it) ? '</p>' + wbPicBox(x.ex.it) + '<p class="cs-ex">' : ''}${x.ex.steps.map((s) => ` <span aria-hidden="true">→</span> <span class="num">${escM(s)}</span>`).join('')}</p>` : ''}</li>`).join('');
    const ways = p.ways.length ? `<section class="ws-sec cs-ways"><h3>Number Hacks</h3><ul>${p.ways.map((w) => `<li><b>${esc(w.name)}</b>: <span>${esc(w.why)}</span></li>`).join('')}</ul>${p.grade <= 2 ? '<p class="ws-note">Fingers and beans are good helpers.</p>' : ''}</section>` : '';
    return `<article class="ws-page cs-page" aria-label="Cheat sheet">
      <header class="ws-head"><div class="ws-brand"><b data-notr>Tenbright</b> <span>Cheat sheet</span></div><div class="ws-meta"><span>Grade ${p.grade}</span></div></header>
      <h2 class="ws-title">${esc(R.name || p.region)}</h2>
      ${ways}
      <section class="ws-sec"><h3>A hack for every skill</h3><ol class="cs-list">${rows}</ol></section>
      <footer class="ws-foot"><span>Tenbright · Cheat sheet · Grade ${p.grade}</span></footer>
    </article>`;
  }
  function csOpen(region, grade, adult) {
    const gs = csGrades(region), ch = child(), want = grade || (ch && ch.grade) || gs[0];
    view = { name: 'cheat', cs: { region, grade: gs.includes(+want) ? +want : gs.reduce((a, g) => (Math.abs(g - want) < Math.abs(a - want) ? g : a), gs[0]), adult: !!adult, from: view.name, note: null } };
    render();
  }
  async function csPrint() {
    const host = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads').catch(() => null) : null;
    if (!host) { try { window.print(); } catch (err) { /* printing is not available here */ } return; }
    const c = view.cs;
    try {
      const html = (await wbFileHtml()).replace('<title>Tenbright worksheet</title>', '<title>Tenbright cheat sheet</title>');
      await host.save({ filename: 'tenbright-cheat-sheet-' + c.region + '-grade-' + c.grade + '.html', data: html });
      c.note = 'file';
    } catch (err) { c.note = err && err.code === 'declined' ? null : 'nofile'; }
    render();
  }
  VIEWS.cheat = function () {
    const c = view.cs, gs = csGrades(c.region);
    const gb = gs.map((g) => `<button class="kbtn" data-act="csGrade" data-g="${g}" aria-pressed="${c.grade === g}">Grade ${g}</button>`).join('');
    const note = c.note === 'file' ? '<p class="wb-note" role="status">The cheat sheet is saved as a file. Open it to print.</p>' : c.note === 'nofile' ? '<p class="wb-note" role="status">This page cannot print here. Open Tenbright in a browser to print.</p>' : '';
    return `<main class="stage wb-main">
      <div class="topbar wb-controls"><button class="kbtn" data-act="csBack">${icoBack} Back</button><h1 style="font-size:22px;margin:0">Cheat sheet</h1><span style="width:64px"></span></div>
      <section class="panel wb-controls wb-panel">
        <p class="wb-lead">${c.adult ? 'For the grown-up: print this page, or save it as a PDF.' : 'Ask a grown-up to print this page. Keep it next to you while you practice.'}</p>
        ${gs.length > 1 ? `<div class="row wb-levels" role="group" aria-label="Grade">${gb}</div>` : ''}
        ${nhIs(c.region, c.grade) ? nhChoice() : ''}
        <div class="row"><button class="kbtn big" data-act="csPrint">Print or save as PDF</button></div>${note}
      </section>
      <div class="wb-sheets">${wbZh(nhIs(c.region, c.grade) && !nhShort() ? numberHacksHtml() : cheatSheetHtml(cheatSheetPlan(c.region, c.grade)))}</div>
    </main>`;
  };
  // the grown-ups page: every subject's cheat sheet, one tap away
  function cheatCardHtml() {
    return `<section class="card cs-card"><span class="eyebrow">Cheat sheets</span><p>A printable reminder of the hacks for each subject, by grade. Print one and keep it next to your child.</p>
      <div class="row cs-subjects">${REGIONS.filter((r) => csGrades(r.id).length).map((r) => `<button class="kbtn" data-act="csOpen" data-region="${r.id}" data-adult="1">${esc(r.name)}</button>`).join('')}</div></section>`;
  }
