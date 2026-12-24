  // ---------- "The Amazing Number Hacks!", Grade 2 (the owner's own text, Dec 24, 2026: "replace the current cheat sheet with
  // this one") ----------
  // Takes the place of the Grade 2 Addition Adventure cheat sheet; its 14 adventures are that sheet's 14 skills, in the same
  // order. The words are the owner's. Every number in it is checked by test/number_hacks_test.py. The pictures are drawn here
  // in code. On screen the child taps answers and gets a clue, never a score or a red X; on paper the same choices print as
  // bubbles to circle, and from the grown-ups page a separate last page holds the answers. Nothing is stored.
  const NH = { region: 'river', grade: 2 };
  const nhIs = (region, grade) => region === NH.region && +grade === NH.grade;
  const NH_POWERS = [
    ['The Make-a-Ten Superpower', 'Find a way to make 10 first. Then add what is left.', 'Ten is your friend!', () => nhFrames(8, 2, 3)],
    ['The Break-It-Apart Superpower', 'Break big numbers into tens and ones. Solve the easy parts!', 'Big numbers have little parts!', () => nhBlocks([[0, 3, 4]])],
    ['The Number Trade Superpower', 'Trade 1 ten for 10 ones when you need more ones.', 'The value stays the same!', () => nhTrade()],
    ['The Number Hopper Superpower', 'Hop forward to add or find the distance between numbers.', 'Every hop counts!', () => nhHops([[6, 10], [10, 13]], true)],
    ['The Friendly Number Superpower', 'Change numbers into easier numbers without changing the total.', 'Make math friendly!', () => nhMove(19, 6)]
  ];
  // skill, name, mission, hack, example, picture, steps, answer, remember, your turn [question, choices or null, answer, clue]
  const NH_ADV = [
    { s: 'AS01', name: 'Become a Counting Champion!', mission: 'Add and subtract numbers up to 20.', hack: 'Start with the bigger number!', why: 'When you add, start with the bigger number and count forward.', ex: '8 + 11 = ?', pic: () => nhHops(Array.from({ length: 8 }, (_, i) => [11 + i, 12 + i])), steps: ['Start at 11.', 'Hop forward 8 times.', 'You land on 19!'], ans: '19',
      more: { say: 'Now try subtraction!', ex: '15 − 4 = ?', pic: () => nhHops([[15, 14], [14, 13], [13, 12], [12, 11]]), steps: ['Start at 15.', 'Hop backward 4 times.', 'You land on 11!'], ans: '11' },
      turn: [['9 + 6 = ?', ['14', '15', '16'], '15', 'Start at 9. Hop forward 6 times.'], ['17 − 5 = ?', ['11', '12', '13'], '12', 'Start at 17. Hop backward 5 times.']] },
    { s: 'AS02', name: 'Fill the Ten-Frame!', mission: 'Learn how to make 10.', hack: 'Fill the empty spaces!', why: 'A ten-frame is a special box with 10 spaces.', ex: '7 + 5 = ?', pic: () => nhFrames(7, 3, 2), steps: ['You have 7.', 'You need 3 more to make 10.', 'Take 3 from the 5.', 'You now have 10 and 2 left.', '10 + 2 = 12.'], ans: '12', secret: '7 + 5 is the same as 10 + 2!',
      turn: [['8 + 5 = ?', null, '8 needs 2 more to make 10. 3 are left. 10 + 3 = 13.', '', ['How many more does 8 need to make 10?', 'How many are left?', 'What is your answer?']]] },
    { s: 'AS03', name: 'Discover Number Families!', mission: 'Learn how adding and taking away work together.', hack: 'Addition and subtraction are partners!', ex: '4 + ? = 11', pic: () => nhBond(11, 4, 7), steps: ['What number joins 4 to make 11?', '4 + 7 = 11.', 'That means 7 + 4 = 11, 11 − 4 = 7 and 11 − 7 = 4.', 'These four problems belong to one number family!'], ans: '7',
      turn: [['If 6 + 8 = 14, what is 14 − 6?', null, '14 − 6 = 8.']] },
    { s: 'AS04', name: 'Become a Tens-and-Ones Detective!', mission: 'Add two-digit numbers without regrouping.', hack: 'Keep tens with tens and ones with ones!', ex: '32 + 45 = ?', pic: () => nhBlocks([[0, 3, 2], [0, 4, 5]]), why2: 'Break the numbers apart:', steps: ['32 = 30 + 2.', '45 = 40 + 5.', 'Tens: 30 + 40 = 70.', 'Ones: 2 + 5 = 7.', 'Put them together: 70 + 7.'], ans: '77' },
    { s: 'AS05', name: 'Make a New Ten!', mission: 'Add two-digit numbers when the ones make 10 or more.', hack: 'Ten ones become one ten!', ex: '24 + 46 = ?', pic: () => nhBlocks([[0, 2, 4], [0, 4, 6]], { ring: true }), steps: ['Ones: 4 + 6 = 10.', 'Trade 10 ones for 1 ten.', 'Tens: 2 + 4 + 1 = 7 tens.', '7 tens = 70.'], ans: '70', remember: 'You did not make anything disappear. You just traded!' },
    { s: 'AS06', name: 'Take Away Like a Pro!', mission: 'Subtract two-digit numbers without regrouping.', hack: 'Take ones from ones and tens from tens!', ex: '65 − 23 = ?', pic: () => nhBlocks([[0, 6, 5]], { cross: [2, 3] }), steps: ['Ones: 5 − 3 = 2.', 'Tens: 60 − 20 = 40.', 'Put them together: 40 + 2.'], ans: '42' },
    { s: 'AS07', name: 'The Great Ten Trade!', mission: 'Subtract when you need more ones.', hack: 'Trade one ten for 10 ones!', ex: '61 − 42 = ?', pic: () => nhBlocks([[0, 6, 1], [0, 5, 11]], { to: true }), steps: ['You have 1 one, but need to take away 2.', 'Trade 1 ten for 10 ones.', 'Now you have 5 tens and 11 ones.', '11 − 2 = 9.', '50 − 40 = 10.', '10 + 9 = 19.'], ans: '19' },
    { s: 'AS08', hard: true, name: 'The Big Number Team!', mission: 'Add three or four two-digit numbers.', hack: 'Put all the ones together first!', ex: '31 + 36 + 29 + 12 = ?', pic: () => nhTable([[3, 1], [3, 6], [2, 9], [1, 2]], { hl: 1 }), steps: ['Ones: 1 + 6 + 9 + 2 = 18.', '18 ones = 1 ten and 8 ones.', 'Tens: 30 + 30 + 20 + 10 = 90.', 'Add the extra ten: 90 + 10 + 8.'], ans: '108' },
    { s: 'AS09', name: 'Find a Friendly Number!', mission: 'Make addition easier by changing how numbers are grouped.', hack: 'Make a number end in zero!', ex: '39 + 43 = ?', pic: () => nhMove(39, 43), steps: ['Move 1 from 43 to 39.', 'Now you have 40 + 42.', 'Add them together.'], ans: '82', remember: 'If one number gets 1 more, the other must get 1 less. The total stays the same!' },
    { s: 'AS10', name: 'How Far Apart?', mission: 'Find the difference by counting up.', hack: 'Hop to friendly numbers!', ex: 'How far is it from 27 to 45?', pic: () => nhHops([[27, 30], [30, 40], [40, 45]], true), steps: ['27 to 30 = 3.', '30 to 40 = 10.', '40 to 45 = 5.', '3 + 10 + 5 = 18.'], ans: '18' },
    { s: 'AS11', hard: true, name: 'Visit the Hundreds Club!', mission: 'Add three-digit numbers with regrouping.', hack: 'Ten tens make 100!', ex: '751 + 188 = ?', pic: () => nhTable([[7, 5, 1], [1, 8, 8]], { trade: ['1', '', ''] }), steps: ['Ones: 1 + 8 = 9.', 'Tens: 5 + 8 = 13 tens.', '13 tens = 1 hundred and 3 tens.', 'Hundreds: 7 + 1 + 1 = 9 hundreds.', 'Put them together: 900 + 30 + 9 = 939.'], ans: '939' },
    { s: 'AS12', hard: true, name: 'The Hundred Trade!', mission: 'Subtract three-digit numbers with regrouping.', hack: 'Trade from the next place to the left!', ex: '419 − 128 = ?', pic: () => nhTable([[4, 1, 9], [3, 11, 9]], { to: true }), steps: ['Ones: 9 − 8 = 1.', 'Trade 1 hundred for 10 tens.', 'Now you have 3 hundreds and 11 tens.', 'Tens: 11 − 2 = 9.', 'Hundreds: 3 − 1 = 2.'], ans: '291' },
    { s: 'AS17', name: 'Become a Math Explainer!', mission: 'Explain why your math trick works.', ex: '38 + 42 = 80.', ask: true, hack: 'Why do we trade 10 ones for 1 ten?', pic: () => nhTrade(true), steps: ['Because 10 ones have exactly the same value as 1 ten!'], remember: 'The number stays the same. Only the way we group it changes!', end: 'Try explaining this to a friend, parent, or teacher.' },
    { s: 'NB02', name: 'Find the Missing Friend!', mission: 'Find the missing number in a number bond.', hack: 'Count up from the part you know!', ex: 'The whole is 15. One part is 4. What is missing?', pic: () => nhBond(15, 4, 11), steps: ['Start at 4.', 'Count up to 15.', 'You need 11 more!', '4 + 11 = 15.'], ans: '11' }
  ];
  const NH_CHECK = ['Did I read the problem carefully?', 'Did I choose a helpful Number Hack?', 'Did I put the numbers in the right places?', 'Did I remember to trade when needed?', 'Does my answer make sense?', 'Can I check my answer another way?'];
  const NH_MISSIONS = [
    ['9 + 8 = ?', ['16', '17', '18'], '17', 'Take 1 from the 8 to make 10.'],
    ['16 − 7 = ?', ['8', '9', '10'], '9', 'Think adding: 7 and what make 16?'],
    ['28 + 35 = ?', ['53', '63', '73'], '63', 'Ones: 8 + 5 = 13. That makes a new ten.'],
    ['72 − 46 = ?', ['26', '36', '24'], '26', 'You need more ones. Trade 1 ten for 10 ones.'],
    ['39 + 26 = ?', ['55', '65', '66'], '65', 'Move 1 from 26 to 39.'],
    ['45 − 27 = ?', ['17', '18', '19'], '18', 'Hop up from 27 to 30. Then hop to 45.'],
    ['125 + 175 = ?', ['200', '300', '310'], '300', 'Ones: 5 + 5 = 10. Then add the tens.'],
    ['304 − 128 = ?', ['176', '186', '196'], '176', 'There are no tens to trade. Trade 1 hundred for 10 tens first.', () => nhTable([[3, 0, 4], [2, 10, 4], [2, 9, 14]], { to: true })],
    ['What joins 8 to make 20?', ['10', '11', '12'], '12', 'Hop from 8 to 10. Then hop to 20.'],
    ['What is equal to 1 ten?', ['5 ones', '10 ones', '100 ones'], '10 ones', 'Fill a ten-frame. Count the spaces.']
  ];

  // ----- pictures: black outlines and light fills, so they read on a black-and-white printer too; decorative -----
  const nhSvg = (w, h, g, cls) => `<div class="ws-pic nh-pic ${cls || ''}" aria-hidden="true" data-notr><svg class="mpic" viewBox="0 0 ${w} ${h}" style="max-width:${w}px">${g}</svg></div>`;
  const nhArrow = (x, y, dn) => (dn ? `<path d="M${x} ${y} v14 m-7 -7 l7 8 l7 -8" fill="none" stroke="${INK}" stroke-width="3"></path>` : `<path d="M${x} ${y} h22 m-8 -7 l9 7 l-9 7" fill="none" stroke="${INK}" stroke-width="3"></path>`);
  const nhFrames = (a, moved, left) => nhSvg(400, 96, nfFrame(4, 10, a + moved, [NF_GOLD, NF_TEAL], a, '', 0) + nfText(200, 54, '+', 26) + nfFrame(216, 10, left, [NF_TEAL, NF_TEAL], left, '', 0));
  function nhHops(hops, sized) {
    const all = [...new Set([].concat(...hops))].sort((x, y) => x - y), lo = all[0], hi = all[all.length - 1], W = 340, X = (v) => 24 + (v - lo) / (hi - lo) * (W - 48), y = 58, back = hops[0][1] < hops[0][0];
    let g = `<line x1="10" y1="${y}" x2="${W - 10}" y2="${y}" stroke="${INK}" stroke-width="3"></line>`;
    all.forEach((v) => { g += `<line x1="${X(v)}" y1="${y - 7}" x2="${X(v)}" y2="${y + 7}" stroke="${INK}" stroke-width="3"></line>` + nfText(X(v), y + 28, v, 18); });
    hops.forEach(([p, q]) => { const x1 = X(p), x2 = X(q), m = (x1 + x2) / 2, d = back ? 1 : -1, top = sized ? 26 : 36; g += `<path d="M${x1} ${y - 9} Q${m} ${top - 14} ${x2} ${y - 9}" fill="none" stroke="${NF_TEAL}" stroke-width="3"></path><path d="M${x2 + d * 9} ${y - 17} L${x2} ${y - 9} l${d * 1} -12" fill="none" stroke="${NF_TEAL}" stroke-width="3"></path>` + (sized ? nfText(m, top - 6, '+' + (q - p), 18) : ''); });
    return nhSvg(W, 94, g);
  }
  function nhBlocks(rows, o) {
    // each row: [hundreds, tens, ones]; ring: the ones of both rows make a new ten; cross: [tens, ones] taken away; to: row 1 becomes row 2
    const opt = o || {}, H = 62; let g = '', y = 6;
    rows.forEach(([, t, n], r) => {
      if (r && opt.to) { g += nhArrow(110, y - 2, true); y += 22; }
      for (let i = 0; i < t; i++) { const x = 58 + i * 17, gone = opt.cross && i >= t - opt.cross[0]; g += `<rect x="${x}" y="${y}" width="12" height="60" fill="${gone ? '#fff' : NF_GOLD}" stroke="${INK}" stroke-width="2"></rect>`; for (let k = 1; k < 10; k++) g += `<line x1="${x}" y1="${y + k * 6}" x2="${x + 12}" y2="${y + k * 6}" stroke="${INK}" stroke-width="1"></line>`; if (gone) g += `<line x1="${x - 3}" y1="${y + 58}" x2="${x + 15}" y2="${y + 2}" stroke="${INK}" stroke-width="3"></line>`; }
      for (let i = 0; i < n; i++) { const x = 200 + (i % 5) * 19, yy = y + 4 + Math.floor(i / 5) * 19, gone = opt.cross && i >= n - opt.cross[1]; g += `<rect x="${x}" y="${yy}" width="13" height="13" fill="${gone ? '#fff' : NF_TEAL}" stroke="${INK}" stroke-width="2"></rect>`; if (gone) g += `<line x1="${x - 3}" y1="${yy + 16}" x2="${x + 16}" y2="${yy - 3}" stroke="${INK}" stroke-width="3"></line>`; }
      g += nfText(26, y + 38, t * 10 + n, 24); y += H + 8;
    });
    if (opt.ring) { g += `<rect x="193" y="3" width="104" height="${y - 14}" rx="12" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="7 5"></rect>`; }
    return nhSvg(304, y, g);
  }
  function nhTrade(eq) {
    let g = `<rect x="40" y="8" width="16" height="80" fill="${NF_GOLD}" stroke="${INK}" stroke-width="2"></rect>`;
    for (let k = 1; k < 10; k++) g += `<line x1="40" y1="${8 + k * 8}" x2="56" y2="${8 + k * 8}" stroke="${INK}" stroke-width="1"></line>`;
    for (let i = 0; i < 10; i++) g += `<rect x="${140 + (i % 5) * 26}" y="${22 + Math.floor(i / 5) * 28}" width="17" height="17" fill="${NF_TEAL}" stroke="${INK}" stroke-width="2"></rect>`;
    return nhSvg(280, 96, g + (eq ? nfText(98, 58, '=', 30) : nhArrow(84, 48)));
  }
  function nhMove(a, b) {
    const box = (x, y, v, f) => `<rect x="${x}" y="${y}" width="62" height="38" rx="8" fill="${f}" stroke="${INK}" stroke-width="3"></rect>` + nfText(x + 31, y + 27, v, 22);
    return nhSvg(364, 84, box(6, 38, a, '#fff') + nfText(83, 65, '+', 24) + box(98, 38, b, '#fff') + `<path d="M124 34 Q84 2 44 31 m2 -13 l-3 14 l14 -1" fill="none" stroke="${NF_TEAL}" stroke-width="3"></path>` + nfText(84, 15, '1', 18) + nhArrow(170, 57) + box(202, 38, a + 1, NF_LIGHT) + nfText(280, 65, '+', 24) + box(295, 38, b - 1, '#fff'));
  }
  const nhBond = (w, p, o) => nhSvg(360, 196, nfBond(w, p, o).replace(/ class="nf-[a-z]+"/g, '').replace(/ style="animation-delay:[^"]*"/g, ''), 'nh-bond');
  function nhTable(rows, o) {
    // a place-value table; to: each row becomes the next one by a trade; hl: the column to add first; trade: the row of traded ones
    const n = rows[0].length, heads = ['Hundreds', 'Tens', 'Ones'].slice(3 - n), cell = (v, c) => `<td class="num${o.hl === c ? ' nh-hl' : ''}">${v}</td>`;
    const body = rows.map((r, i) => (o.to && i ? `<tr class="nh-to"><td colspan="${n}">↓</td></tr>` : '') + `<tr>${r.map(cell).join('')}</tr>`).join('');
    return `<div class="ws-pic nh-pic" aria-hidden="true"><table class="nh-table"><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${o.trade ? `<tr class="nh-tr">${o.trade.map((v) => `<td class="num">${v ? '+' + v : ''}</td>`).join('')}</tr>` : ''}${body}</table></div>`;
  }

  // ----- the page -----
  const nhMath = (s) => (/[A-Za-z]/.test(s) ? escM(s) : `<span class="num">${escM(s)}</span>`);
  const nhTag = (label, text, cls) => `<p class="${cls || 'nh-line'}"><b>${label}:</b> <span>${nhMath(text)}</span></p>`;
  function nhQuestion(key, [q, choices, ans, clue], note) {
    const st = view.cs.pick || {}, got = st[key], said = note && got ? (got === ans ? `<p class="nh-say nh-yes" role="status"><b>Yes!</b> <span>That is right.</span></p>` : `<p class="nh-say" role="status"><b>Look again.</b> <span>${nhMath(clue)}</span></p>`) : note === 'all' && !got ? '<p class="nh-say" role="status">Pick an answer.</p>' : '';
    return `<p class="ws-prompt">${nhMath(q)}</p><div class="nh-choices" role="group" aria-label="${esc(q)}">${choices.map((c) => `<button class="nh-pick" data-act="csPick" data-q="${key}" data-v="${esc(c)}" aria-pressed="${got === c}">${esc(c)}</button>`).join('')}</div>${said}`;
  }
  function nhTurn(a, i) {
    if (!a.turn) return '';
    const open = view.cs.open || {};
    return `<div class="nh-turn"><h5>Your turn!</h5>${a.turn.map((t, j) => {
      const key = i + '-' + j; if (t[1]) return nhQuestion(key, t, 'one');
      return `<p class="ws-prompt">${nhMath(t[0])}</p>${(t[4] || []).map((x) => `<p class="nh-ask"><span>${escM(x)}</span> <span class="nh-blank"></span></p>`).join('')}${t[4] ? '' : '<p class="nh-ask"><span class="nh-blank"></span></p>'}${open[key] ? `<p class="nh-say nh-yes" role="status">${escM(t[2])}</p>` : `<button class="kbtn wb-controls" data-act="csShow" data-q="${key}">See the answer</button>`}`;
    }).join('')}</div>`;
  }
  function nhExample(x) { return `<div class="cs-ex"><p><b class="cs-tag">Example:</b> <span>${nhMath(x.ex)}</span></p>${x.pic()}${x.why2 ? `<p>${x.why2}</p>` : ''}<ul class="nh-steps">${x.steps.map((s) => `<li>${nhMath(s)}</li>`).join('')}</ul>${x.ans ? `<p class="nh-ans"><b>Answer:</b> <span class="num">${x.ans}</span></p>` : ''}</div>`; }
  const nhFoot = '<footer class="ws-foot"><span>Tenbright · Cheat sheet · Grade 2</span></footer>';
  function numberHacksHtml() {
    const done = NH_MISSIONS.filter((m, i) => (view.cs.pick || {})['m' + i]).length, chk = view.cs.checked, right = NH_MISSIONS.every((m, i) => (view.cs.pick || {})['m' + i] === m[2]);
    const pairs = (n, top) => `<table class="nh-table nh-friends"><tr><th>Number</th><th>Friend</th></tr>${Array.from({ length: top + 1 }, (_, i) => `<tr><td class="num">${i}</td><td class="num">${n - i}</td></tr>`).join('')}</table>`;
    return `<article class="ws-page cs-page nh" aria-label="Cheat sheet">
      <header class="ws-head"><div class="ws-brand"><b data-notr>Tenbright</b> <span>Cheat sheet</span></div><div class="ws-meta"><span>Grade 2 Edition</span></div></header>
      <div class="nh-cover"><img src="art/pip-face.webp" alt="" width="84" height="84"><div><h2 class="ws-title">The Amazing Number Hacks!</h2><p class="nh-sub">Your number adventure starts here!</p></div><img src="art/zuri-face.webp" alt="" width="84" height="84"></div>
      <section class="ws-sec"><h3>Welcome, Number Explorer!</h3><p>Numbers are everywhere! They help us count toys, share snacks, build things, and solve puzzles.</p><p>Sometimes a math problem looks big. But here's a secret: you can break it into smaller, easier pieces!</p><p>These special tricks are called Number Hacks. Let's discover them together!</p></section>
      <section class="ws-sec cs-ways"><h3><span>Part 1</span>: <span>Meet Your Number Superpowers</span></h3><p>Five tricks that make math easier.</p>
        <div class="nh-powers">${NH_POWERS.map(([n, t, r, pic], i) => `<div class="nh-power"><h4><span class="num">${i + 1}.</span> <span>${n}</span></h4>${pic()}<p>${esc(t)}</p><p><b>Remember:</b> <span>${r}</span></p></div>`).join('')}</div></section>
      <section class="ws-sec"><h3><span>Part 2</span>: <span>Your 14 Number Adventures</span></h3><div class="cs-list nh-advs">
        ${NH_ADV.map((a, i) => `<div class="cs-row nh-adv" data-skill="${a.s}"><h4><span>Adventure ${i + 1}</span>: <span>${a.name}</span></h4><p class="nh-kind">${a.hard ? 'Challenge Skill' : 'Core Skill'}</p>
          ${nhTag('Your mission', a.mission)}<p class="cs-hack">${a.ask ? '' : '<b>The secret hack:</b> '}<span>${escM(a.hack)}</span></p>${a.why ? `<p>${escM(a.why)}</p>` : ''}
          ${nhExample(a)}${a.secret ? nhTag('Number secret', a.secret) : ''}${a.more ? `<p><b>${a.more.say}</b></p>${nhExample(a.more)}` : ''}${a.remember ? nhTag('Remember', a.remember) : ''}${a.end ? `<p>${a.end}</p>` : ''}${nhTurn(a, i)}</div>`).join('')}</div></section>
      <section class="ws-sec"><h3><span>Part 3</span>: <span>The Number Friendship Chart</span></h3><p>These are special number pairs worth remembering!</p>
        <div class="nh-charts"><div><h4>Friends That Make 10</h4>${pairs(10, 5)}<p>The other pairs work in reverse!</p></div><div><h4>Friends That Make 20</h4>${pairs(20, 10)}</div>
        <div><h4>The Place-Value Family</h4><table class="nh-table"><tr><th>What We Have</th><th>What It Means</th></tr><tr><td>10 ones</td><td>1 ten</td></tr><tr><td>10 tens</td><td>1 hundred</td></tr><tr><td>100 ones</td><td>1 hundred</td></tr></table></div></div></section>
      <section class="ws-sec nh-keep"><h3><span>Part 4</span>: <span>Your Math Detective Checklist</span></h3><p>Before you finish a problem, ask:</p><ul class="nh-check">${NH_CHECK.map((x) => `<li>${x}</li>`).join('')}</ul>
        <p><b>One final secret:</b> <span>You don't always have to solve a problem the same way. Good mathematicians look for the strategy that makes the most sense!</span></p></section>
      <section class="ws-sec nh-new"><h3><span>Part 5</span>: <span>The Tenbright Super Challenge!</span></h3><p>You've learned your Number Hacks. Now it's time to put them to work!</p><p>Try these ten missions.</p>
        <p class="nh-card wb-controls" role="status"><b>Your Tenbright Scorecard</b> <span>${done} / 10 answered</span></p>
        <div class="nh-missions">${NH_MISSIONS.map((m, i) => `<div class="nh-mission"><h4>Mission ${i + 1}</h4>${nhQuestion('m' + i, m, chk ? 'all' : '')}${chk && m[4] && (view.cs.pick || {})['m' + i] !== m[2] ? `<div class="nh-clue">${m[4]()}</div>` : ''}</div>`).join('')}</div>
        <p class="wb-controls"><button class="kbtn big" data-act="csCheck">Check My Answers</button></p>${chk ? `<p class="nh-say wb-controls${right ? ' nh-yes' : ''}" role="status">${right ? 'All ten missions are done!' : 'Look at each clue. Then try again.'}</p>` : ''}</section>
      <section class="ws-sec nh-keep nh-end"><h3>YOU DID IT!</h3><p><b>You are a Number Explorer!</b></p><p>You don't have to know every answer right away. Keep asking questions, trying new tricks, and discovering how numbers work.</p><p><b>Think it. Try it. Understand it!</b></p></section>
      ${nhFoot}
    </article>${view.cs.adult ? numberHacksKeyHtml() : ''}`;
  }
  // the answers print only from the grown-ups page, like a worksheet's answer key
  function numberHacksKeyHtml() {
    return `<article class="ws-page cs-key" aria-label="Answers for the grown-up"><h2 class="ws-title">Answers for the grown-up</h2>
      <ul class="nh-steps">${NH_ADV.map((a, i) => (a.turn || []).map((t) => `<li><b>Adventure ${i + 1}</b>: <span>${nhMath(t[1] ? t[0].replace('?', t[2]) + '.' : t[2])}</span></li>`).join('')).join('')}
      ${NH_MISSIONS.map((m, i) => `<li><b>Mission ${i + 1}</b>: <span>${/= \?$/.test(m[0]) ? nhMath(m[0].replace('?', m[2]) + '.') : esc(m[2])}</span></li>`).join('')}</ul>
      <p><b>Mission 8</b>: <span>There are no tens to trade. Trade 1 hundred for 10 tens first.</span> <span>Then trade 1 ten for 10 ones.</span></p>${NH_MISSIONS[7][4]()}${nhFoot}</article>`;
  }
  // a tap redraws the sheet; the button that was tapped keeps the focus
  function nhAct(act, q, v) {
    const c = view.cs;
    if (act === 'csPick') { c.pick = Object.assign({}, c.pick, { [q]: v }); }
    if (act === 'csShow') c.open = Object.assign({}, c.open, { [q]: true });
    if (act === 'csCheck') c.checked = true;
    render();
    const el = [...app.querySelectorAll(act === 'csPick' ? '[data-act=csPick]' : '[data-act=csCheck]')].find((x) => act === 'csCheck' || (x.dataset.q === q && x.dataset.v === v));
    if (el && act !== 'csShow') el.focus({ preventScroll: true });
  }
