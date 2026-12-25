  // ---------- sessions ----------
  function startSession(mode, skill) {
    const ch = child();
    session = { mode, skill, wasLit: !!(skill && ch.skills[skill] && ['mastered', 'certified', 'placed'].includes(ch.skills[skill].status)), ps: mode === 'placement' ? (ch.walk && !ch.walk.done ? ch.walk : E.newPlacement(ch.grade, { gentle: gentleStart(ch) })) : null, count: 0, correct: 0, cap: mode === 'placement' ? E.PLACEMENT_MAX_ITEMS : 8, start: Date.now(), litBefore: litCount(ch), entry: '', hint: 0, feedback: null, tries: 0, placementResults: {}, soroban: [0, 0, 0], praiseSkill: skill };
    if (mode === 'learn') {
      session.demo = E.generate(skill, rng);
      if (session.demo.format === 'build') session.demo = E.generate(skill, rng);
      for (let k = 0; k < 30 && /^MS1[12]$/.test(skill) && session.demo.model.type === 'paper'; k++) session.demo = E.generate(skill, rng); // the worked example shows a picture
      if (session.demo.model.type === 'soroban') session.demo.model = { type: 'blocks', h: Math.floor(session.demo.target / 100), t: Math.floor(session.demo.target / 10) % 10, o: session.demo.target % 10 };
      view = { name: 'learn' };
      react('hello'); sfx('start');
      render();
      if (zuriSkill(skill) && !ZURI.met && session.frames) { ZURI.met = true; session.frames[0] = Object.assign({}, session.frames[0], { text: ZURI_HI + ' ' + session.frames[0].text }); render(); }
      if (session.frames) speak(session.frames[0].text);
      return;
    }
    nextItem();
  }

  function pickSkillForItem() {
    const ch = child();
    if (session.mode === 'placement') { const nx = E.placementNext(session.ps); session.probe = nx ? nx.probe : null; return nx ? nx.skill : session.ps.current; }
    if (session.mode === 'check') {
      const due = E.SKILL_ORDER.find((id) => E.dueCheck(ch.skills[id], now()));
      return due || session.skill;
    }
    if (session.mode === 'practice' || session.mode === 'learn') {
      const mastered = E.SKILL_ORDER.filter((id) => ['mastered', 'certified', 'placed'].includes(ch.skills[id].status) && id !== session.skill);
      if (session.count >= 2 && mastered.length && rng.next() < 0.3) {
        const alike = mastered.filter((id) => regionOf(id) === regionOf(session.skill));
        return alike.length && rng.next() < 0.7 ? rng.pick(alike) : rng.pick(mastered);
      }
    }
    if (session.mode === 'review') {
      const mastered = E.SKILL_ORDER.filter((id) => ['mastered', 'certified', 'placed'].includes(ch.skills[id].status));
      return mastered.length ? rng.pick(mastered) : session.skill;
    }
    return session.skill;
  }

  function nextItem() {
    const ch = child();
    const elapsedMin = (Date.now() - session.start) / 60000;
    const ending = session.count >= session.cap || (session.mode !== 'placement' && elapsedMin >= S.settings.sessionMin);
    // "Where will I use this?": the last question of a lesson session is the same skill set in real life (Real-World Math, step 1)
    const useNow = session.mode === 'learn' && !session.useDone && session.skill && E.USE_REAL[session.skill] && (session.count === session.cap - 1 || (ending && session.count >= 2));
    if (ending && !useNow) return finishSession();
    if (session.mode === 'placement' && session.ps.done) return finishSession();
    if (session.mode === 'placement' && E.placementRestDue(session.ps)) {
      E.placementRested(session.ps); ch.walk = session.ps; save();
      view = { name: 'rest' }; react('cheer'); render(); speak(ADV.rest); return;
    }
    if (session.mode === 'check' && !E.SKILL_ORDER.some((id) => E.dueCheck(ch.skills[id], now()))) return finishSession();
    const sk = useNow ? session.skill : pickSkillForItem();
    session.itemSkill = sk;
    session.item = null;
    if (useNow) { session.useDone = true; session.item = E.useIt(sk, rng); }
    // once the child has met the skill, some questions ask for other kinds of evidence (Tenbright 2.0 Phase 4):
    // Fix Pip's mistake, the same math in a new story, or a missing step in Pip's work. When a skill is close to
    // mastery and still needs one of these, it is asked more often.
    if (!session.item && (session.mode === 'practice' || session.mode === 'learn' || session.mode === 'review') && session.count >= 2 && ch.skills[sk] && ch.skills[sk].learned) {
      const st = ch.skills[sk], want = E.evidenceMissing(st, sk).filter((k) => k !== 'reason'), r = rng.next();
      let kind = null;
      if (want.length && E.evidence(st).independent >= 6 && r < 0.5) kind = rng.pick(want);
      else if (r < 0.2) kind = 'mistake';
      else if (r < 0.32) kind = 'transfer';
      else if (r < 0.44) kind = 'stepfill';
      if (kind === 'mistake') session.item = E.makeMistake(sk, rng);
      else if (kind === 'transfer') session.item = E.makeTransfer(sk, rng);
      else if (kind === 'stepfill') session.item = E.makeStepFill(sk, rng);
    }
    // Math Tricks & Treats pilot: Teach Pip and Many names, on the Grades 1-2 adding and taking-away skills
    if (!session.item && E.WAYS_PILOT.includes(sk) && (session.mode === 'practice' || session.mode === 'learn' || session.mode === 'review') && session.count >= 2 && ch.skills[sk] && ch.skills[sk].learned) {
      const q = rng.next();
      if (q < 0.12) session.item = E.makeTeach(sk, rng);
      else if (q < 0.22) session.item = E.makeNames(sk, rng, { mul: ['mastered', 'certified', 'placed'].includes((ch.skills.MU03 || {}).status) });
    }
    if (!session.item) session.item = E.generate(sk, rng);
    // the walk asks each check in two kinds of question when the skill has them (typed and chosen answers)
    if (session.mode === 'placement' && !session.probe) {
      const seen = ((session.ps.ev || {})[sk] || { formats: [] }).formats;
      for (let k = 0; k < 8 && seen.length === 1 && seen[0] === session.item.format; k++) session.item = E.generate(sk, rng);
    }
    session.mstage = session.item.format === 'mistake' ? 'why' : null; session.mnote = null; session.why = null;
    session.entry = ''; session.feedback = null; session.tries = 0; session.soroban = [0, 0, 0];
    session.tpicked = []; session.npicked = []; session.ways = null; session.twhy = null;
    session.hint = session.mode === 'remediate' ? 2 : 0;
    session.guide = null; session.xkind = null; session.xi = 0; session.xnew = false; VOICE.heard = '';
    view = { name: 'item' };
    session.zuriHi = false;
    if (!ZURI.met && guideId() === 'zuri') { ZURI.met = true; session.zuriHi = true; }
    render();
    if (session.zuriHi) speak(ZURI_HI);
    else if (session.item.useit) speak(USE_HEAD + ' ' + E.USE_REAL[session.item.skill]);
  }
  const USE_HEAD = 'Where will I use this?';
  // spoken after an answer: a line that ends in a number sentence ("3 × 2 = 6") gets its full stop, so each sentence is translated
  const useSay = (t, real) => t + (/[.!?]$/.test(t) ? '' : '.') + ' ' + USE_HEAD + ' ' + real;
  const useCard = (it) => it && it.useit && E.USE_REAL[it.skill] ? `<div class="useit"><p class="useit-h">${icoStar} ${USE_HEAD}</p><p class="useit-p">${esc(E.USE_REAL[it.skill])}</p></div>` : '';

  // Pip beside every practice question: curious while the child works, thinking with a hint, cheering or proud on a right
  // answer, and a kind head tilt (never disappointment) on a wrong one.
  function buddyMood() {
    const fb = session.feedback, g = session.guide;
    if (fb && session.mode === 'placement') return fb.right ? 'cheer' : 'encourage';
    if (fb && fb.ok) return session.tries ? 'proud' : 'cheer';
    if (fb) return 'encourage';
    if (g) return 'point';
    return session.hint ? 'think' : 'curious';
  }
  const PRAISE = {
    PV03: 'You counted hundreds, tens and ones!', PV04: 'You found the right place for that digit!', PV10: 'You compared the biggest place first!', PV12: 'You changed just one place!',
    AS04: 'Ones with ones, tens with tens!', AS05: 'You made a ten!', AS06: 'Ones from ones, tens from tens!', AS07: 'You broke a ten!', AS11: 'You regrouped like a pro!', AS12: 'You broke a ten when you needed to!',
    MU03: 'Equal groups, counted right!', MU06: 'Nice skip-counting!', T3: 'All from 9, the last from 10!'
  };

  // an explanation for this item, in the way most likely to help: the steps, pictures or the big idea.
  // After a miss that followed one explanation, the next is a different kind (Tenbright 2.0 Phase 4).
  function showExplanation(it) {
    const st = child().skills[it.skill];
    if (!st) return 'steps';
    let kind = E.explainPick(st);
    // a question with no picture model is explained another way
    const can = (k) => k !== 'picture' || !!xDemo(it).model;
    if (!can(kind)) kind = E.EXPLAIN_KINDS.find((k) => can(k) && k !== (st.explain && st.explain.avoid)) || 'steps';
    session.xnew = !!(st.explain && st.explain.avoid);
    E.explainShown(st, kind); save();
    session.xkind = kind; session.xi = 0;
    return kind;
  }
  const X_LABEL = { steps: 'Here are the steps.', picture: 'Here it is in pictures.', idea: 'Here is the big idea.' };
  function xDemo(it) {
    const d = Object.assign({}, it.base || it);
    if (d.model && d.model.type === 'soroban') d.model = { type: 'blocks', h: Math.floor(d.target / 100), t: Math.floor(d.target / 10) % 10, o: d.target % 10 };
    return d;
  }
  function explainHtml(it) {
    const kind = session.xkind || 'steps', steps = plainSteps(it), c = C[it.skill];
    const head = `<p class="xlabel">${session.xnew ? 'Let’s try it a new way. ' : ''}${X_LABEL[kind]}</p>`;
    if (kind === 'picture' && xDemo(it).model) {
      const d = xDemo(it), n = Math.max(1, (d.steps || []).length), i = Math.min(session.xi || 0, n - 1);
      return `<div class="xway">${head}<p class="eyebrow">Picture ${i + 1} of ${n}</p><div class="model step-visual">${stepVisual(d, i)}</div><p>${escM(steps[i] || '')}</p><div class="walk-nav"><button class="kbtn" data-act="xPrev" ${i === 0 ? 'disabled' : ''}>${icoBack} Back</button><button class="kbtn" data-act="xNext" ${i >= n - 1 ? 'disabled' : ''}>Next picture</button></div></div>`;
    }
    if (kind === 'idea') {
      const base = it.base || it, last = (base.steps || [])[(base.steps || []).length - 1] || '';
      return `<div class="xway">${head}<ol class="steps">${tipsFor(it).teach.map((x) => `<li>${escM(x)}</li>`).join('')}</ol><p>${escM(tipsFor(it).strategy)}</p>${last ? `<p><b>For this problem:</b> ${escM(last)}</p>` : ''}</div>`;
    }
    return `<div class="xway">${head}<ol class="steps">${steps.map((x) => `<li>${escM(x)}</li>`).join('')}</ol></div>`;
  }
  function explainSpeech(it) {
    const kind = session.xkind || 'steps', c = C[it.skill];
    const lead = (session.xnew ? 'Let’s try it a new way. ' : '') + X_LABEL[kind] + ' ';
    if (kind === 'picture') return lead + (plainSteps(it)[session.xi || 0] || '');
    if (kind === 'idea') return lead + tipsFor(it).teach.join(' ');
    return lead + joinSteps(plainSteps(it));
  }
  // Pip's worked steps with one result left out, shown as a box
  function stepFillHtml(it) {
    const SENT = '7070707';
    return `<div class="paper-sheet"><span class="paper-tag">Pip's steps</span><ol>${it.steps.map((st, k) => {
      if (k !== it.blank.step) return `<li>${escM(st)}</li>`;
      const txt = st.slice(0, it.blank.at) + SENT + st.slice(it.blank.at + it.blank.len);
      return `<li class="now">${escM(txt).replace(SENT, '<span class="blank" role="img" aria-label="missing number">?</span>')}</li>`;
    }).join('')}</ol></div>`;
  }

  function doCheck() {
    const ch = child(), it = session.item;
    if (it.format === 'teach' || it.format === 'names') return doCheckExtra(it);
    const response = it.format === 'build' ? String(session.soroban[0] * 100 + session.soroban[1] * 10 + session.soroban[2]) : session.entry;
    if (it.format !== 'build' && !response) return;
    const res = E.check(it, response);
    const t = now();
    if (session.mode === 'placement') {
      if (session.probe) E.placementProbeRecord(session.ps, res.correct);
      else E.placementRecord(session.ps, res.correct, { format: it.format, response, answer: it.answer, misconception: res.misconception, op: it.op });
      ch.walk = session.ps; save();
      session.feedback = { ok: true, right: res.correct, text: res.correct ? 'Got it!' : 'Thanks! Let\'s keep exploring.' };
      if (res.correct) { react('capo'); sfx('correct'); setTimeout(moveSound, 260); }
      if (res.correct) session.correct++;
      if (res.misconception) { const st = ch.skills[it.skill]; st.misconceptions[res.misconception] = (st.misconceptions[res.misconception] || 0) + 1; }
      render(); return;
    }
    const first = session.tries === 0;
    if (first) {
      if (session.mode === 'check' && E.dueCheck(ch.skills[it.skill], t)) {
        E.recordCheckItem(ch.skills, it.skill, res.correct, t);
      } else {
        E.recordAttempt(ch.skills, it.skill, it, res, session.hint, t);
      }
      if (res.correct) session.correct++;
      save();
    }
    if (res.correct) {
      if (it.format === 'mistake') { ch.stats = ch.stats || {}; ch.stats.mistakesFixed = (ch.stats.mistakesFixed || 0) + 1; save(); }
      session.feedback = { ok: true, text: it.format === 'mistake' ? 'You fixed Pip’s mistake! ' + answerSay(it) : (PRAISE[it.skill] || 'Nice thinking! ' + tipsFor(it).strategy) + (first ? '' : ' You fixed it.') };
      // once a session, after a first-try answer, ask why it worked (self-explanation)
      const needWhy = E.evidenceMissing(ch.skills[it.skill], it.skill).includes('reason');
      if (first && (!session.whyDone || (needWhy && (session.whyCount || 0) < 2)) && it.format !== 'mistake' && ['learn', 'practice', 'review'].includes(session.mode)) {
        // the wrong choices come from this grade or earlier, so no choice needs math the child has not met
        const upTo = E.SKILL_ORDER.filter((id) => id !== it.skill && E.gradeOf(id) <= E.gradeOf(it.skill));
        let same = upTo.filter((id) => regionOf(id) === regionOf(it.skill) && C[id].strategy !== C[it.skill].strategy);
        if (new Set(same.map((id) => C[id].strategy)).size < 2) same = upTo.filter((id) => C[id].strategy !== C[it.skill].strategy);
        const others = []; for (let k = 0; others.length < 2 && k < 60; k++) { const id = rng.pick(same); if (!others.includes(C[id].strategy)) others.push(C[id].strategy); }
        if (others.length === 2) { session.whyCount = (session.whyCount || 0) + 1; const opts = [tipsFor(it).strategy].concat(others); for (let i = 2; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; } session.why = { options: opts, answer: opts.indexOf(tipsFor(it).strategy) }; session.whyDone = true; }
      }
      if (first && it.format !== 'mistake') waysOffer(it);
      if (!first && it.format !== 'mistake') { ch.stats = ch.stats || {}; ch.stats.fixedAfterClue = (ch.stats.fixedAfterClue || 0) + 1; save(); }
      react('capo'); sfx('correct'); setTimeout(moveSound, 260); FX.burst = '.buddy, .pip-say .pip-fig';
      // about one correct answer in three (never twice within 20 s), Pip dives down from the galaxy instead
      if (it.format !== 'mistake' && animLevel() === 'full' && (FX.forceDive || (Math.random() < 0.34 && Date.now() - (FX.lastDive || 0) > 20000))) FX.dive = true;
      speak(session.feedback.text + (session.ways ? ' ' + waysSay() : ''));
    } else {
      session.tries++;
      react('tilt'); sfx('clue');
      const clue = res.misconception ? E.MISCONCEPTIONS[res.misconception].clue : 'A clue! ' + tipsFor(it).nudge;
      if (session.tries >= 2) { showExplanation(it); session.feedback = { ok: false, final: true, showSteps: true, text: 'Let\'s look at how it works together. ' + answerSay(it) }; }
      else session.feedback = { ok: false, text: clue + ' Try again.' };
      speak(session.feedback.text);
    }
    render();
  }

  function finishSession() {
    const ch = child();
    if (session.mode === 'placement') {
      ch.discovery = Object.assign(E.discoverySummary(session.ps), { at: now() });
      delete ch.walk;
      E.applyPlacement(ch, session.ps.passed, now());
    }
    const lit = litCount(ch);
    ch.sessions.push({ start: now() - (Date.now() - session.start), end: now(), mode: session.mode, items: session.count, correct: session.correct });
    if (ch.sessions.length > 200) ch.sessions.shift();
    save();
    session.result = { placement: session.mode === 'placement', lit, newLit: Math.max(0, lit - session.litBefore), correct: session.correct, count: session.count, praise: 'You looked closely at every clue. That is how you learn.' };
    // the bridge: a skill lit in this session that powers an adventure brings one optional invitation (never during placement)
    const sk = session.skill, nowLit = sk && ch.skills[sk] && ['mastered', 'certified', 'placed'].includes(ch.skills[sk].status);
    if (!session.result.placement && invitesOn() && nowLit && session.wasLit === false) {
      const advId = Object.keys(E.ADVENTURES).find((id) => E.ADVENTURES[id].needs.includes(sk) && advOpen(ch, id));
      if (advId) session.result.invite = { adv: advId, skill: sk };
    }
    session.result.badges = awardBadges(ch);
    view = { name: 'end' };
    react(session.result.placement ? 'cheer' : 'dance');
    render();
    celebrate(session.result);
  }

  // ---------- sample learner ----------
  function makeSample() {
    const L = E.newLearner('Maya', 2019, 'pv', '2');
    L.sample = true;
    const t0 = Date.now() - 5 * E.DAY;
    E.applyPlacement(L, ['PV04', 'PV10', 'AS05'], t0);
    const r = E.makeRng(42);
    let clock = t0;
    const master = (id, misses) => {
      L.skills[id].learned = true;
      E.recordWhy(L.skills, id, true);
      const can = E.canOffer(id);
      if (can.transfer) { clock += 600000; E.recordAttempt(L.skills, id, { format: 'number', kind: 'transfer' }, { correct: true, misconception: null }, 0, clock); }
      if (can.stepfill) { clock += 600000; E.recordAttempt(L.skills, id, { format: 'stepfill', kind: 'stepfill' }, { correct: true, misconception: null }, 0, clock); }
      for (let i = 0; i < 13; i++) { const it = E.generate(id, r); clock += 600000; E.recordAttempt(L.skills, id, { format: i % 3 ? 'number' : 'choice' }, { correct: !(misses || []).includes(i), misconception: null }, 0, clock); }
    };
    master('PV05'); master('AS03'); clock += E.DAY; master('PV09', [4]); master('AS06'); clock += E.DAY;
    L.skills.AS07.learned = true;
    [true, false, true, true, false, true, false].forEach((ok) => { clock += 600000; E.recordAttempt(L.skills, 'AS07', { format: 'number' }, { correct: ok, misconception: ok ? null : 'M01' }, 0, clock); });
    clock += E.DAY;
    L.skills.AS08.learned = true;
    [true, true, false, true].forEach((ok) => { clock += 600000; E.recordAttempt(L.skills, 'AS08', { format: 'number' }, { correct: ok, misconception: ok ? null : 'M06' }, 0, clock); });
    L.sessions = [0, 1, 2, 3].map((d) => ({ start: t0 + d * E.DAY + 17 * 3600000, end: t0 + d * E.DAY + 17 * 3600000 + 14 * 60000, mode: 'practice', items: 8, correct: 6 }));
    L.placementDone = true;
    return L;
  }

