  // ---------- Another way, Teach Pip, Many names and Things I can do (Math Tricks & Treats pilot, owner approved Dec 4, 2026) ----------
  // A teaching method inside the lessons, not a new place on the map (docs/MATH_TRICKS_ASSESSMENT.md). Every way and every
  // number comes from the engine (E.ways, E.makeTeach, E.makeNames). Answers here are kept as answer records with their own
  // kind ('ways', 'teach', 'names'): they never change the mastery estimate or the rules for lighting a lantern in the pilot.
  // "Which way is easier for you?" has no wrong answer and is not stored.
  const WAYS_HEAD = 'Another way!';
  const WAYS_YOURS = 'The way you learned';
  const WAYS_FEWER = 'Which way uses fewer steps?';
  const WAYS_EASY = 'Which way is easier for you?';
  const WAYS_SAME = 'Both ways use the same number of steps.';
  const WAYS_BOTH = (n) => 'Both ways give ' + n + '. You can use the way that makes sense to you.';
  const TEACH_HEAD = 'Teach Pip!';
  const TEACH_ASK = 'Can you teach Pip how to solve this? Tap Pip’s steps in order. One card is not true.';
  const TEACH_WHY = 'Why does this way work?';
  const TEACH_CLUE = { false: 'One of your cards is not true. Check its numbers.', short: 'Pip needs every true step.', order: 'Each step uses a number from the step before it. Try a new order.' };
  const NAMES_CLUE = (n) => 'Check each one. Does it make ' + n + '?';
  // a pilot answer kept like any other answer record (same fields), with its own kind
  function recordExtra(skill, correct, kind) {
    const st = child().skills[skill]; if (!st) return;
    st.attempts.push({ correct: !!correct, format: kind, hint: 0, mis: null, at: now(), kind });
    if (st.attempts.length > 60) st.attempts.shift();
    save();
  }
  // after a right first answer, once a session, once the child knows the skill's own way (3 right on their own)
  function waysOffer(it) {
    if (!session || session.waysDone || session.why || !['learn', 'practice', 'review'].includes(session.mode)) return;
    if (it.kind || it.useit || !E.WAYS_PILOT.includes(it.skill)) return;
    const st = child().skills[it.skill], w = E.ways(it);
    if (!w || !st || E.evidence(st).independent < 3) return;
    const other = rng.pick(w.others);
    session.ways = { w, other, fewer: w.taught.n !== other.n ? null : 'same', easy: null };
    session.waysDone = true;
  }
  const wayList = (x) => `<ol class="ways-steps">${x.steps.map((s) => `<li class="num">${esc(s)}</li>`).join('')}</ol>`;
  function waysHtml() {
    const s = session.ways; if (!s) return '';
    const { w, other } = s;
    const col = (label, x) => `<div class="ways-col"><p class="ways-label">${label}</p><p class="ways-name">${esc(x.name)}</p>${wayList(x)}<p class="ways-why">${esc(x.why)}</p></div>`;
    let ask = '';
    if (s.fewer === null) ask = `<p class="why-q">${WAYS_FEWER}</p><div class="choices text" role="group" aria-label="${WAYS_FEWER}"><button data-act="wFewer" data-k="taught">${esc(w.taught.name)}</button><button data-act="wFewer" data-k="other">${esc(other.name)}</button></div>`;
    else {
      const fewerLine = s.fewer === 'same' ? WAYS_SAME : (() => { const best = w.taught.n < other.n ? w.taught : other; return wayCount(s.fewer === 'right', best); })();
      ask = `<p class="why-a">${esc(fewerLine)}</p>` + (s.easy === null ? `<p class="why-q">${WAYS_EASY}</p><div class="choices text" role="group" aria-label="${WAYS_EASY}"><button data-act="wEasy" data-k="taught">${esc(w.taught.name)}</button><button data-act="wEasy" data-k="other">${esc(other.name)}</button></div>` : `<p class="why-a">${esc(WAYS_BOTH(w.answer))}</p>`);
    }
    return `<div class="why ways pop"><p class="why-q">${icoStar} ${WAYS_HEAD}</p><div class="ways-cols">${col(WAYS_YOURS, w.taught)}${col('Another way', other)}</div>${ask}</div>`;
  }
  // "Yes! Make a ten. It uses 2 steps.": three short sentences, so each translates on its own
  const wayCount = (right, x) => (right ? 'Yes! ' : 'Look again. ') + x.name + '. It uses ' + x.n + (x.n === 1 ? ' step.' : ' steps.');
  function waysSay() { const s = session.ways; return s ? WAYS_HEAD + ' ' + s.other.name + '. ' + s.other.why : ''; }
  // ---- Teach Pip: tap the cards in order ----
  function teachInput(it) {
    const picked = session.tpicked || [], done = session.feedback && (session.feedback.ok || session.feedback.final);
    const built = picked.length ? `<ol class="teach-built">${picked.map((i) => `<li class="num">${esc(it.cards[i])}</li>`).join('')}</ol>` : '<p class="hint-text">Pip’s steps go here.</p>';
    const cards = `<div class="choices text teach-cards" role="group" aria-label="Pip’s step cards">${it.cards.map((c, i) => `<button class="num" data-act="tCard" data-i="${i}" ${picked.includes(i) ? 'disabled aria-pressed="true"' : 'aria-pressed="false"'}>${esc(c)}</button>`).join('')}</div>`;
    if (done) return built;
    return `<p class="hint-text" style="font-size:17px;color:var(--ink)">${esc(TEACH_ASK)}</p>${built}${cards}<div class="row"><button class="kbtn" data-act="tUndo" ${picked.length ? '' : 'disabled'}>${icoBack} Undo</button></div>`;
  }
  function teachWhyHtml(it) {
    const w = session.twhy; if (!w) return '';
    return `<div class="why pop"><p class="why-q">${TEACH_WHY}</p>${w.picked === undefined ? `<div class="choices text" role="group" aria-label="${TEACH_WHY}">${it.whys.map((o, i) => `<button data-act="tWhy" data-i="${i}">${esc(o)}</button>`).join('')}</div>` : `<p class="why-a">${w.picked === it.whyAnswer ? 'Yes! ' : 'Here is why: '}${esc(it.whys[it.whyAnswer])}</p>`}</div>`;
  }
  // ---- Many names: tap every one that makes the number ----
  function namesInput(it) {
    const picked = session.npicked || [], done = session.feedback && (session.feedback.ok || session.feedback.final);
    return `<div class="choices text names-choices" role="group" aria-label="${esc(it.prompt)}">${it.choices.map((c) => `<button class="num" data-act="nToggle" data-v="${esc(c)}" aria-pressed="${picked.includes(c)}" ${done ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`;
  }
  // the check for the two new kinds of question (doCheck hands them here)
  function doCheckExtra(it) {
    const first = session.tries === 0;
    const res = it.format === 'teach' ? E.teachCheck(it, session.tpicked || []) : E.namesCheck(it, session.npicked || []);
    if (first) { recordExtra(it.skill, res.correct, it.format); if (res.correct) session.correct++; }
    if (res.correct) {
      session.feedback = { ok: true, text: it.format === 'teach' ? 'You taught Pip! ' + it.way.name + '.' : 'Yes! ' + it.truths.map((e) => e + ' = ' + it.n).join(', ') + '. Numbers can be split in many ways.' };
      if (it.format === 'teach') session.twhy = {};
      react('capo'); sfx('correct'); setTimeout(() => sfx('berimbau'), 260); FX.burst = '.buddy, .pip-say .pip-fig';
      speak(session.feedback.text + (it.format === 'teach' ? ' ' + TEACH_WHY : ''));
    } else {
      session.tries++;
      react('tilt'); sfx('clue');
      if (session.tries >= 2) {
        session.feedback = { ok: false, final: true, text: it.format === 'teach' ? 'Here is Pip’s way. ' + it.way.name + '. ' + it.way.steps.join(', ') + '.' : 'These make ' + it.n + '. ' + it.truths.join(', ') + '.' };
      } else {
        session.feedback = { ok: false, text: (it.format === 'teach' ? TEACH_CLUE[res.why] || TEACH_CLUE.order : NAMES_CLUE(it.n)) + ' Try again.' };
        session.tpicked = []; session.npicked = [];
      }
      speak(session.feedback.text);
    }
    render();
  }
  // ---- Things I can do (child journal): the directive's five statements, each shown only when the evidence is there ----
  const CAN_DO = [
    ['apart', 'I can break numbers apart.'],
    ['patterns', 'I can find patterns.'],
    ['ways', 'I can solve problems in different ways.'],
    ['why', 'I can explain why my answer works.'],
    ['new', 'I can solve problems I have not seen before.']
  ];
  function canDo(ch) {
    const ids = E.SKILL_ORDER, sk = ch.skills, ok = (a, k) => a.kind === k && a.correct && a.hint <= 1;
    const any = (k) => ids.some((id) => (sk[id].attempts || []).some((a) => ok(a, k)));
    const lit = (id) => sk[id] && ['mastered', 'certified', 'placed'].includes(sk[id].status);
    return {
      apart: any('names') || ['C104', 'C109', 'PV05', 'PV09'].some(lit),
      patterns: ['PV07', 'MU15', 'F412'].some(lit) || !!((ch.games || {}).detective || []).length,
      ways: any('ways') || any('teach'),
      why: ids.some((id) => sk[id].why && sk[id].why.right > 0) || any('mistake'),
      new: any('transfer')
    };
  }
  function canDoHtml(ch) {
    const c = canDo(ch), have = CAN_DO.filter(([k]) => c[k]);
    if (!have.length) return '';
    return `<section class="card can-do"><span class="eyebrow">Things I can do</span><ul class="can-list">${have.map(([, t]) => `<li>${icoStar} <span>${esc(t)}</span></li>`).join('')}</ul><button class="kbtn" data-act="say" data-text="${esc(have.map(([, t]) => t).join(' '))}">${icoSpeaker} Listen</button></section>`;
  }
  // ---- grown-ups page: Number Friends (Phase 5, Dec 11, 2026), built only from what is already kept ----
  function friendsParentHtml(ch) {
    const met = [], seenWay = new Set();
    E.WAYS_PILOT.forEach((id) => { const st = ch.skills[id], wid = E.SKILL_WAY[id]; if (wid && st && (st.attempts || []).length && !seenWay.has(wid)) { seenWay.add(wid); met.push(E.WAYS[wid].name); } });
    const plays = (((ch.games || {}).friends || {}).plays || []).length;
    return `<section class="card nf-parent"><span class="eyebrow">Number Friends</span>
      <p>Pip teaches number friends: two numbers that make a whole, like 7 and 3 make 10. Fingers are welcome.</p>
      ${met.length ? `<p><b>Ways your child has met</b>:</p><ul class="why-list">${met.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p>The ways appear here after some practice in adding, taking away, multiplying or dividing.</p>'}
      ${plays ? `<p><b>Number Friends Challenge</b>: ${esc(plays === 1 ? 'Played once.' : 'Played ' + plays + ' times.')}</p>` : ''}
      <p><b>Try at home</b>: ${esc(C.NB01.home)}</p></section>`;
  }
  // ---- grown-ups page: what the pilot has seen so far ----
  function flexHtml(ch) {
    const tally = (k) => { let n = 0, r = 0; E.SKILL_ORDER.forEach((id) => (ch.skills[id].attempts || []).forEach((a) => { if (a.kind === k) { n++; if (a.correct) r++; } })); return { n, r }; };
    const rows = [['ways', 'Another way: chose the way with fewer steps'], ['teach', 'Teach Pip: put Pip’s steps in order'], ['names', 'Many names: found every way to make a number']].map(([k, label]) => { const t = tally(k); return t.n ? `<li><b>${label}</b><p>${t.r} of ${t.n} right on the first try.</p></li>` : ''; }).join('');
    return `<section class="card"><span class="eyebrow">Solving in more than one way (pilot)</span>
      ${rows ? `<ul class="why-list">${rows}</ul>` : '<p>After a few practice sessions in adding and taking away (Grades 1 and 2), this shows how your child does when shown another way to solve a problem, when teaching Pip, and when finding many ways to make a number.</p>'}
      <p class="hint-text">A pilot. These answers do not change when a lantern is lit. Which way your child finds easier is not saved.</p></section>`;
  }
