  // ---------- Tenbright 2.0 Phase 8: parent dashboard v2 ----------
  // what each part of the map is for, in plain words (no outcome claims)
  const REGION_WHY = {
    meadows: 'Place value is how our number system works. Written adding, subtracting and multiplying all lean on it.',
    river: 'Adding and subtracting come up in almost every later topic, from money to fractions.',
    orchard: 'Multiplying and dividing are the base for fractions, area and most of Grades 4 and 5.',
    bridge: 'Word problems connect the math to real situations: choosing what to do, not only how to do it.',
    village: 'Patterns, expressions and mixed review keep skills connected and fresh.',
    falls: 'Fractions describe parts of a whole and lead to decimals and measurement.',
    docks: 'Decimals extend place value past the ones place and are used for money and measuring.',
    market: 'Counting money uses place value and adding in a setting children meet every day.',
    clock: 'Reading clocks and finding time passed use counting by 5s and the 60 minutes in an hour.',
    workshop: 'Measuring connects numbers to real lengths, and area is a picture of multiplying.',
    shapes: 'Shapes, angles and grids are the start of geometry and of reading graphs and maps.'
  };
  const WEEKS = 8;
  // per-week figures from what is already kept on this device: sessions, answers and when each lantern was lit
  function weekRows(ch, t) {
    const all = [];
    E.SKILL_ORDER.forEach((id) => (ch.skills[id].attempts || []).forEach((a) => { if ((a.kind || 'plain') === 'plain' && typeof a.at === 'number') all.push(a); }));
    return Array.from({ length: WEEKS }, (_, i) => {
      const from = t - (WEEKS - i) * 7 * E.DAY, to = t - (WEEKS - 1 - i) * 7 * E.DAY;
      const mins = Math.round(ch.sessions.filter((x) => x.start >= from && x.start < to).reduce((a, x) => a + (x.end - x.start), 0) / 60000);
      const ans = all.filter((a) => a.at >= from && a.at < to);
      const own = ans.length ? Math.round(100 * ans.filter((a) => a.hint <= 1).length / ans.length) : null;
      const lit = E.SKILL_ORDER.filter((id) => ch.skills[id].masteredAt && ch.skills[id].masteredAt < to).length;
      return { from, mins, n: ans.length, ownN: ans.filter((a) => a.hint <= 1).length, own, lit };
    });
  }
  function trendsHtml(ch, t) {
    const rows = weekRows(ch, t);
    if (!rows.some((r) => r.n || r.mins)) return `<section class="card"><span class="eyebrow">Over the last 8 weeks</span><p>Trends show here after a few practice sessions.</p></section>`;
    const day = (ms) => `<span data-notr>${new Date(ms).toLocaleDateString(I.HTML_LANG[lang()], { month: 'numeric', day: 'numeric' })}</span>`; // short, so 8 weeks fit on a phone
    const chart = (title, vals, fmt) => {
      const max = Math.max(1, ...vals.filter((v) => v != null));
      return `<div class="trend"><p class="trend-h">${title}</p><ol class="trend-bars">${vals.map((v, i) => `<li class="trend-col"><span class="trend-bar" style="height:${v == null ? 0 : Math.max(3, Math.round(56 * v / max))}px" aria-hidden="true"></span><span class="trend-v num">${v == null ? '–' : fmt(v)}</span><span class="trend-d">${day(rows[i].from)}</span></li>`).join('')}</ol></div>`;
    };
    // on their own: the last 2 weeks against the 2 weeks before, only when both have enough answers to mean something
    const pool = (rs) => rs.reduce((a, r) => ({ n: a.n + r.n, own: a.own + r.ownN }), { n: 0, own: 0 });
    const late = pool(rows.slice(-2)), early = pool(rows.slice(-4, -2));
    const cmp = late.n >= 5 && early.n >= 5 ? `<p class="trend-cmp">On their own: ${Math.round(100 * late.own / late.n)}% of answers in the last 2 weeks, ${Math.round(100 * early.own / early.n)}% in the 2 weeks before.</p>` : '';
    return `<section class="card"><span class="eyebrow">Over the last 8 weeks</span>${cmp}
      ${chart('Minutes of practice each week', rows.map((r) => r.mins), (v) => v)}
      ${chart('Answers on their own each week', rows.map((r) => r.own), (v) => v + '%')}
      ${chart('Lanterns lit, in all', rows.map((r) => r.lit), (v) => v)}
      <p class="hint-text">Each column is one week, starting on the date shown. On their own means right or wrong without a hint beyond the first nudge. A dash means no answers that week.</p></section>`;
  }
  // My Journey (Dec 1, 2026, after three expert reviews): what the child built and solved, newest first, drawn only from
  // what is already kept (ch.projects, ch.adventures, the island). No counts, scores, empty slots or dates: a record, not a checklist.
  function journeyHtml(ch) {
    const last = (list) => (list && list.length ? list[list.length - 1].at || 0 : 0);
    const built = Object.keys(E.PROJECTS).filter((id) => ((ch.projects || {})[id] || []).length).map((id) => ({ kind: 'proj', id, at: last(ch.projects[id]) }));
    const solved = Object.keys(E.ADVENTURES).filter((id) => ((ch.adventures || {})[id] || []).length).map((id) => ({ kind: 'adv', id, at: last(ch.adventures[id]) }));
    const I = islandData(ch), quests = E.QUEST_ORDER.filter((id) => (I.done || {})[id]);
    const byTime = (a, b) => b.at - a.at;
    if (!built.length && !solved.length && !quests.length) return `<section class="card journey"><span class="eyebrow">Things I made</span><p>When you finish a Build Lab project, a money adventure or a Maker Island challenge, it goes here.</p></section>`;
    const row = (pic, name, idea, btn) => `<li class="jy-item"><div class="jy-pic" aria-hidden="true">${pic}</div><div class="jy-txt"><b>${esc(name)}</b><p>${esc(idea)}</p><div class="row">${btn}<button class="kbtn" data-act="say" data-text="${esc(name + '. ' + idea)}">${icoSpeaker} Listen</button></div></div></li>`;
    const projRows = built.sort(byTime).map((x) => { const P = E.PROJECTS[x.id]; const pic = x.id === 'company' ? ADV_ART.lemonade : projPic(x.id, PROJ_SAMPLE[x.id], 9, false).replace(/<text[\s\S]*?<\/text>/g, ''); return row(pic, P.name, P.idea, E.projectOpen(ch.skills, x.id) ? `<button class="kbtn" data-act="projStart" data-id="${x.id}">Build it again</button>` : ''); }).join('');
    const isl = quests.length ? `<li class="jy-item"><div class="jy-pic" aria-hidden="true">${tileSvg('stone')}</div><div class="jy-txt"><b>Maker Island</b><ul class="jy-quests">${quests.map((id) => `<li>${esc(E.ISLAND_QUESTS[id].name)}</li>`).join('')}</ul><div class="row"><button class="kbtn" data-act="islandOpen">Go to the island</button></div></div></li>` : '';
    const advRows = solved.sort(byTime).map((x) => { const A = E.ADVENTURES[x.id]; return row(ADV_ART[x.id] || '', A.name, A.idea, advOpen(ch, x.id) ? `<button class="kbtn" data-act="advStart" data-id="${x.id}">Play it again</button>` : ''); }).join('');
    return `<section class="card journey"><span class="eyebrow">Things I made</span>
      ${projRows || isl ? `<h3>Things I built</h3><ul class="jy-list">${projRows}${isl}</ul>` : ''}
      ${advRows ? `<h3>Stories I solved</h3><ul class="jy-list">${advRows}</ul>` : ''}</section>`;
  }
  function mathRealLifeHtml(ch) {
    const done = Object.keys(E.ADVENTURES).filter((id) => ((ch.adventures || {})[id] || []).length);
    const next = Object.keys(E.ADVENTURES).filter((id) => !done.includes(id) && !advOpen(ch, id) && !E.ADVENTURES[id].investing).slice(0, 2);
    const names = (ids) => ids.map((s) => `<span>${esc(E.SKILLS[s].name)}</span>`).join(', ');
    return `<section class="card"><span class="eyebrow">Math in real life</span>
      ${done.length ? `<ul class="why-list">${done.map((id) => { const A = E.ADVENTURES[id], x = ch.adventures[id][ch.adventures[id].length - 1]; return `<li><b>${esc(A.name)}</b><p><span>${esc(A.idea)}</span> · <span>${x.first} of ${x.steps} steps right on the first try</span></p><p class="hint-text"><span>Math used:</span> ${names(A.skills)}</p><p class="hint-text"><span>Talk about it at home:</span> <span>${esc(A.home)}</span></p></li>`; }).join('')}</ul>` : '<p>No money adventures yet. They open on the map when the math they use is lit.</p>'}
      ${next.length ? `<p class="hint-text">${next.map((id) => `<b>${esc(E.ADVENTURES[id].name)}</b>: <span>Opens when this is lit:</span> ${names(E.ADVENTURES[id].needs)}`).join('<br>')}</p>` : ''}
      ${(() => { const I = islandData(ch), n = Object.keys(I.done || {}).length, got = makerBadges(ch).filter((b) => b.got).map((b) => b.name); return `<h3>Maker Island</h3><p><span>${n} of ${E.QUEST_ORDER.length} building challenges finished.</span>${got.length ? ` <span>Maker badges:</span> ${got.map((x) => `<span>${esc(x)}</span>`).join(', ')}` : ''}</p>${noticeAtLeast(1.4) ? '' : '<p class="hint-text">The island is not saved until you agree to the updated privacy notice.</p>'}`; })()}
      ${(() => { const pd = Object.keys(E.PROJECTS).filter((id) => ((ch.projects || {})[id] || []).length); return `<h3>Build Lab projects</h3>${pd.length ? `<ul class="why-list">${pd.map((id) => { const P = E.PROJECTS[id], x = ch.projects[id][ch.projects[id].length - 1]; return `<li><b>${esc(P.name)}</b><p><span>${esc(P.idea)}</span> · <span>${x.first} of ${x.steps} steps right on the first try</span></p><p class="hint-text"><span>Math used:</span> ${names(P.skills)}</p><p class="hint-text"><span>Talk about it at home:</span> <span>${esc(P.home)}</span></p></li>`; }).join('')}</ul>` : '<p>No Build Lab projects yet. They open on the map when the math they use is lit.</p>'}`; })()}
      <label class="check"><input type="checkbox" id="adv-on" ${advOn() ? 'checked' : ''}> Money adventures (pretend money, built on math your child has learned)</label>
      <label class="check"><input type="checkbox" id="invest-on" ${investOn() ? 'checked' : ''}> Investing stories: owning a share of a company and savings that grow</label>
      <label class="check"><input type="checkbox" id="invite-on" ${invitesOn() ? 'checked' : ''}> Invitations after a skill is learned</label>
      <label class="check"><input type="checkbox" id="loan-on" ${loansOn() ? 'checked' : ''}> Loan stories (Grades 4 and 5): how a loan, its interest and paying it back work. Off unless you turn it on.</label>
      <p class="hint-text">Your child's journal shows these under Things I made. Experiments in the Growth Lab and the Loan Lab are not saved.</p>
      <p class="hint-text">Adventures use pretend money and invented companies. They teach the math of money; they are not financial advice, and the app never connects to real money or accounts.</p>
    </section>`;
  }
  function workingOnHtml(ch, working) {
    const ids = working.slice(0, 3);
    if (!ids.length) return '';
    const names = (arr) => arr.map((id) => `<span>${esc(E.SKILLS[id].name)}</span>`).join(', ');
    const opens = (id) => E.SKILL_ORDER.filter((x) => (E.SKILLS[x].prereqs || []).includes(id));
    return `<section class="card"><span class="eyebrow">What ${esc(ch.nickname)} is working on, and why</span><ul class="why-list">${ids.map((id) => {
      const sk = E.SKILLS[id], pre = sk.prereqs || [], nx = opens(id).slice(0, 4);
      return `<li><b>${esc(sk.name)}</b>${REGION_WHY[sk.region] ? `<p>${esc(REGION_WHY[sk.region])}</p>` : ''}${pre.length ? `<p class="hint-text"><span>Builds on:</span> ${names(pre)}</p>` : ''}${nx.length ? `<p class="hint-text"><span>Opens next:</span> ${names(nx)}</p>` : ''}</li>`;
    }).join('')}</ul></section>`;
  }
  // understanding states for parents (Tenbright 2.0): plain words, never shown to the child
