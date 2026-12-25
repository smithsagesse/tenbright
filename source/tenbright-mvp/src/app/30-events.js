  // ---------- events ----------
  // iOS Safari only shows :active press feedback when a touch listener exists; this one does nothing else
  try { document.addEventListener('touchstart', () => {}, { passive: true }); } catch (e) {}
  app.addEventListener('keydown', (e) => {
    const g = e.target && e.target.closest && e.target.closest('[role="button"][data-act]');
    if (g && g.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    const ch = child();
    switch (act) {
      case 'go': view = { name: b.dataset.to }; confirmDelete = null; render(); break;
      case 'pauseLesson': pauseLesson(); break;
      case 'musicOpen': view = { name: 'map', music: true }; render(); speak(MUSIC_SAY); break;
      case 'musicClose': view = { name: 'map' }; stopSpeaking(); render(); { const t = app.querySelector('[data-act="musicOpen"]'); if (t) t.focus(); } break;
      case 'musicSet': S.settings.music = b.dataset.on === '1'; save(); render(); { const f = app.querySelector(`[data-act="musicSet"][data-on="${b.dataset.on}"]`); if (f) f.focus(); } break;
      case 'musicEnv': S.settings.music = true; S.settings.musicEnv = b.dataset.env; save(); render(); { const f = app.querySelector(`[data-act="musicEnv"][data-env="${b.dataset.env}"]`); if (f) f.focus(); } break;
      case 'musicVol': { const i = Math.max(0, Math.min(MUSIC_VOLS.length - 1, musicVolIndex() + (+b.dataset.d))); S.settings.musicVol = MUSIC_VOLS[i]; save(); render(); const f = app.querySelector(`[data-act="musicVol"][data-d="${b.dataset.d}"]:not([disabled])`) || app.querySelector('[data-act="musicVol"]:not([disabled])'); if (f) f.focus(); break; }
      case 'soundCheck': soundCheck(); break;
      case 'zuriPoke': {
        // Zuri plays her violin piece (7 seconds, sounds/zuri-violin.mp3, on the sound-effects volume); a second tap waits
        if (FX.zviolin) break;
        stopTune(); FX.zviolin = true; stopSpeaking(); render(); playTune('zuri-violin');
        clearTimeout(FX.zviolinT); FX.zviolinT = setTimeout(() => { FX.zviolin = false; if (view.name === 'map') render(); }, TUNE_MS);
        break;
      }
      case 'dest': view = { name: 'map', dest: b.dataset.id }; render(); speak(destSay(b.dataset.id, focusOf(child()))); break;
      case 'destClose': { const was = view.dest; view = { name: 'map' }; stopSpeaking(); render(); const t = app.querySelector(`[data-act="dest"][data-id="${was}"]`); if (t) t.focus(); break; }
      case 'sample': {
        const L = makeSample();
        if (!S.parent) { const salt = 'sample'; S.parent = { name: '', salt, pinHash: hashPin('1234', salt), consentAt: null, sampleOnly: true }; }
        S.children.push(L); S.activeChild = L.id; save();
        view = { name: 'who' }; render(); break;
      }
      case 'pick': {
        preloadPipAudio();
        const c = S.children.find((x) => x.id === b.dataset.id);
        if (hasPicLock(c)) { view = { name: 'picUnlock', childId: c.id, entry: [], miss: 0 }; react('hello'); render(); break; }
        S.activeChild = b.dataset.id; save(); view = { name: child().placementDone ? 'map' : 'intro' }; render(); break;
      }
      case 'picTap': {
        const c = S.children.find((x) => x.id === view.childId); if (!c) break;
        view.entry = (view.entry || []).concat(b.dataset.pic); sfx('hint');
        if (view.entry.length === PIC_LEN) {
          if (picHash(view.entry, c.picLock.salt) === c.picLock.hash) { S.activeChild = c.id; save(); view = { name: c.placementDone ? 'map' : 'intro' }; react('hello'); sfx('start'); }
          else { view.entry = []; view.miss = (view.miss || 0) + 1; react('tilt'); sfx('clue'); }
        }
        render(); const fb = app.querySelector(`[data-act="picTap"][data-pic="${b.dataset.pic}"]`); if (fb) fb.focus();
        break;
      }
      case 'picStart': view = { name: 'picSet', childId: b.dataset.id, entry: [], first: null, from: 'dashboard' }; render(); break;
      case 'picOff': { const c = S.children.find((x) => x.id === b.dataset.id); if (c) { delete c.picLock; save(); } render(); break; }
      case 'picUndo': view.entry = (view.entry || []).slice(0, -1); render(); break;
      case 'picSkip': view = view.from === 'dashboard' ? { name: 'dashboard', childId: view.childId } : { name: 'who' }; render(); break;
      case 'picPick': {
        view.mismatch = false;
        view.entry = (view.entry || []).concat(b.dataset.pic); sfx('hint');
        if (view.entry.length === PIC_LEN) {
          if (!view.first) { view.first = view.entry; view.entry = []; react('hop'); }
          else if (view.first.join() === view.entry.join()) {
            const c = S.children.find((x) => x.id === view.childId);
            const salt = Math.random().toString(36).slice(2, 10);
            c.picLock = { salt, hash: picHash(view.entry, salt) }; save(); sfx('badge');
            view = view.from === 'dashboard' ? { name: 'dashboard', childId: c.id } : { name: 'who' };
          } else { view.first = null; view.entry = []; view.mismatch = true; react('tilt'); sfx('clue'); }
        }
        render(); const fb = app.querySelector(`[data-act="picPick"][data-pic="${b.dataset.pic}"]`); if (fb) fb.focus();
        break;
      }
      case 'say': view.voice = b.dataset.who || null; speak(b.dataset.text, null, true); break;
      case 'testSound': sfx('correct'); setTimeout(() => sfx('badge'), 450); break;
      case 'look': { ch.look = Object.assign({}, ch.look, { [b.dataset.k]: b.dataset.v }); save(); react('hop'); sfx('poke'); render(); const nb = app.querySelector(`[data-act="look"][data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`); if (nb) nb.focus(); break; }
      case 'pipPoke': {
        const moves = [['capo', 'cheer', 'Watch me do capoeira!'], ['piano', 'piano', 'Let me play you a song!'], ['hello', 'wave', PIP_HELLO]];
        FX.pokes = (FX.pokes || 0) + 1;
        const m = moves[(FX.pokes - 1) % moves.length]; // capoeira first, then the piano, then a hello
        FX.poke = m[1]; clearTimeout(FX.pokeT);
        if (m[0] === 'piano') { stopTune(true); FX.zviolin = false; clearTimeout(FX.zviolinT); react('hop'); clearTimeout(FX.tuneT); playTune('pip-piano'); } else { react(m[0]); sfx(m[0] === 'capo' ? 'berimbau' : 'poke'); }
        render(); if (m[0] !== 'piano') speak(m[2]);
        FX.pokeT = setTimeout(() => { if (view.name === 'map' && FX.poke) { FX.poke = null; render(); } }, m[0] === 'piano' ? TUNE_MS : 3200);
        break;
      }
      case 'gate': view = { name: 'gate', next: b.dataset.next }; render(); break;
      case 'doc': docReturn = view.name === 'consent' ? 'consent' : view.name; view = { name: b.dataset.to, ret: docReturn, childId: view.childId }; render(); break;
      case 'back': view = { name: view.ret || 'welcome', childId: view.childId }; render(); break;
      case 'reloadData': location.reload(); break;
      case 'addChildGuard': if (!S.parent || S.parent.sampleOnly) { view = { name: 'consent' }; } else { view = { name: 'addChild' }; } render(); break;
      case 'copyData': { const ta = document.getElementById('data-json'); const st = document.getElementById('copy-status'); try { navigator.clipboard.writeText(ta.value).then(() => { st.textContent = T('Copied.'); }, () => { ta.select(); st.textContent = T('Select all and copy.'); }); } catch (err) { ta.select(); st.textContent = T('Select all and copy.'); } break; }
      case 'startPlacement': startSession('placement', 'PV04'); break;
      case 'restGo': nextItem(); break;
      case 'restBreak': view = { name: 'who' }; render(); break;
      case 'reconsent': if (S.parent) { S.parent.consentHistory = (S.parent.consentHistory || []).concat([{ notice: S.parent.notice || null, at: S.parent.consentAt || null }]); S.parent.notice = NOTICE_VERSION; S.parent.consentAt = Date.now(); save(); } render(); break;
      case 'focus': { const v = b.dataset.g; ch.focus = v === 'all' ? 'all' : +v; save(); render(); break; }
      case 'pipIdea': { const na = E.nextActivity(ch.skills, now(), focusOf(ch)); if (na.kind === 'learn') startSession('learn', na.skill); else startSession(na.kind, na.skill); break; }
      case 'region': {
        const fgr = focusOf(ch);
        const all = E.SKILL_ORDER.filter((id) => regionOf(id) === b.dataset.region);
        const onGrade = all.filter((id) => fgr === 'all' || E.gradeOf(id) === fgr);
        const ids = onGrade.some((id) => ch.skills[id].status !== 'locked') ? onGrade : all;
        const due = ids.find((id) => E.dueCheck(ch.skills[id], now()));
        if (due) { startSession('check', due); break; }
        const active = ids.filter((id) => ['learning', 'practiced'].includes(ch.skills[id].status)).sort((x, y) => ch.skills[x].p - ch.skills[y].p);
        if (active.length) { const id = active[0]; startSession(ch.skills[id].learned ? 'practice' : 'learn', id); break; }
        const done = ids.filter((id) => ch.skills[id].status !== 'locked');
        if (done.length) { session = null; startSession('review', done[0]); }
        break;
      }
      case 'autoplay': if (session && session.frames) { session.autoplay = !session.autoplay; if (session.autoplay) playFrames(); else stopSpeaking(); render(); } break;
      case 'listen': listen(); break;
      case 'startGuide': startGuide(); break;
      case 'guideNext': guideNext(); break;
      case 'guideBack': guideBack(); break;
      case 'guideSay': speak(guideSay(), null, true); break;
      case 'guideCheck': if (session.entry) guideCheck(session.entry); break;
      case 'installVoice': { const SR = SRClass(); if (SR && typeof SR.install === 'function') { VOICE.status = 'downloading'; render(); SR.install({ langs: [I.SPEECH_LANG[lang()]], processLocally: true }).then(() => refreshVoiceStatus()).then(render, render); } break; }
      case 'frameNext': if (session) session.autoplay = false; if (session && session.frames) { session.frame = Math.min((session.frame || 0) + 1, session.frames.length - 1); render(); const fr = session.frames[session.frame]; speak(fr.text); } break;
      case 'framePrev': if (session) session.autoplay = false; if (session && session.frames) { session.frame = Math.max((session.frame || 0) - 1, 0); render(); speak(session.frames[session.frame].text); } break;
      case 'beginPractice': ch.skills[session.skill].learned = true; if (ch.skills[session.skill].status === 'learning') ch.skills[session.skill].status = 'learning'; save(); session.mode = 'learn'; nextItem(); break;
      case 'exitSession': if (session && session.count > 0) finishSession(); else { view = { name: 'map' }; render(); } break;
      case 'digit': if (session.feedback && (session.feedback.ok || session.feedback.final)) break; if (b.dataset.d === '.' && !guideWaiting() && !(/\./.test(session.item.answer) || session.item.decimal)) break; if (session.entry.length < 9 && !(b.dataset.d === '.' && session.entry.includes('.'))) session.entry += b.dataset.d; if (session.feedback) session.feedback = null; render(); break;
      case 'del': session.entry = session.entry.slice(0, -1); render(); break;
      case 'clear': session.entry = ''; render(); break;
      case 'choose': if (session.feedback && (session.feedback.ok || session.feedback.final)) break; session.entry = b.dataset.v; session.feedback = null; render(); break;
      case 'heaven': { const r = +b.dataset.rod, v = session.soroban[r]; session.soroban[r] = v >= 5 ? v - 5 : v + 5; session.feedback = null; render(); break; }
      case 'earth': { const r = +b.dataset.rod, k = +b.dataset.k, v = session.soroban[r]; const e5 = v % 5, h = v - e5; const ne = k <= e5 ? k - 1 : k; session.soroban[r] = h + ne; session.feedback = null; render(); break; }
      case 'hint': { const was = session.hint; session.hint = Math.min(4, session.hint + 1); if (session.hint >= 4 && was < 4) showExplanation(session.item); react('think'); sfx('hint'); speak(session.hint >= 4 ? explainSpeech(session.item) : [null, tipsFor(session.item).nudge, tipsFor(session.item).strategy, plainSteps(session.item)[0]][session.hint]); render(); break; }
      case 'xNext': case 'xPrev': { const n = Math.max(1, (xDemo(session.item).steps || []).length); session.xi = Math.max(0, Math.min(n - 1, (session.xi || 0) + (act === 'xNext' ? 1 : -1))); render(); speak(plainSteps(session.item)[session.xi] || ''); const nb = app.querySelector(`[data-act="${act}"]:not([disabled])`) || app.querySelector('[data-act="xPrev"],[data-act="xNext"]'); if (nb) nb.focus(); break; }
      case 'check': doCheck(); break;
      case 'next': session.count++; nextItem(); break;
      case 'gameStart': startGame(b.dataset.g); break;
      case 'trialLesson': startTrialLesson(b.dataset.id); break;
      case 'trialTest': startTrialTest(b.dataset.id); break;
      case 'plank': if (session.fb && (session.fb.ok || session.fb.final)) break; session.picked = b.dataset.v; session.fb = null; render(); { const nb = app.querySelector(`[data-act="plank"][data-v="${b.dataset.v}"]`); if (nb) nb.focus(); } break;
      case 'slice': { if (session.fb && (session.fb.ok || session.fb.final)) break; const k = +b.dataset.k, set = new Set(session.slices); if (set.has(k)) set.delete(k); else set.add(k); session.slices = [...set]; session.fb = null; sfx('hint'); render(); const nb = app.querySelector(`[data-act="slice"][data-k="${k}"]`); if (nb) nb.focus(); break; }
      case 'gdigit': if (session.fb && (session.fb.ok || session.fb.final)) break; if (session.entry.length < 9 && !(b.dataset.d === '.' && session.entry.includes('.')) && !(b.dataset.d === '/' && session.entry.includes('/'))) session.entry += b.dataset.d; session.fb = null; render(); break;
      case 'gdel': session.entry = session.entry.slice(0, -1); render(); break;
      case 'gclear': session.entry = ''; render(); break;
      case 'gameCheck': { const g = session.game, rd = session.rounds[session.i]; gameCheck(g === 'bridge' || ((g === 'adventure' || g === 'friends') && rd.choices) || (rd.item && rd.item.format === 'choice') ? session.picked : g === 'pizza' ? session.slices.length : session.entry); break; }
      case 'achoose': if (session.fb && (session.fb.ok || session.fb.final)) break; session.picked = b.dataset.v; session.fb = null; render(); break;
      case 'advStart': startAdventure(b.dataset.id); break;
      case 'projStart': startProject(b.dataset.id); break;
      case 'pathOpen': openPath(); break;
      case 'shapeLab': openShapeLab(); break;
      case 'jStone': jStone(b.dataset.id); break;
      case 'slStart': slStart(b.dataset.id); break;
      case 'slCard': slTapCard(+b.dataset.i); break;
      case 'slDetCheck': slDetCheck(); break;
      case 'slPick': if (!view.sa.over) { view.sa.pick = view.sa.pick === +b.dataset.i ? null : +b.dataset.i; view.sa.fb = null; sfx('tap'); render(); } break;
      case 'slBin': slSortBin(b.dataset.b); break;
      case 'slName': slMatchName(b.dataset.n); break;
      case 'slChoose': slChoose(b.dataset.k); break;
      case 'slPiece': slPiece(b.dataset.c); break;
      case 'slReset': slReset(); break;
      case 'drDot': drDot(+b.dataset.i); break;
      case 'drUndo': drUndo(false); break;
      case 'drClear': drUndo(true); break;
      case 'drCheck': drCheck(); break;
      case 'slNext': slNext(); break;
      case 'slTurn': slTurn(b.dataset.d); break;
      case 'slSolid': slSolid(b.dataset.id); break;
      case 'slPart': slShowPart(b.dataset.k); break;
      case 'slFinish': slFinish(); break;
      case 'plArrow': pathArrow(b.dataset.d); break;
      case 'plBlock': if (view.pl.phase === 'build') { view.pl.prog.splice(Number(b.dataset.i), 1); view.pl.fb = null; render(); } break;
      case 'plClear': view.pl.prog = []; view.pl.rep = 1; view.pl.fb = null; view.pl.res = null; view.pl.at = -1; render(); break;
      case 'plRep': view.pl.rep = view.pl.rep % 3 + 1; render(); break;
      case 'plRun': pathRun(); break;
      case 'plDigit': if (view.pl.entry.length < 3) { view.pl.entry += b.dataset.d; render(); } break;
      case 'plDel': view.pl.entry = view.pl.entry.slice(0, -1); render(); break;
      case 'plAnswer': pathAnswer(); break;
      case 'plNext': view.pl.k++; openPath(); break;
      case 'isTap': islandTap(Number(b.dataset.r), Number(b.dataset.c)); break;
      case 'isMat': view.isl.mat = b.dataset.m; view.isl.tool = 'place'; render(); break;
      case 'isErase': view.isl.tool = 'erase'; render(); break;
      case 'isList': view.isl.list = !view.isl.list; view.isl.phase = islandData(child()).quest ? 'build' : null; view.isl.fb = null; render(); break;
      case 'isStart': islandStart(b.dataset.q); break;
      case 'isStop': { const ch = child(), I = islandData(ch); I.quest = null; islandSave(ch, I); Object.assign(view.isl, { phase: null, fb: null }); render(); break; }
      case 'isFree': Object.assign(view.isl, { phase: null, fb: null, doneId: null }); render(); break;
      case 'isCheck': islandCheckBuild(); break;
      case 'isDigit': if (view.isl.entry.length < 4) view.isl.entry += b.dataset.d; render(); break;
      case 'isDel': view.isl.entry = view.isl.entry.slice(0, -1); render(); break;
      case 'isAnswer': islandAnswer(); break;
      case 'islandOpen': openIsland(); break;
      case 'glOpen': openGrowthLab(); break;
      case 'glSet': glSet(b.dataset.k, b.dataset.v); break;
      case 'glQuiz': startGrowQuiz(); break;
      case 'llOpen': openLoanLab(); break;
      case 'llSet': llSet(b.dataset.k, b.dataset.v); break;
      case 'llQuiz': startLoanQuiz(); break;
      case 'advWatch': startExplainer(b.dataset.id, false); break;
      case 'xpNext': if (session.i < session.frames.length - 1) { session.i++; render(); speak(session.frames[session.i].say); } break;
      case 'xpBack': if (session.i > 0) { session.i--; render(); speak(session.frames[session.i].say); } break;
      case 'xpDone': { const id = session.adv, play = session.thenPlay; if (play) { session = { mode: 'explain', adv: id, frames: [], i: 0 }; startAdventureNow(id); } else { stopSpeaking(); view = { name: 'adventures' }; session = null; render(); } break; }
      case 'invLater': if (session && session.result) { session.result.invite = null; render(); } break;
      case 'gameNext': gameNext(); break;
      case 'lineStart': {
        const g = Number(ch.grade) || (focusOf(ch) === 'all' ? 2 : focusOf(ch));
        session = { mode: 'line', line: { items: Array.from({ length: 5 }, () => E.lineItem(g, rng)), i: 0, placed: null, checked: false, scores: [] }, start: Date.now() };
        view = { name: 'line' }; render(); const li0 = session.line.items[0]; speak('The line goes from ' + li0.lo + ' to ' + li0.hiLabel + '. Where does ' + li0.label + ' go?'); break;
      }
      case 'linePlace': break;
      case 'lineCheck': {
        const L = session.line, li = L.items[L.i]; if (L.placed === null) break;
        L.checked = true; const pae = E.linePAE(li, L.placed); L.scores.push(pae);
        ch.line = (ch.line || []).concat([{ at: now(), pae: Math.round(pae * 1000) / 1000, range: li.hi - li.lo }]).slice(-60); save();
        { const p0 = Math.round(pae * 100); react(p0 <= 10 ? 'capo' : 'tilt'); sfx(p0 <= 10 ? 'correct' : 'clue'); if (p0 <= 4) FX.burst = '.pip-say .pip-fig'; }
        render(); speak(lineVerdict(li, L.placed)); break;
      }
      case 'lineNext': {
        const L = session.line; L.i++; L.placed = null; L.checked = false;
        if (L.i >= L.items.length) { ch.sessions.push({ start: now() - (Date.now() - session.start), end: now(), mode: 'line', items: L.items.length, correct: L.scores.filter((x) => x <= 0.1).length }); save(); const nb = awardBadges(ch); session.lineBadges = nb; view = { name: 'lineEnd' }; react('dance'); render(); celebrate({ small: true, badges: nb }); break; }
        render(); const li = L.items[L.i]; speak('Where does ' + li.label + ' go?'); break;
      }
      case 'lineExit': view = { name: 'map' }; session = null; render(); break;
      case 'whoLang': { whoLangOpen = !whoLangOpen; render(); break; }
      case 'lang': { whoLangOpen = false; S.settings.lang = b.dataset.l; save(); if (applyLang(S.settings.lang) === true) render(); break; }
      case 'mwhy': {
        const it2 = session.item, k = b.dataset.k, okk = k === it2.mis;
        session.mnote = { ok: okk, text: (okk ? 'Yes! ' : 'Not quite. ') + E.PIP_DID[it2.mis] };
        ch.stats = ch.stats || {}; if (okk) ch.stats.mistakesSpotted = (ch.stats.mistakesSpotted || 0) + 1; E.recordWhy(ch.skills, it2.skill, okk); save();
        session.mstage = 'fix'; react(okk ? 'capo' : 'tilt'); sfx(okk ? 'correct' : 'clue'); render(); speak(session.mnote.text + ' What should the answer be?'); break;
      }
      case 'wbOpen': wbOpen(b.dataset.skill, false); break;
      case 'wbOpenAdult': wbOpen(b.dataset.skill, true, b.dataset.l, null, b.dataset.cid); break;
      case 'wbSave': wbSave(); break;
      case 'wbOpenSaved': { const ch = S.children.find((c) => c.id === b.dataset.cid), x = ch && ch.saved && ch.saved[+b.dataset.i]; if (x) wbOpen(x.s, b.dataset.adult === '1', x.l, x.seed, ch.id); break; }
      case 'wbRemove': wbUnsave(S.children.find((c) => c.id === b.dataset.cid), +b.dataset.i); break;
      case 'wbLevel': view.wb.level = b.dataset.l; view.wb.seed = (Math.random() * 4294967295) >>> 0; render(); break;
      case 'wbNew': view.wb.seed = (Math.random() * 4294967295) >>> 0; render(); break;
      case 'wbPrint': wbPrint(); break;
      case 'csOpen': stopSpeaking(); csOpen(b.dataset.region, null, b.dataset.adult === '1'); break;
      case 'csGrade': view.cs.grade = +b.dataset.g; view.cs.note = null; render(); break;
      case 'hkOpen': case 'hkExit': case 'hkNext': case 'hkBack': case 'hkAgain': case 'hkPick': case 'hkDigit': case 'hkDel': case 'hkCheck': case 'hkApple': hkAct(act, b); break;
      case 'hkPractice': startSession('practice', view.hk.id); break;
      case 'csPrint': csPrint(); break;
      case 'csKind': NH_PICK[nhWho()] = b.dataset.v; render(); { const k = app.querySelector(`[data-act=csKind][data-v="${NH_PICK[nhWho()]}"]`); if (k) k.focus({ preventScroll: true }); } break;
      case 'csKey': view.cs.key = !view.cs.key; render(); { const k = app.querySelector('[data-act=csKey]'); if (k) k.focus({ preventScroll: true }); } break;
      case 'csBack': view = { name: view.cs.adult ? 'dashboard' : 'map' }; render(); break;
      case 'wbApp': { const sk = view.wb.skill; startSession('practice', sk); break; }
      case 'wbBack': view = { name: view.wb.adult ? (view.wb.from === 'workbookLib' ? 'workbookLib' : 'dashboard') : (session && session.result ? 'end' : 'map') }; render(); break;
      case 'wbGrade': view = { name: 'workbookLib', wbGrade: +b.dataset.g }; render(); break;
      case 'wFewer': {
        const s = session.ways, best = s.w.taught.n < s.other.n ? 'taught' : 'other', okk = b.dataset.k === best;
        s.fewer = okk ? 'right' : 'look'; recordExtra(session.item.skill, okk, 'ways');
        react(okk ? 'proud' : 'think'); if (okk) sfx('correct');
        render(); speak(wayCount(okk, best === 'taught' ? s.w.taught : s.other) + ' ' + WAYS_EASY); break;
      }
      case 'wEasy': { session.ways.easy = true; react('cheer'); render(); speak(WAYS_BOTH(session.ways.w.answer)); break; }
      case 'tCard': { const i = +b.dataset.i; if (!session.tpicked.includes(i)) session.tpicked.push(i); session.feedback = session.feedback && session.feedback.final ? session.feedback : null; render(); break; }
      case 'tUndo': session.tpicked.pop(); render(); break;
      case 'tWhy': {
        const it2 = session.item; session.twhy.picked = +b.dataset.i; const okk = session.twhy.picked === it2.whyAnswer;
        react(okk ? 'proud' : 'think'); if (okk) sfx('correct');
        render(); speak((okk ? 'Yes! ' : 'Here is why: ') + it2.whys[it2.whyAnswer]); break;
      }
      case 'nToggle': { const v = b.dataset.v, p = session.npicked; const k = p.indexOf(v); if (k >= 0) p.splice(k, 1); else p.push(v); session.feedback = session.feedback && session.feedback.final ? session.feedback : null; render(); break; }
      case 'why': {
        const w = session.why; w.picked = +b.dataset.i;
        E.recordWhy(ch.skills, session.item.skill, w.picked === w.answer); save();
        if (w.picked === w.answer) { ch.stats = ch.stats || {}; ch.stats.whyRight = (ch.stats.whyRight || 0) + 1; save(); react('proud'); sfx('correct'); } else react('think');
        render(); speak((w.picked === w.answer ? 'Yes! ' : 'Here is why: ') + w.options[w.answer]); break;
      }
      case 'pin': pinEntry = ''; pinTarget = b.dataset.target; view = { name: 'pin' }; render(); break;
      case 'pinDigit': {
        pinEntry += b.dataset.d;
        if (pinEntry.length === 4) {
          if (pinMatches(pinEntry)) { pinEntry = ''; view = { name: pinTarget || 'dashboard', childId: S.activeChild }; }
          else { pinEntry = ''; view = { name: 'pin', pinError: true }; }
        }
        render(); break;
      }
      case 'pinDel': pinEntry = pinEntry.slice(0, -1); render(); break;
      case 'dashChild': view.childId = b.dataset.id; confirmDelete = null; render(); break;
      case 'skip': S.timeOffset = (S.timeOffset || 0) + 7 * E.DAY; save(); render(); break;
      case 'resetClock': S.timeOffset = 0; save(); render(); break;
      case 'askDelete': confirmDelete = b.dataset.id; render(); break;
      case 'askDeleteAll': confirmDelete = 'ALL'; render(); break;
      case 'cancelDelete': confirmDelete = null; render(); break;
      case 'doDelete': S.children = S.children.filter((c) => c.id !== b.dataset.id); confirmDelete = null; save(); view = { name: S.children.length ? 'dashboard' : 'addChild' }; render(); break;
      case 'doDeleteAll': S = { parent: null, children: [], settings: { sessionMin: 15 }, timeOffset: 0 }; try { localStorage.removeItem(KEY); } catch (err) {} confirmDelete = null; view = { name: 'welcome' }; render(); break;
    }
  });

  app.addEventListener('change', (e) => {
    if (e.target.id === 'sess-len') { S.settings.sessionMin = +e.target.value; save(); }
    if (e.target.id === 'app-lang') { S.settings.lang = e.target.value; save(); if (applyLang(S.settings.lang) === true) render(); }
    if (e.target.id === 'big-text') { S.settings.bigText = !!e.target.checked; save(); render(); }
    if (e.target.id === 'narr-on') { S.settings.narrate = !!e.target.checked; save(); }
    if (e.target.id === 'speech-pace') { S.settings.pace = PACE[e.target.value] ? e.target.value : 'standard'; save(); speak('This is how I sound at this pace.', null, true); }
    if (e.target.id === 'voice-vol') { S.settings.voiceVol = +e.target.value / 100; save(); if (SND.voice) SND.voice.gain.value = voiceVol(); }
    if (e.target.id === 'music-on') { S.settings.music = !!e.target.checked; save(); render(); const el = document.getElementById('music-on'); if (el) el.focus(); return; }
    if (e.target.id === 'music-env') { S.settings.musicEnv = e.target.value; save(); render(); const el = document.getElementById('music-env'); if (el) el.focus(); return; }
    if (e.target.id === 'sfx-on') { S.settings.sfx = !!e.target.checked; save(); render(); const el = document.getElementById('sfx-on'); if (el) el.focus(); }
    if (e.target.id === 'music-vol') { S.settings.musicVol = +e.target.value / 100; save(); musicUpdate(); return; }
    if (e.target.id === 'sfx-vol') { S.settings.sfxVol = +e.target.value / 100; save(); sfx('correct'); }
    if (e.target.id === 'anim-level') { S.settings.anim = e.target.value; save(); render(); const el = document.getElementById('anim-level'); if (el) el.focus(); }
    if (e.target.id === 'wb-key' && view.wb) { view.wb.key = !!e.target.checked; render(); const el = document.getElementById('wb-key'); if (el) el.focus(); return; }
    if (['adv-on', 'invest-on', 'invite-on', 'loan-on'].includes(e.target.id)) { const k = { 'adv-on': 'adventures', 'invest-on': 'investing', 'invite-on': 'invites', 'loan-on': 'loans' }[e.target.id], id = e.target.id; S.settings[k] = !!e.target.checked; save(); render(); const el = document.getElementById(id); if (el) el.focus(); }
    if (e.target.id === 'trial-on') { S.settings.trials = !!e.target.checked; save(); render(); const el = document.getElementById('trial-on'); if (el) el.focus(); }
    if (e.target.id === 'voice-on') { S.settings.voice = !!e.target.checked && VOICE.status === 'available'; S.settings.voiceAt = S.settings.voice ? Date.now() : null; save(); render(); }
    if (e.target.id === 'sgrade') { const n = document.getElementById('sgrade-note'); if (n) n.textContent = gradeNote(e.target.value); }
    if (e.target.id === 'child-grade' || e.target.id === 'child-focus') {
      const c = S.children.find((x) => x.id === view.childId) || S.children[0];
      if (c) {
        if (e.target.id === 'child-grade') { c.grade = e.target.value || null; if (c.grade) c.focus = E.defaultFocus(c.grade); }
        else c.focus = e.target.value === 'all' ? 'all' : +e.target.value;
        save(); render();
      }
    }
  });

  app.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'gate-form') {
      const y = +document.getElementById('gate-year').value.trim();
      const err = document.getElementById('gate-error');
      const thisYear = new Date().getFullYear();
      if (!(y > 1900 && thisYear - y >= 18)) { err.textContent = T('This part is for grown-ups. Ask a parent to set things up.'); err.hidden = false; return; }
      if (view.next === 'sample') { const L = makeSample(); if (!S.parent) { const salt = 'sample'; S.parent = { name: '', salt, pinHash: hashPin('1234', salt), consentAt: null, sampleOnly: true }; } S.children.push(L); S.activeChild = L.id; save(); view = { name: 'who' }; render(); return; }
      view = { name: 'consent' }; render(); return;
    }
    if (e.target.id === 'consent-form') {
      const err = document.getElementById('consent-error');
      const pin = document.getElementById('pin').value.trim();
      if (!document.getElementById('c-guardian').checked || !document.getElementById('c-record').checked) { err.textContent = T('Please check both boxes to continue. Tenbright cannot keep a learning record without your agreement.'); err.hidden = false; return; }
      if (!/^\d{4}$/.test(pin)) { err.textContent = T('Your PIN needs exactly 4 digits, like 2580.'); err.hidden = false; return; }
      const salt = Math.random().toString(36).slice(2, 10);
      S.parent = { name: document.getElementById('pname').value.trim().slice(0, 30), salt, pinHash: hashPin(pin, salt), consentAt: Date.now(), notice: NOTICE_VERSION, method: 'on-device agreement (preview)' };
      save(); askPersist(); view = { name: 'addChild' }; render();
    }
    if (e.target.id === 'child-form') {
      const nick = document.getElementById('nick').value.trim();
      const err = document.getElementById('child-error');
      if (!nick) { err.textContent = T('Add a nickname so your child can find their profile.'); err.hidden = false; return; }
      if (childrenFull()) { render(); return; } // a second tab or an old screen cannot go past the limit
      const L = E.newLearner(nick.slice(0, 16), +document.getElementById('byear').value, null, document.getElementById('sgrade').value);
      const fe = document.getElementById('feel-enjoy'), fc = document.getElementById('feel-conf');
      if (consentCurrent() && ((fe && fe.value) || (fc && fc.value))) L.feel = { enjoy: (fe && fe.value) || null, confidence: (fc && fc.value) || null };
      S.children.push(L); S.activeChild = L.id; save();
      const pl = document.getElementById('pic-lock');
      view = pl && pl.checked ? { name: 'picSet', childId: L.id, entry: [], first: null, from: 'add' } : { name: 'who' }; render();
    }
  });

