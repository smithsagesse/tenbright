  // ---------- Tenbright 2.0 Phase 6: strategy library ----------
  const STRAT_PARTS = [['concept', 'Mathematical idea'], ['skillsTxt', 'Skills'], ['readiness', 'Ready when'], ['childTxt', 'How Pip explains it'], ['visual', 'Picture'], ['examples', 'Worked examples'], ['procedureTxt', 'Step by step'], ['why', 'Why it works'], ['when', 'When to use it'], ['whenNot', 'When not to use it'], ['mistakesTxt', 'Common mistakes'], ['practice', 'Practice questions'], ['test', 'Independent mastery test'], ['originTxt', 'Where it comes from'], ['evidence', 'What the research says']];
  const hashId = (id) => id.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
  const escE = (x) => fracHtml(esc(x)); // the library body is English for now
  function stratHtml(sg, ch) {
    const r = E.makeRng(hashId(sg.id));
    const qs = Array.from({ length: 5 }, () => ST.question(sg.id, E, r));
    const steps = (q) => (sg.trial ? q.steps : plainSteps(q));
    const ex = qs.slice(0, 2).map((q) => `<p><b>${escE(q.prompt)}</b></p><ol>${steps(q).map((x) => `<li>${escE(x)}</li>`).join('')}</ol>`).join('');
    const practice = '<ul>' + qs.slice(2).map((q) => `<li>${escE(q.prompt)} <span class="hint-text">(${esc(q.answer)})</span></li>`).join('') + '</ul>';
    const tried = sg.trial && ch && (ch.trials || {})[sg.id];
    const test = 'Four new questions with no hints; 3 of 4 right on the first try shows the child can use it alone.' + (tried && tried.length ? ' ' + tried.map((x) => x.right + ' of ' + x.n).join(', ') + '.' : '');
    const v = { concept: sg.concept, skillsTxt: sg.skills.map((id) => E.SKILLS[id].name + ' (' + id + ')').join(', '), readiness: sg.readiness, childTxt: sg.child.join(' '), visual: sg.visual, examples: ex, procedureTxt: '<ol>' + sg.procedure.map((x) => `<li>${escE(x)}</li>`).join('') + '</ol>', why: sg.why, when: sg.when, whenNot: sg.whenNot, mistakesTxt: sg.mistakes.length ? sg.mistakes.map((m) => E.MISCONCEPTIONS[m].parent).join(' ') : 'None recorded yet.', practice, test, originTxt: sg.origin || 'Common to many curricula.', evidence: sg.evidence };
    const HTML = new Set(['examples', 'procedureTxt', 'practice']);
    return `<details class="lib-entry"><summary>${esc(sg.name)} <span class="lib-tag ${sg.status}">${sg.status === 'trial' ? 'Trial: kept only if the pilot shows children do better' : 'Taught in the lessons'}</span></summary><dl>${STRAT_PARTS.map(([k, label]) => `<dt>${label}</dt><dd>${HTML.has(k) ? v[k] : esc(v[k])}</dd>`).join('')}</dl></details>`;
  }
  function libraryList(q) {
    const ch = S.children.find((c) => c.id === view.childId) || S.children[0];
    const found = ST.search(q);
    return found.length ? found.map((sg) => stratHtml(sg, ch)).join('') : '<p>No strategy matches that search.</p>';
  }
  // the number-bond picture: the whole above, two parts below
  function bondSvg(whole, part, other) {
    return `<svg class="bond-svg" viewBox="0 0 260 200" role="img" aria-label="${esc('Number bond: the whole is ' + whole + ', the parts are ' + part + ' and ' + (other === null ? 'missing' : other) + '.')}"><line x1="130" y1="58" x2="62" y2="140" stroke="var(--ink)" stroke-width="4"></line><line x1="130" y1="58" x2="198" y2="140" stroke="var(--ink)" stroke-width="4"></line><circle cx="130" cy="50" r="40" fill="#FFF3D6" stroke="var(--ink)" stroke-width="4"></circle><circle cx="62" cy="150" r="36" fill="#E6F2FF" stroke="var(--ink)" stroke-width="4"></circle><circle cx="198" cy="150" r="36" fill="#E6F2FF" stroke="var(--ink)" stroke-width="4"></circle><text x="130" y="60" text-anchor="middle" font-size="30" font-weight="800" fill="#1E2A3B">${whole}</text><text x="62" y="160" text-anchor="middle" font-size="28" font-weight="800" fill="#1E2A3B">${part}</text><text x="198" y="160" text-anchor="middle" font-size="28" font-weight="800" fill="#1E2A3B">${other === null ? '?' : other}</text></svg>`;
  }
  function trialVisual(q, reveal) {
    if (q.bond) return bondSvg(q.bond.whole, q.bond.part, reveal ? Number(q.answer) : null);
    if (q.abacus) { const a = q.abacus.a; return `<div class="model">${sorobanHtml([0, Math.floor(a / 10), a % 10], false)}</div>`; }
    return '';
  }
  const trialsOn = () => !!(S.settings && S.settings.trials);
  function openTrials(ch) { return ST.LIST.filter((sg) => sg.status === 'trial' && ST.open(sg, ch.skills)); }
  function startTrialLesson(id) {
    const sg = ST.byId[id], r = E.makeRng(Date.now() % 100000);
    const ex = ST.question(id, E, r);
    session = { mode: 'trialLesson', trial: id, ex };
    view = { name: 'trialLesson' }; react('hello'); render(); speak(sg.child.join(' '));
  }
  function startTrialTest(id) {
    const rounds = Array.from({ length: ST.MASTERY_TEST.items }, () => { const q = ST.question(id, E, rng); return Object.assign({}, q, { game: 'trial', how: q.steps[q.steps.length - 1] }); });
    session = { mode: 'game', game: 'trial', trial: id, level: 1, rounds, i: 0, first: 0, tries: 0, picked: null, slices: [], entry: '', fb: null, start: Date.now() };
    view = { name: 'game' }; render(); speak(rounds[0].prompt);
  }

