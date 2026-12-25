  // ---------- Off-screen workbook (owner's specification, Dec 4, 2026; plan in docs/WORKBOOK_PLAN.md) ----------
  // A paper worksheet for any skill, Grades 1-5, at three levels (E.worksheetPlan): every question, picture and answer-key entry
  // comes from the engine. Printed with the browser's own print dialog ("Save as PDF" makes the PDF), on US Letter, black on
  // white. Nothing about the child is printed (Name and Date are blank lines) and nothing about the sheet is stored.
  // Reached from the end of a lesson or practice ("Paper practice"), from the grown-ups page (suggested sheets for the skills in
  // progress, and every sheet by grade and place). Children see the sheet and "Ask a grown-up to print it"; the answer key is
  // offered only on the grown-ups route.
  const WB_LEVEL_NAME = { foundation: 'Getting started', practice: 'Practice', challenge: 'Challenge' };
  const WB_LEVEL_WHY = {
    foundation: 'Getting started: one worked example, questions with a hint, then a few on your own.',
    practice: 'Practice: a worked example, then questions on your own and a story.',
    challenge: 'Challenge: fewer plain questions and more thinking. Find a mistake, a missing step, a new story.'
  };
  const WB_REFLECT = {
    foundation: 'Which problem was easiest? Draw or write how you did it.',
    practice: 'Pick one problem. How do you know your answer is right?',
    challenge: 'Which problem made you think the most? What helped you?'
  };
  // pictures that carry the facts of a question (a clock, coins, a graph...) are printed; pictures that only support the
  // working (ten-frames, columns, bar models) become a "draw it" task instead
  const WB_PIC = new Set(['trio', 'twopies', 'estimate', 'twounits', 'tri', 'twopat', 'coins', 'clock', 'clock2', 'ruler', 'lengths', 'rect', 'shape', 'angle', 'grid', 'priceline', 'tally', 'bargraph', 'picto', 'convtable', 'lineplot', 'shares', 'jug', 'lines', 'angle1', 'quad', 'sym', 'ribbons', 'clips', 'protractor', 'thing', 'flat', 'solid', 'compose', 'fracline']);
  // these pictures repeat what the question already says in numbers, so they print only when the question itself has fewer
  // than two numbers (the facts are in the picture: "What fraction is shaded?", "What number do the blocks show?")
  const WB_PIC_IF_NEEDED = new Set(['fracbar', 'fracarea', 'numberline', 'decgrid', 'decgrid2', 'area', 'array', 'groups', 'divgroups', 'blocks', 'paper', 'volume']);
  const WB_DRAW = {
    tenframe: 'Draw a ten-frame to show it.', bond: 'Draw a number bond to show it.', numberline: 'Draw a number line. Show your jumps.', bar: 'Draw a bar model for it.', compareBar: 'Draw a bar model for it.',
    array: 'Draw an array to show it.', groups: 'Draw equal groups to show it.', timesbar: 'Draw equal groups to show it.', area: 'Draw the rectangle and its rows.',
    blocks: 'Draw tens and ones (sticks and dots) to show it.', add: 'Draw tens and ones (sticks and dots) to show it.', sub: 'Draw tens and ones (sticks and dots) to show it.', addlist: 'Draw tens and ones (sticks and dots) to show it.',
    fracbar: 'Draw a picture of the fraction.', fracarea: 'Draw a picture of the fraction.', fracline: 'Draw a number line with the fraction on it.', clock: 'Draw a clock that shows the time.', coins: 'Draw the coins.'
  };
  // on paper the child writes, never types
  // numbers of five digits or more print with their commas (43,475), in questions, steps and answers alike
  const wbBig = (s) => String(s).replace(/(^|[^\d.,])(\d{5,})(?![\d,]|\.\d)/g, (m, a, n) => a + Number(n).toLocaleString('en-US'));
  const wbAsk = (s) => wbBig(s).replace(/Type (the (?:greater )?number: .*?)[?.]$/, 'Write $1.');
  // what to draw for blocks and column work: every place the numbers have
  function wbDrawTask(d) {
    const m = d.model || {}, t = m.type;
    if (['blocks', 'add', 'sub', 'addlist'].includes(t)) {
      const top = Math.max(m.h ? 100 : 0, ...(m.xs || [m.a || 0, m.b || 0]), Number(String(d.answer).replace(/,/g, '')) || 0);
      if (top >= 1000) return 'Draw thousands, hundreds, tens and ones to show it.';
      if (top >= 100) return 'Draw hundreds, tens and ones to show it.';
    }
    if (t === 'area' && m.rows && m.cols && Math.max(d.a || 0, d.b || 0, ...m.rows, ...m.cols) > 12) {
      const and = (xs) => (xs.length < 3 ? xs.join(' and ') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
      const R = m.rows.filter(Boolean), K = m.cols.filter(Boolean);
      if (R.length > 1 && K.length > 1) return 'Draw a box. Split one side into ' + and(R) + '. Split the other side into ' + and(K) + '.';
      const S = R.length > 1 ? R : K;
      return S.length > 1 ? 'Draw a box split into parts: ' + and(S) + '.' : 'Draw a picture that shows how you solved it.';
    }
    return WB_DRAW[t] || 'Draw a picture that shows how you solved it.';
  }
  // a long answer in the key gets its commas, unless the question writes the same number without them
  function wbKeyNum(it) {
    const s = String(it.answer);
    if (!/^\d{4,}$/.test(s)) return s;
    return s.length === 4 && [it.prompt].concat(it.steps || []).some((x) => /(^|[^\d,])\d{4}(?![\d,])/.test(String(x))) ? s : Number(s).toLocaleString('en-US');
  }
  const wbNums = (it) => (String(it.setting ? String(it.prompt).replace(it.setting, '') : it.prompt).match(/\d+/g) || []).length;
  const wbNeedsPic = (it) => !!(it && it.model && !wbIsSign(it) && (WB_PIC.has(it.model.type) || (WB_PIC_IF_NEEDED.has(it.model.type) && wbNums(it) < 2)));
  // a sign question ("Which sign makes it true?") prints its two numbers with an empty circle between them
  const wbIsSign = (it) => !!(it && it.choices && it.choices.includes('<') && it.choices.includes('>'));
  const wbSign = (it) => (wbIsSign(it) ? `<p class="ws-prompt ws-sign num">${escM(String(it.a))} <span class="ws-ring" aria-label="missing sign"></span> ${escM(String(it.b))}</p>` : '');
  // a new story carries its facts in words, so it prints a picture only when the words lack the numbers; a question set in real
  // life (E.useIt) is the skill's own question, so it needs the same picture as on the rest of the sheet
  const wbPicBox = (it) => { onPaper = true; let h; try { h = modelHtml(it, 0); } finally { onPaper = false; } return h.trim() ? `<div class="ws-pic" aria-hidden="true">${h}</div>` : ''; };
  const wbPic = (it, story) => ((story && it && it.kind === 'transfer' ? wbNeedsPic(it) && wbNums(it) < 2 : wbNeedsPic(it)) ? wbPicBox(it) : '');
  const wbBox = (tall) => `<div class="ws-box${tall ? ' tall' : ''}" aria-hidden="true"></div>`;
  function wbQuestion(it, n, opts) {
    const choices = it.format === 'choice' && it.choices ? `<p class="ws-choices">${it.choices.map((c) => `<span>${escM(String(c))}</span>`).join('')}</p><p class="ws-note">Circle one.</p>` : '';
    return `<li class="ws-q${it.model && it.model.type === 'protractor' ? ' ws-wide' : ''}"><p class="ws-prompt">${escM(wbAsk(it.prompt))}</p>${wbSign(it)}${opts && opts.hint ? `<p class="ws-hint"><b><span>Hint</span>:</b> <span>${esc(opts.hint)}</span></p>` : ''}${wbPic(it, opts && opts.story)}${choices}${choices ? '' : wbBox(opts && opts.tall)}</li>`;
  }
  function worksheetHtml(p, withKey) {
    const c = C[p.skill], R = regionInfo(p.region), steps = plainSteps(p.example);
    let n = 0;
    const qs = (list, opts) => list.map((it) => wbQuestion(it, ++n, opts)).join('');
    const sec = (title, body, cls) => `<section class="ws-sec ${cls || ''}"><h3>${title}</h3>${body}</section>`;
    const think = p.think.map((x) => {
      if (x.kind === 'mistake') return `<li class="ws-q"><p class="ws-prompt">Pip worked this out but made a mistake.</p><p class="ws-pip num">${(x.it.lines || [x.it.prompt]).map((l) => escM(wbAsk(l))).join(' &nbsp; ')}</p>${wbPic(x.it.base)}<p><span>What went wrong?</span> <span>What is the right answer?</span></p>${wbBox(true)}</li>`;
      if (x.kind === 'stepfill') { const b = x.it.blank; return `<li class="ws-q"><p class="ws-prompt">${escM(wbAsk(x.it.prompt))}</p>${wbSign(x.it.base)}${wbPic(x.it.base)}<p>Fill in the missing number in Pip’s steps.</p><ol class="ws-steps">${x.it.steps.map((s, k) => `<li>${k === b.step ? wbBlank(s, b) : escM(s)}</li>`).join('')}</ol>${wbBox()}</li>`; }
      if (x.kind === 'twoways') return `<li class="ws-q"><p class="ws-prompt"><span>Solve it two different ways.</span> <span>Show both.</span></p><p class="ws-prompt num">${escM(wbAsk(x.it.prompt))}</p><div class="ws-two">${wbBox(true)}${wbBox(true)}</div></li>`;
      if (x.kind === 'names') return `<li class="ws-q"><p class="ws-prompt">${esc('Write 3 different ways to make ' + x.it.n + '.')}</p>${wbBox()}</li>`;
      return '';
    }).join('');
    const page = `<article class="ws-page" aria-label="Worksheet">
      <header class="ws-head"><div class="ws-brand"><b data-notr>Tenbright</b> <span>Workbook</span></div><div class="ws-meta"><span>Grade ${p.grade}</span> · <span>${WB_LEVEL_NAME[p.level]}</span></div></header>
      <div class="ws-name"><span><span>Name</span> <span data-notr>______________________</span></span><span><span>Date</span> <span data-notr>______________</span></span></div>
      <h2 class="ws-title">${esc(p.name)}</h2>
      <p class="ws-goal"><span data-notr>Common Core</span> <span class="ws-cc" data-notr>${esc(p.ccss)}</span>${R.name ? ` · <span>${esc(R.name)}</span>` : ''}</p>
      <p class="ws-instr">Show your thinking. Use words, numbers or pictures.</p>
      ${sec('Look at an example', `<div class="ws-q"><p class="ws-prompt">${escM(wbAsk(p.example.prompt))}</p>${wbSign(p.example)}${wbPic(p.example)}<ol class="ws-steps">${steps.map((s) => `<li>${escM(wbBig(s))}</li>`).join('')}</ol></div>`, 'ws-example')}
      ${p.hack ? sec('Number Hack', `<p class="ws-hack-name"><b>${esc(p.hack.name)}</b></p><p>${esc(p.hack.why)}</p><div class="ws-q"><p class="ws-prompt">${escM(wbAsk(p.hack.it.prompt))}</p><ol class="ws-steps">${p.hack.steps.map((s) => `<li>${escM(wbBig(s))}</li>`).join('')}</ol></div>${p.level === 'foundation' ? '<p class="ws-note">Fingers and beans are good helpers.</p>' : ''}<p class="ws-instr">Try the hack.</p><ul class="ws-list ws-grid ws-hack">${p.hack.tries.map((t) => `<li class="ws-q"><p class="ws-prompt">${escM(wbAsk(t.prompt))}</p>${wbBox()}</li>`).join('')}</ul>`, 'ws-hack') : ''}
      ${p.guided.length ? sec('Try it with a hint', `<ol class="ws-list ws-grid" start="${n + 1}">${qs(p.guided, { hint: c.nudge })}</ol>`) : ''}
      ${sec('On your own', `<ol class="ws-list ws-grid" start="${n + 1}">${qs(p.own)}</ol>`)}
      ${wbDrawHtml(p, sec)}
      ${p.real.length ? sec('Use it in real life', `<ol class="ws-list" start="${n + 1}">${qs(p.real, { tall: true, story: true })}</ol>`) : ''}
      ${think ? sec(p.level === 'challenge' ? 'Think deeper' : 'Challenge (optional)', `<ol class="ws-list" start="${n + 1}">${think}</ol>`) : ''}
      ${sec('Try it with things at home', `<p>${esc(c.home)}</p>`, 'ws-home')}
      ${sec('Think about it', `<div class="ws-q"><p>${esc(WB_REFLECT[p.level])}</p>${wbBox()}</div>`)}
      <footer class="ws-foot"><span>Tenbright · Grade ${p.grade} · ${WB_LEVEL_NAME[p.level]}</span> <span data-notr>· ${p.skill}-${p.seed}</span></footer>
    </article>`;
    return wbZh(page + (withKey ? worksheetKeyHtml(p) : ''));
  }
  // the answer key for grown-ups: every answer and the engine's steps, numbered like the sheet
  function worksheetKeyHtml(p) {
    let n = 0;
    const row = (it) => `<li><b class="num">${escM(wbKeyNum(it))}</b> <span class="ws-k-steps">${wbJoin(it.steps || [])}</span></li>`;
    const think = p.think.map((x) => {
      if (x.kind === 'mistake') return `<li><b class="num">${escM(wbKeyNum(x.it))}</b> <span>${esc(PIP_DID_TEXT(x.it.mis))}</span></li>`;
      if (x.kind === 'stepfill') return `<li><b class="num">${escM(wbKeyNum(x.it))}</b></li>`;
      if (x.kind === 'twoways') return `<li><b class="num">${escM(wbKeyNum(x.it))}</b> <span>Any two ways.</span> <span><span>Examples</span>:</span> ${x.ways.slice(0, 3).map((w) => `<span><span>${esc(w.name)}</span>:</span> <span class="num">${wbJoin(w.steps)}</span>`).join(' · ')}</li>`;
      if (x.kind === 'names') return `<li><span>${esc('Any 3 that make ' + x.it.n + '.')}</span> <span><span>Examples</span>:</span> <span class="num">${escM(x.it.truths.join(', '))}</span></li>`;
      return '';
    }).join('');
    const list = [].concat(p.guided, p.own, p.real);
    return `<article class="ws-page ws-key" aria-label="Answer key">
      <header class="ws-head"><div class="ws-brand"><b data-notr>Tenbright</b> <span>Answer key for grown-ups</span></div><div class="ws-meta"><span>Grade ${p.grade}</span> · <span>${WB_LEVEL_NAME[p.level]}</span></div></header>
      <h2 class="ws-title">${esc(p.name)}</h2>
      <ol class="ws-keylist">${list.map(row).join('')}${think}</ol>
      ${p.hack ? `<p class="ws-k-hack"><b>Number Hack</b>: <span class="num">${p.hack.tries.map((t) => escM(wbKeyNum(t))).join(', ')}</span></p>` : ''}
      <p class="ws-note">Look at how your child worked, not only the answer. If an answer is off, ask them to explain one step. A mistake is a clue to what to practice next.</p>
      <footer class="ws-foot"><span><span data-notr>Tenbright</span> · <span>Answer key</span></span> <span data-notr>· ${p.skill}-${p.seed}</span></footer>
    </article>`;
  }
  const PIP_DID_TEXT = (k) => (E.PIP_DID[k] || '');
  // Chinese: a sentence that is only math ("3 × 3 = 9.") keeps its English full stop, and Chinese joins sentences without a
  // space ("9.所以"), so on the sheet that stop becomes 。 (display only: the narration keeps the translator's own text)
  const wbZh = (h) => (lang() === 'zh' ? h.replace(/([\d_])\.(?=[\u3400-\u9fff])/g, '$1。') : h);
  // the answer key's steps, one translated sentence at a time, joined the way the language writes a list
  function wbJoin(steps0) {
    const steps = steps0.map(wbBig);
    // a full sentence is followed by a space, a bare number sentence by a comma
    if (lang() !== 'zh') return steps.map((s, i) => escM(s) + (i === steps.length - 1 ? '' : /[.!?؟]$/.test(lang() === 'en' ? s : T(s)) ? ' ' : (lang() === 'ar' ? '، ' : ', '))).join('');
    const out = steps.map((s) => T(s).replace(/(\d)\.$/, '$1。')).reduce((a, x, i) => (i ? a + (/[。！？]$/.test(a) ? '' : '，') + x : x), '');
    return `<span class="tr">${fracHtml(esc(out))}</span>`;
  }
  // a step with its number left out: in another language the step is translated with a stand-in number in the gap (the
  // translator matches whole sentences, and "tens: 6 - 2 = ____" is not one), then the stand-in becomes the blank
  function wbBlank(s, b) {
    const en = s.slice(0, b.at) + '____' + s.slice(b.at + b.len);
    if (lang() === 'en') return escM(en);
    let k = 901; while (s.indexOf(String(k)) >= 0) k++;
    const tr = T(s.slice(0, b.at) + k + s.slice(b.at + b.len)), at = tr.indexOf(String(k));
    return at < 0 || tr.indexOf(String(k), at + 1) >= 0 ? escM(en) : `<span class="tr">${fracHtml(esc(tr.slice(0, at) + '____' + tr.slice(at + String(k).length)))}</span>`;
  }
  // "Draw it": a problem to draw. When a question is about a picture (a clock, coins), the task is to draw that picture for
  // the answer; other picture questions (graphs, shapes) have no drawing task, so nothing asks to copy a printed picture.
  function wbDrawHtml(p, sec) {
    const d = p.draw, t = d.model && d.model.type;
    if ((t === 'clock' || t === 'clock2') && /^\d{1,2}:\d{2}$/.test(String(d.answer))) return sec('Draw it', `<div class="ws-q"><p class="ws-prompt">${esc('Draw a clock that shows ' + d.answer + '.')}</p>${wbBox(true)}</div>`);
    if (t === 'coins' && /^\d+$/.test(String(d.answer))) return sec('Draw it', `<div class="ws-q"><p class="ws-prompt">${esc('Draw coins that make ' + d.answer + '¢.')}</p>${wbBox(true)}</div>`);
    if (wbNeedsPic(d)) return '';
    return sec('Draw it', `<div class="ws-q"><p>${esc(wbDrawTask(d))}</p><p class="ws-prompt">${escM(wbAsk(d.prompt))}</p>${wbSign(d)}${wbBox(true)}</div>`);
  }
  const regionInfo = (id) => REGIONS.find((x) => x.id === id) || {};
  // the child the sheet is for: on the grown-ups page the child being viewed there, else the child playing
  const wbChild = () => (view.wb && S.children.find((c) => c.id === view.wb.cid)) || child();
  function wbOpen(skill, adult, level, seed, cid) {
    const id = cid || (adult && view.childId) || S.activeChild, ch = S.children.find((c) => c.id === id) || child(), st = ch && ch.skills[skill];
    view = { name: 'workbook', wb: { skill, adult: !!adult, level: level || E.workbookLevel(st), seed: seed || ((Math.random() * 4294967295) >>> 0), key: false, from: view.name, cid: ch && ch.id, note: null } };
    render();
  }
  // ---- saved for later (privacy notice v1.5): the skill, level, sheet code and date; at most 20, newest first, 13-month clean-up ----
  const WB_SAVE_MAX = 20;
  const wbIsSaved = (ch, w) => !!(ch && (ch.saved || []).some((x) => x.s === w.skill && x.l === w.level && x.seed === w.seed));
  function wbSave() {
    const ch = wbChild(), w = view.wb; if (!ch || !noticeAtLeast(1.5) || wbIsSaved(ch, w)) return;
    ch.saved = [{ s: w.skill, l: w.level, seed: w.seed, at: now() }].concat(ch.saved || []).slice(0, WB_SAVE_MAX);
    save(); w.note = 'saved'; render();
  }
  function wbUnsave(ch, i) { if (!ch || !ch.saved || !ch.saved[i]) return; ch.saved.splice(i, 1); if (!ch.saved.length) delete ch.saved; save(); render(); }
  function wbSavedHtml(ch, adult) {
    const list = (ch && ch.saved) || [];
    if (!list.length) return '';
    return `<section class="${adult ? '' : 'panel wb-panel '}wb-saved"><h3>Saved for later</h3><ul class="why-list">${list.map((x, i) => `<li><b>${esc(E.SKILLS[x.s] ? E.SKILLS[x.s].name : x.s)}</b> <span>${WB_LEVEL_NAME[x.l] || ''}</span><div class="row"><button class="kbtn" data-act="wbOpenSaved" data-i="${i}" data-cid="${ch.id}" data-adult="${adult ? 1 : 0}">Open</button><button class="kbtn" data-act="wbRemove" data-i="${i}" data-cid="${ch.id}">Remove</button></div></li>`).join('')}</ul></section>`;
  }
  // ---- printing: the browser's print window; where the page runs inside claude.ai (which ignores print), the sheet is
  // offered as a file instead (the host's "downloads" capability): one HTML page, pictures inside it, that opens the print
  // window by itself. It holds only the sheet: nothing about the child.
  async function wbPrint() {
    const host = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads').catch(() => null) : null;
    if (!host) { try { window.print(); } catch (err) { /* printing is not available here */ } return; }
    const w = view.wb;
    try {
      const html = await wbFileHtml();
      await host.save({ filename: 'tenbright-' + w.skill + '-' + w.level + '-' + w.seed + '.html', data: html });
      w.note = 'file';
    } catch (err) { w.note = err && err.code === 'declined' ? null : 'nofile'; }
    render();
  }
  async function wbFileHtml() {
    const sheets = app.querySelector('.wb-sheets'), copy = sheets.cloneNode(true);
    for (const img of copy.querySelectorAll('img')) {
      const src = img.getAttribute('src') || '';
      if (/^data:/.test(src)) continue;
      try { const b = await (await fetch(src)).blob(); img.setAttribute('src', await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); })); } catch (err) { img.remove(); }
    }
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const end = '<' + '/script>';
    return '<!doctype html><html lang="' + (document.documentElement.lang || 'en') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tenbright worksheet</title><style>' + css +
      '</style><style>html,body{background:#fff!important;margin:0}.stage{background:#fff!important;min-height:0!important;padding:16px}.wb-sheets{padding:0}</style></head><body><main class="stage wb-main"><div class="wb-sheets">' + copy.innerHTML +
      '</div></main><script>addEventListener("load",function(){setTimeout(function(){try{print()}catch(e){}},400)})' + end + '</body></html>';
  }
  VIEWS.workbook = function () {
    const w = view.wb, p = E.worksheetPlan(w.skill, w.level, w.seed), sug = E.workbookLevel(child() && child().skills[w.skill]);
    const lv = E.WB_LEVELS.map((l) => `<button class="kbtn" data-act="wbLevel" data-l="${l}" aria-pressed="${w.level === l}"><span>${WB_LEVEL_NAME[l]}</span>${l === sug ? ' ✓' : ''}</button>`).join('');
    return `<main class="stage wb-main">
      <div class="topbar wb-controls"><button class="kbtn" data-act="wbBack">${icoBack} Back</button><h1 style="font-size:22px;margin:0">Paper practice</h1><span style="width:64px"></span></div>
      <section class="panel wb-controls wb-panel">
        <p class="wb-lead">${w.adult ? 'For the grown-up: print this page, or save it as a PDF.' : 'Ask a grown-up to print this page. Then do it on paper, away from the screen.'}</p>
        <div class="row wb-levels" role="group" aria-label="Level">${lv}</div>
        <p class="hint-text"><span>${esc(WB_LEVEL_WHY[w.level])}</span> <span>✓ is the suggested level, from your child’s answers so far.</span></p>
        ${w.adult ? `<label class="check"><input type="checkbox" id="wb-key" ${w.key ? 'checked' : ''}> Add the answer key for grown-ups (a separate page)</label>` : ''}
        <div class="row"><button class="kbtn big" data-act="wbPrint">Print or save as PDF</button>${wbChild() && noticeAtLeast(1.5) ? `<button class="kbtn" data-act="wbSave" ${wbIsSaved(wbChild(), w) ? 'disabled' : ''}>${wbIsSaved(wbChild(), w) ? 'Saved' : 'Save for later'}</button>` : ''}<button class="kbtn" data-act="wbNew">A new sheet</button><button class="kbtn" data-act="wbApp">Practice with Pip</button></div>
        ${w.note === 'file' ? '<p class="wb-note">The sheet was saved as a file. Open it to print it, or to save it as a PDF.</p>' : w.note === 'nofile' ? '<p class="wb-note">The sheet could not be saved here. Open Tenbright in a web browser to print it.</p>' : w.note === 'saved' ? '<p class="wb-note">Saved for later. Find it under Saved for later.</p>' : ''}
        ${w.adult && !noticeAtLeast(1.5) ? '<p class="hint-text">To save sheets for later, agree to the updated privacy notice on the grown-ups page.</p>' : ''}
      </section>
      ${wbSavedHtml(wbChild(), false)}
      <div class="wb-sheets">${p ? worksheetHtml(p, w.adult && w.key) : '<p>This sheet could not be made.</p>'}</div>
    </main>`;
  };
  // grown-ups page: suggested sheets for the skills in progress, and every sheet by grade
  function workbookCardHtml(ch) {
    const working = E.SKILL_ORDER.filter((id) => ['learning', 'practiced'].includes(ch.skills[id].status)).sort((a, b) => ch.skills[a].p - ch.skills[b].p).slice(0, 3);
    const rows = working.map((id) => `<li><b>${esc(E.SKILLS[id].name)}</b><p><span><span>Suggested level</span>:</span> <span>${WB_LEVEL_NAME[E.workbookLevel(ch.skills[id])]}</span></p><button class="kbtn" data-act="wbOpenAdult" data-skill="${id}" data-cid="${ch.id}">Open the sheet</button></li>`).join('');
    return `<section class="card"><span class="eyebrow">Paper workbook</span>
      <p>Printable practice for any skill, Grades 1 to 5, at three levels. Every question and answer comes from the same math engine as the app. The sheet prints nothing about your child.</p>
      ${rows ? `<ul class="why-list">${rows}</ul>` : '<p>Suggested sheets appear here once your child is working on a skill.</p>'}
      ${noticeAtLeast(1.5) ? wbSavedHtml(ch, true) : '<p class="hint-text">To save sheets for later, agree to the updated privacy notice above.</p>'}
      <button class="kbtn" data-act="go" data-to="workbookLib">All worksheets</button></section>`;
  }
  VIEWS.workbookLib = function () {
    const g = view.wbGrade || (child() && Number(child().grade)) || 1, ch = child();
    const ids = E.SKILL_ORDER.filter((id) => E.gradeOf(id) === g);
    const byRegion = {};
    ids.forEach((id) => { (byRegion[E.SKILLS[id].region] = byRegion[E.SKILLS[id].region] || []).push(id); });
    return `<main class="stage parent"><div class="topbar"><button class="kbtn" data-act="go" data-to="dashboard">${icoBack} Grown-ups</button><h1 style="font-size:22px;margin:0">All worksheets</h1><span style="width:64px"></span></div>
      <section class="card"><div class="row" role="group" aria-label="Grade">${[1, 2, 3, 4, 5].map((x) => `<button class="kbtn" data-act="wbGrade" data-g="${x}" aria-pressed="${x === g}">Grade ${x}</button>`).join('')}</div></section>
      ${Object.keys(byRegion).map((rg) => `<section class="card"><h3>${esc(regionInfo(rg).name || rg)}</h3><ul class="why-list">${byRegion[rg].map((id) => `<li><b>${esc(E.SKILLS[id].name)}</b> <span class="hint-text" data-notr>${esc(E.SKILLS[id].ccss)}</span><div class="row">${E.WB_LEVELS.map((l) => `<button class="kbtn" data-act="wbOpenAdult" data-skill="${id}" data-l="${l}"><span>${WB_LEVEL_NAME[l]}</span>${ch && E.workbookLevel(ch.skills[id]) === l ? ' ✓' : ''}</button>`).join('')}</div></li>`).join('')}</ul></section>`).join('')}
    </main>`;
  };
