  // ---------- "The Number Hacks Cheat Sheet", Grade 2 Addition Adventure (the owner's own text, Dec 24, 2026: "Please replace
  // the current Tenbright Cheat sheet Grade2 with the following") ----------
  // It stands in for the engine-made sheet of that one subject and grade; its 14 skills are that sheet's 14 skills, in order.
  // The words are the owner's; test/number_hacks_test.py recomputes every number. Pictures are drawn here in code. The answer
  // key is its own last page on paper, and opens with a tap on screen, so a child can try first. Nothing is stored.
  const NH = { region: 'river', grade: 2 };
  const nhIs = (region, grade) => region === NH.region && +grade === NH.grade;
  // two sheets for this subject and grade (owner, Dec 24, 2026: "keep the earlier version as well so the children can select"):
  // his Number Hacks with pictures and lessons, and the earlier one-page list. Each child's choice lasts while the app is open;
  // it is not stored.
  const NH_PICK = {};
  const nhWho = () => (child() || {}).id || '';
  const nhShort = () => NH_PICK[nhWho()] === 'short';
  const nhChoice = () => `<p class="wb-lead">Which cheat sheet do you like best? Pick one. You can change any time.</p><div class="row wb-levels nh-pick" role="group" aria-label="Cheat sheet">${[['full', 'Hacks with pictures'], ['short', 'Short list of hacks']].map(([v, n]) => `<button class="kbtn" data-act="csKind" data-v="${v}" aria-pressed="${(v === 'short') === nhShort()}">${n}</button>`).join('')}</div>`;
  // name, what it does, how, example, picture, steps, answer, remember
  const NH_TOOLS = [
    { s: 'AS02', name: 'Make a Ten', big: 'A ten makes adding easier!', how: ['Move a few ones to make a group of 10. Then add what is left.'], ex: '7 + 5 = ?', pic: () => nhFrames(7, 3, 2), steps: ['Take 3 from 5.', 'Give 3 to 7 to make 10.', 'You now have 10 + 2.'], ans: '12', remember: 'Making 10 is a shortcut to adding!' },
    { s: 'AS04', name: 'Break Numbers Apart', big: 'Big numbers are easier in little pieces!', how: ['Break numbers into tens and ones.'], ex: '34 + 25 = ?', pic: () => nhBlocks([[0, 3, 4], [0, 2, 5]]), steps: ['Tens: 30 + 20 = 50.', 'Ones: 4 + 5 = 9.', 'Put them together: 50 + 9.'], ans: '59' },
    { s: 'AS07', name: 'Break a Ten', big: 'Need more ones? Trade a ten!', how: ['You can trade 1 ten for 10 ones.'], ex: '42 − 18 = ?', pic: () => nhBlocks([[0, 4, 2], [0, 3, 12]], { to: true }), steps: ['Break 1 ten from 42.', 'Now you have 3 tens and 12 ones.', 'Take away 8 ones: 12 − 8 = 4.', 'Take away 1 ten: 30 − 10 = 20.', 'Put them together: 20 + 4.'], ans: '24' },
    { s: 'AS10', name: 'Count Up', big: 'Find the distance between two numbers!', how: ['Start with the smaller number. Hop forward until you reach the bigger number.'], ex: '45 − 28 = ?', pic: () => nhHops([[28, 30], [30, 40], [40, 45]], true), steps: ['28 to 30 = 2.', '30 to 40 = 10.', '40 to 45 = 5.', 'Add the hops: 2 + 10 + 5.'], ans: '17' },
    { s: 'AS09', name: 'Make a Friendly Number', big: 'A number ending in zero is easy to work with!', how: ['Move a little from one number to another to make a round number.'], ex: '39 + 24 = ?', pic: () => nhMove(39, 24), steps: ['Give 1 from 24 to 39.', 'Now you have 40 + 23.', 'Add: 40 + 23.'], ans: '63' }
  ];
  const NH_SKILLS = [
    { s: 'AS01', name: 'Add and Subtract Within 20', hack: 'Start with the bigger number!', say: 'For addition, start with the bigger number and count on.', ex: '8 + 11 = ?', steps: ['Start at 11.', 'Count on 8: 12, 13, 14, 15, 16, 17, 18, 19.'], ans: '19', more: { say: 'For subtraction, count backward.', ex: '15 − 4 = ?', steps: ['15 → 14 → 13 → 12 → 11'], ans: '11' } },
    { s: 'AS02', name: 'Make a Ten', hack: 'Fill the ten-frame first!', ex: '7 + 7 = ?', pic: () => nhFrames(7, 3, 4), steps: ['Take 3 from the second 7.', 'Give it to the first 7.', 'Now you have 10 + 4.'], ans: '14', remember: '10 + 4 is easier than 7 + 7!' },
    { s: 'AS03', name: 'Fact Families', hack: 'Addition and subtraction are partners!', say: "They help check each other's work.", ex: '4 + ? = 11', pic: () => nhBond(11, 4, 7), steps: ['Ask yourself: What number joins 4 to make 11?', '11 − 4 = 7.'], ans: '7', list: ['Fact family:', ['4 + 7 = 11', '7 + 4 = 11', '11 − 4 = 7', '11 − 7 = 4']] },
    { s: 'AS04', name: 'Add Two-Digit Numbers Without Regrouping', hack: 'Ones with ones. Tens with tens!', ex: '32 + 60 = ?', steps: ['Ones: 2 + 0 = 2.', 'Tens: 30 + 60 = 90.', 'Put them together.'], ans: '92' },
    { s: 'AS05', name: 'Add Two-Digit Numbers With Regrouping', hack: 'Ten ones become one ten!', ex: '24 + 46 = ?', pic: () => nhBlocks([[0, 2, 4], [0, 4, 6]], { ring: true }), steps: ['Ones: 4 + 6 = 10.', 'Trade 10 ones for 1 ten.', 'Tens: 20 + 40 + 10 = 70.'], ans: '70', remember: '10 ones = 1 ten.' },
    { s: 'AS06', name: 'Subtract Two-Digit Numbers Without Regrouping', hack: 'Take ones from ones and tens from tens!', ex: '42 − 31 = ?', pic: () => nhBlocks([[0, 4, 2]], { cross: [3, 1] }), steps: ['Ones: 2 − 1 = 1.', 'Tens: 40 − 30 = 10.', 'Put them together.'], ans: '11' },
    { s: 'AS07', name: 'Subtract Two-Digit Numbers With Regrouping', hack: 'Trade one ten for 10 ones!', ex: '61 − 42 = ?', pic: () => nhBlocks([[0, 6, 1], [0, 5, 11]], { to: true }), steps: ['You cannot take 2 ones from 1 one.', 'Trade 1 ten for 10 ones.', 'Now you have 5 tens and 11 ones.', 'Ones: 11 − 2 = 9.', 'Tens: 50 − 40 = 10.'], ans: '19', remember: 'You did not lose anything. You just traded!' },
    { s: 'AS08', name: 'Add Three or Four Two-Digit Numbers', hack: 'Add the ones first!', ex: '31 + 36 + 29 + 12 = ?', steps: ['Ones: 1 + 6 + 9 + 2 = 18.', 'Trade 10 ones for 1 ten.', 'Tens: 30 + 30 + 20 + 10 = 90.', 'Add the extra 10: 90 + 10 + 8.'], ans: '108' },
    { s: 'AS09', name: 'Make a Round Number', hack: 'Make a number end in zero!', ex: '39 + 43 = ?', pic: () => nhMove(39, 43), steps: ['Move 1 from 43 to 39.', 'Now you have 40 + 42.', 'Add them together.'], ans: '82' },
    { s: 'AS10', name: 'Count Up to Find the Difference', hack: 'Hop forward to find how far apart numbers are!', ex: 'How far is it from 27 to 45?', pic: () => nhHops([[27, 30], [30, 40], [40, 45]], true), steps: ['27 to 30 = 3.', '30 to 40 = 10.', '40 to 45 = 5.', 'Add: 3 + 10 + 5.'], ans: '18' },
    { s: 'AS11', name: 'Add Three-Digit Numbers With Regrouping', hack: 'Trade 10 ones for 1 ten. Trade 10 tens for 1 hundred!', ex: '751 + 188 = ?', steps: ['Ones: 1 + 8 = 9.', 'Tens: 50 + 80 = 130.', 'Trade 10 tens for 1 hundred. That leaves 30.', 'Hundreds: 700 + 100 + 100 = 900.', 'Put the pieces together: 900 + 30 + 9.'], ans: '939' },
    { s: 'AS12', name: 'Subtract Three-Digit Numbers With Regrouping', hack: 'Trade from the next place when you need more!', ex: '419 − 128 = ?', pic: () => nhTable([[4, 1, 9], [3, 11, 9]], { to: true }), steps: ['Ones: 9 − 8 = 1.', 'Trade 1 hundred for 10 tens.', 'Now you have 3 hundreds and 11 tens.', 'Tens: 11 − 2 = 9.', 'Hundreds: 3 − 1 = 2.'], ans: '291' },
    { s: 'AS17', name: 'Explain Why Your Hack Works', hack: 'Tell the math story!', say: 'Math is not just about getting an answer. It is about understanding why the answer works.', ex: '38 + 42 = 80.', pic: () => nhTrade(true), steps: ['Why do we trade the 10 ones for 1 ten?', 'Because 10 ones have the same value as 1 ten.'], remember: 'The amount stays the same. Only the way we group it changes!' },
    { s: 'NB02', name: 'Number Bonds', hack: 'Find the missing friend!', say: 'Two or more parts can join to make a whole.', ex: 'The whole is 15. One part is 4. What is the missing part?', pic: () => nhBond(15, 4, 11), steps: ['Start with 4.', 'Count up to 15.', '4 + 11 = 15.'], ans: '11', list: ['Number bonds to 20:', Array.from({ length: 11 }, (_, i) => `${i} + ${20 - i} = 20`)] }
  ];
  const NH_FACTS = [['10 ones', '1 ten'], ['10 tens', '1 hundred'], ['100 ones', '1 hundred'], ['10 + 0', '10'], ['10 + 5', '15'], ['20 + 10', '30'], ['50 + 50', '100'], ['100 + 100', '200']];
  const NH_RULES = [['Addition', 'Putting numbers together finds how many in all.'], ['Subtraction', 'Taking away finds what is left or how far apart numbers are.'], ['Regrouping', 'You can trade equal amounts without changing the total value.']];
  const NH_CHECK = ['Did I line up my ones, tens, and hundreds?', 'Did I regroup when I needed to?', 'Does my answer make sense?', 'Can I check my answer using another math trick?'];
  const NH_QUIZ = [['9 + 8 = ?', '17'], ['16 − 7 = ?', '9'], ['28 + 35 = ?', '63'], ['72 − 46 = ?', '26'], ['39 + 26 = ?', '65'], ['45 − 27 = ?', '18'], ['125 + 175 = ?', '300'], ['304 − 128 = ?', '176'], ['What number joins 8 to make 20?', '12'], ['Explain why 10 ones are equal to 1 ten.', 'Because 10 ones have the same value as 1 ten.']];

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
  const nhExample = (x) => `<div class="cs-ex"><p><b class="cs-tag">Example:</b> <span>${nhMath(x.ex)}</span></p>${x.pic ? x.pic() : ''}${x.steps.map((s) => `<p class="nh-step">${nhMath(s)}</p>`).join('')}${x.ans ? `<p class="nh-ans"><b>Answer:</b> <span class="num">${x.ans}</span></p>` : ''}</div>`;
  const nhRemember = (x) => (x.remember ? `<p class="nh-rem"><b>Remember:</b> <span>${escM(x.remember)}</span></p>` : '');
  const nhFoot = '<footer class="ws-foot"><span>Tenbright · Cheat sheet · Grade 2</span></footer>';
  function numberHacksHtml() {
    const open = view.cs.key;
    return `<article class="ws-page cs-page nh" aria-label="Cheat sheet">
      <header class="ws-head"><div class="ws-brand"><b data-notr>Tenbright</b> <span>Cheat sheet</span></div><div class="ws-meta"><span>Grade 2</span></div></header>
      <h2 class="ws-title">The Number Hacks Cheat Sheet</h2><p class="nh-sub"><span>Addition Adventure</span></p>
      <p><b>Think smart. Spot patterns. Make numbers your friends!</b></p>
      ${hkToolsHtml()}
      <section class="ws-sec cs-ways"><h3>1. <span>Your Number Hack Toolbox</span></h3><p>Every number has a friend. Every math problem has a smart way to solve it!</p><p>Here are five powerful tricks to help you become a number expert.</p>
        <div class="nh-flow">${NH_TOOLS.map((x, i) => `<div class="nh-card"><h4><span>Hack ${i + 1}</span>: <span>${x.name}</span></h4><p class="nh-big">${x.big}</p>${x.how.map((h) => `<p>${escM(h)}</p>`).join('')}${nhExample(x)}${nhRemember(x)}${hkBtn(x.s, x.name)}</div>`).join('')}</div></section>
      <section class="ws-sec"><h3>2. <span>A Hack for Every Skill</span></h3><ol class="cs-list nh-flow">
        ${NH_SKILLS.map((x) => `<li class="cs-row nh-card" data-skill="${x.s}"><h4>${x.name}</h4><p class="cs-hack"><b>The Hack:</b> <span>${escM(x.hack)}</span></p>${x.say ? `<p>${escM(x.say)}</p>` : ''}${nhExample(x)}${x.more ? `<p>${x.more.say}</p>${nhExample(x.more)}` : ''}${nhRemember(x)}${x.list ? `<p><b>${escM(x.list[0])}</b></p><ul class="nh-eqs">${x.list[1].map((e) => `<li class="num">${e}</li>`).join('')}</ul>` : ''}${hkBtn(x.s, x.name)}</li>`).join('')}</ol></section>
      <section class="ws-sec nh-keep"><h3>3. <span>Your Math Superpowers</span></h3><p>Learn these number facts. They will make harder problems easier!</p>
        <div class="nh-side"><table class="nh-table"><tr><th>Number Fact</th><th>Remember</th></tr>${NH_FACTS.map((r) => `<tr>${r.map((c) => `<td>${nhMath(c)}</td>`).join('')}</tr>`).join('')}</table>
        <div><h4>Three Golden Rules</h4>${NH_RULES.map(([n, t]) => `<p><b>${n}</b>: <span>${t}</span></p>`).join('')}</div></div></section>
      <section class="ws-sec nh-keep"><h3>4. <span>Become Your Own Math Detective</span></h3><p>Before you finish a problem, ask yourself:</p><ul class="nh-check">${NH_CHECK.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h4>The Secret Checking Trick</h4><p>Addition and subtraction can check each other!</p><p><b>Example:</b> <span>If 24 + 18 = 42, then 42 − 18 = 24.</span> <span>The answer checks out!</span></p></section>
      <section class="ws-sec nh-keep"><h3>5. <span>Tenbright Challenge</span></h3><p>Ready to test your number superpowers?</p><p>Try these without looking at the answers!</p>
        <ol class="nh-quiz">${NH_QUIZ.map(([q]) => `<li><span>${nhMath(q)}</span> <span class="nh-blank" aria-hidden="true"></span></li>`).join('')}</ol>
        <p class="wb-controls"><button class="kbtn" data-act="csKey" aria-expanded="${!!open}">${open ? 'Hide the answers' : 'Show the answers'}</button></p></section>
      <p class="nh-end"><b data-notr>Tenbright</b><br><span>Every number has a friend. Every problem has a way.</span> <span>Keep thinking, keep exploring, and let your number superpowers grow!</span></p>
      ${nhFoot}
    </article>
    <article class="ws-page cs-key${open ? '' : ' nh-shut'}" aria-label="Answer Key"><h2 class="ws-title">Answer Key</h2><ol class="nh-quiz">${NH_QUIZ.map(([, a]) => `<li>${nhMath(a)}</li>`).join('')}</ol>${nhFoot}</article>`;
  }
