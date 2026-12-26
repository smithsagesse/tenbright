  // ---------- picture passwords: each child opens only their own profile ----------
  // A child taps 3 of 9 pictures to open their profile, so a brother or sister can't play (and log answers) in it by
  // accident. It works before a child can read. It is stored salted and hashed with the child's record on this device.
  // It prevents mix-ups between children; it is not a security lock (the grown-ups PIN guards settings and data).
  const PICS = [
    ['fox', 'fox', '<path d="M8 10 L18 18 L30 18 L40 10 L38 28 Q24 44 10 28 Z" fill="#F08A3C"/><path d="M15 30 Q24 40 33 30 Q24 34 15 30 Z" fill="#FFF6E6"/><circle cx="18" cy="25" r="2.6" fill="#1E2A3B"/><circle cx="30" cy="25" r="2.6" fill="#1E2A3B"/><circle cx="24" cy="32" r="2.4" fill="#1E2A3B"/>'],
    ['moon', 'moon', '<path d="M30 6 A18 18 0 1 0 42 32 A14 14 0 1 1 30 6 Z" fill="#F4C542"/><circle cx="18" cy="24" r="2.2" fill="#D9A520"/><circle cx="23" cy="33" r="1.6" fill="#D9A520"/>'],
    ['star', 'star', '<path d="M24 5 L29.5 17.5 L43 18.5 L32.5 27.5 L36 41 L24 33.5 L12 41 L15.5 27.5 L5 18.5 L18.5 17.5 Z" fill="#FFC93C" stroke="#E0A21B" stroke-width="2" stroke-linejoin="round"/>'],
    ['fish', 'fish', '<path d="M6 24 Q20 8 36 24 Q20 40 6 24 Z" fill="#4C9BE8"/><path d="M34 24 L44 14 L44 34 Z" fill="#2F7BC8"/><circle cx="15" cy="21" r="2.6" fill="#1E2A3B"/>'],
    ['apple', 'apple', '<path d="M24 14 C10 6 4 22 10 34 C14 42 20 42 24 39 C28 42 34 42 38 34 C44 22 38 6 24 14 Z" fill="#E5484D"/><path d="M24 14 Q24 8 28 4" stroke="#6B4A2B" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 9 Q33 4 37 9 Q31 13 26 9 Z" fill="#3FA34D"/>'],
    ['boat', 'boat', '<path d="M6 30 L42 30 L36 40 L12 40 Z" fill="#B5651D"/><path d="M24 6 L24 28 L10 28 Z" fill="#FFFFFF" stroke="#9AA7B8" stroke-width="1.5"/><path d="M26 10 L26 28 L38 28 Z" fill="#E5484D"/><path d="M4 43 Q10 40 16 43 Q22 46 28 43 Q34 40 40 43" stroke="#4C9BE8" stroke-width="2.5" fill="none"/>'],
    ['flower', 'flower', '<path d="M24 30 L24 46" stroke="#3FA34D" stroke-width="3"/><circle cx="24" cy="10" r="7" fill="#F7A8C4"/><circle cx="35" cy="19" r="7" fill="#F7A8C4"/><circle cx="31" cy="31" r="7" fill="#F7A8C4"/><circle cx="17" cy="31" r="7" fill="#F7A8C4"/><circle cx="13" cy="19" r="7" fill="#F7A8C4"/><circle cx="24" cy="22" r="6" fill="#FFC93C"/>'],
    ['sun', 'sun', '<circle cx="24" cy="24" r="10" fill="#FFB020"/><g stroke="#FFB020" stroke-width="3.5" stroke-linecap="round"><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4"/></g>'],
    ['tree', 'tree', '<path d="M21 32 h6 v12 h-6 Z" fill="#8A5A33"/><circle cx="24" cy="18" r="13" fill="#3FA34D"/><circle cx="16" cy="25" r="8" fill="#349141"/><circle cx="32" cy="25" r="8" fill="#349141"/>']
  ];
  const picSvg = (id, size) => { const p = PICS.find((x) => x[0] === id); return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${p[2]}</svg>`; };
  const PIC_LEN = 3;
  const picHash = (seq, salt) => hashPin('pics:' + seq.join('-'), salt);
  const hasPicLock = (c) => !!(c && c.picLock && c.picLock.hash);
  function picPad(entry, act, hide) {
    return `<div class="pic-dots" aria-live="polite" aria-label="${entry.length} of ${PIC_LEN} pictures chosen">${Array.from({ length: PIC_LEN }, (_, i) => `<span class="${i < entry.length ? 'on' : ''}${hide ? ' dot' : ''}">${i < entry.length && !hide ? picSvg(entry[i], 34) : ''}</span>`).join('')}</div>
      <div class="pic-pad" role="group" aria-label="Secret pictures">${PICS.map(([id, name]) => `<button data-act="${act}" data-pic="${id}" aria-label="${name}">${picSvg(id, 56)}</button>`).join('')}</div>`;
  }
  // At most 6 children per device (owner, Dec 4, 2026; TB-QA-022): a heavy user's saved progress can reach about 0.82 MB and
  // a browser keeps about 5 MB per site, so more would risk failed saves. The sample learner does not count. A device that
  // already holds more (from before the limit) keeps them all; only adding is stopped.
  const MAX_CHILDREN = 6;
  const childCount = () => S.children.filter((c) => !c.sample).length;
  const childrenFull = () => childCount() >= MAX_CHILDREN;
  const CHILDREN_FULL = 'This device holds up to 6 children, so their saved progress always fits. To add another child, remove one on the grown-ups page first.';
  // Number Line feedback (content review R1, Dec 23, 2026): which way the true spot is from the child's own guess. No
  // percentages and no comparison with an earlier warm-up.
  const LINE_SAY = { hit: 'Bullseye! You found the spot.', nearR: 'So close! The spot is just a little to the right.', nearL: 'So close! The spot is just a little to the left.', farR: 'Here is where it lives. The spot is farther to the right.', farL: 'Here is where it lives. The spot is farther to the left.' };
  const lineVerdict = (li, placed) => { const p = Math.round(E.linePAE(li, placed) * 100); return p <= 4 ? LINE_SAY.hit : LINE_SAY[(p <= 10 ? 'near' : 'far') + (li.target > placed ? 'R' : 'L')]; };
  // the whole sentence is translated first, then its number is made big: cut into pieces, "Where does" stayed English in every language
  const lineAsk = (label) => { const s = T('Where does ' + label + ' go?'); return `<span class="tr">${esc(s).replace(/\d[\d,.]*\d(?:\/\d+)?|\d(?:\/\d+)?/, (n) => `<span class="num big-target">${fracHtml(n)}</span>`)}</span>`; };
  const VIEWS = {
    welcome() {
      return `<header class="hero">
        <div class="hero-media" aria-hidden="true" data-3d><picture class="hero-pic"><img class="hero-img" src="art/welcome.webp" srcset="art/welcome.webp 960w, art/welcome-1600.webp 1600w, art/welcome-2560.webp 2560w" sizes="(min-width: 721px) 640px, 100vw" width="960" height="1023" alt="" decoding="async" fetchpriority="high" data-depth="art/welcome-depth.webp" data-pos="50 30" data-amp="0.018 0.012" data-focus="0.45"></picture>
        <div class="hero-scrim"></div></div>
        <div class="hero-bar">
          <div class="wordmark">${markSvg} Tenbright <small>Early version</small></div>
          <div class="row lang-pick" role="group" aria-label="Language" data-notr>${Object.entries(I.LANGS).map(([k, v]) => `<button class="btn ${lang() === k ? 'primary' : ''}" data-act="lang" data-l="${k}" lang="${I.HTML_LANG[k]}" aria-pressed="${lang() === k}">${v}</button>`).join('')}</div>
        </div>
        <div class="hero-copy">
          <div class="hero-pip">${pipSvg(84, 'wave', { react: reactNow() })}</div>
          <h1>Math your child can see, practice and keep.</h1>
          <p>Grades 1–5. Numbers, addition and subtraction, multiplication and division, fractions, decimals, money, time, measurement, and shapes. All taught step by step with Pip and practiced in interactive lessons. Skills are checked again after 7, 30, and 90 days to track progress and find learning gaps.</p>
        </div>
      </header>
      <main class="paper paper-after-hero">
        <div class="grid2">
          <div class="card"><span class="eyebrow">For grown-ups first</span><p>You set things up and give consent. Your child never sees a form, a price or an ad.</p><button class="btn primary" data-act="gate" data-next="consent">Set up as a parent</button></div>
          <div class="card"><span class="eyebrow">Just looking?</span><p>Open a sample learner with a week of made-up progress, including a common subtraction mix-up.</p><button class="btn" data-act="gate" data-next="sample">Try the sample learner</button></div>
        </div>
        ${childPic('child-pic welcome-child')}
        <p class="note">This preview keeps everything on this device, in this browser. Nothing is sent to a server, shared, or used to train AI. Clearing your browser data erases it.</p>
        ${footerLinks()}
      </main>`;
    },
    gate() {
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Grown-ups only</div></div>
        <form class="card" id="gate-form" novalidate>
          <div class="field"><label for="gate-year">To continue, type the year you were born</label><input type="text" id="gate-year" inputmode="numeric" maxlength="4" autocomplete="off" data-autofocus><span class="hint-text">This keeps children out of setup. We don't store your answer.</span></div>
          <p class="error" id="gate-error" hidden></p>
          <div class="row"><button class="btn primary" type="submit">Continue</button><button class="btn" type="button" data-act="go" data-to="welcome">Back</button></div>
        </form>
      </main>`;
    },
    privacy() {
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Privacy notice</div><button class="btn" data-act="back">Back</button></div>
        <article class="card" style="gap:14px">
          <p class="hint-text">${NOTICE_VERSION}. This notice covers the Tenbright preview app.</p>
          <h2 style="font-size:20px">Who runs Tenbright</h2>
          <p>Tenbright is a product of the Global Mathematics Intelligence Academy (GMIA). Contact: [operator legal name, mailing address, email and phone, to be added before public launch].</p>
          <h2 style="font-size:20px">What we collect from children, and how</h2>
          <p>With a parent's consent, the app keeps a child's nickname, birth year and school grade (used only to choose where to start and which grade to show first), and a record of their answers: which skill, whether it was right, which hints they used, which strategy they chose and how long they took, plus how close their number-line warm-up estimates were, the badges they earned and the look they chose for Pip. If a parent turns on secret pictures, only a scrambled code of the child's pictures is kept, so that only that child opens the profile. If a parent chooses to answer them, two optional answers about how the child feels about math are kept, only to start the first puzzles more gently. Children type numbers and tap choices. The app has no chat, camera, photos, location or contacts, and asks for no real name.</p>
          <h2 style="font-size:20px">Maker Island (added in v1.4)</h2>
          <p>What your child builds on Maker Island is kept on this device so they can come back to it: the island's tiles, which building challenges they finished and which floor shapes they found. It is never sent anywhere, and it is erased with the rest of your child's data.</p>
          <h2 style="font-size:20px">Saved worksheets (added in v1.5)</h2>
          <p>If your child or you tap "Save for later" on a paper worksheet, Tenbright keeps a short list on this device so the same sheet can be opened and printed again: the skill, the level, a sheet code and the date it was saved, at most 20 sheets. Nothing your child writes on paper is kept or seen by the app. The list is never sent anywhere, saved sheets older than 13 months are removed, and you can remove any sheet at any time on the grown-ups page or on the sheet itself.</p>
          <h2 style="font-size:20px">Voice answers (off unless you turn them on)</h2>
          <p>If you switch on voice answers on the grown-ups page, your child can tap the Talk button and say a number or a short command such as "next". Speech is turned into text by your browser on this device; Tenbright uses it only if the browser can promise this happens on the device. The words are used once to read the answer and are then discarded. No audio and no transcript is recorded, kept or sent to us or anyone else. The microphone is used only after a tap on Talk, for one short answer. Pip never asks your child to say their name or anything about themselves. You can switch voice answers off at any time.</p>
          <h2 style="font-size:20px">Where it is kept</h2>
          <p>In this preview, everything stays in this browser on this device. Nothing is sent to us or to anyone else. The app loads no outside fonts, analytics, ads or trackers. Pip's and Zuri's voices are recordings included in the app. If a sentence has no recording, a voice built into your device reads it. Speech recognition, if you turn it on, runs only on your device.</p>
          <h2 style="font-size:20px">How we use it</h2>
          <p>Only to choose your child's next activity, to check that learning lasts, and to show you their progress. We do not sell or share children's information, show ads, build marketing profiles, or use it to train AI.</p>
          <h2 style="font-size:20px">How long we keep it</h2>
          <p>Answer records and session history older than 13 months are deleted automatically. Everything else stays until you delete it.</p>
          <h2 style="font-size:20px">Your rights as a parent</h2>
          <p>You can review everything stored about your child from the grown-ups page ("See everything stored"), delete one child's data, or erase everything at any time. Erasing everything withdraws your consent. We will not require more information than the app needs as a condition of your child playing.</p>
          <h2 style="font-size:20px">Changes</h2>
          <p>If we change what we collect or how we use it, we will ask for your consent again before the change applies to your child.</p>
        </article>
      </main>`;
    },
    terms() {
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Terms of use</div><button class="btn" data-act="back">Back</button></div>
        <article class="card" style="gap:14px">
          <p>Tenbright is a free preview for families. It is offered as is, while we test it with families before a full launch.</p>
          <p>A parent or legal guardian must set it up and agree to the privacy notice. Children use it under that parent's account on this device.</p>
          <p>Tenbright supports learning; it is not a replacement for a teacher, and it makes no promise of particular test results.</p>
          <p>The Tenbright name, Pip and the other characters, the artwork and the software belong to GMIA. Lesson techniques are taught for their mathematics; the history note on the "all from 9" strategy explains where it comes from.</p>
          <p>Picture credits: some pictures of everyday things are Microsoft Fluent Emoji, used under the MIT License. The license text comes with the app (art/obj/LICENSE.txt). The coin pictures are made from US Mint images, which are in the public domain.</p>
          <p>Fonts: Nunito, Atkinson Hyperlegible, Cairo and Playwrite US Modern (the cursive names on the map), all under the SIL Open Font License 1.1 and built into the app.</p>
          <p>There are no purchases in the preview. If paid plans are added, prices, renewal and how to cancel will be shown clearly before anyone pays.</p>
          <p>Questions: [contact email to be added before public launch].</p>
        </article>
      </main>`;
    },
    data() {
      const ch = S.children.find((c) => c.id === view.childId) || S.children[0];
      const json = JSON.stringify({ nickname: ch.nickname, birthYear: ch.birthYear, created: new Date(ch.created).toISOString(), skills: ch.skills, sessions: ch.sessions }, null, 2);
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Everything stored about ${esc(ch.nickname)}</div><button class="btn" data-act="go" data-to="dashboard">Back</button></div>
        <p class="lead">This is the complete record this device keeps for ${esc(ch.nickname)}. Nothing else is collected, and none of it leaves this device.</p>
        <div class="row"><button class="btn" data-act="copyData">Copy to clipboard</button><span class="hint-text" id="copy-status" aria-live="polite"></span></div>
        <textarea id="data-json" readonly style="width:100%;min-height:360px;font-family:ui-monospace,Menlo,monospace;font-size:15px;border:1px solid var(--hairline);border-radius:8px;padding:12px;background:var(--surface);color:var(--ink)">${esc(json)}</textarea>
      </main>`;
    },
    consent() {
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Tenbright <small>for Parents</small></div></div>
        <h1 style="font-size:30px">Before your child plays</h1>
        <form class="card" id="consent-form" novalidate>
          <div class="field"><label for="pname">Your first name (optional)</label><input type="text" id="pname" autocomplete="given-name" maxlength="30"></div>
          <fieldset class="field" style="border:none;padding:0;margin:0;gap:10px">
            <legend>What Tenbright keeps</legend>
            <p class="hint-text">Your child's nickname and birth year, their answers, timings, hints used, which strategies they chose, and the badges they earned. If you choose to answer them, two questions about how your child feels about math. That is all. It stays on this device.</p>
            <label class="check"><input type="checkbox" id="c-guardian"> I am this child's parent or legal guardian.</label>
            <label class="check"><input type="checkbox" id="c-record"> I agree that Tenbright may keep my child's learning record on this device to choose their next activity and show me their progress.</label>
            <p class="hint-text">Sharing with anyone else is not offered: there are no ads, no analytics companies and no AI training on your child's data. You can review or delete it at any time. Full details: <button class="btn" type="button" style="min-height:36px;padding:0 12px" data-act="doc" data-to="privacy">Privacy notice</button></p>
          </fieldset>
          <div class="field"><label for="pin">Choose a 4-digit grown-ups PIN</label><input type="password" id="pin" inputmode="numeric" maxlength="4" autocomplete="new-password"><span class="hint-text">Keeps your child out of settings and reports.</span></div>
          <p class="error" id="consent-error" hidden></p>
          <div class="row"><button class="btn primary" type="submit">Agree and continue</button><button class="btn" type="button" data-act="go" data-to="welcome">Back</button></div>
        </form>
        <p class="note">In the full product this step will use an FTC-recognized method of verifiable parental consent. This preview records your agreement on this device only.</p>
      </main>`;
    },
    addChild() {
      const years = []; for (let y = 2021; y >= 2014; y--) years.push(y);
      if (childrenFull()) return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Tenbright <small>for Parents</small></div></div>
        <h1 style="font-size:30px">Add a child</h1>
        <section class="card" role="status"><p>${CHILDREN_FULL}</p><div class="row"><button class="btn primary" data-act="go" data-to="dashboard" data-autofocus>Back to the grown-ups page</button></div></section>
      </main>`;
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Tenbright <small>for Parents</small></div></div>
        <h1 style="font-size:30px">Add a child</h1>
        <form class="card" id="child-form" novalidate>
          <div class="field"><label for="nick">Nickname</label><input type="text" id="nick" maxlength="16" autocomplete="off" data-autofocus><span class="hint-text">A first name or a fun name. No last names.</span></div>
          <div class="field"><label for="byear">Birth year</label><select id="byear">${years.map((y) => `<option value="${y}" ${y === 2019 ? 'selected' : ''}>${y}</option>`).join('')}</select><span class="hint-text">Age sets reading level, session length and safety rules. It never limits what math they can reach.</span></div>
          <div class="field"><label for="sgrade">School grade this year</label><select id="sgrade">${gradeOptions('2')}</select><span class="hint-text">Sets where the Discovery Adventure starts and which grade's skills Pip suggests first. It never locks any skill, and you can change it any time. Tenbright covers numbers, adding, subtracting, multiplying, dividing, fractions, decimals, money, time, measuring and shapes for Grades 1 to 5 (Common Core).</span><span class="hint-text" id="sgrade-note"></span></div>
          ${consentCurrent() ? `<div class="field"><label for="feel-enjoy">Does your child enjoy math? (optional)</label><select id="feel-enjoy"><option value="">Skip</option><option value="yes">Yes</option><option value="sometimes">Sometimes</option><option value="notyet">Not yet</option></select></div>
          <div class="field"><label for="feel-conf">How does your child feel about math? (optional)</label><select id="feel-conf"><option value="">Skip</option><option value="confident">Confident</option><option value="unsure">Unsure</option><option value="worried">Worried</option></select><span class="hint-text">If math feels hard right now, the first puzzles start easier. These answers stay on this device.</span></div>` : ''}
          <label class="check"><input type="checkbox" id="pic-lock" ${S.children.some((c) => !c.sample) ? 'checked' : ''}> Give this child secret pictures to open their profile</label>
          <span class="hint-text">Recommended when more than one child uses this device: each child taps 3 pictures to open their own profile, so their answers never land in a brother's or sister's progress.</span>
          <p class="error" id="child-error" hidden></p>
          <div class="row"><button class="btn primary" type="submit">Add child</button>${S.children.length ? '<button class="btn" type="button" data-act="go" data-to="dashboard">Cancel</button>' : ''}</div>
        </form>
      </main>`;
    },
    // a child opens their own profile with their secret pictures
    picUnlock() {
      const c = S.children.find((x) => x.id === view.childId);
      if (!c) { view = { name: 'who' }; return VIEWS.who(); }
      const e = view.entry || [];
      return `<main class="stage"><div class="end">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="who">${icoBack} Not me</button></div>
        ${pipSvg(120, view.miss ? 'encourage' : 'wave', { react: reactNow() })}
        <h1 style="font-size:30px">Hi, ${esc(c.nickname)}!</h1>
        <p class="speech">${view.miss ? (view.miss >= 3 ? 'Those aren’t your pictures. Ask a grown-up to help you.' : 'Not quite. Try your pictures again.') : 'Tap your 3 secret pictures.'}</p>
        ${picPad(e, 'picTap', true)}
        ${view.miss >= 3 ? '<div class="row" style="justify-content:center"><button class="kbtn" data-act="pin" data-target="dashboard">Ask a grown-up</button></div>' : ''}
      </div></main>`;
    },
    // a child picks (and repeats) their secret pictures; reached from adding a child or from the grown-ups page
    picSet() {
      const c = S.children.find((x) => x.id === view.childId);
      if (!c) { view = { name: 'who' }; return VIEWS.who(); }
      const e = view.entry || [];
      const msg = view.mismatch ? 'Those didn’t match. Let’s choose again.' : view.first ? 'Now tap the same 3 pictures again.' : `${c.nickname}, choose 3 secret pictures.`;
      return `<main class="stage"><div class="end">
        ${pipSvg(110, view.first ? 'curious' : 'point', { react: reactNow() })}
        <h1 style="font-size:28px">Secret pictures</h1>
        <p class="speech">${esc(msg)}</p>
        <p class="hint-text" style="color:var(--on-dusk-muted)">Only ${esc(c.nickname)} uses these pictures to open this profile. A grown-up can change them any time.</p>
        ${picPad(e, 'picPick')}
        <div class="row" style="justify-content:center">${e.length ? '<button class="kbtn" data-act="picUndo">Undo</button>' : ''}<button class="kbtn" data-act="picSkip">${view.from === 'dashboard' ? 'Cancel' : 'Skip for now'}</button></div>
      </div></main>`;
    },
    // "Who is playing?": the owner's Number Kingdom scene (art/who-world.webp, art/who-hero.webp, made from his reference
    // image by tools/art/who_playing.py) with real, translated cards and buttons on top. One tap on a card plays; Start
    // Playing plays as the highlighted player (the one who played last). Secret pictures still guard locked profiles.
    who() {
      const TONES = ['blue', 'purple', 'green', 'orange', 'pink', 'teal'];
      const canAdd = !!(S.parent && !S.parent.sampleOnly);
      const sel = S.children.find((c) => c.id === S.activeChild) || S.children[0];
      const lead = 'Who is playing? Choose your player to start your Tenbright adventure!';
      const card = (c, i) => {
        const n = litCount(c), on = sel && c.id === sel.id;
        return `<button class="kid w2-card t-${TONES[i % TONES.length]}${on ? ' on' : ''}" data-act="pick" data-id="${c.id}" style="--i:${i}">
          ${on ? `<span class="w2-star" aria-hidden="true">${icoStar}</span>` : ''}
          <span class="w2-face" aria-hidden="true">${pipSvg(110, 'wave', { look: c.look || {} })}</span>
          <span class="w2-name">${esc(c.nickname)}</span>
          <span class="w2-meta">${n ? (n === 1 ? '1 lantern lit' : `${n} lanterns lit`) : 'Ready to explore'}${hasPicLock(c) ? ' · Secret pictures' : ''}</span>
        </button>`;
      };
      return `<main class="stage w2">
        <div class="w2-sky" aria-hidden="true"><img class="w2-world" src="art/who-world.webp" alt="" width="1160" height="655" decoding="async"><img class="w2-hero" src="art/who-hero.webp" alt="" width="810" height="262" decoding="async"></div>
        <div class="w2-top"><div class="w2-brand">${markSvg}<span>Tenbright</span></div><div class="w2-tools"><button class="kbtn w2-lang" data-act="whoLang" aria-expanded="${whoLangOpen}" aria-controls="w2-langs" data-notr><span class="w2-lang-ico">${icoGlobe}</span><span class="w2-lang-name" lang="${I.HTML_LANG[lang()]}">${esc(I.LANGS[lang()])}</span><span class="sr-only"> · ${esc(T('Language'))}</span></button><button class="kbtn icon" data-act="say" data-text="${esc(lead)}" aria-label="Listen">${icoSpeaker}</button><button class="kbtn icon" data-act="pin" data-target="dashboard" aria-label="Grown-ups: enter PIN">${icoLock}</button></div></div>
        <div class="w2-panel">
          <header class="w2-banner"><span class="w2-guide" aria-hidden="true">${pipSvg(92, 'wave', { hidden: true })}</span><div><h1>Who is playing?</h1><p>Choose your player to start your Tenbright adventure!</p></div><span class="w2-guide" aria-hidden="true">${zuriChar(76, 'calm')}</span></header>
          ${whoLangOpen ? `<div class="w2-langs lang-pick" id="w2-langs" role="group" aria-label="${esc(T('Language'))}" data-notr>${Object.entries(I.LANGS).map(([k, v]) => `<button class="kbtn ${lang() === k ? 'primary' : ''}" data-act="lang" data-l="${k}" lang="${I.HTML_LANG[k]}" aria-pressed="${lang() === k}">${v}</button>`).join('')}</div>` : ''}
          ${lang() === 'en' ? '' : '<div class="w2-duo">'}${childPic('child-pic w2-child')}
          ${S.children.length ? `<div class="w2-cards">${S.children.map(card).join('')}</div>` : '<p class="w2-empty">No players yet. A grown-up can add one.</p>'}${lang() === 'en' ? '' : '</div>'}
          <div class="w2-actions">
            ${sel ? `<button class="w2-start" data-act="pick" data-id="${sel.id}" aria-label="${esc('Start Playing as ' + sel.nickname)}">${icoPlay}<span>Start Playing</span></button>` : ''}
            ${canAdd && !childrenFull() ? `<button class="w2-add" data-act="pin" data-target="addChild">${icoPlus}<span>Add Player</span></button>` : ''}
          </div>
        </div>
      </main>`;
    },
    intro() {
      const ch = child(), back = !!(ch && ch.walk && !ch.walk.done);
      const line = back ? ADV.back : ADV.intro;
      return `<main class="stage"><div class="end">
        <div class="intro-duo">${pipSvg(180, 'wave', { react: reactNow() })}${zuriChar(160, 'wave')}</div>
        <p class="speech">${esc(line)}</p>
        ${back ? '' : `<p class="speech intro-zuri">${esc(ZURI_HI)}</p>`}
        <div class="row" style="justify-content:center"><button class="kbtn" data-act="say" data-text="${esc(line)}">${icoSpeaker} Hear Pip</button>
        ${back ? '' : `<button class="kbtn" data-act="say" data-who="zuri" data-text="${esc(ZURI_HI)}">${icoSpeaker} Hear Zuri</button>`}
        <button class="kbtn big" data-act="startPlacement" data-autofocus>Let's explore!</button></div>
      </div></main>`;
    },
    // a rest stop in the Discovery Adventure: keep going, or take a break with the place saved
    rest() {
      const part = E.placementStage(session.ps) - 1;
      return `<main class="stage"><div class="end">
        ${pipSvg(170, 'cheer', { react: reactNow() })}
        <h1>You finished part ${part} of the adventure!</h1>
        <p class="speech">${esc(ADV.rest)}</p>
        <div class="row" style="justify-content:center"><button class="kbtn" data-act="restBreak">Take a break</button><button class="kbtn big" data-act="restGo" data-autofocus>Keep going</button></div>
      </div></main>`;
    },
    map() {
      const ch = child();
      const fg = focusOf(ch);
      const na = E.nextActivity(ch.skills, now(), fg);
      const idea = PIP_IDEA[na.kind].name;
      return `<main class="stage map-universe">
        ${view.dest && DEST[view.dest] ? destCard(view.dest, ch, fg) : ''}${view.music ? musicCard() : ''}
        <div class="map-body" ${view.dest || view.music ? 'inert' : ''}>
        <div class="topbar">
          <button class="kbtn" data-act="go" data-to="who">${icoBack} <span class="nick" dir="auto">${esc(ch.nickname)}</span></button>
          <div class="lanterns-lit"><span class="lantern-ico"></span> <span class="num">${litCount(ch)}</span> of ${E.SKILL_ORDER.length} lanterns lit</div>
          <button class="kbtn icon" data-act="pin" data-target="dashboard" aria-label="Grown-ups: enter PIN">${icoLock}</button>
        </div>
        <header class="universe-head"><span class="uh-star" aria-hidden="true"></span><div><h1 class="cursive">Tenbright Discovery Universe</h1></div></header>
        <div class="pip-row"><button class="pip-poke" data-act="pipPoke" aria-label="Say hi to Pip">${pipSvg(96, FX.poke || 'idle', { react: reactNow(), hidden: true })}</button><button class="kbtn big" data-act="pipIdea" ${view.dest ? '' : 'data-autofocus'}>Pip's idea: ${idea}<span class="sr-only">, ${esc(E.SKILLS[na.skill].name)}</span></button><button class="zuri-poke" data-act="zuriPoke" aria-label="Zuri plays the violin" aria-pressed="${!!FX.zviolin}">${zuriChar(88, FX.zviolin ? 'violin' : 'calm')}${FX.zviolin ? '<span class="zuri-cap">Zuri plays the violin.</span>' : ''}</button></div>
        ${ideaNote(na)}
        <div class="row" style="justify-content:center"><button class="kbtn" data-act="go" data-to="journeypath"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="18" r="2.5"></circle><circle cx="12" cy="11" r="2.5"></circle><circle cx="19" cy="5" r="2.5"></circle><path d="M7 16.5 L10 13 M14 9.5 L17 6.5"></path></svg> Tenbright Journey</button>${trialsOn() ? '<button class="kbtn" data-act="go" data-to="trials">Extra ways to solve</button>' : ''}<button class="kbtn" data-act="go" data-to="journal"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z"></path><path d="M5 17a3 3 0 0 1 3-3h11"></path></svg> My journal</button>${musicBtn()}</div>
        <div class="grade-pick" role="group" aria-label="Grade level">${[['all', 'All levels'], [1, 'Grade 1'], [2, 'Grade 2'], [3, 'Grade 3'], [4, 'Grade 4'], [5, 'Grade 5']].map(([v, l]) => `<button class="gchip" data-act="focus" data-g="${v}" aria-pressed="${fg === v}">${l}${v !== 'all' ? ` <span class="gcount num">${E.gradeProgress(ch.skills).find((x) => x.grade === v).lit}/${E.gradeProgress(ch.skills).find((x) => x.grade === v).total}</span>` : ''}</button>`).join('')}</div>
        ${DEST_CATS.map((c) => { const ids = Object.keys(DEST).filter((id) => DEST[id].cat === c.id && destShown(id)); return ids.length ? `<section class="dest-cat dc-${c.id}" aria-labelledby="dc-${c.id}"><h2 id="dc-${c.id}"><span class="cursive">${c.name}</span><span class="twin" aria-hidden="true">${c.name}</span></h2><p class="dc-sub">${c.sub}</p><div class="map dest-grid">${ids.map((id) => destTile(id, ch, fg)).join('')}</div></section>` : ''; }).join('')}
        </div>
      </main>`;
    },
    learn() {
      const id = session.skill;
      const frames = session.frames || (session.frames = lessonFrames(id, session.demo));
      const i = Math.min(session.frame || 0, frames.length - 1), f = frames[i], lastFrame = i === frames.length - 1;
      const sayText = f.text + (f.idea ? ' ' + f.idea.join(' ') : '');
      return `<main class="stage">
        <div class="topbar"><button class="kbtn" data-act="exitSession">${icoBack} Map</button><span style="font-weight:800;font-size:18px">${esc(E.SKILLS[id].name)}</span><div class="top-end">${pauseBtn()}<button class="kbtn" data-act="say" data-text="${esc(sayText)}">${icoSpeaker} Listen</button></div></div>
        <div class="panel walk">
          <div class="walk-top"><span class="eyebrow">Picture ${i + 1} of ${frames.length}</span><div class="progress" aria-hidden="true">${frames.map((_, j) => `<i class="${j <= i ? 'done' : ''}"></i>`).join('')}</div></div>
          <div class="pip-say pop" data-frame="${i}">
            <div class="pip-fig pose-${f.pose}">${guideId() === 'zuri' ? zuriChar(150, f.pose) : pipPose(150, f.pose, { react: reactNow() })}</div>
            <div class="bubble"><p>${escM(f.text)}</p>${f.idea ? `<ol class="learn-steps">${f.idea.map((t) => `<li>${escM(t)}</li>`).join('')}</ol>` : ''}</div>
          </div>
          <div class="model step-visual pop">${f.visual}</div>
          ${lastFrame && f.history ? `<p class="history">${esc(f.history)}</p>` : ''}
          ${heardLine()}
          <div class="walk-nav">
            <button class="kbtn" data-act="framePrev" ${i === 0 ? 'disabled' : ''} aria-label="Back one picture">${icoBack} Back</button>
            <button class="kbtn" data-act="autoplay" aria-pressed="${!!session.autoplay}">${session.autoplay ? '■ Stop' : '▶ Play all'}</button>
            ${micBtn(`Talk to ${guideName()}: say next, back or again`)}
            ${lastFrame ? `<button class="kbtn big" data-act="beginPractice" data-autofocus>Try it with ${guideName()}</button>` : '<button class="kbtn big" data-act="frameNext" data-autofocus>Next</button>'}
          </div>
        </div>
      </main>`;
    },
    item() {
      const it = session.item, ch = child();
      const c = C[it.skill];
      const mistake = it.format === 'mistake', fill = it.format === 'stepfill';
      const words = it.textChoices || /^WP/.test(it.skill) || /[a-z]{3,}/i.test(it.prompt.replace(/[0-9 +−×=?]/g, '')) && it.format !== 'choice' || it.skill === 'PV10' || it.format === 'build' || it.skill === 'MU03' || it.skill === 'PV04' || it.skill === 'PV12';
      const total = session.target;
      const teach = it.format === 'teach', names = it.format === 'names', extra = teach || names;
      let prompt = mistake ? 'Fix Pip’s mistake!' : teach ? `${TEACH_HEAD} <span class="num" style="display:block">${esc(it.problem)}</span>` : escM(it.prompt);
      if ((it.signs || it.skill === 'PV10') && it.format === 'choice') prompt = `${it.setting ? `<span style="display:block;font-size:22px;font-weight:700;line-height:1.35;margin-bottom:8px">${esc(it.setting)}</span>` : ''}<span style="font-family:var(--font-display);font-size:24px;font-weight:800;display:block">Which sign makes it true?</span><span class="num">${fracHtml(esc(it.a))}</span> ⬚ <span class="num">${fracHtml(esc(it.b))}</span>`;
      const input = teach ? teachInput(it) : names ? namesInput(it)
        : mistake && session.mstage === 'why'
        ? `<p class="hint-text" style="font-size:16px;color:var(--ink)">What went wrong?</p><div class="choices text" role="group" aria-label="What went wrong">${it.options.map((o) => `<button data-act="mwhy" data-k="${o.k}">${esc(o.text)}</button>`).join('')}</div>`
        : mistake
        ? `<p class="hint-text" style="font-size:16px;color:var(--ink)">What should the answer be?</p><div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div>
            <div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="digit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="del" aria-label="Delete">⌫</button><button data-act="digit" data-d="0" aria-label="0">0</button>${/\./.test(it.answer) ? '<button data-act="digit" data-d="." aria-label="Decimal point">.</button>' : '<button data-act="clear" aria-label="Clear">C</button>'}</div>`
        : it.format === 'choice'
        ? `<div class="choices ${it.textChoices ? 'text' : ''}" role="group" aria-label="Choices">${it.choices.map((ch) => `<button data-act="choose" data-v="${esc(ch)}" aria-pressed="${session.entry === ch}">${esc(ch)}</button>`).join('')}</div>`
        : it.format === 'build' ? '<p class="hint-text" style="font-size:16px">Tap beads to move them to the middle bar.</p>'
          : `<div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div>
            <div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="digit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="del" aria-label="Delete">⌫</button><button data-act="digit" data-d="0" aria-label="0">0</button>${/\./.test(it.answer) || it.decimal ? '<button data-act="digit" data-d="." aria-label="Decimal point">.</button>' : '<button data-act="clear" aria-label="Clear">C</button>'}</div>`;
      const fb = session.feedback;
      const hintLines = [null, tipsFor(it).nudge, tipsFor(it).strategy, plainSteps(it)[0]];
      const hintBox = session.hint > 0 && !fb ? `<div class="feedback clue">${icoClue}<div>${session.hint >= 4 ? explainHtml(it) : escM(hintLines[session.hint] || '')}</div></div>` : '';
      let fbHtml = '';
      if (fb && fb.ok) fbHtml = `<div class="feedback ok pop">${icoCheck}<div>${escM(fb.text)}</div></div>`;
      if (fb && fb.ok && teach) fbHtml += teachWhyHtml(it);
      if (fb && fb.ok && session.ways) fbHtml += waysHtml();
      if (fb && fb.ok && session.why) {
        const w = session.why;
        fbHtml += `<div class="why pop"><p class="why-q">Why did that work?</p>${w.picked === undefined ? `<div class="choices text" role="group" aria-label="Why did that work">${w.options.map((o, i) => `<button data-act="why" data-i="${i}">${esc(o)}</button>`).join('')}</div>` : `<p class="why-a">${w.picked === w.answer ? 'Yes! ' : 'Here is why: '}${esc(w.options[w.answer])}</p>`}</div>`;
      }
      const mnote = mistake && session.mnote ? `<div class="feedback ${session.mnote.ok ? 'ok' : 'clue'} pop">${session.mnote.ok ? icoCheck : icoClue}<div>${esc(session.mnote.text)}</div></div>` : '';
      if (fb && !fb.ok) fbHtml = `<div class="feedback clue pop">${icoClue}<div>${escM(fb.text)}${fb.showSteps ? explainHtml(it) : ''}</div></div>`;
      const modeLabel = { placement: 'Number adventure', learn: 'Guided practice', practice: 'Practice', check: 'Relighting a lantern', remediate: 'Looking closer', review: 'A little of everything' }[session.mode];
      const done = session.count, cap = session.cap;
      const actionBtn = mistake && session.mstage === 'why' ? ''
        : fb && (fb.ok || fb.final)
        ? `<button class="checkbtn" data-act="next" data-autofocus>${session.mode !== 'placement' && session.count + 1 >= cap ? 'Finish' : 'Next'}</button>`
        : session.mode === 'placement' && fb ? `<button class="checkbtn" data-act="next" data-autofocus>Next</button>`
        : `<button class="checkbtn" data-act="check" ${it.format === 'build' || (teach ? (session.tpicked || []).length : names ? (session.npicked || []).length : session.entry) ? '' : 'disabled'}>Check</button>`;
      const g = session.guide, guiding = g && g.i < g.steps.length && !(fb && (fb.ok || fb.final));
      const rightPanel = guiding
        ? (guideWaiting()
          ? `<p class="hint-text" style="font-size:16px;color:var(--ink)">Type or say the answer to this step.</p><div class="entry num" aria-label="Your step answer">${session.entry ? esc(session.entry) : '?'}</div>
            <div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="digit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="del" aria-label="Delete">⌫</button><button data-act="digit" data-d="0" aria-label="0">0</button><button data-act="digit" data-d="." aria-label="Decimal point">.</button></div>
            <button class="checkbtn" data-act="guideCheck" ${session.entry ? '' : 'disabled'}>Check step</button>`
          : `<p class="speech" style="color:var(--ink);background:var(--surface);border-color:var(--hairline)">${g.i < 0 && paperKind(it) !== 'math' ? 'Get your paper ready, then tap <b>I am ready</b>' : `Write it on your paper, then tap <b>${g.i < 0 ? 'I wrote it' : 'Next'}</b>`}${voiceOn() ? ' or say "next"' : ''}.</p>`)
        : `${input}${actionBtn}${!fb && session.mode !== 'placement' && !g && !mistake && !fill && !extra ? '<button class="kbtn guide-btn" data-act="startGuide"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"></path><path d="M13.5 6.5l4 4"></path></svg> Work it with ' + guideName() + '</button>' : ''}${!fb && !extra ? micBtn('Say your answer') : ''}${heardLine()}`;
      return `<main class="stage">
        <div class="topbar">
          <button class="kbtn" data-act="exitSession">${icoBack} Map</button>
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="font-weight:800">${modeLabel}</span>${session.mode === 'placement' ? `<span style="font-size:15px;color:var(--on-dusk-muted)">Question ${done + 1}</span>` : `<span class="progress" aria-label="${done} of ${cap} done">${Array.from({ length: cap }, (_, i) => `<i class="${i < done ? 'done' : ''}"></i>`).join('')}</span>`}</div>
          <div class="top-end">${pauseBtn()}${session.mode === 'placement' || extra ? '' : `<button class="kbtn" data-act="hint" ${fb ? 'disabled' : ''}>${icoClue.replace('var(--clue)', 'var(--lantern)')} Hint</button>`}</div>
        </div>
        <div class="work">
          <div class="panel">
            ${useCard(it)}<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><p class="prompt ${words ? 'words' : oneLine(it, mistake, teach) ? 'one-line' : ''}">${prompt}</p><button class="kbtn icon" style="background:var(--lantern);border-color:var(--lantern);color:#1E2A3B" data-act="say" data-text="${esc(it.prompt)}" aria-label="Hear the question">${icoSpeaker}</button></div>
            ${mistake ? `<div class="pip-say"><div class="pip-fig pose-${fb && fb.ok ? 'cheer' : 'think'}">${pipPose(110, fb && fb.ok ? 'cheer' : session.mnote && !session.mnote.ok ? 'encourage' : session.mnote ? 'proud' : 'think', { react: reactNow() })}</div><div class="bubble"><p>${fb && fb.ok ? 'Thank you for fixing my mistake!' : session.mstage === 'why' ? 'I worked this out, but I made a mistake. Can you find it?' : 'Now show me the right answer.'}</p></div></div><div class="paper-sheet pip-paper"><span class="paper-tag">Pip's paper</span><ol>${(it.lines || [it.prompt]).map((l, i, arr) => `<li class="${i === arr.length - 1 ? 'ptitle pip-wrong' : 'ptitle'}">${escM(l)}</li>`).join('')}</ol></div>${mnote}${session.mstage === 'fix' ? `${modelBox(modelHtml(it, session.hint))}` : ''}${fbHtml}` : guiding ? guideHtml() : g ? `${modelBox(modelHtml(it, session.hint))}${paperHtml(Object.assign({}, it, { steps: g.steps.map((x) => x.full) }), g.steps.length - 1)}` : fill ? `<p class="hint-text" style="font-size:16px;color:var(--ink)">One step is missing. What number goes in the box?</p>${stepFillHtml(it)}${hintBox}` : names ? hintBox : `${modelBox(modelHtml(it, session.hint))}${hintBox}`}${mistake ? '' : fbHtml}
          </div>
          <div class="panel">${mistake ? '' : `${session.zuriHi && guideId() === 'zuri' ? `<p class="speech zuri-hi">${esc(ZURI_HI)}</p>` : ''}<div class="buddy">${guideChar(124, buddyMood(), { react: reactNow(), hidden: true })}</div>`}${rightPanel}</div>
        </div>
      </main>`;
    },
    end() {
      const ch = child();
      const r = session.result;
      return `<main class="stage"><div class="bleed bleed-celebrate" aria-hidden="true" data-3d><img src="art/celebrate.webp" srcset="art/celebrate-2560.webp 2560w, art/celebrate-1600.webp 1600w, art/celebrate.webp 960w" sizes="100vw" width="960" height="540" alt="" decoding="async" data-depth="art/celebrate-depth.webp" data-pos="50 28" data-amp="0.026 0.016" data-focus="0.5"></div><div class="end">
        ${pipSvg(150, r.placement ? 'cheer' : 'dance', { react: reactNow() })}
        <h1>${r.placement ? 'Thanks for exploring!' : 'Great work today!'}</h1>
        <p class="speech">${r.placement ? `I found ${r.lit} lanterns you can already light. ${ADV.found}` : `You got ${r.correct} of ${r.count} right${r.newLit ? ` and lit ${r.newLit} new lantern${r.newLit > 1 ? 's' : ''}` : ''}. ${r.praise}`}</p>
        <div class="lanterns-lit${r.newLit ? ' lit-new' : ''}"><span class="lantern-ico"></span> <span class="num">${litCount(ch)}</span> lanterns lit</div>
        ${badgeNews(r.badges)}
        ${r.invite ? `<section class="panel invite-card"><p class="speech"><span>You lit ${esc(E.SKILLS[r.invite.skill].name)}!</span> <span>Want to use it in ${esc(E.ADVENTURES[r.invite.adv].name)}?</span></p><div class="row" style="justify-content:center"><button class="kbtn big" data-act="advStart" data-id="${r.invite.adv}">Let\u2019s go</button><button class="kbtn" data-act="invLater">Later</button></div></section>` : ''}
        ${(() => { const monthAgo = now() - 30 * E.DAY; const then = E.SKILL_ORDER.filter((id) => ch.skills[id].masteredAt && ch.skills[id].masteredAt <= monthAgo && ['mastered', 'certified', 'placed'].includes(ch.skills[id].status)).length; const gained = litCount(ch) - then; return !r.placement && gained > 0 && ch.created < monthAgo ? `<p class="speech">A month ago you had ${then} lanterns. Now you have ${litCount(ch)}. Look how you've grown!</p>` : ''; })()}
        <div class="row" style="justify-content:center"><button class="kbtn big" data-act="go" data-to="map" data-autofocus>Back to the map</button><button class="kbtn" data-act="go" data-to="journal">My journal</button>${!r.placement && session.skill && E.SKILLS[session.skill] ? `<button class="kbtn" data-act="wbOpen" data-skill="${session.skill}">Paper practice</button>` : ''}<button class="kbtn" data-act="go" data-to="who">See you tomorrow</button></div>
      </div></main>`;
    },
    line() {
      const L = session.line, li = L.items[L.i], placed = L.placed;
      const W = 640, pad = 40, X = (v) => pad + ((v - li.lo) / (li.hi - li.lo)) * (W - 2 * pad);
      let g = `<line x1="${pad}" y1="70" x2="${W - pad}" y2="70" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"></line>`;
      g += `<line x1="${X(li.lo)}" y1="52" x2="${X(li.lo)}" y2="88" stroke="var(--ink)" stroke-width="3"></line><line x1="${X(li.hi)}" y1="52" x2="${X(li.hi)}" y2="88" stroke="var(--ink)" stroke-width="3"></line>`;
      g += `<text x="${X(li.lo)}" y="118" text-anchor="middle" font-size="24">${li.lo}</text><text x="${X(li.hi)}" y="118" text-anchor="middle" font-size="24">${Number(li.hiLabel).toLocaleString('en-US')}</text>`;
      if (placed !== null) g += `<path d="M${X(placed)} 46 l-11 -20 h22 z" fill="var(--river)"></path>`;
      if (L.checked) {
        g += `<circle cx="${X(li.target)}" cy="70" r="11" fill="var(--lantern)" stroke="var(--ink)" stroke-width="2"></circle>`;
        g += `<text x="${X(li.target)}" y="150" text-anchor="middle" font-size="22" class="nl-hl">${esc(li.label)}</text>`;
        if (placed !== null) g += `<line x1="${X(placed)}" y1="36" x2="${X(li.target)}" y2="70" stroke="var(--clue)" stroke-width="2" stroke-dasharray="5 5"></line>`;
      }
      const pct = L.checked ? Math.round(E.linePAE(li, placed) * 100) : null;
      const verdict = pct === null ? '' : lineVerdict(li, placed);
      const step = (li.hi - li.lo) / 100;
      return `<main class="stage">
        <h1 class="sr-only">Number Line warm-up</h1>
        <div class="topbar"><button class="kbtn" data-act="lineExit">${icoBack} Map</button><span style="font-weight:800">Number Line · ${L.i + 1} of ${L.items.length}</span><div class="top-end">${pauseBtn()}<button class="kbtn" data-act="say" data-text="${esc('The line goes from ' + li.lo + ' to ' + li.hiLabel + '. Where does ' + li.label + ' go?')}">${icoSpeaker} Listen</button></div></div>
        <div class="panel line-panel">
          <div class="pip-say"><div class="pip-fig pose-${L.checked && pct <= 10 ? 'cheer' : 'point'}">${pipPose(100, !L.checked ? 'point' : pct <= 10 ? 'cheer' : 'encourage', { react: reactNow() })}</div><div class="bubble"><p>${L.checked ? esc(verdict) : `${lineAsk(li.label)} Tap the line.`}</p></div></div>
          <svg class="nl line-svg" viewBox="0 0 ${W} 160" width="${W}" role="img" aria-label="Number line from ${li.lo} to ${li.hiLabel}${placed !== null ? ', marker at ' + (Math.round(placed / step) * step).toLocaleString('en-US', { maximumFractionDigits: 2 }) : ''}" data-act="linePlace" data-lo="${li.lo}" data-hi="${li.hi}" data-pad="${pad}" data-w="${W}">${g}</svg>
          <label class="sr-only" for="line-range">Your marker</label>
          <input id="line-range" class="line-range" type="range" min="${li.lo}" max="${li.hi}" step="${step}" value="${placed === null ? (li.lo + li.hi) / 2 : placed}" ${L.checked ? 'disabled' : ''}>
          <div class="walk-nav">${L.checked ? `<span></span><button class="kbtn big" data-act="lineNext" data-autofocus>${L.i + 1 >= L.items.length ? 'Finish' : 'Next'}</button>` : `<span class="hint-text">Or use the slider and arrow keys.</span><button class="kbtn big" data-act="lineCheck" ${placed === null ? 'disabled' : ''}>Check</button>`}</div>
        </div>
      </main>`;
    },
    library() {
      return `<main class="paper"><div class="paper-body" style="width:min(980px,100%);margin:0 auto">
        <div class="row" style="justify-content:space-between"><h1>Strategy library</h1><button class="btn" data-act="go" data-to="dashboard">Back to the grown-ups page</button></div>
        <p>Every way of solving that Tenbright teaches, with the same 14 parts for each: the idea, what comes first, readiness, how Pip explains it, the picture, worked examples, the steps, why it works, when to use it and when not, common mistakes, practice questions and an independent mastery test. Each also says where it comes from and what the research says, honestly.</p>
        <p class="hint-text">Trial methods are shown to children only if you turn on "Offer extra ways to solve" in the settings. They are kept only if children in the pilot do better with them.</p>
        ${lang() !== 'en' ? '<p class="hint-text"><b>The strategy library is in English for now. Its translation needs a native-speaker review first.</b></p>' : ''}
        <label class="field" for="strat-q"><span>Search by name, idea, skill or tradition</span><input type="text" id="strat-q" value="${esc(view.q || '')}" autocomplete="off"></label>
        <div id="lib-list" lang="en" data-notr>${libraryList(view.q || '')}</div>
      </div></main>`;
    },
    trials() {
      const ch = child(), list = openTrials(ch);
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Extra ways to solve</h1><span style="width:64px"></span></div>
        <div class="games-grid">${list.length ? list.map((sg) => `<div class="game-card"><h2>${esc(sg.name)}</h2><p>${escM(sg.child[0])}</p><button class="kbtn big" data-act="trialLesson" data-id="${sg.id}">Learn it</button></div>`).join('') : '<div class="game-card"><p>Light more lanterns to open a new way.</p></div>'}</div>
      </div></main>`;
    },
    trialLesson() {
      const sg = ST.byId[session.trial], q = session.ex;
      return `<main class="stage"><div class="game-stage"><div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="trials">${icoBack} Extra ways</button><span style="font-weight:800">${esc(sg.name)}</span><span style="width:64px"></span></div>
        <div class="panel game-panel" style="width:100%;align-items:center">
          <div class="pip-say"><div class="pip-fig pose-point">${pipPose(100, 'point', { react: reactNow() })}</div><div class="bubble"><ol class="learn-steps">${sg.child.map((x) => `<li>${escM(x)}</li>`).join('')}</ol></div></div>
          <p><b>${escM(q.prompt)}</b></p>${trialVisual(q, true)}
          <div class="paper-sheet"><span class="paper-tag">Pip's steps</span><ol>${q.steps.map((x) => `<li>${escM(x)}</li>`).join('')}</ol></div>
          <button class="kbtn big" data-act="trialTest" data-id="${sg.id}" data-autofocus>Try 4 on your own</button>
        </div></div></main>`;
    },
    explain() {
      const f = session.frames[session.i], last = session.i === session.frames.length - 1, A = E.ADVENTURES[session.adv];
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="adventures">${icoBack} Adventures</button><div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="font-weight:800">${A.name}</span><span class="progress" aria-hidden="true">${session.frames.map((_, j) => `<i class="${j <= session.i ? 'done' : ''}"></i>`).join('')}</span></div><span style="width:64px"></span></div>
        <div class="panel game-panel" style="width:100%;align-items:center">
          <p class="eyebrow">Watch how it works · <span class="num">${session.i + 1}</span> / <span class="num">${session.frames.length}</span></p>
          <div class="pip-say"><div class="pip-fig pose-point">${pipPose(100, 'point', { react: reactNow() })}</div><div class="bubble"><p>${escM(f.say)}</p></div></div>
          ${xpPic(f.pic)}
          <div class="row" style="justify-content:center">${session.i ? '<button class="kbtn" data-act="xpBack">Back</button>' : ''}${last ? `<button class="checkbtn" data-act="xpDone" data-autofocus>${session.thenPlay ? 'Your turn' : 'Done'}</button>` : '<button class="checkbtn" data-act="xpNext" data-autofocus>Next</button>'}${!last && session.thenPlay ? '<button class="kbtn" data-act="xpDone">Skip</button>' : ''}</div>
        </div>
      </div></main>`;
    },
    adventures() {
      const ch = child();
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Money adventures</h1><span style="width:64px"></span></div>
        <p class="hint-text" style="text-align:center">Use your math in a money story. The money is pretend.</p>
        ${loansOn() ? `<div class="games-grid"><div class="game-card ll-card ${llOpen(ch) ? '' : 'locked'}"><div class="gc-pic">${LL_ART}</div><h2>Loan Lab</h2><p>See how a loan is paid back, year by year.</p>${llOpen(ch) ? '<button class="kbtn big" data-act="llOpen">Open the lab</button>' : llGradeOk(ch) ? `<p class="hint-text"><span>Opens when this is lit:</span> <span>${esc(E.SKILLS.FN07.name)}</span></p>` : '<p class="hint-text">For Grades 4 and 5.</p>'}</div></div>` : ''}
        ${investOn() ? `<div class="games-grid"><div class="game-card gl-card ${glOpen(ch) ? '' : 'locked'}"><div class="gc-pic">${ADV_ART.growth || ''}</div><h2>Growth Lab</h2><p>Try your own numbers and watch savings grow.</p>${glOpen(ch) ? '<button class="kbtn big" data-act="glOpen">Open the lab</button>' : `<p class="hint-text"><span>Opens when this is lit:</span> <span>${esc(E.SKILLS.FN07.name)}</span></p>`}</div></div>` : ''}
        <div class="games-grid">${Object.keys(E.ADVENTURES).map((id) => {
          const A = E.ADVENTURES[id], open = advOpen(ch, id), plays = (ch.adventures || {})[id] || [], mathLit = E.adventureOpen(ch.skills, id, { investing: true });
          const why = A.investing && !investOn() && mathLit ? '<p class="hint-text">A grown-up can turn on investing stories.</p>' : `<p class="hint-text"><span>Opens when this is lit:</span> ${A.needs.filter((s) => !LIT.includes(ch.skills[s].status)).map((s) => `<span>${esc(E.SKILLS[s].name)}</span>`).join(', ')}</p>`;
          return `<div class="game-card ${open ? '' : 'locked'}"><div class="gc-pic">${ADV_ART[id] || ''}</div><h2>${A.name}</h2><p>${esc(A.idea)}</p>${open ? `<button class="kbtn big" data-act="advStart" data-id="${id}">Start</button>${A.explainer && plays.length ? `<button class="kbtn" data-act="advWatch" data-id="${id}">Watch how it works</button>` : ''}${plays.length ? `<p class="hint-text">Played ${plays.length} ${plays.length === 1 ? 'time' : 'times'}</p>` : ''}` : why}</div>`;
        }).join('')}</div>
      </div></main>`;
    },
    games() {
      const ch = child();
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Math games</h1><span style="width:64px"></span></div>
        <div class="games-grid">${Object.keys(E.GAMES).map((g) => {
          const lv = E.gameLevel(ch.skills, g);
          return `<div class="game-card ${lv ? '' : 'locked'}"><div class="gc-pic">${typeof GAME_ART[g] === 'function' ? GAME_ART[g]() : GAME_ART[g]}</div><h2>${E.GAMES[g].name}</h2><p>${GAME_PURPOSE[g]}</p>${lv ? `<button class="kbtn big" data-act="gameStart" data-g="${g}">Play</button>` : `<p class="hint-text">${lightFirst(ch, gameNeeds(g), true)}</p>`}</div>`;
        }).join('')}</div>
      </div></main>`;
    },
    game() {
      const rd = session.rounds[session.i], fb = session.fb, done = fb && (fb.ok || fb.final), g = session.game;
      let play = '', action = '';
      if (g === 'bridge') {
        play = bridgeSvg(rd, fb) + `<div class="plank-row" role="group" aria-label="Planks">${rd.choices.map((c) => `<button data-act="plank" data-v="${c}" aria-pressed="${session.picked === c}" ${done ? 'disabled' : ''}>${c}</button>`).join('')}</div>`;
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${session.picked ? '' : 'disabled'}>Lay the plank</button>`;
      } else if (g === 'pizza') {
        play = `${pizzaSvg(rd)}<p class="hint-text" aria-live="polite">${session.slices.length} ${session.slices.length === 1 ? 'slice' : 'slices'} chosen</p>`;
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${session.slices.length ? '' : 'disabled'}>Serve</button>`;
      } else if (g === 'race' || g === 'zrace') {
        const it = rd.item, pos = session.i + (done ? 1 : 0);
        const keys = ['1','2','3','4','5','6','7','8','9'];
        // one extra key, in the last row in place of Clear, as on every other keypad
        const extraKey = /\./.test(rd.answer) ? '<button data-act="gdigit" data-d="." aria-label="Decimal point">.</button>' : /\//.test(rd.answer) ? '<button data-act="gdigit" data-d="/" aria-label="/">/</button>' : '<button data-act="gclear" aria-label="Clear">C</button>';
        play = raceTrack(g, pos, done && session.justMoved) + (it.model ? `<div class="race-model">${modelHtml(it, 0)}</div>` : '') + (done ? '' : it.format === 'choice'
          ? `<div class="choices ${it.textChoices ? 'text' : ''}" role="group" aria-label="Choices">${it.choices.map((c) => `<button data-act="achoose" data-v="${esc(String(c))}" aria-pressed="${session.picked === String(c)}">${it.textChoices ? esc(String(c)) : escM(String(c))}</button>`).join('')}</div>`
          : `<div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div><div class="pad">${keys.map((d) => `<button data-act="gdigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="gdel" aria-label="Delete">⌫</button><button data-act="gdigit" data-d="0" aria-label="0">0</button>${extraKey}</div>`);
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${(it.format === 'choice' ? session.picked : session.entry) ? '' : 'disabled'}>Check</button>`;
      } else if (g === 'adventure') {
        const strip = `<div class="story-strip" role="group" aria-label="Story so far">${(rd.story || []).filter((x) => !x[2] || done).map(([k, v]) => `<div class="story-cell"><span>${esc(k)}</span><b class="num">${esc(String(v))}</b></div>`).join('')}</div>`;
        play = (session.i === 0 ? `<p class="hint-text">${esc(session.intro)}</p>` : '') + (session.project ? projPic(session.project, session.plan, session.i + (done ? 1 : 0), done) : '') + strip + (rd.coins ? coinsHtml(rd.coins) : '') + (rd.model && rd.model.type === 'priceline' ? priceLineHtml(rd.model) : '') + (done ? '' : rd.choices
          ? `<div class="choices text" role="group" aria-label="Choices">${rd.choices.map((ch) => `<button data-act="achoose" data-v="${esc(ch)}" aria-pressed="${session.picked === ch}">${esc(ch)}</button>`).join('')}</div>`
          : `<div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div><div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="gdigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="gdel" aria-label="Delete">⌫</button><button data-act="gdigit" data-d="0" aria-label="0">0</button>${rd.decimal ? '<button data-act="gdigit" data-d="." aria-label="Decimal point">.</button>' : '<button data-act="gclear" aria-label="Clear">C</button>'}</div>`);
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${(rd.choices ? session.picked : session.entry) ? '' : 'disabled'}>Check</button>`;
      } else if (g === 'friends' && rd.choices) {
        play = `<div class="clue-card" role="img" data-notr aria-label="${esc(T(rd.clue))}">${esc(T(rd.clue)).replace('?', '<span class="hole">?</span>')}</div>` + (done ? '' : `<div class="choices text" role="group" aria-label="Choices">${rd.choices.map((c) => `<button data-act="achoose" data-v="${esc(c)}" aria-pressed="${session.picked === c}">${esc(c)}</button>`).join('')}</div>`);
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${session.picked ? '' : 'disabled'}>Check</button>`;
      } else if (g === 'trial') {
        play = trialVisual(rd, done) + (done ? '' : `<div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div><div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="gdigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="gdel" aria-label="Delete">⌫</button><button data-act="gdigit" data-d="0" aria-label="0">0</button><button data-act="gclear" aria-label="Clear">C</button></div>`);
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${session.entry ? '' : 'disabled'}>Check</button>`;
      } else {
        // the whole clue is translated first (it can hold words, "so"), then its "?" becomes the blank
        const card = rd.seq ? rd.seq.map((x) => (x === '?' ? '<span class="hole">?</span>' : x)).join(', ') : esc(T(rd.clue)).replace('?', '<span class="hole">?</span>');
        play = `<div class="clue-card" role="img" data-notr aria-label="${esc(T(rd.seq ? rd.seq.join(', ') : rd.clue))}">${card}</div>` + (done ? '' : `<div class="entry num" aria-label="Your answer">${session.entry ? esc(session.entry) : '?'}</div><div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="gdigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="gdel" aria-label="Delete">⌫</button><button data-act="gdigit" data-d="0" aria-label="0">0</button><button data-act="gclear" aria-label="Clear">C</button></div>`);
        action = done ? '' : `<button class="checkbtn" data-act="gameCheck" ${session.entry ? '' : 'disabled'}>Check</button>`;
      }
      const fbHtml = fb ? `<div class="feedback ${fb.ok ? 'ok' : 'clue'} pop">${fb.ok ? icoCheck : icoClue}<div>${escM(fb.text)}</div></div>` : '';
      const next = done ? `<button class="checkbtn" data-act="gameNext" data-autofocus>${session.i + 1 >= session.rounds.length ? 'Finish' : 'Next'}</button>` : '';
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="${g === 'trial' ? 'trials' : session.project ? 'buildlab' : session.lab ? session.lab : g === 'adventure' ? 'adventures' : 'games'}">${icoBack} ${g === 'trial' ? 'Extra ways' : session.project ? 'Build Lab' : session.lab ? LAB_NAME[session.lab] : g === 'adventure' ? 'Adventures' : 'Games'}</button><div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="font-weight:800">${g === 'trial' ? esc(ST.byId[session.trial].name) : g === 'adventure' ? (session.project ? E.PROJECTS[session.project].name : session.lab ? LAB_NAME[session.lab] : E.ADVENTURES[session.adv].name) : E.GAMES[g].name}</span><span class="progress" aria-label="${session.i} of ${session.rounds.length} done">${session.rounds.map((_, k) => `<i class="${k < session.i ? 'done' : ''}"></i>`).join('')}</span></div><div class="top-end">${pauseBtn()}<button class="kbtn" data-act="say" data-text="${esc(rd.prompt)}">${icoSpeaker} Listen</button></div></div>
        <div class="panel game-panel" style="width:100%;align-items:center">
        ${g === 'race' || g === 'zrace' ? `<div class="bubble race-q"><p>${escM(rd.prompt)}</p></div>` : `<div class="pip-say"><div class="pip-fig pose-${fb && fb.ok ? 'cheer' : 'point'}">${guideId() === 'zuri' ? zuriChar(100, fb && fb.ok ? 'spark' : fb ? 'calm' : 'point') : pipPose(100, fb && fb.ok ? 'cheer' : fb ? 'encourage' : 'point', { react: reactNow() })}</div><div class="bubble"><p>${escM(rd.prompt)}</p></div></div>`}
        ${play}${fbHtml}${action}${next}
        </div>
      </div></main>`;
    },
    growlab() {
      const g = view.gl || (view.gl = { mode: 'compound', start: 100, t: 1, years: 5 }), sim = E.growthSim(g.mode, g.start, g.t, g.years);
      const opt = (k, v, label) => `<button class="kbtn" data-act="glSet" data-k="${k}" data-v="${v}" aria-pressed="${String(g[k]) === String(v)}">${label}</button>`;
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="adventures">${icoBack} Adventures</button><h1 style="margin:0;font-size:26px">Growth Lab</h1><button class="kbtn" data-act="say" data-text="${esc(GL_SAY[g.mode] + ' ' + glSummary(sim))}">${icoSpeaker} Listen</button></div>
        <div class="panel game-panel gl-panel" style="width:100%">
          <div class="pip-say"><div class="pip-fig pose-point">${pipPose(90, 'point', { react: reactNow() })}</div><div class="bubble"><p>${esc(GL_SAY[g.mode])}</p></div></div>
          <div class="gl-controls">
            <div class="gl-group" role="group" aria-label="What to compare"><span class="gl-lab">What to compare</span>${opt('mode', 'compound', 'Grow on growth')}${opt('mode', 'early', 'Start early')}${opt('mode', 'each', 'All at once or each year')}</div>
            <div class="gl-group" role="group" aria-label="Start with"><span class="gl-lab">Start with</span>${E.GROWTH_STARTS.map((v) => opt('start', v, usd(v * 100).replace('.00', ''))).join('')}</div>
            <div class="gl-group" role="group" aria-label="Growth each year"><span class="gl-lab">Growth each year</span>${opt('t', 1, 'One tenth')}${opt('t', 2, 'Two tenths')}</div>
            ${g.mode === 'each' ? '<p class="hint-text">This one always runs for 5 years.</p>' : `<div class="gl-group" role="group" aria-label="Years"><span class="gl-lab">Years</span>${[2, 3, 4, 5].map((y) => opt('years', y, String(y))).join('')}</div>`}
          </div>
          ${glChart(sim)}
          <p class="speech">${esc(glSummary(sim))}</p>
          <p class="hint-text">${GL_NOTE}</p>
          <button class="kbtn big" data-act="glQuiz">Answer questions about it</button>
        </div>
      </div></main>`;
    },
    loanlab() {
      const g = view.ll || (view.ll = { P: 500, t: 1, k: 1, extra: 0 }), sim = E.loanSim(g.P, g.t, g.k, g.extra);
      const opt = (k, v, label) => `<button class="kbtn" data-act="llSet" data-k="${k}" data-v="${v}" aria-pressed="${String(g[k]) === String(v)}">${label}</button>`;
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="adventures">${icoBack} Adventures</button><h1 style="margin:0;font-size:26px">Loan Lab</h1><button class="kbtn" data-act="say" data-text="${esc(LL_SAY + ' ' + llSummary(sim))}">${icoSpeaker} Listen</button></div>
        <div class="panel game-panel gl-panel" style="width:100%">
          <div class="pip-say"><div class="pip-fig pose-point">${pipPose(90, 'point', { react: reactNow() })}</div><div class="bubble"><p>${esc(LL_SAY)}</p></div></div>
          <div class="gl-controls">
            <div class="gl-group" role="group" aria-label="Loan"><span class="gl-lab">Loan</span>${E.LOAN_AMOUNTS.map((v) => opt('P', v, usd(v * 100).replace('.00', ''))).join('')}</div>
            <div class="gl-group" role="group" aria-label="Interest each year"><span class="gl-lab">Interest each year</span>${opt('t', 1, 'One tenth')}${opt('t', 2, 'Two tenths')}</div>
            <div class="gl-group" role="group" aria-label="Payment each year"><span class="gl-lab">Payment each year</span>${E.LOAN_PAYS.map((_, k) => opt('k', k, usd(E.loanPay(g.P, k) * 100).replace('.00', ''))).join('')}</div>
            <div class="gl-group" role="group" aria-label="Extra in year 1"><span class="gl-lab">Extra in year 1</span>${opt('extra', 0, 'No extra')}${opt('extra', 1, usd(g.P * 10).replace('.00', '') + ' more')}</div>
          </div>
          ${llChart(sim)}
          <p class="speech">${esc(llSummary(sim))}</p>
          ${llCompare(g)}
          <p class="hint-text">${LL_NOTE}</p>
          <button class="kbtn big" data-act="llQuiz">Answer questions about it</button>
        </div>
      </div></main>`;
    },
    island() {
      const ch = child(), I = islandData(ch), v = view.isl || (view.isl = { grid: E.islandDecode(I.g), mat: 'grass', tool: 'place', cur: [0, 0], list: false, phase: I.quest ? 'build' : null, fb: null, entry: '', tries: 0 });
      const q = I.quest, Q = q ? E.ISLAND_QUESTS[q.id] : null, mirror = q && q.id === 'mirror';
      const pal = E.ISLAND_MATS.map((M) => { const open = E.matOpen(ch.skills, M); return `<button class="kbtn it-mat ${open ? '' : 'locked'}" data-act="isMat" data-m="${M.id}" aria-pressed="${v.tool === 'place' && v.mat === M.id}" ${open ? '' : 'disabled'} title="${esc(M.name)}"><span class="it-sw">${tileSvg(M.id)}</span><span>${esc(M.name)}</span></button>`; }).join('')
        + `<button class="kbtn it-mat" data-act="isErase" aria-pressed="${v.tool === 'erase'}"><span class="it-sw"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="22" width="44" height="22" rx="6" fill="#FF8FB3" stroke="#8A3A55" stroke-width="3" transform="rotate(-20 32 32)"/></svg></span><span>Eraser</span></button>`;
      const lockedMats = E.ISLAND_MATS.filter((M) => !E.matOpen(ch.skills, M));
      const tiles = v.grid.map((row, r) => row.map((t, c) => { const M = t.m && E.ISLAND_MATS.find((x) => x.id === t.m); return `<button class="it-tile h${t.h}" data-act="isTap" data-r="${r}" data-c="${c}" tabindex="${v.cur[0] === r && v.cur[1] === c ? 0 : -1}" aria-label="${esc('Row ' + (r + 1) + ', column ' + (c + 1) + ': ' + (M ? M.name + (t.h > 1 ? ', ' + t.h + ' high' : '') : 'empty sand'))}">${tileSvg(t.m)}${t.h > 1 ? `<span class="it-h num" aria-hidden="true">${t.h}</span>` : ''}</button>`; }).join('')).join('');
      const pad = `<div class="entry num" aria-label="Your answer">${v.entry ? esc(v.entry) : '?'}</div><div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="isDigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="isDel" aria-label="Delete">⌫</button><button data-act="isDigit" data-d="0" aria-label="0">0</button></div><button class="checkbtn" data-act="isAnswer" ${v.entry ? '' : 'disabled'}>Check</button>`;
      const fbHtml = v.fb ? `<div class="feedback ${v.fb.ok ? 'ok' : 'clue'} pop">${v.fb.ok ? icoCheck : icoClue}<div>${escM(v.fb.text)}</div></div>` : '';
      let card;
      if (v.list) {
        card = `<h2 class="it-h2">Building challenges</h2><ul class="it-quests">${E.QUEST_ORDER.map((id) => { const X = E.ISLAND_QUESTS[id], open = E.questOpen(ch.skills, id), n = (I.done || {})[id] || 0; return `<li><span class="it-qname">${esc(X.name)}</span>${n ? `<span class="it-qdone">${icoCheck}<span>Done</span></span>` : ''}${open ? `<button class="kbtn" data-act="isStart" data-q="${id}">${n ? 'Build again' : 'Start'}</button>` : `<span class="hint-text"><span>Opens when this is open:</span> <span>${esc(E.SKILLS[X.open].name)}</span></span>`}</li>`; }).join('')}</ul><button class="kbtn" data-act="isList">Back to building</button>`;
      } else if (q && v.phase === 'ask') {
        card = `<h2 class="it-h2">${esc(Q.name)}</h2>${fbHtml}<p class="it-ask">${escM(v.follow.prompt)}</p>${pad}`;
      } else if (v.phase === 'done' && v.doneId) {
        const D = E.ISLAND_QUESTS[v.doneId], floorWays = v.doneId === 'floor' ? Object.entries(I.ways || {}).map(([n, w]) => ({ n, w, all: E.rectWays(Number(n)).length })).find((x) => x.w.length) : null;
        card = `<h2 class="it-h2">${esc(D.name)}</h2>${fbHtml}<div class="useit"><p class="useit-h">${icoStar} ${USE_HEAD}</p><p class="useit-p">${esc(D.real)}</p></div>${floorWays && floorWays.w.length < floorWays.all ? `<p class="speech">You found ${floorWays.w.length} of ${floorWays.all} rectangles for ${floorWays.n} tiles. Can you find another?</p>` : ''}<div class="row"><button class="kbtn big" data-act="isList">Next challenge</button><button class="kbtn" data-act="isFree">Free building</button></div>`;
      } else if (q) {
        card = `<h2 class="it-h2">${esc(Q.name)}</h2><p class="it-goal">${esc(q.goal)}</p>${fbHtml}<div class="row"><button class="kbtn big" data-act="isCheck">Check my build</button><button class="kbtn" data-act="isStop">Stop challenge</button></div>`;
      } else {
        card = `<p class="it-goal">${esc(ISLAND_HI)}</p><button class="kbtn big" data-act="isList">Challenges</button>`;
      }
      const badges = makerBadges(ch);
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Maker Island</h1><button class="kbtn" data-act="say" data-text="${esc(q ? questSay(q) : ISLAND_HI)}">${icoSpeaker} Listen</button></div>
        <div class="panel game-panel it-panel" style="width:100%">
          <div class="pip-say"><div class="pip-fig pose-point">${guideId() === 'zuri' ? zuriChar(90, 'point') : pipPose(90, 'point', { react: reactNow() })}</div><div class="bubble it-card">${card}</div></div>
          <div class="it-pal" role="group" aria-label="Blocks">${pal}</div>
          ${lockedMats.length ? `<p class="hint-text it-lockhint">${lockedMats.map((M) => `<span>${esc(M.name)}</span> <span>opens with</span> <span>${esc(E.SKILLS[M.open || M.lit].name)}</span>`).join(' · ')}</p>` : ''}
          <div class="it-scroll"><div class="it-grid${mirror ? ' mirror' : ''}" role="group" aria-label="Island, 10 rows of 10 tiles. Use the arrow keys to move and Enter to build.">${tiles}</div></div>
          ${noticeAtLeast(1.4) ? '<p class="hint-text">Your island is saved here.</p>' : '<p class="hint-text">Your island is not saved yet. A grown-up can turn on saving on the grown-ups page.</p>'}
          <section class="it-badges" aria-label="Maker badges"><h2 class="it-h2">Maker badges</h2><ul>${badges.map((b) => `<li class="${b.got ? 'got' : ''}"><span class="it-bico" aria-hidden="true">${b.got ? icoStar : ''}</span><b>${esc(b.name)}</b><span class="hint-text">${b.got ? 'Earned' : esc(b.how)}</span></li>`).join('')}</ul></section>
        </div>
      </div></main>`;
    },
    buildlab() {
      const ch = child();
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Build Lab</h1><span style="width:64px"></span></div>
        <p class="hint-text" style="text-align:center">Use your math to build something. Each right answer adds a part.</p>
        <div class="games-grid">${Object.keys(E.PROJECTS).map((id) => {
          const P = E.PROJECTS[id], open = E.projectOpen(ch.skills, id), plays = (ch.projects || {})[id] || [];
          const pic = projPic(id, PROJ_SAMPLE[id], 9, false);
          return `<div class="game-card ${open ? '' : 'locked'}"><div class="gc-pic bl-thumb">${pic}</div><h2>${P.name}</h2><p>${esc(P.idea)}</p>${open ? `<button class="kbtn big" data-act="projStart" data-id="${id}">${plays.length ? 'Build again' : 'Start building'}</button>` : `<p class="hint-text"><span>Opens when this is lit:</span> ${P.needs.filter((s) => !LIT.includes(ch.skills[s].status)).map((s) => `<span>${esc(E.SKILLS[s].name)}</span>`).join(', ')}</p>`}</div>`;
        }).join('')}${(() => { const open = pathOpenOk(ch); return `<div class="game-card ${open ? '' : 'locked'}"><div class="gc-pic bl-thumb">${PATH_ART}</div><h2>Pip’s Path</h2><p>Tell Pip where to go, step by step</p>${open ? '<button class="kbtn big" data-act="pathOpen">Start coding</button>' : `<p class="hint-text"><span>Opens when this is open:</span> <span>${esc(E.SKILLS.GE03.name)}</span></p>`}</div>`; })()}</div>
      </div></main>`;
    },


    journeypath() {
      const ch = child();
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Tenbright Journey</h1><button class="kbtn" data-act="say" data-text="${esc(J_HI)}">${icoSpeaker} Listen</button></div>
        <p class="hint-text" style="text-align:center;max-width:640px">${esc(J_HI)}</p>
        <div class="jp-wrap">${journeyPathHtml(ch)}</div>
      </div></main>`;
    },
    shapelab() {
      const ch = child();
      const card = (act) => {
        const A = E.SHAPE_ACTS[act], open = E.slOpen(ch.skills, act), d = (ch.games || {})['sl-' + act], played = d && d.plays.length;
        return `<div class="game-card ${open ? '' : 'locked'}"><div class="gc-pic sl-thumb">${SL_THUMB[act]()}</div><h2>${A.name}</h2><p>${esc(A.goal)}</p>${open ? `<button class="kbtn big" data-act="slStart" data-id="${act}">${played ? 'Play again' : 'Start'}</button>` : `<p class="hint-text"><span>Opens when this is open:</span> <span>${esc(E.SKILLS[A.needs].name)}</span></p>`}</div>`;
      };
      const race = E.gameLevel(ch.skills, 'zrace');
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="margin:0;font-size:26px">Shape Lab</h1><button class="kbtn" data-act="say" data-text="${esc(SL_HI)}">${icoSpeaker} Listen</button></div>
        <div class="panel sl-hi"><div class="pip-say"><div class="pip-fig">${zuriChar(84, 'wave')}</div><div class="bubble"><p class="speech">${esc(SL_HI)}</p></div></div></div>
        <div class="games-grid">${E.SHAPE_ACT_ORDER.map(card).join('')}
          <div class="game-card ${race ? '' : 'locked'}"><div class="gc-pic sl-thumb">${zuriChar(70, 'spark')}</div><h2>Zuri’s Shape Race</h2><p>A geometry challenge: answer shape and measuring questions to draw the path.</p>${race ? '<button class="kbtn big" data-act="gameStart" data-g="zrace">Race</button>' : '<p class="hint-text">Opens when you light a shapes or measuring lantern.</p>'}</div>
        </div>
      </div></main>`;
    },
    shapeact() {
      const v = view.sa, A = E.SHAPE_ACTS[v.act], ex = v.act === 'explorer';
      const top = `<div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="shapelab">${icoBack} Shape Lab</button><h1 style="margin:0;font-size:26px">${A.name}</h1><div class="top-end">${pauseBtn()}<button class="kbtn" data-act="say" data-text="${esc(ex ? A.goal : slPrompt())}">${icoSpeaker} Listen</button></div></div>`;
      if (v.end) {
        return `<main class="stage"><div class="end"><h1>${ex ? 'Great exploring!' : 'Activity finished!'}</h1>${zuriChar(140, 'spark')}
          <p class="speech">${ex ? `You explored ${v.seen.length} solid shapes.` : `You finished ${esc(A.name)}!`}</p>
          <section class="panel adv-recap"><h2>${USE_HEAD}</h2><p>${esc(SL_REAL[v.act])}</p></section>
          <div class="row" style="justify-content:center"><button class="kbtn big" data-act="slStart" data-id="${v.act}" data-autofocus>Play again</button><button class="kbtn" data-act="go" data-to="shapelab">Back to the Shape Lab</button></div></div></main>`;
      }
      const fb = v.fb ? `<div class="feedback ${v.fb.ok ? 'ok' : 'clue'} pop">${v.fb.ok ? icoCheck : icoClue}<div>${escM(v.fb.text)}</div></div>` : '';
      const next = v.over ? `<button class="kbtn big" data-act="slNext" data-autofocus>${v.i + 1 >= v.rounds.length ? 'Finish' : 'Next'}</button>` : '';
      const dots = ex ? '' : `<div class="progress" aria-hidden="true" style="align-self:center">${v.rounds.map((_, k) => `<i class="${k <= v.i ? 'done' : ''}"></i>`).join('')}</div>`;
      let play = '', say = ex ? A.goal : slPrompt();
      const rd = ex ? null : v.rounds[v.i];
      if (v.act === 'detective') {
        play = `<div class="sl-board" role="group" aria-label="Shapes">${rd.board.map((c, i) => `<button class="sl-card ${v.over && rd.answer.includes(i) ? 'right' : ''}" data-notr data-act="slCard" data-i="${i}" aria-pressed="${v.sel.includes(i)}" ${v.over ? 'disabled' : ''} aria-label="${esc(flatSay(c.id))}">${SL_PIC(c.id, { color: c.color, rot: c.rot })}</button>`).join('')}</div>`
          + (v.over ? '' : `<button class="checkbtn" data-act="slDetCheck" ${v.sel.length ? '' : 'disabled'}>Check</button>`);
      } else if (v.act === 'sort') {
        const pic = (it) => (rd.solid ? SHP.svg3d(it.id, { size: 84, color: it.color, show: { hidden: false } }) : SL_PIC(it.id, { color: it.color, rot: it.rot, size: 84 })).replace(' aria-hidden="true"', ' aria-hidden="true" focusable="false"');
        const label = (it) => (rd.solid ? solidSay(it.id) : flatSay(it.id));
        play = `<div class="sl-row" role="group" aria-label="Shapes to sort">${rd.items.map((it, i) => (v.done.includes(i) ? '' : `<button class="sl-card" data-notr data-act="slPick" data-i="${i}" aria-pressed="${v.pick === i}" ${v.over ? 'disabled' : ''} aria-label="${esc(label(it))}">${pic(it)}</button>`)).join('') || '<p class="hint-text">All sorted.</p>'}</div>
          <div class="sl-bins" role="group" aria-label="Boxes">${rd.bins.map((b, k) => `<button class="sl-bin" data-act="slBin" data-b="${k}" ${v.pick == null || v.over ? 'disabled' : ''}><b>${esc(b)}</b><span class="sl-in">${rd.items.map((it, i) => (v.done.includes(i) && it.bin === k ? `<span class="sl-mini">${pic(it)}</span>` : '')).join('')}</span></button>`).join('')}</div>
          <p class="hint-text">Tap a shape, then tap its box.</p>`;
      } else if (v.act === 'match') {
        play = `<div class="sl-row" role="group" aria-label="Shapes">${rd.shapes.map((sh, i) => `<button class="sl-card ${v.done.includes(i) ? 'right' : ''}" data-notr data-act="slPick" data-i="${i}" aria-pressed="${v.pick === i}" ${v.done.includes(i) || v.over ? 'disabled' : ''} aria-label="${esc(flatSay(sh.id))}">${SL_PIC(sh.id, { color: sh.color, rot: sh.rot, size: 84 })}${v.done.includes(i) ? `<span class="sl-tag">${esc(T(sh.name))}</span>` : ''}</button>`).join('')}</div>
          <div class="sl-names" role="group" aria-label="Names">${rd.names.map((n) => { const used = rd.shapes.some((sh, i) => v.done.includes(i) && sh.name === n); return `<button class="kbtn" data-act="slName" data-n="${esc(n)}" ${used || v.pick == null || v.over ? 'disabled' : ''}>${esc(n)}</button>`; }).join('')}</div>
          <p class="hint-text">Tap a shape, then tap its name.</p>`;
      } else if (v.act === 'missing') {
        play = `<div class="sl-seq" role="list" aria-label="Pattern">${rd.seq.map((x, i) => (x ? `<span class="sl-step" data-notr role="listitem" aria-label="${esc(flatSay(x.id))}">${SL_PIC(x.id, { color: x.color, size: 60 })}</span>` : `<span class="sl-step gap" role="listitem" aria-label="Missing shape">${v.over ? SL_PIC(rd.choices[rd.answer].id, { color: rd.choices[rd.answer].color, size: 60 }) : '?'}</span>`)).join('')}</div>
          <div class="sl-row" role="group" aria-label="Choices">${rd.choices.map((c, k) => `<button class="sl-card ${v.over && k === rd.answer ? 'right' : ''}" data-notr data-act="slChoose" data-k="${k}" aria-pressed="${v.pick === k}" ${v.over ? 'disabled' : ''} aria-label="${esc(flatSay(c.id))}">${SL_PIC(c.id, { color: c.color, size: 84 })}</button>`).join('')}</div>`;
      } else if (v.act === 'real') {
        play = `<div class="sl-obj">${thingHtml({ id: rd.obj })}</div><div class="sl-names" role="group" aria-label="Choices">${rd.choices.map((c, k) => `<button class="kbtn big ${v.over && c === rd.answer ? 'right' : ''}" data-act="slChoose" data-k="${k}" aria-pressed="${v.pick === k}" ${v.over ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>`;
      } else if (v.act === 'builder') {
        const comp = v.kind || rd.fits[0];
        const outline = SHP.svgCompose(comp, v.kind ? v.placed : 0, {}).replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(T('The outline of ' + (/^[aeiou]/.test(rd.whole) ? 'an ' : 'a ') + rd.whole + '.') + (v.placed ? ' ' + T(v.placed + ' ' + (v.placed === 1 ? SHP.COMPOSE[comp].piece : slPl(comp)) + ' placed.') : ''))}" `).replace(' aria-hidden="true"', '');
        play = `<div class="sl-build">${outline}<div class="sl-pal" role="group" aria-label="Pieces">${rd.palette.map((c) => `<button class="kbtn sl-piece" data-act="slPiece" data-c="${c}" ${v.over ? 'disabled' : ''} aria-label="${esc(SL_PIECE_SAY(c))}">${slPieceSvg(c)}</button>`).join('')}</div>
          ${v.over ? '' : `<button class="kbtn" data-act="slReset" ${v.placed ? '' : 'disabled'}>Start over</button>`}</div>`;
      } else if (v.act === 'draw') {
        play = drBoard(v);
      } else if (ex) {
        const f = E.slSolidFacts(v.solid), sv = SHP.svg3d(v.solid, { yaw: v.yaw, pitch: v.pitch, show: { hidden: true, vertices: v.hl === 'vertices' }, highlight: v.hl, color: 'teal' });
        const big = sv.replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(solidSay(v.solid))}" `).replace(' aria-hidden="true"', '');
        const parts = SHP.SHAPES_3D[v.solid].curved ? [['faces', 'Faces']] : [['faces', 'Faces'], ['edges', 'Edges'], ['vertices', 'Corners']];
        play = `<div class="sl-ex">${big}<div class="sl-ex-side"><p class="sl-facts"><b class="tr">${esc(capWord(f.name))}</b><br><span>${esc(f.say)}</span></p>
          <div class="sl-turn" role="group" aria-label="Turn the shape">${[['L', '←', 'Turn left'], ['U', '↑', 'Tip up'], ['D', '↓', 'Tip down'], ['R', '→', 'Turn right']].map(([d, a, l]) => `<button class="kbtn pl-arrow" data-act="slTurn" data-d="${d}" aria-label="${esc(l)}"><span aria-hidden="true">${a}</span></button>`).join('')}</div>
          <div class="sl-names" role="group" aria-label="Show">${parts.map(([k, l]) => `<button class="kbtn" data-act="slPart" data-k="${k}" aria-pressed="${v.hl === k}">${l}</button>`).join('')}</div></div></div>
          <div class="sl-solids" role="group" aria-label="Solid shapes">${E.SL_SOLIDS.map((id) => `<button class="sl-card" data-act="slSolid" data-id="${id}" aria-pressed="${v.solid === id}" aria-label="${esc(SHP.SHAPES_3D[id].name)}">${SHP.svg3d(id, { size: 64, show: { hidden: false } }).replace(' aria-hidden="true"', ' aria-hidden="true" focusable="false"')}</button>`).join('')}</div>
          <button class="kbtn big" data-act="slFinish">I am done exploring</button>`;
      }
      return `<main class="stage"><div class="game-stage">${top}
        <div class="panel game-panel" style="width:100%">${dots}
          <div class="pip-say"><div class="pip-fig">${zuriChar(84, v.fb && v.fb.ok ? 'spark' : 'calm')}</div><div class="bubble"><p class="speech">${escM(say)}</p>${fb}</div></div>
          ${play}${next ? `<div class="row" style="justify-content:center">${next}</div>` : ''}
        </div>
      </div></main>`;
    },
    pathlab() {
      const v = view.pl, pz = v.pz, build = v.phase === 'build';
      const fb = v.fb ? `<div class="feedback ${v.fb.ok ? 'ok' : 'clue'} pop">${v.fb.ok ? icoCheck : icoClue}<div>${escM(v.fb.text)}</div></div>` : '';
      const prog = v.prog.length ? v.prog.map(([d, n], i) => `<button class="kbtn pl-block" data-act="plBlock" data-i="${i}" ${build ? '' : 'disabled'} aria-label="${esc(n + ' ' + PATH_WORD[d] + '. Tap to remove.')}"><span aria-hidden="true">${PATH_ARROW[d]} ${n}</span></button>`).join('') : '<p class="hint-text">Tap the arrows to give Pip a path.</p>';
      const pal = ['U', 'L', 'R', 'D'].map((d) => `<button class="kbtn pl-arrow" data-act="plArrow" data-d="${d}" ${build ? '' : 'disabled'} aria-label="${esc(PATH_WORD[d])}"><span aria-hidden="true">${PATH_ARROW[d]}</span></button>`).join('');
      let card;
      if (v.phase === 'ask' || v.phase === 'done') {
        const pad = v.phase === 'ask' ? `<div class="entry num" aria-label="Your answer">${v.entry ? esc(v.entry) : '?'}</div><div class="pad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="plDigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="plDel" aria-label="Delete">⌫</button><button data-act="plDigit" data-d="0" aria-label="0">0</button></div><button class="checkbtn" data-act="plAnswer" ${v.entry ? '' : 'disabled'}>Check</button>` : `<div class="useit"><p class="useit-h">${icoStar} ${USE_HEAD}</p><p class="useit-p">${esc(PATH_REAL)}</p></div><div class="row"><button class="kbtn big" data-act="plNext" data-autofocus>Next puzzle</button><button class="kbtn" data-act="go" data-to="buildlab">Build Lab</button></div>`;
        card = `${fb}<p class="speech">${escM(v.ask.prompt)}</p>${pad}`;
      } else {
        card = `<p class="speech">${esc(pathSay(pz))}</p>${fb}`;
      }
      return `<main class="stage"><div class="game-stage">
        <div class="topbar" style="width:100%"><button class="kbtn" data-act="go" data-to="buildlab">${icoBack} Build Lab</button><h1 style="margin:0;font-size:26px">Pip’s Path</h1><button class="kbtn" data-act="say" data-text="${esc(pathSay(pz))}">${icoSpeaker} Listen</button></div>
        <div class="panel game-panel pl-panel" style="width:100%">
          <div class="pip-say"><div class="pip-fig pose-point">${pipPose(90, 'point', { react: reactNow() })}</div><div class="bubble pl-card">${card}</div></div>
          <div class="pl-wrap">${pathGrid(v)}
            <div class="pl-side">
              <div class="pl-prog" role="group" aria-label="Your path">${prog}${pz.repeat && v.rep > 1 ? `<span class="pl-rep">× ${v.rep}</span>` : ''}</div>
              <div class="pl-pal" role="group" aria-label="Arrows">${pal}</div>
              <div class="row">${pz.repeat ? `<button class="kbtn" data-act="plRep" ${build ? '' : 'disabled'}>Repeat × ${v.rep}</button>` : ''}<button class="kbtn" data-act="plClear" ${build && v.prog.length ? '' : 'disabled'}>Clear</button><button class="kbtn big" data-act="plRun" ${build && v.prog.length ? '' : 'disabled'}>Run</button></div>
              <p class="hint-text">Each arrow moves Pip 1 square. Tap an arrow again to move up to 3 squares. Use at most ${pz.maxBlocks} blocks.</p>
            </div>
          </div>
        </div>
      </div></main>`;
    },
    gameEnd() {
      const r = session.result;
      if (session.lab) {
        const maths = session.rounds.filter((x) => x.skill).length, first = session.first - (session.ideaRight ? 1 : 0);
        return `<main class="stage"><div class="end">
          <h1>${LAB_DONE[session.lab]}</h1>${pipPose(150, 'dance', { react: reactNow() })}
          <p class="speech">You got ${first} of ${maths} right on the first try.</p>
          <section class="panel adv-recap"><h2>What math did you use?</h2><ul>${[...new Set(session.rounds.filter((x) => x.skill).map((x) => x.skill))].map((id) => `<li>${esc(E.SKILLS[id].name)}</li>`).join('')}</ul><p class="hint-text">${session.lab === 'loanlab' ? LL_NOTE : GL_NOTE}</p></section>
          <div class="row" style="justify-content:center"><button class="kbtn big" data-act="${session.lab === 'loanlab' ? 'llOpen' : 'glOpen'}" data-autofocus>${session.lab === 'loanlab' ? 'Back to the Loan Lab' : 'Back to the Growth Lab'}</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div>
        </div></main>`;
      }
      if (session.project) {
        const P = E.PROJECTS[session.project], maths = session.rounds.filter((x) => x.skill).length, first = session.first - (session.ideaRight ? 1 : 0);
        return `<main class="stage"><div class="end">
          <h1>${PROJ_DONE[session.project]}</h1>${projPic(session.project, session.plan, 99, false)}
          <p class="speech">You got ${first} of ${maths} right on the first try.</p>${badgeNews(session.result.badges)}
          <section class="panel adv-recap"><h2>What math did you use?</h2><ul>${P.skills.map((id) => `<li>${esc(E.SKILLS[id].name)}</li>`).join('')}</ul><p><b>The big idea:</b> <span>${esc(P.idea)}</span></p><p>${esc(P.real)}</p>${session.project === 'company' ? '<p class="hint-text">The money in this story is pretend.</p>' : ''}</section>
          <div class="row" style="justify-content:center"><button class="kbtn big" data-act="projStart" data-id="${session.project}" data-autofocus>Build again</button>${session.project === 'company' && glOpen(child()) ? '<button class="kbtn" data-act="glOpen">Grow the profit in the Growth Lab</button>' : ''}<button class="kbtn" data-act="go" data-to="buildlab">All projects</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div>
        </div></main>`;
      }
      if (session.game === 'adventure') {
        const A = E.ADVENTURES[session.adv], maths = session.rounds.filter((x) => x.skill).length, first = session.first - (session.ideaRight ? 1 : 0);
        return `<main class="stage"><div class="end">
          <h1>${GAME_DONE.adventure}</h1>${pipPose(150, 'dance', { react: reactNow() })}
          <p class="speech">You got ${first} of ${maths} right on the first try.</p>${badgeNews(session.result.badges)}
          <p class="hint-text">${esc(A.name)}</p>
          <section class="panel adv-recap"><h2>What math did you use?</h2><ul>${A.skills.map((id) => `<li>${esc(E.SKILLS[id].name)}</li>`).join('')}</ul><p><b>The money idea:</b> <span>${esc(A.idea)}</span></p><p>${esc(A.real)}</p><p class="hint-text">The money in this story is pretend.</p></section>
          <div class="row" style="justify-content:center"><button class="kbtn big" data-act="advStart" data-id="${session.adv}" data-autofocus>Play again</button><button class="kbtn" data-act="go" data-to="adventures">All adventures</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div>
        </div></main>`;
      }
      if (session.game === 'trial') return `<main class="stage"><div class="end"><h1>${GAME_DONE.trial}</h1>${pipPose(150, 'dance', { react: reactNow() })}<p class="speech">You got ${session.first} of ${session.rounds.length} on the first try.</p><div class="row" style="justify-content:center"><button class="kbtn big" data-act="go" data-to="trials" data-autofocus>Extra ways</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div></div></main>`;
      return `<main class="stage"><div class="end">
        <h1>${GAME_DONE[session.game]}</h1>
        ${session.game === 'zrace' ? zuriChar(150, 'spark') : pipPose(150, 'dance', { react: reactNow() })}
        <p class="speech">You got ${session.first} of ${session.rounds.length} on the first try.</p>
        <div class="row" style="justify-content:center"><button class="kbtn big" data-act="gameStart" data-g="${session.game}" data-autofocus>Play again</button><button class="kbtn" data-act="go" data-to="games">All games</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div>
      </div></main>`;
    },
    lineEnd() {
      const L = session.line;
      return `<main class="stage"><div class="end">
        <h1>Warm-up done!</h1>
        ${pipPose(150, 'dance', { react: reactNow() })}
        <p class="speech">You found ${L.scores.length} spots on the line.</p>
        ${badgeNews(session.lineBadges)}
        <div class="row" style="justify-content:center"><button class="kbtn big" data-act="pipIdea" data-autofocus>Pip's idea: keep going</button><button class="kbtn" data-act="go" data-to="map">Back to the map</button></div>
      </div></main>`;
    },
    journal() {
      const ch = child(), t = now();
      const lit = E.SKILL_ORDER.filter((id) => ch.skills[id].masteredAt && ['mastered', 'certified'].includes(ch.skills[id].status)).sort((a, b) => ch.skills[b].masteredAt - ch.skills[a].masteredAt);
      const placed = E.SKILL_ORDER.filter((id) => ch.skills[id].status === 'placed').length;
      const st = ch.stats || {};
      const lines = (ch.line || []).slice(-20);
      const W = 300, H = 80;
      const spark = lines.length > 1 ? `<svg viewBox="0 0 ${W} ${H}" width="${W}" class="spark" role="img" aria-label="Number Line distance over the last ${lines.length} warm-ups, from ${Math.round(lines[0].pae * 100)}% to ${Math.round(lines[lines.length - 1].pae * 100)}% away"><polyline fill="none" stroke="var(--lantern)" stroke-width="3" points="${lines.map((x, i) => `${(i / (lines.length - 1)) * (W - 10) + 5},${H - 8 - Math.min(1, x.pae / 0.3) * (H - 16)}`).join(' ')}"></polyline></svg>` : '';
      const month = lit.filter((id) => ch.skills[id].masteredAt > t - 30 * E.DAY);
      return `<main class="stage">
        <div class="bleed bleed-journal" aria-hidden="true" data-3d><img src="art/journal.webp" srcset="art/journal-2560.webp 2560w, art/journal-1600.webp 1600w, art/journal.webp 960w" sizes="100vw" width="960" height="119" alt="" decoding="async" data-depth="art/journal-depth.webp" data-pos="50 30" data-amp="0.03 0.02" data-focus="0.5"></div>
        <div class="topbar"><button class="kbtn" data-act="go" data-to="map">${icoBack} Map</button><h1 style="font-size:24px">${esc(ch.nickname)}'s journal</h1><span style="width:64px"></span></div>
        <div class="panel journal">
          <div class="pip-say"><div class="pip-fig pose-cheer">${pipPose(110, 'proud', { react: reactNow() })}</div><div class="bubble"><p>${month.length ? `This month you learned ${month.length} new thing${month.length > 1 ? 's' : ''}!` : lit.length ? 'Look at everything you can do!' : 'Every lantern you light goes in this journal. Let\'s light one!'}</p></div></div>
          ${canDoHtml(ch)}${journeyHtml(ch)}
          <div class="grid2">
            <section class="card"><span class="eyebrow">Things I can do now</span>${lit.length ? `<ol class="jlist">${lit.slice(0, 12).map((id) => `<li><b>${esc(E.SKILLS[id].name)}</b><span class="hint-text" data-notr>${new Date(ch.skills[id].masteredAt).toLocaleDateString(I.HTML_LANG[lang()], { month: 'short', day: 'numeric' })}</span></li>`).join('')}</ol>` : '<p>Nothing yet. Your first lantern is waiting!</p>'}${placed ? `<p class="hint-text">Plus ${placed} skill${placed > 1 ? 's' : ''} I already knew when I started.</p>` : ''}</section>
            <section class="card"><span class="eyebrow">My number line</span>${spark || '<p>Play a Number Line warm-up to start your number line.</p>'}${lines.length ? `<p>Last warm-up: <b>${Math.round(lines[lines.length - 1].pae * 100)}%</b> away. A lower line means you got closer.</p>` : ''}</section>
            <section class="card"><span class="eyebrow">Detective work</span><p>Pip's mistakes I found: <b class="num">${st.mistakesSpotted || 0}</b></p><p>Pip's mistakes I fixed: <b class="num">${st.mistakesFixed || 0}</b></p><p>Times I explained why: <b class="num">${st.whyRight || 0}</b></p></section>
          </div>
          <div class="grid2">
            <section class="card"><span class="eyebrow">My badges</span><div class="badge-grid">${BADGES.map((b) => { const got = ch.badges && ch.badges[b.id]; return `<div class="badge-cell ${got ? '' : 'locked'}">${medalSvg(b.id, 52, got)}<b>${b.name}</b><span>${got ? 'Earned!' : b.how}</span></div>`; }).join('')}</div></section>
            <section class="card"><span class="eyebrow">Pip's look</span>${lookPicker(ch)}</section>
          </div>
        </div>
      </main>`;
    },
    pin() {
      return `<main class="paper" style="align-items:center;text-align:center">
        <div class="wordmark">${markSvg} Grown-ups only</div>
        <p class="lead">Enter your 4-digit PIN.</p>
        <div class="pin-dots" aria-label="${pinEntry.length} digits entered">${[0, 1, 2, 3].map((i) => `<i class="${i < pinEntry.length ? 'on' : ''}"></i>`).join('')}</div>
        <p class="error" ${view.pinError ? '' : 'hidden'}>That PIN does not match. Try again.</p>
        <div class="pinpad">${['1','2','3','4','5','6','7','8','9'].map((d) => `<button data-act="pinDigit" data-d="${d}">${d}</button>`).join('')}<button data-act="go" data-to="${S.children.length ? 'who' : 'welcome'}" aria-label="Cancel">✕</button><button data-act="pinDigit" data-d="0">0</button><button data-act="pinDel" aria-label="Delete">⌫</button></div>
        ${S.parent && S.parent.sampleOnly ? '<p class="hint-text">Sample learner PIN: 1234</p>' : ''}
      </main>`;
    },
    dashboard() {
      if (!S.children.length) { view = { name: 'addChild' }; return VIEWS.addChild(); }
      const ch = S.children.find((c) => c.id === view.childId) || S.children[0];
      view.childId = ch.id;
      askPersist();
      const t = now();
      const weekSessions = ch.sessions.filter((s) => s.start > t - 7 * E.DAY);
      const minutes = Math.round(weekSessions.reduce((a, s) => a + (s.end - s.start), 0) / 60000);
      const masteredWeek = E.SKILL_ORDER.filter((id) => ch.skills[id].masteredAt && ch.skills[id].masteredAt > t - 7 * E.DAY && ch.skills[id].status !== 'placed').length;
      const strong = E.SKILL_ORDER.filter((id) => ['mastered', 'certified', 'placed'].includes(ch.skills[id].status));
      const working = E.SKILL_ORDER.filter((id) => ['learning', 'practiced'].includes(ch.skills[id].status)).sort((a, b) => ch.skills[a].p - ch.skills[b].p);
      let why = null, whySkill = null;
      for (const id of E.SKILL_ORDER) {
        const st = ch.skills[id];
        const recent = st.attempts.slice(-10).filter((a) => a.mis);
        if (st.activeMis || recent.length) {
          const mis = st.activeMis || recent[recent.length - 1].mis;
          const n = st.attempts.slice(-10).filter((a) => a.mis === mis).length;
          why = { mis, n }; whySkill = id; break;
        }
      }
      const focus = whySkill || working[0] || strong[strong.length - 1] || 'PV03';
      const na = E.nextActivity(ch.skills, t, focusOf(ch));
      const gp = E.gradeProgress(ch.skills);
      const fmtDate = (ms) => `<span data-notr>${new Date(ms).toLocaleDateString(I.HTML_LANG[lang()], { month: 'short', day: 'numeric' })}</span>`;
      const listNames = (ids) => ids.length ? ids.map((id) => E.SKILLS[id].name).join('; ') : '';
      return `<main class="paper">
        <div class="brandbar"><div class="wordmark">${markSvg} Tenbright <small>for Parents</small></div><div class="row"><button class="btn" data-act="go" data-to="who">Back to kids</button></div></div>
        <div class="row" role="group" aria-label="Choose child">${S.children.map((c) => `<button class="btn ${c.id === ch.id ? 'primary' : ''}" data-act="dashChild" data-id="${c.id}">${esc(c.nickname)}${c.sample ? ' (sample)' : ''}</button>`).join('')}${childrenFull() ? `<span class="hint-text">${CHILDREN_FULL}</span>` : '<button class="btn" data-act="addChildGuard">+ Add child</button>'}</div>
        ${DATA.saveFailed ? `<section class="card" role="alert"><span class="eyebrow">Progress is not being saved</span><p>This browser stopped Tenbright from saving. Storage may be full or blocked, for example in a private window. Progress from now on will be lost when this page closes.</p></section>` : ''}
        ${DATA.unreadable ? `<section class="card" role="alert"><span class="eyebrow">Saved data could not be read</span><p>The saved records on this device could not be read, so Tenbright started fresh. A copy of the old data was kept on this device and was not changed.</p></section>` : ''}
        ${iosSafariTab() ? `<section class="card"><span class="eyebrow">Keep progress on iPhone and iPad</span><p>Safari can clear a website's saved data when the site is not opened for 7 days of Safari use. To keep your child's progress, add Tenbright to the Home Screen: tap Share, then Add to Home Screen, and open it from there.</p></section>` : ''}
        ${S.timeOffset ? `<p class="note">Demo clock: ${Math.round(S.timeOffset / E.DAY)} days ahead of today. Retention checks use this clock.</p>` : ''}
        <section class="card">
          <span class="eyebrow">This week</span>
          <div class="stat-row"><div class="stat"><b class="num">${weekSessions.length}</b><span>sessions</span></div><div class="stat"><b class="num">${minutes} min</b><span>learning</span></div><div class="stat"><b class="num">${masteredWeek}</b><span>skills mastered</span></div><div class="stat"><b class="num">${strong.length} of ${E.SKILL_ORDER.length}</b><span>lanterns lit</span></div></div>
        </section>
        ${trendsHtml(ch, t)}
        ${S.parent && S.parent.notice && !S.parent.sampleOnly && !consentCurrent() ? `<section class="card"><span class="eyebrow">Privacy notice updated</span><p>The privacy notice changed on December 4, 2026. Tenbright can now keep a short list of paper worksheets your child saves for later: the skill, the level and the sheet code, so the same sheet can be printed again. Nothing your child writes on paper is kept.${noticeAtLeast(1.4) ? '' : ' Since December 1, 2026 it can also keep what your child builds on Maker Island, so they can come back to it.'}${/v1\.[0-2]\b/.test(S.parent.notice || '') ? ' Since November 26, 2026 it can also keep two optional answers about how your child feels about math.' : ''} Nothing else changed, and nothing leaves this device.</p><div class="row"><button class="btn" data-act="doc" data-to="privacy">Read the privacy notice</button><button class="btn primary" data-act="reconsent">I agree</button></div></section>` : ''}
        ${(() => {
          const d = ch.discovery; if (!d) return '';
          const nm = (id) => esc(E.SKILLS[id].name);
          const line = (n) => n.kind === 'pattern' ? `<li><b>${nm(n.skill)}</b>: <span>An answer matched a common pattern.</span> <span>${esc(E.MISCONCEPTIONS[n.misconception].parent)}</span></li>`
            : n.kind === 'reading' ? `<li><b>${nm(n.skill)}</b>: <span>The math was right when the numbers came without a story. Reading and picturing word problems is the part to practice.</span></li>`
            : n.kind === 'newStep' ? `<li><b>${nm(n.skill)}</b>: <span>The skill underneath it is already in place, so this new step is what comes next.</span></li>`
            : n.kind === 'foundation' ? `<li><b>${nm(n.skill)}</b>: <span>Tenbright will first build the skill underneath it:</span> <b>${nm(n.probeSkill)}</b></li>`
            : n.kind === 'slip' ? `<li><b>${nm(n.skill)}</b>: <span>Only small slips, like one digit off. The idea is in place.</span></li>` : '';
          return `<section class="card"><span class="eyebrow">What the Discovery Adventure found</span>
            ${d.strong.length ? `<p><span>Already strong:</span> <span>${esc(listNames(d.strong))}.</span></p>` : ''}
            ${d.building.length ? `<p><span>Building next:</span> <span>${esc(listNames(d.building))}.</span></p>` : ''}
            ${d.notes.length ? `<ul class="steps" style="font-size:16px;font-weight:400">${d.notes.map(line).join('')}</ul>` : ''}
            <p class="hint-text">This is a starting point, not a grade. Tenbright keeps checking as ${esc(ch.nickname)} practices.</p>
          </section>`;
        })()}
        <section class="card"><span class="eyebrow">Progress by grade level</span>
          ${ch.grade ? `<p>${esc(ch.nickname)} is in <b>${GRADE_LABEL[ch.grade]}</b>. Practice focus: <b>${focusOf(ch) === 'all' ? 'all levels' : 'Grade ' + focusOf(ch) + ' first'}</b>.</p>` : `<p><b>Add ${esc(ch.nickname)}'s school grade</b> in Settings below so Pip can suggest the right grade's skills first.</p>`}
          ${gp.map((x) => `<div class="gbar"><span class="glabel">Grade ${x.grade}</span><span class="gtrack" role="img" aria-label="Grade ${x.grade}: ${x.lit} of ${x.total} skills lit"><span style="width:${Math.round(100 * x.lit / x.total)}%"></span></span><span class="num gnum">${x.lit} of ${x.total}</span></div>`).join('')}
          ${ch.grade && gradeNote(ch.grade) ? `<p class="hint-text">${esc(gradeNote(ch.grade))}</p>` : ''}
        </section>
        ${(() => {
          const ln = ch.line || [], st = ch.stats || {};
          const avg = (arr) => (arr.length ? Math.round(100 * arr.reduce((a, x) => a + x.pae, 0) / arr.length) : null);
          const first = avg(ln.slice(0, 5)), recent = avg(ln.slice(-5));
          return `<div class="grid2"><section class="card"><span class="eyebrow">Number sense (Number Line)</span>${ln.length ? `<p>Recent estimates land <b>${recent}%</b> of the line away from the true spot${ln.length > 5 ? ` (first warm-ups: ${first}%)` : ''}. Lower is better; under 10% is strong for this age.</p>` : '<p>No warm-ups yet. The 1-minute Number Line on the map practices how big numbers are.</p>'}</section>
          <section class="card"><span class="eyebrow">Thinking skills</span><p>Found what went wrong in Pip's work <b>${st.mistakesSpotted || 0}</b> times and fixed it <b>${st.mistakesFixed || 0}</b> times. Chose the right "why" <b>${st.whyRight || 0}</b> times.</p><p class="hint-text">Spotting errors and explaining why a method works build deeper understanding than answers alone.</p></section></div>`;
        })()}
        <section class="card"><span class="eyebrow">Ways to solve</span><p>The strategy library explains every method Tenbright teaches, where it comes from and what the research says.</p>${Object.keys(ch.trials || {}).length ? `<p>Extra ways tried, latest result:</p><ul>${Object.keys(ch.trials).map((id) => { const x = ch.trials[id][ch.trials[id].length - 1]; return `<li>${esc(ST.byId[id].name)}: ${x.right} of ${x.n} on the first try</li>`; }).join('')}</ul>` : ''}<button class="btn" data-act="go" data-to="library">Open the strategy library</button></section>
        <section class="card"><span class="eyebrow">Math games</span>${(() => {
          const rows = Object.keys(E.GAMES).map((g) => { const pl = ((ch.games || {})[g] || { plays: [] }).plays; if (!pl.length) return ''; const f = pl.reduce((a, x) => a + x.first, 0), n = pl.reduce((a, x) => a + x.rounds, 0); return `<p>${E.GAMES[g].name}: played ${pl.length} ${pl.length === 1 ? 'time' : 'times'}, ${f} of ${n} right on the first try.</p>`; }).join('');
          const sl = E.SHAPE_ACT_ORDER.map((a) => { const pl = ((ch.games || {})['sl-' + a] || { plays: [] }).plays; if (!pl.length) return ''; if (a === 'explorer') return `<p>Shape Lab, ${E.SHAPE_ACTS[a].name}: explored ${pl.length} ${pl.length === 1 ? 'time' : 'times'}.</p>`; const f = pl.reduce((x, y) => x + y.first, 0), n = pl.reduce((x, y) => x + y.rounds, 0); return `<p>Shape Lab, ${E.SHAPE_ACTS[a].name}: played ${pl.length} ${pl.length === 1 ? 'time' : 'times'}, ${f} of ${n} rounds right on the first try.</p>`; }).join('');
          return (rows + sl) || '<p>No games yet. Each game opens once its skills are lit, and uses only math the child has already learned.</p>';
        })()}<p class="hint-text">Games and Shape Lab activities never count toward mastery. There are no timers, points or streaks: children can stop and come back whenever they like.</p></section>
        <div class="grid2">
          <section class="card"><span class="eyebrow understands">Understands</span><p>${strong.length ? esc(listNames(strong.slice(-4))) + '.' : 'Nothing certified yet. The Discovery Adventure sets the starting point.'}</p></section>
          <section class="card"><span class="eyebrow" style="color:var(--clue)">Working on</span><p>${working.length ? esc(listNames(working.slice(0, 3))) + '.' : 'Everything open is mastered. New skills unlock on the map.'}</p></section>
        </div>
        ${workingOnHtml(ch, working)}
        ${workbookCardHtml(ch)}${cheatCardHtml()}${flexHtml(ch)}${friendsParentHtml(ch)}${mathRealLifeHtml(ch)}
        <section class="card"><span class="eyebrow">Why it may be hard</span><p>${why ? `${why.n > 1 ? `${why.n} times recently` : 'Recently'}, an answer matched a common pattern in <b>${esc(E.SKILLS[whySkill].name)}</b>: ${esc(E.MISCONCEPTIONS[why.mis].parent)} This is a normal step on the way, and Tenbright is practicing it with the model.` : 'No repeated mistake patterns in the last 10 answers per skill.'}</p></section>
        <section class="card home-activity"><span class="eyebrow">Next home activity · about 10 minutes</span><p style="font-size:17px;font-weight:700">${esc(C[focus].home)}</p></section>
        <section class="card"><span class="eyebrow">How we'll know</span><p>A skill counts as mastered after at least 10 answers without big hints, 9 of the last 10 right, in two kinds of question, and once your child is very likely to get the next one right (95%). It is certified only after it is still right 7 and 30 days later, and checked again at 90 days.</p><p class="hint-text">Next on the map: ${esc(E.SKILLS[na.skill].name)}. ${esc(na.reason)}</p></section>
        <section class="card"><span class="eyebrow">Every skill and its evidence</span>
          <div class="table-wrap" tabindex="0" role="region" aria-label="Every skill and its evidence"><table><thead><tr><th>Skill</th><th>Status</th><th>Understanding</th><th class="num">Estimate</th><th class="num">Last 10</th><th>Next check</th></tr></thead><tbody>
          ${E.SKILL_ORDER.map((id) => { const st = ch.skills[id]; const ind = st.attempts.filter((a) => a.hint <= 1).slice(-10); const acc = ind.length ? Math.round(100 * ind.filter((a) => a.correct).length / ind.length) + '%' : '–'; const nc = (st.checks || []).find((c) => !c.done); return `<tr><td>${esc(E.SKILLS[id].name)}<br><span class="hint-text">Grade ${E.gradeOf(id)} · ${E.SKILLS[id].ccss}${E.SKILLS[id].strategy ? ' · Mental Math Strategy' : ''}</span></td><td><span class="chip ${st.status} ${st.activeMis ? 'clue' : ''}"><span class="dot"></span>${STATUS_LABEL[st.status]}${st.activeMis ? ' · clue' : ''}</span></td><td>${UNDER_LABEL[E.understanding(st)]}${evidHtml(id, st)}</td><td class="num">${st.status === 'locked' ? '–' : Math.round(st.p * 100) + '%'}</td><td class="num">${acc}${ind.length ? ` <span class="hint-text">(${ind.length})</span>` : ''}</td><td>${nc ? (nc.due <= t ? 'Due now' : fmtDate(nc.due)) : st.status === 'certified' ? 'Certified' : '–'}</td></tr>`; }).join('')}
          </tbody></table></div>
        </section>
        <section class="card"><span class="eyebrow">Settings for ${esc(ch.nickname)}</span>
          <div class="field"><span class="flabel">Secret pictures</span>
            <p class="hint-text">${hasPicLock(ch) ? `On: ${esc(ch.nickname)} taps 3 pictures to open this profile.` : `Off: anyone can open this profile from Who's playing.`}${!hasPicLock(ch) && S.children.filter((c) => !c.sample).length > 1 ? ' Recommended, because more than one child uses this device.' : ''}</p>
            <div class="row"><button class="btn" data-act="picStart" data-id="${ch.id}">${hasPicLock(ch) ? 'Change secret pictures' : 'Set secret pictures'}</button>${hasPicLock(ch) ? `<button class="btn" data-act="picOff" data-id="${ch.id}">Turn off</button>` : ''}</div>
          </div>
          <div class="field"><label for="child-grade">School grade</label><select id="child-grade">${gradeOptions(ch.grade, !ch.grade)}</select><span class="hint-text">Changing the grade resets the practice focus to match it. Progress is never lost.</span></div>
          <div class="field"><label for="child-focus">Practice focus</label><select id="child-focus">${[['all', 'All levels: follow the learning path']].concat([1, 2, 3, 4, 5].map((g) => [String(g), 'Grade ' + g + ' skills first'])).map(([v, l]) => `<option value="${v}" ${String(focusOf(ch)) === v ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="hint-text">${esc(ch.nickname)} can also switch this on the map. Clues and rechecks always come first, and earlier skills a grade needs are practiced before it.</span></div>
          <fieldset class="field" style="border:none;padding:0;margin:0"><legend>Voice answers</legend>
            <label class="check"><input type="checkbox" id="trial-on" ${S.settings.trials ? 'checked' : ''}> Offer extra ways to solve (trial methods: number bonds, mental abacus, numbers close to 100, vertically and crosswise)</label>
            <label class="check"><input type="checkbox" id="voice-on" ${S.settings.voice ? 'checked' : ''} ${VOICE.status === 'available' ? '' : 'disabled'}> Let children say their answers and "next", "back", "again" or "help" out loud</label>
            <p class="hint-text" id="voice-status">${{ available: 'This browser recognizes speech on this device. Pip listens only after a tap on the Talk button, for one short answer. Nothing your child says is recorded, saved or sent anywhere.', downloadable: 'This browser can recognize speech on this device after a one-time download of its English speech pack.', downloading: 'Downloading the speech pack…', unavailable: 'This browser cannot recognize English speech on this device, so voice answers stay off. Tenbright never sends a child\'s voice to an online speech service.', unsupported: 'This browser cannot recognize speech on the device itself, so voice answers stay off. Tenbright never sends a child\'s voice to an online speech service. A recent version of Google Chrome may support it.', unknown: 'Checking whether this browser can recognize speech on this device…' }[VOICE.status] || ''}</p>
            ${VOICE.status === 'downloadable' ? '<div class="row"><button class="btn" type="button" data-act="installVoice">Download the speech pack</button></div>' : ''}
          </fieldset>
          <div class="field" data-notr-label><label for="app-lang">Language</label><select id="app-lang">${Object.entries(I.LANGS).map(([k, v]) => `<option value="${k}" lang="${I.HTML_LANG[k]}" ${lang() === k ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="hint-text">Pip, lessons, questions and this page all switch language. Learning progress stays the same.</span>${lang() !== 'en' ? `<span class="hint-text" id="lang-voice">${(pickVoice(), pipVoice) ? 'In this language Pip reads aloud with a voice built into this device. In English, Pip uses recorded audio.' : 'This device has no built-in voice for this language yet, so Pip shows the words on screen. You can add one in the device\'s speech or language settings.'}</span>` : ''}</div>
          <label class="check"><input type="checkbox" id="big-text" ${S.settings.bigText ? 'checked' : ''}> Larger text and buttons on this device</label>
          <fieldset class="field" style="border:none;padding:0;margin:0;gap:10px"><legend>Sound and animation on this device</legend>
            <label class="check"><input type="checkbox" id="narr-on" ${setting('narrate', true) ? 'checked' : ''}> Pip reads his words aloud by himself</label>
            <span class="hint-text">When this is off, Pip speaks only when your child taps a speaker button.</span>
            <div class="range-row"><label for="voice-vol">Pip's voice volume</label><input type="range" id="voice-vol" min="0" max="100" step="5" value="${Math.round(voiceVol() * 100)}"></div>
            <div class="field"><label for="speech-pace">Speaking pace for Pip and Zuri</label><select id="speech-pace">${[['standard', 'Standard: a calm, steady pace'], ['slower', 'Slower: words more slowly, with longer pauses']].map(([v, l]) => `<option value="${v}" ${setting('pace', 'standard') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <span class="hint-text">Slower can help children who are new to English or who need more time to listen. Every speaker button repeats what was said.</span></div>
            <label class="check"><input type="checkbox" id="sfx-on" ${setting('sfx', true) ? 'checked' : ''}> Sound effects: soft chimes for answers and celebrations</label>
            <div class="range-row"><label for="sfx-vol">Sound effects volume</label><input type="range" id="sfx-vol" min="0" max="100" step="5" value="${Math.round(+setting('sfxVol', 0.6) * 100)}" ${setting('sfx', true) ? '' : 'disabled'}><button class="btn" type="button" data-act="testSound" style="min-height:40px;padding:0 14px">Play a sample</button></div>
            <fieldset class="field music-set" style="border:none;padding:0;margin:0;gap:8px"><legend>Background music</legend>
              <label class="check"><input type="checkbox" id="music-on" ${musicOn() ? 'checked' : ''}> Play quiet background music (off until you or your child turn it on)</label>
              <div class="field"><label for="music-env">Kind of music</label><select id="music-env">${MUSIC_CHOICES.map(([k, name, desc]) => `<option value="${k}" ${musicEnvSetting() === k ? 'selected' : ''}>${name}: ${desc}</option>`).join('')}</select></div>
              <div class="range-row"><label for="music-vol">Music volume</label><input type="range" id="music-vol" min="5" max="80" step="5" value="${Math.round(musicVol() * 100)}"></div>
              <span class="hint-text">The music is instrumental and quiet. It fades far down whenever Pip or Zuri speaks, stops when a lesson is paused and gives way to their tunes. Research on background music and learning is mixed: calm music helps some children and distracts others, and background sound makes speech harder for children to hear. Watch how your child works with it, and turn it off if it distracts. Your child can also change it from the Music button on the map.</span>
            </fieldset>
            <div class="field"><label for="anim-level">Animation</label><select id="anim-level">${[['full', 'Full: Pip moves, dances and celebrates'], ['gentle', 'Gentle: Pip blinks and changes expression, nothing bounces'], ['still', 'Still: nothing moves']].map(([v, l]) => `<option value="${v}" ${setting('anim', 'full') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <span class="hint-text">${reduceMotion() ? 'This device asks for reduced motion, so Tenbright stays still whatever is chosen here.' : 'Nothing in Tenbright flashes. Celebrations are short and never block the next step.'}</span></div>
            <div class="sound-check"><h3>Sound check</h3><p class="hint-text">Can’t hear Pip? Press the button. You should hear a short chime, then Pip says: This is Pip. Can you hear me?</p>
              <div class="row"><button class="btn" type="button" data-act="soundCheck">Test the sound</button></div>
              <ul class="sound-report" id="sound-report" aria-live="polite">${soundReportHtml()}</ul></div>
          </fieldset>
          <div class="field"><label for="sess-len">Session length</label><select id="sess-len">${[10, 15, 20].map((m) => `<option value="${m}" ${S.settings.sessionMin === m ? 'selected' : ''}>${m} minutes</option>`).join('')}</select></div>
          <div class="row"><button class="btn" data-act="go" data-to="data">See everything stored</button></div>
          <div class="row"><button class="btn" data-act="skip">Demo: move the clock 7 days ahead</button>${S.timeOffset ? '<button class="btn" data-act="resetClock">Reset demo clock</button>' : ''}</div>
          <p class="hint-text">The demo clock lets you see later rechecks without waiting a week. It exists only in this preview.</p>
          ${confirmDelete === ch.id ? `<div class="confirm"><p><b>Delete ${esc(ch.nickname)} and all their learning data from this device?</b> This cannot be undone.</p><div class="row"><button class="btn danger" data-act="doDelete" data-id="${ch.id}">Delete ${esc(ch.nickname)}</button><button class="btn" data-act="cancelDelete">Keep</button></div></div>` : confirmDelete === 'ALL' ? `<div class="confirm"><p><b>Erase every child, your PIN and all data from this device?</b></p><div class="row"><button class="btn danger" data-act="doDeleteAll">Erase everything</button><button class="btn" data-act="cancelDelete">Keep</button></div></div>` : `<div class="row"><button class="btn danger" data-act="askDelete" data-id="${ch.id}">Delete this child's data</button><button class="btn danger" data-act="askDeleteAll">Erase everything</button></div>`}
        </section>
        <p class="note">Preview: ${E.SKILL_ORDER.length} skills across Grades 1 to 5, including one Mental Math Strategy. Data stays in this browser only.${S.parent && S.parent.consentAt ? ' Consent recorded ' + new Date(S.parent.consentAt).toLocaleDateString() + ' under ' + esc(S.parent.notice || NOTICE_VERSION) + '.' : ''}</p>
        ${footerLinks()}
      </main>`;
    }
  };

  function playFrames() {
    if (!session || !session.frames) return;
    const fr = session.frames[session.frame || 0];
    speak(fr.text + (fr.idea ? ' ' + fr.idea.join(' ') : ''), () => {
      if (!session || !session.autoplay || view.name !== 'learn') return;
      if ((session.frame || 0) >= session.frames.length - 1) { session.autoplay = false; render(); return; }
      setTimeout(whenLive(() => { if (!session || !session.autoplay || view.name !== 'learn') return; session.frame = (session.frame || 0) + 1; render(); playFrames(); }), 900);
    });
  }

