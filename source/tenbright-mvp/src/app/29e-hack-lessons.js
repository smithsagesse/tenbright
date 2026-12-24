  // ---------- Hack lessons (owner, Dec 24, 2026: "Make it a living Number Hacks reference inside Tenbright, where every hack
  // opens a short animated explanation, an interactive example, and a practice challenge") ----------
  // Every hack of the Grade 2 sheet opens the same seven steps: meet the problem, discover the hack, watch it happen, try it
  // together, your turn, explain it, real-world mission. hkScript(skill, numbers) makes the words, the answer and a picture for
  // every line, so the three always agree. Pictures are made of pieces that keep their name from line to line, and a piece
  // moves from where it was: ten ones really stack into a rod, a hundred really opens into ten rods. The child sets the pace:
  // no clock, no score. Nothing is stored and mastery does not change.
  const HK_STEPS = ['Meet the Problem', 'Discover the Hack', 'Watch It Happen', 'Try It Together', 'Your Turn', 'Explain It', 'Real-World Mission'];
  const HK_TOGETHER = 'We do this one together. What number goes in the box?';
  const HK_WHY = 'Why does this hack work?';
  const HK_DONE = 'You worked through every step. You can use this hack any time!';
  const HK_NO = ['The answer is always an even number.', 'The bigger number always goes last.', 'It makes the total bigger.'];
  const HK_REASON = {
    AS01: 'Starting at the bigger number means fewer steps.', AS02: 'Adding to 10 is easy, and the total stays the same.', AS03: 'Adding and taking away undo each other.',
    AS04: 'Tens go with tens, and ones go with ones.', AS05: '10 ones have the same value as 1 ten.', AS06: 'Ones come from ones, and tens come from tens.',
    AS07: '1 ten has the same value as 10 ones.', AS08: 'You can add numbers in any order.', AS09: 'What one number gives, the other number gets.',
    AS10: 'The hops together cover the whole way.', AS11: '10 tens have the same value as 1 hundred.', AS12: '1 hundred has the same value as 10 tens.',
    AS17: 'Trading changes the groups, not the total.', NB02: 'The two parts together make the whole.' };
  const hkRange = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);

  // ----- pieces: where every block, counter or dot is after each line -----
  // rows of place-value blocks. A row is { h: [hundreds], t: [tens], o: [ones] }: a ten is 10 cubes (small numbers) or one bar
  // (three-digit numbers), a hundred is 10 bars side by side. gone: names of pieces taken away (crossed out, they stay).
  function hkBlocks(rows, gone, big) {
    const u = big ? 4 : rows.length > 2 ? 6 : 8, rod = big ? 40 : u * 10, p = [], lab = []; let y = 6;
    const bar = (id, x, y0) => p.push({ id, x, y: y0, w: u, h: rod, c: 't', off: gone.has(id) });
    rows.forEach((r) => {
      let hh = rod; const X0 = 40;
      (r.h || []).forEach((H, i) => { const x = X0 + (i % 4) * 47, y0 = y + Math.floor(i / 4) * (rod + 7); hh = Math.max(hh, y0 + rod - y); H.forEach((id, k) => bar(id, x + k * u, y0)); });
      const TX = big ? 234 : X0;
      r.t.forEach((T, i) => { if (big) { const y0 = y + Math.floor(i / 7) * (rod + 7); hh = Math.max(hh, y0 + rod - y); bar(T, TX + (i % 7) * 8, y0); } else T.forEach((id, k) => p.push({ id, x: TX + i * (u + 5), y: y + k * u, w: u, h: u, c: 't', off: gone.has(id) })); });
      const s = big ? 8 : u + 2, OX = big ? 300 : rows.length > 2 ? 230 : 228;
      r.o.forEach((id, i) => p.push({ id, x: OX + (i % 5) * (s + 3), y: y + Math.floor(i / 5) * (s + 4), w: big ? 8 : u, h: big ? 8 : u, c: 'o', off: gone.has(id) }));
      if (r.n !== undefined) lab.push([17, y + rod / 2 + 6, r.n]);
      y += hh + (rows.length > 2 ? 8 : 16);
    });
    return { w: big ? 360 : 320, h: y, p, lab, g: '' };
  }
  const hkNum = (tag, n, big) => { const d = String(n).padStart(3, '0').split('').map(Number), ten = (id) => (big ? id : hkRange(0, 10).map((k) => id + 'c' + k)); return { h: hkRange(0, d[0]).map((i) => hkRange(0, 10).map((k) => tag + 'h' + i + 'b' + k)), t: hkRange(0, d[1]).map((i) => ten(tag + 't' + i)), o: hkRange(0, d[2]).map((i) => tag + 'o' + i), n }; };
  // two ten-frames: first the boxes, then the counters where they are now
  function hkFrames(a, b, k, at) {
    const p = [], cell = (f, i) => [f * 172 + 8 + (i % 5) * 30, 10 + Math.floor(i / 5) * 30];
    hkRange(0, a).forEach((i) => { const [x, y] = cell(0, i); p.push({ id: 'a' + i, x, y, c: 'ca' }); });
    hkRange(0, b).forEach((i) => { const [x, y] = i < k && at > 1 ? cell(0, a + i) : cell(1, at > 1 ? i - k : i); p.push({ id: 'b' + i, x, y: y, c: i < k && at > 0 ? 'cm' : 'cb' }); });
    const g = [0, 1].map((f) => hkRange(0, 10).map((i) => { const [x, y] = cell(f, i); return `<rect x="${x}" y="${y}" width="30" height="30" class="hk-box"></rect>`; }).join('')).join('');
    return { w: 340, h: 80, p, lab: [], g };
  }
  // a number line: hops [from, to], as many as are done; the star stands where the count is
  function hkLine(hops, n, lo, hi) {
    const X = (v) => 20 + (v - lo) / (hi - lo) * 300, ends = new Set([lo, hi]); hops.forEach((q) => { ends.add(q[0]); ends.add(q[1]); });
    const each = hops.every(([a, b]) => b - a === 1), at = n ? hops[n - 1][1] : hops[0][0];
    const g = `<line x1="8" y1="80" x2="332" y2="80" class="hk-ink"></line>` + [...ends].map((v) => `<line x1="${X(v)}" y1="73" x2="${X(v)}" y2="87" class="hk-ink"></line><text x="${X(v)}" y="108" class="hk-t">${v}</text>`).join('');
    return { w: 340, h: 114, p: [{ id: 'star', x: X(at), y: 80, c: 'star' }], lab: [], g, arcs: hops.slice(0, n).map(([a, b]) => ({ a: X(a), b: X(b), t: each ? '' : '+' + (b - a) })) };
  }
  // a number bond: the whole on top, its dots sliding down into the two parts
  function hkBond(w, a, at) {
    const p = [], dot = (i, n, cx, y) => [cx - (Math.min(n, 5) - 1) * 9 + (i % 5) * 18, y + Math.floor(i / 5) * 18];
    hkRange(0, w).forEach((i) => { const left = i < a, [x, y] = left && at > 0 ? dot(i, a, 95, 128) : !left && at > 1 ? dot(i - a, w - a, 238, 128) : [85 + (i % 10) * 18, 62 + Math.floor(i / 10) * 18]; p.push({ id: 'd' + i, x, y, c: left && at > 0 ? 'da' : !left && at > 1 ? 'db' : 'dw' }); });
    const c = (x, y, t) => `<circle cx="${x}" cy="${y}" r="21" class="hk-circ"></circle><text x="${x}" y="${y + 7}" class="hk-t">${t}</text>`;
    const g = `<path d="M150 36 L36 116 M182 36 L296 116" class="hk-ink"></path>` + c(166, 24, w) + c(24, 134, a) + c(308, 134, at > 2 ? w - a : '?');
    return { w: 332, h: 202, p, lab: [], g };
  }
  // the picture; pieces that are somewhere new move there from their old place, one time (finished picture under Still)
  function hkSvg(s, was, move) {
    const old = {}; if (was) was.p.forEach((q) => { old[q.id] = q; });
    let n = 0;
    const from = (q) => { const o = old[q.id]; if (!move || !o || (o.x === q.x && o.y === q.y)) return ''; return ` class="hk-mv" style="--dx:${(o.x - q.x).toFixed(1)}px;--dy:${(o.y - q.y).toFixed(1)}px;animation-delay:${Math.min(600, (n++) * 12)}ms"`; };
    const draw = { star: () => '<path d="M0 -13 L3.6 -4.6 L12.6 -4 L5.8 2 L7.9 10.8 L0 6 L-7.9 10.8 L-5.8 2 L-12.6 -4 L-3.6 -4.6 Z" class="hk-star"></path>',
      ca: () => '<circle cx="15" cy="15" r="11" class="hk-a"></circle>', cb: () => '<circle cx="15" cy="15" r="11" class="hk-b"></circle>', cm: () => '<circle cx="15" cy="15" r="11" class="hk-b hk-lift"></circle>',
      da: () => '<circle r="7" class="hk-a"></circle>', db: () => '<circle r="7" class="hk-b"></circle>', dw: () => '<circle r="7" class="hk-w"></circle>' };
    const body = s.p.map((q) => { const inner = draw[q.c] ? draw[q.c]() : `<rect width="${q.w}" height="${q.h}" class="${q.off ? 'hk-off' : q.c === 't' ? 'hk-a' : 'hk-b'}"></rect>${q.off ? `<path d="M-1 ${q.h + 1} L${q.w + 1} -1" class="hk-x"></path>` : ''}`; return `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})"><g${from(q)}>${inner}</g></g>`; }).join('');
    const had = was && was.arcs ? was.arcs.length : 0;
    const arcs = (s.arcs || []).map((a, i) => { const m = (a.a + a.b) / 2, fresh = move && i >= had ? ` hk-draw" style="animation-delay:${(i - had) * 160}ms` : ''; return `<path d="M${a.a} 70 Q${m} ${a.t ? 18 : 40} ${a.b} 70" pathLength="1" class="hk-arc${fresh}"></path>${a.t ? `<text x="${m}" y="30" class="hk-t">${a.t}</text>` : ''}`; }).join('');
    return `<div class="hk-pic" aria-hidden="true" data-notr><svg viewBox="0 0 ${s.w} ${s.h}">${s.g}${arcs}${body}${s.lab.map(([x, y, t]) => `<text x="${x}" y="${y}" class="hk-t">${t}</text>`).join('')}</svg></div>`;
  }

  // ----- the words, the answer and the pictures of one problem -----
  const HK_NEW = {
    AS01: (r) => { const b = r.int(9, 14), a = r.int(3, 5); return [a, b]; },
    AS02: (r) => { const a = r.int(6, 9), b = r.int(11 - a, 9); return b === 10 - a ? [a, b + 1] : [a, b]; },
    AS03: (r) => { const a = r.int(3, 9), b = r.int(2, 9); return [a, a + b]; },
    AS04: (r) => { const x = r.int(1, 8); return [r.int(1, 4) * 10 + x, r.int(1, 4) * 10 + r.int(1, 9 - x)]; },
    AS05: (r) => { const x = r.int(3, 9), y = r.int(10 - x, 9); return [r.int(1, 4) * 10 + x, r.int(1, 4) * 10 + y]; },
    AS06: (r) => { const t = r.int(3, 8), o = r.int(3, 9); return [t * 10 + o, r.int(1, t - 1) * 10 + r.int(1, o - 1)]; },
    AS07: (r) => { const t = r.int(4, 8), o = r.int(1, 7); return [t * 10 + o, r.int(1, t - 2) * 10 + r.int(o + 1, 9)]; },
    AS08: (r) => { for (;;) { const l = hkRange(0, 3).map(() => r.int(1, 3) * 10 + r.int(1, 9)), o = l.reduce((s, v) => s + v % 10, 0); if (o > 10 && o < 20) return l; } },
    AS09: (r) => [r.int(1, 4) * 10 + 9, r.int(1, 4) * 10 + r.int(2, 8)],
    AS10: (r) => { const t = r.int(1, 6); return [t * 10 + r.int(5, 8), (t + 2) * 10 + r.int(2, 7)]; },
    AS11: (r) => { const x = r.int(4, 8), y = r.int(11 - x, 9), o = r.int(1, 6); return [r.int(1, 4) * 100 + x * 10 + o, r.int(1, 3) * 100 + y * 10 + r.int(1, 9 - o)]; },
    AS12: (r) => { const h = r.int(4, 8), t = r.int(1, 6), o = r.int(3, 9); return [h * 100 + t * 10 + o, r.int(1, h - 2) * 100 + r.int(t + 1, 9) * 10 + r.int(1, o - 1)]; },
    AS17: (r) => { const x = r.int(2, 8); return [r.int(1, 4) * 10 + x, r.int(1, 4) * 10 + 10 - x]; },
    NB02: (r) => { const w = r.int(12, 20); return [w, r.int(3, 9)]; } };
  const HK_SHEET = { AS01: [8, 11], AS02: [7, 7], AS03: [4, 11], AS04: [32, 60], AS05: [24, 46], AS06: [42, 31], AS07: [61, 42], AS08: [31, 36, 29, 12], AS09: [39, 43], AS10: [27, 45], AS11: [751, 188], AS12: [419, 128], AS17: [38, 42], NB02: [15, 4] };
  function hkScript(id, n) {
    const [a, b] = n, N0 = new Set(), S = [], L = []; let ask, ans;
    const st = (line, pic) => { if (line) L.push(line); S.push(pic); };
    const T = (v) => Math.floor(v / 10) % 10 * 10, O = (v) => v % 10, H = (v) => Math.floor(v / 100) * 100;
    if (id === 'AS01') {
      const big = Math.max(a, b), few = Math.min(a, b), hops = hkRange(big, big + few).map((v) => [v, v + 1]), hi = Math.max(20, big + few), P = (k) => hkLine(hops, k, big, hi);
      ask = `${a} + ${b} = ?`; ans = a + b; st(null, P(0)); st(`Start at ${big}.`, P(0)); st(`Count on ${few}: ${hkRange(big + 1, big + few + 1).join(', ')}.`, P(few));
    } else if (id === 'AS02') {
      const k = 10 - a, F = (at) => hkFrames(a, b, k, at); ask = `${a} + ${b} = ?`; ans = a + b; st(null, F(0));
      if (a === b) { st(`Take ${k} from the second ${b}.`, F(1)); st(`Give it to the first ${a}.`, F(2)); st(`Now you have 10 + ${b - k}.`, F(2)); } else { st(`Take ${k} from ${b}.`, F(1)); st(`Give ${k} to ${a} to make 10.`, F(2)); st(`You now have 10 + ${b - k}.`, F(2)); }
    } else if (id === 'AS03') {
      const w = b, B = (at) => hkBond(w, a, at); ask = `${a} + ? = ${w}`; ans = w - a; st(null, B(0)); st(`Ask yourself: What number joins ${a} to make ${w}?`, B(1)); st(`${w} − ${a} = ${ans}.`, B(3));
    } else if (id === 'NB02') {
      const w = a, B = (at) => hkBond(w, b, at); ask = `The whole is ${w}. One part is ${b}. What is the missing part?`; ans = w - b; st(null, B(0)); st(`Start with ${b}.`, B(1)); st(`Count up to ${w}.`, B(2)); st(`${b} + ${ans} = ${w}.`, B(3));
    } else if (id === 'AS10') {
      const x = Math.ceil(a / 10) * 10, z = Math.floor(b / 10) * 10, h = [[a, x], [x, z], [z, b]], P = (k) => hkLine(h, k, a, b);
      ask = `How far is it from ${a} to ${b}?`; ans = b - a; st(null, P(0)); h.forEach(([p, q], i) => st(`${p} to ${q} = ${q - p}.`, P(i + 1))); st(`Add: ${h.map(([p, q]) => q - p).join(' + ')}.`, P(3));
    } else if (id === 'AS06' || id === 'AS07') {
      const A = hkNum('a', a), G = new Set(), B = (r) => hkBlocks([r], new Set(G)); ask = `${a} − ${b} = ?`; ans = a - b; st(null, B(A)); let R = A, t = T(a), o = O(a);
      if (id === 'AS07') { st(`You cannot take ${O(b)} ones from ${o} ${o === 1 ? 'one' : 'ones'}.`, B(A)); R = { h: [], t: A.t.slice(0, -1), o: A.o.concat(A.t[A.t.length - 1]), n: a }; st('Trade 1 ten for 10 ones.', B(R)); t -= 10; o += 10; st(`Now you have ${t / 10} tens and ${o} ones.`, B(R)); }
      R.o.slice(R.o.length - O(b)).forEach((x) => G.add(x)); st(`Ones: ${o} − ${O(b)} = ${o - O(b)}.`, B(R)); R.t.slice(R.t.length - T(b) / 10).forEach((q) => q.forEach((x) => G.add(x))); st(`Tens: ${t} − ${T(b)} = ${t - T(b)}.`, B(R)); if (id === 'AS06') st('Put them together.', B(R));
    } else if (id === 'AS12') {
      const A = hkNum('a', a, true), G = new Set(), B = (r) => hkBlocks([r], new Set(G), true); ask = `${a} − ${b} = ?`; ans = a - b; st(null, B(A)); const h = H(a) / 100, t = T(a) / 10;
      A.o.slice(A.o.length - O(b)).forEach((x) => G.add(x)); st(`Ones: ${O(a)} − ${O(b)} = ${O(a) - O(b)}.`, B(A));
      const R = { h: A.h.slice(0, -1), t: A.t.concat(A.h[A.h.length - 1]), o: A.o, n: a }; st('Trade 1 hundred for 10 tens.', B(R)); st(`Now you have ${h - 1} hundreds and ${t + 10} tens.`, B(R));
      R.t.slice(R.t.length - T(b) / 10).forEach((x) => G.add(x)); st(`Tens: ${t + 10} − ${T(b) / 10} = ${t + 10 - T(b) / 10}.`, B(R)); R.h.slice(R.h.length - H(b) / 100).forEach((q) => q.forEach((x) => G.add(x))); st(`Hundreds: ${h - 1} − ${H(b) / 100} = ${h - 1 - H(b) / 100}.`, B(R));
    } else if (id === 'AS11') {
      const A = hkNum('a', a, true), D = hkNum('b', b, true), B = (rows) => hkBlocks(rows, N0, true), o = A.o.concat(D.o), t = A.t.concat(D.t), ts = T(a) + T(b); ask = `${a} + ${b} = ?`; ans = a + b;
      st(null, B([A, D])); st(`Ones: ${O(a)} + ${O(b)} = ${o.length}.`, B([{ h: A.h, t: A.t, o }, { h: D.h, t: D.t, o: [] }])); st(`Tens: ${T(a)} + ${T(b)} = ${ts}.`, B([{ h: A.h, t, o }, { h: D.h, t: [], o: [] }]));
      const R = { h: D.h.concat([t.slice(0, 10)]), t: [], o: [] }; st(`Trade 10 tens for 1 hundred. That leaves ${ts - 100}.`, B([{ h: A.h, t: t.slice(10), o }, R]));
      const all = { h: A.h.concat(R.h), t: t.slice(10), o, n: ans }; st(`Hundreds: ${H(a)} + ${H(b)} + 100 = ${H(ans)}.`, B([Object.assign({}, all, { n: undefined })])); st(`Put the pieces together: ${H(ans)} + ${T(ans)} + ${O(ans)}.`, B([all]));
    } else if (id === 'AS09') {
      const A = hkNum('a', a), D = hkNum('b', b), B = (rows) => hkBlocks(rows, N0); ask = `${a} + ${b} = ?`; ans = a + b; st(null, B([A, D]));
      const r1 = { h: [], t: A.t.concat([A.o.concat(D.o.slice(-1))]), o: [], n: a + 1 }, r2 = { h: [], t: D.t, o: D.o.slice(0, -1), n: b - 1 }; st(`Move 1 from ${b} to ${a}.`, B([{ h: [], t: A.t, o: A.o.concat(D.o.slice(-1)) }, r2])); st(`Now you have ${a + 1} + ${b - 1}.`, B([r1, r2])); st('Add them together.', B([{ h: [], t: r1.t.concat(r2.t), o: r2.o, n: ans }]));
    } else {
      // adding two-digit numbers: ones gather first, ten of them stack into a rod, then the rods gather (AS04, AS05, AS08, AS17)
      const rows = n.map((v, i) => hkNum('r' + i, v)), B = (r) => hkBlocks(r, N0), o = [].concat(...rows.map((r) => r.o)), os = o.length, trade = os >= 10, sum = n.reduce((s, v) => s + v, 0), ten = n.reduce((s, v) => s + T(v), 0), ot = rows.map((r, i) => ({ h: [], t: r.t, o: i ? [] : o }));
      ask = `${n.join(' + ')} = ?`; ans = sum; st(null, B(rows));
      const t2 = rows.map((r, i) => ({ h: [], t: i === rows.length - 1 ? r.t.concat([o.slice(0, 10)]) : r.t, o: i ? [] : o.slice(10) })), rods = [].concat(...rows.map((r) => r.t)), done = { h: [], t: trade ? rods.concat([o.slice(0, 10)]) : rods, o: trade ? o.slice(10) : o, n: sum };
      if (id === 'AS17') { st('Why do we trade the 10 ones for 1 ten?', B(ot)); st('Because 10 ones have the same value as 1 ten.', B(t2)); } else {
        st(`Ones: ${n.map(O).join(' + ')} = ${os}.`, B(ot)); if (trade) st('Trade 10 ones for 1 ten.', B(t2));
        if (id === 'AS08') { st(`Tens: ${n.map(T).join(' + ')} = ${ten}.`, B([Object.assign({}, done, { n: undefined })])); st(`Add the extra 10: ${ten} + 10 + ${os - 10}.`, B([done])); } else { st(`Tens: ${n.map(T).concat(trade ? [10] : []).join(' + ')} = ${ten + (trade ? 10 : 0)}.`, B([done])); if (!trade) st('Put them together.', B([done])); else if (os > 10) st(`Put them together: ${ten + 10} + ${os - 10}.`, B([done])); }
      }
    }
    // try it together: the box is the line where the hack happens (the first result; the tens for three-digit numbers), or the answer when no line has one
    const gap = id === 'AS17' ? -1 : L.findIndex((s) => / = \d+\.$/.test(s) && !(id === 'AS11' && /^Ones/.test(s)) && !(id === 'AS12' && !/^Tens/.test(s))), g = gap < 0 || id === 'NB02' ? { at: L.length, v: ans } : { at: gap, v: +/ = (\d+)\.$/.exec(L[gap])[1] };
    return { id, n, ask: id === 'AS17' ? `${a} + ${b} = ${a + b}.` : ask, ans, L, S, gap: g };
  }
  const hkChoices = (v, r) => { const s = [v, v + 1, v > 1 ? v - 1 : v + 2]; for (let i = 2; i > 0; i--) { const j = r.int(0, i); [s[i], s[j]] = [s[j], s[i]]; } return s.map(String); };
  const hkMix = (l, r) => { const s = l.slice(); for (let i = s.length - 1; i > 0; i--) { const j = r.int(0, i); [s[i], s[j]] = [s[j], s[i]]; } return s; };
  function hkFresh(id, r, used) { for (;;) { const n = HK_NEW[id](r), k = n.join(); if (!used.includes(k)) { used.push(k); return hkScript(id, n); } } }
  function hkLesson(id, r) {
    const used = [HK_SHEET[id].join()], q = (it) => ({ ask: it.prompt, ans: String(it.answer), choices: it.choices ? it.choices.map(String) : null, it });
    const X = NH_SKILLS.find((x) => x.s === id), A = hkScript(id, HK_SHEET[id]), B = hkFresh(id, r, used), C = hkFresh(id, r, used);
    const why = { opts: hkMix([HK_REASON[id]].concat(hkMix(HK_NO, r).slice(0, 2)), r), ans: HK_REASON[id] };
    let turn = { ask: C.ask, ans: String(C.ans), S: C };
    if (id === 'AS17') { let it; do it = E.generate(id, r); while (!it.choices); turn = q(it); }
    let M;
    if (id === 'AS02') { const a = r.int(6, 9), b = r.int(12 - a, 9); M = { apples: [a, b], ask: `The basket has 10 apples. How many are left?`, ans: String(a + b - 10) }; } else { do M = q(E.useIt(id, r)); while (M.ask === turn.ask || M.it.format === 'build'); }
    return { id, X, A, B, C, why, turn, M };
  }

  // ----- the screen -----
  const hkOpen = (id, adult) => { const c = view.cs || (view.hk && view.hk.cs) || { region: NH.region, grade: NH.grade, adult: !!adult }; stopSpeaking(); view = { name: 'hack', hk: Object.assign(hkLesson(id, rng), { st: 0, cs: c }) }; hkEnter(); };
  function hkEnter() { const h = view.hk; Object.assign(h, { k: 0, pick: null, entry: '', tries: 0, fb: null, moved: 0, move: false }); react(h.st === 7 ? 'dance' : 'hello'); render(); window.scrollTo(0, 0); hkFocus('.hk-title'); speak(hkSay()); }
  const hkFocus = (s) => { const e = app.querySelector(s); if (e) e.focus({ preventScroll: true }); };
  const hkQ = (h) => (h.st === 3 ? { ans: String(h.B.gap.v) } : h.st === 4 ? h.turn : h.st === 5 ? h.why : h.st === 6 ? h.M : null);
  const hkApplesSay = (M) => `Pip has ${M.apples[0]} apples in his basket. He finds ${M.apples[1]} more. Tap the apples to fill the basket to 10.`;
  function hkSay() {
    const h = view.hk, X = h.X;
    if (h.st === 7) return HK_DONE;
    if (h.st === 0) return h.A.ask; if (h.st === 1) return X.hack + (X.say || X.remember ? ' ' + (X.say || X.remember) : ''); if (h.st === 2) return h.k ? h.A.L[h.k - 1] : h.A.ask;
    if (h.st === 3) return HK_TOGETHER; if (h.st === 4) return h.turn.ask; if (h.st === 5) return HK_WHY;
    return h.M.apples && h.moved < 10 - h.M.apples[0] ? hkApplesSay(h.M) : h.M.ask;
  }
  const hkHow = (h) => (h.st === 4 && h.turn.S ? h.turn.S.L.join(' ') : h.M.it && h.st === 6 ? joinSteps((plainSteps(h.M.it) || h.M.it.steps).slice(-2)) : h.turn.it && h.st === 4 ? joinSteps(h.turn.it.steps) : '');
  function hkCheck(v) {
    const h = view.hk, q = hkQ(h); if (!q || (h.fb && h.fb.done)) return;
    const right = q.it ? E.check(q.it, String(v)).correct : String(v) === q.ans;
    if (right) { h.fb = { ok: true, done: true, text: h.tries ? 'Right! You used the clue.' : 'Right!' }; react('capo'); sfx('correct'); setTimeout(moveSound, 260); h.move = true; }
    else { h.tries++; react('tilt'); sfx('clue'); const how = hkHow(h); h.fb = h.tries > 1 ? { ok: false, done: true, text: h.st === 5 ? 'Here is why: ' + q.ans : how ? 'Here is how. ' + how : 'The missing number is ' + q.ans + '.' } : { ok: false, text: h.X.hack + ' Try again.' }; h.move = h.tries > 1; h.entry = ''; }
    render(); hkFocus(h.fb.done ? '[data-act=hkNext]' : '.hk-ans button'); speak(h.fb.text);
  }
  function hkAct(act, b) {
    const h = view.hk;
    if (act === 'hkOpen') hkOpen(b.dataset.s, view.cs && view.cs.adult);
    else if (act === 'hkExit') { stopSpeaking(); view = { name: 'cheat', cs: Object.assign({}, h.cs, { note: null }) }; render(); const c = app.querySelector(`[data-act=hkOpen][data-s="${h.id}"]`); if (c) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center' }); } }
    else if (act === 'hkNext') { if (h.st === 2 && h.k < h.A.L.length) { h.k++; h.move = true; render(); h.move = false; hkFocus('[data-act=hkNext]'); speak(hkSay()); } else { h.st++; hkEnter(); if (h.st === 7) celebrate({ small: true, badges: [] }); } }
    else if (act === 'hkBack') { h.st--; hkEnter(); }
    else if (act === 'hkAgain') { h.k = 0; render(); hkFocus('[data-act=hkNext]'); speak(h.A.ask); }
    else if (act === 'hkPick') hkCheck(b.dataset.v);
    else if (act === 'hkDigit') { if (h.entry.length < 4) h.entry += b.dataset.d; h.fb = null; render(); hkFocus(`[data-act=hkDigit][data-d="${b.dataset.d}"]`); }
    else if (act === 'hkDel') { h.entry = h.entry.slice(0, -1); render(); hkFocus('[data-act=hkDel]'); }
    else if (act === 'hkCheck') hkCheck(h.entry);
    else if (act === 'hkApple') { h.moved++; sfx('hint'); const full = h.moved === 10 - h.M.apples[0]; render(); hkFocus(full ? '.hk-ans button' : '[data-act=hkApple]'); if (full) speak(h.M.ask); }
    if (view.hk) view.hk.move = false;
  }
  const hkPad = (h) => `<div class="entry num" aria-label="Your answer">${h.entry ? esc(h.entry) : '?'}</div><div class="pad hk-ans">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button data-act="hkDigit" data-d="${d}" aria-label="${d}">${d}</button>`).join('')}<button data-act="hkDel" aria-label="Delete">⌫</button><button data-act="hkDigit" data-d="0" aria-label="0">0</button></div><button class="checkbtn" data-act="hkCheck" ${h.entry ? '' : 'disabled'}>Check</button>`;
  const hkPicks = (l, text) => `<div class="choices ${text ? 'text' : 'hk-three'} hk-ans" role="group" aria-label="Choices">${l.map((c) => `<button data-act="hkPick" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  const hkLines = (l) => `<ol class="hk-lines">${l.map((s) => `<li>${s}</li>`).join('')}</ol>`;
  VIEWS.hack = function () {
    const h = view.hk, X = h.X, q = hkQ(h), done = h.fb && h.fb.done, mv = h.move && animLevel() !== 'still';
    const say = (t) => `<div class="pip-say"><div class="pip-fig">${pipPose(96, h.fb ? (h.fb.ok ? 'cheer' : 'encourage') : 'point', { react: reactNow() })}</div><div class="bubble"><p>${escM(t)}</p></div></div>`;
    const ansLine = (s) => `<p class="hk-answer"><b>Answer:</b> <span class="num">${s.ans}</span></p>`;
    let body = '', next = 'Next';
    if (h.st === 0) body = say(h.A.ask) + hkSvg(h.A.S[0]);
    else if (h.st === 1) body = `<div class="hk-hack"><b>The Hack:</b> <span>${escM(X.hack)}</span></div>${X.say || X.remember ? say(X.say || X.remember) : ''}${hkSvg(h.A.S[0])}`;
    else if (h.st === 2) {
      const n = h.A.L.length; body = `<p class="hk-ask">${escM(h.A.ask)}</p>` + hkSvg(h.A.S[h.k], h.k ? h.A.S[h.k - 1] : null, mv) + (h.k ? hkLines(h.A.L.slice(0, h.k).map(escM)) : '') + (h.k === n && h.id !== 'AS17' ? ansLine(h.A) : '') + (h.k === n ? `<button class="kbtn big" data-act="hkAgain">Watch again</button>` : ''); next = h.k ? (h.k < n ? 'Next step' : 'Next') : 'Watch it';
    } else if (h.st === 3) {
      const B = h.B, g = B.gap, last = g.at >= B.L.length, box = '<span class="hk-gap" role="img" aria-label="missing number"></span>', upTo = B.L.slice(0, g.at).map(escM);
      if (!done) { if (!last) upTo.push(escM(B.L[g.at]).replace(new RegExp(String(g.v) + '(?!.*' + g.v + ')'), box)); }
      const show = done ? B.L.map(escM) : upTo, k = done ? B.L.length : last ? B.L.length : g.at, from = last ? Math.max(0, B.L.length - 1) : g.at;
      body = say(HK_TOGETHER) + `<p class="hk-ask">${escM(h.id === 'AS17' && !done ? B.ask.replace(/= .*/, '= ?') : B.ask)}</p>` + (h.id === 'NB02' && !done ? hkSvg(B.S[2]) : hkSvg(B.S[k], B.S[from], mv)) + hkLines(h.id === 'NB02' && !done ? B.L.slice(0, 2).map(escM) : show) + (last && !done ? `<p class="hk-answer"><b>Answer:</b> ${box}</p>` : done ? ansLine(B) : '') + (done ? '' : hkPicks(h.pickB || (h.pickB = hkChoices(g.v, rng))));
    } else if (h.st === 4) body = say(h.turn.ask) + (h.turn.S ? (done ? hkSvg(h.turn.S.S[h.turn.S.L.length], h.turn.S.S[0], mv) : hkSvg(h.turn.S.S[0])) : '') + (done ? '' : h.turn.choices ? hkPicks(h.turn.choices, true) : hkPad(h));
    else if (h.st === 5) body = say(HK_WHY) + `<div class="hk-hack"><b>The Hack:</b> <span>${escM(X.hack)}</span></div>` + (done ? `<p class="hk-reason">${escM(h.why.ans)}</p>` : hkPicks(h.why.opts, true));
    else if (h.st === 6) {
      const M = h.M;
      if (M.apples) {
        const need = 10 - M.apples[0], full = h.moved >= need, ap = objImg('apple', 'hk-ap');
        body = say(hkSay()) + `<div class="hk-apples"><div class="hk-basket" role="img" aria-label="${M.apples[0] + h.moved} apples in the basket">${hkRange(0, 10).map((i) => `<span class="hk-slot">${i < M.apples[0] + h.moved ? ap : ''}</span>`).join('')}</div><div class="hk-row">${hkRange(0, M.apples[1] - h.moved).map(() => (full ? `<span class="hk-apple">${ap}</span>` : `<button class="hk-apple" data-act="hkApple" aria-label="Put an apple in the basket">${ap}</button>`)).join('')}</div></div>` + (!full || done ? '' : hkPicks(h.pickM || (h.pickM = hkChoices(+M.ans, rng)))) + (done ? `<p class="hk-answer">${escM(`${M.apples[0]} + ${M.apples[1]} = 10 + ${M.ans}`)}</p>` : '');
      } else body = say(M.ask) + objHero(M.it.model) + (done ? '' : M.choices ? hkPicks(M.choices, true) : hkPad(h));
    } else {
      const i = NH_SKILLS.findIndex((x) => x.s === h.id), nx = NH_SKILLS[(i + 1) % NH_SKILLS.length], ch = S.children && S.activeChild ? child() : null, can = !h.cs.adult && ch && ch.skills[h.id] && ch.skills[h.id].status !== 'locked';
      body = say(HK_DONE) + `<div class="hk-hack"><b>Remember:</b> <span>${escM(X.remember || X.hack)}</span></div><div class="row hk-end">${can ? `<button class="kbtn big" data-act="hkPractice">Practice this skill</button>` : ''}<button class="kbtn big" data-act="hkOpen" data-s="${nx.s}">Next hack</button><button class="kbtn big" data-act="hkExit">Back to the cheat sheet</button></div>`;
    }
    const fb = h.fb ? `<div class="feedback ${h.fb.ok ? 'ok' : 'clue'} pop" role="status">${h.fb.ok ? icoCheck : icoClue}<div>${escM(h.fb.text)}</div></div>` : '';
    const nav = h.st > 6 || (q && !done) ? '' : `<button class="checkbtn" data-act="hkNext" data-autofocus>${next}</button>`;
    return `<main class="stage"><div class="game-stage hk">
      <div class="topbar" style="width:100%"><button class="kbtn" data-act="hkExit">${icoBack} Cheat sheet</button><div class="top-end">${h.st < 7 ? pauseBtn() : ''}<button class="kbtn" data-act="say" data-text="${esc(h.st === 5 ? HK_WHY + ' ' + h.why.opts.join(' ') : h.st === 3 ? hkSay() + ' ' + (h.id === 'AS17' ? h.B.ask.replace(/= .*/, '= ?') : h.B.ask) : hkSay())}">${icoSpeaker} Listen</button></div></div>
      <div class="panel game-panel hk-panel">
        <div class="hk-head"><p class="hk-name">${esc(X.name)}</p><span class="progress" aria-hidden="true">${HK_STEPS.map((_, i) => `<i class="${i < h.st ? 'done' : ''}"></i>`).join('')}</span>
        <h1 class="hk-title" tabindex="-1">${h.st < 7 ? `<span>Step ${h.st + 1} of 7</span>: <span>${HK_STEPS[h.st]}</span>` : 'You did it!'}</h1></div>
        ${body}${fb}${nav}${h.st > 0 && h.st < 7 ? `<button class="kbtn" data-act="hkBack">Go back a step</button>` : ''}
      </div></div></main>`;
  };
  const hkBtn = (id, what) => `<p class="wb-controls hk-open"><button class="kbtn" data-act="hkOpen" data-s="${id}">Learn this hack<span class="sr-only">: </span><span class="sr-only">${esc(what)}</span></button></p>`;
  // four ways to see numbers (the owner's list), drawn for this sheet; no outside pictures
  function hkToolsHtml() {
    const F = Object.assign(hkFrames(7, 3, 3, 2), { w: 166 }), O = Object.assign(hkBond(10, 6, 3), { h: 157 }), P = hkBlocks([hkNum('z', 134, true)], new Set(), true); P.lab = [[110, 66, 100], [244, 66, 30], [320, 66, 4]]; P.h = 74;
    P.p.forEach((q) => { if (/h/.test(q.id)) q.x += 50; });
    const l = hkLine([[8, 13]], 1, 5, 15), X = (v) => 20 + (v - 5) / 10 * 300; l.p = []; l.arcs = []; l.g += `<path d="M${X(8)} 70 Q${X(10.5)} 14 ${X(13)} 70 m-13 -3 l13 4 l1 -14" class="hk-arc"></path><text x="${X(10.5)}" y="32" class="hk-t">+5</text><path d="M${X(8)} 70 Q${X(7)} 34 ${X(6)} 70 m13 -3 l-13 4 l-1 -14" class="hk-arc hk-arc2"></path><text x="${X(7)}" y="42" class="hk-t">−2</text><text x="${X(6)}" y="108" class="hk-t">6</text><line x1="${X(6)}" y1="73" x2="${X(6)}" y2="87" class="hk-ink"></line>`;
    const T = [['Ten-Frame', 'See how numbers combine to make ten.', hkSvg(F), 'AS02'], ['Place-Value Blocks', 'See ones, tens, and hundreds.', hkSvg(P), 'AS11'], ['Number Line', 'Watch numbers move forward and backward.', hkSvg(l), 'AS10'], ['Number Bonds', 'Discover how numbers fit together.', hkSvg(O), 'NB02']];
    return `<section class="ws-sec nh-keep hk-tools"><h3>See the Numbers</h3><div class="hk-four">${T.map(([n, t, p, s]) => `<div class="nh-card"><h4>${n}</h4>${p}<p>${t}</p><p class="wb-controls hk-open"><button class="kbtn" data-act="hkOpen" data-s="${s}">Watch it move<span class="sr-only">: </span><span class="sr-only">${n}</span></button></p></div>`).join('')}</div></section>`;
  }
