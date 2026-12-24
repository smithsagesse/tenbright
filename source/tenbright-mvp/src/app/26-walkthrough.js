  // ---------- illustrated walkthrough: Pip shows each step ----------
  const PLACE_WORDS = ['hundreds', 'tens', 'ones'];
  const PLACE_WORDS4 = ['thousands', 'hundreds', 'tens', 'ones'];
  const nums = (s) => (String(s).match(/\d+/g) || []).map(Number);
  const cap = (t) => `<p class="cap">${t}</p>`;

  // Column work for + and − with carries, regrouping and the answer filled in place by place.
  function colWork(item, k) {
    const m = item.model, steps = item.steps || [], add = m.type === 'add';
    const P = Math.max(m.places, String(add ? m.a + m.b : m.a).length);
    const names = PLACE_WORDS4.slice(4 - P);
    const top = E.digits(m.a, P), bot = E.digits(m.b, P), ans = E.digits(add ? m.a + m.b : m.a - m.b, P);
    const placeOf = (s) => { const w = /^(thousands|hundreds|tens|ones)\b/i.exec(s); return w ? names.indexOf(w[1].toLowerCase()) : -1; };
    const isFinal = (i) => i === steps.length - 1 && placeOf(steps[i]) === -1 && !/^Break/i.test(steps[i]);
    const shown = new Set(); let hl = -1;
    const tops = top.slice(), changed = new Set(), crossed = new Set();
    for (let i = 0; i <= k && i < steps.length; i++) {
      const p = placeOf(steps[i]);
      if (p >= 0) { shown.add(p); if (i === k) hl = p; }
      if (isFinal(i)) for (let j = 0; j < P; j++) shown.add(j);
      const br = /^Break a (ten|hundred|thousand)/i.exec(steps[i]);
      if (!add && br) {
        const col = P - 1 - ['ten', 'hundred', 'thousand'].indexOf(br[1]);
        tops[col] += 10; tops[col - 1] -= 1; changed.add(col); changed.add(col - 1); crossed.add(col); crossed.add(col - 1);
        if (i === k) hl = col;
      }
    }
    // carries for addition appear once the column that made them is done
    const carry = Array(P).fill('');
    if (add) { let c = 0; for (let j = P - 1; j >= 0; j--) { if (c && shown.has(j + 1)) carry[j] = '1'; c = top[j] + bot[j] + c >= 10 ? 1 : 0; } }
    const lead = (arr, j, n) => j < P - 1 && arr.slice(0, j + 1).every((d) => d === 0) && n < Math.pow(10, P - 1 - j);
    const cell = (j, inner, cls = '') => `<td class="${[cls, hl === j ? 'hl' : ''].join(' ').trim()}">${inner}</td>`;
    const smallRow = `<tr class="small"><td></td>${names.map((_, j) => cell(j, add ? (carry[j] ? `<span class="carry">${carry[j]}</span>` : '') : (changed.has(j) && tops[j] >= 0 ? `<span class="carry">${tops[j]}</span>` : ''))).join('')}</tr>`;
    const topRow = `<tr><td class="op"></td>${names.map((_, j) => cell(j, lead(top, j, m.a) ? '&nbsp;' : (crossed.has(j) ? `<s>${top[j]}</s>` : top[j]))).join('')}</tr>`;
    const botRow = `<tr><td class="op">${add ? '+' : '−'}</td>${names.map((_, j) => cell(j, lead(bot, j, m.b) ? '&nbsp;' : bot[j])).join('')}</tr>`;
    const ansN = add ? m.a + m.b : m.a - m.b;
    const ansRow = `<tr class="total"><td></td>${names.map((_, j) => cell(j, shown.has(j) && !(lead(ans, j, ansN) && hl !== j) ? `<span class="${hl === j ? 'new' : ''}">${ans[j]}</span>` : '&nbsp;')).join('')}</tr>`;
    let html = `<table class="pv work-pv${names.length > 3 ? ' pv4' : ''}"><tr><th><span class="sr-only">Sign</span></th>${pvHeads(names.map((n) => n.toUpperCase())).map((n) => `<th>${n}</th>`).join('')}</tr>${smallRow}${topRow}${botRow}${ansRow}</table>`;
    if (m.places === 2 && P === 2) {
      const regrouped = !add && changed.has(1);
      if (add) html += `<div class="row" style="gap:28px">${blocksHtml(0, top[0], top[1])}<span class="plus">+</span>${blocksHtml(0, bot[0], bot[1])}</div>`;
      else {
        // the blocks taken away are crossed out, one place at a time; the last step also shows what is left
        const tt = regrouped ? Math.max(0, tops[0]) : top[0], oo = regrouped ? tops[1] : top[1];
        html += `<div class="row" style="gap:12px">${blocksTake(tt, oo, shown.has(0) ? Math.min(bot[0], tt) : 0, shown.has(1) ? Math.min(bot[1], oo) : 0)}</div>${regrouped ? cap('One ten is broken into 10 ones.') : ''}`;
        if (k >= steps.length - 1) html += cap('This is what is left:') + `<div class="row">${blocksHtml(0, ans[0], ans[1])}</div>`;
      }
    }
    return html;
  }

  // Base-ten blocks with the place being talked about lit up and its value labelled.
  function blocksStep(h, t, o, lit, labels, ring) {
    const grp = (cls, n, place, val) => {
      const on = lit.has(place);
      const pieces = n ? Array.from({ length: n }, (_, i) => `<span class="${cls}${ring && ring.place === place && i < 10 ? ' ringed' : ''}"></span>`).join('') : `<span class="empty-slot">0</span>`;
      return `<div class="bwrap${on ? ' lit' : ''}"><div class="bgroup"${place === 'ones' ? ' style="max-width:60px"' : ''}>${pieces}</div>${labels.has(place) ? `<span class="blabel num">${n} ${place === 'hundreds' ? (n === 1 ? 'hundred' : 'hundreds') : place === 'tens' ? (n === 1 ? 'ten' : 'tens') : (n === 1 ? 'one' : 'ones')} = ${val}</span>` : ''}</div>`;
    };
    const showH = h > 0, showT = showH || t > 0 || lit.has('tens');
    return `<div class="blocks" aria-label="${blocksLabel(h, t, o)}">${showH ? grp('hund', h, 'hundreds', h * 100) : ''}${showT ? grp('ten', t, 'tens', t * 10) : ''}${grp('one', o, 'ones', o)}</div>`;
  }

  // Number line with hops, labels and highlighted points.
  function nlDraw(m, o) {
    const W = 400, pad = 30, H = 124, fs = picFs(W, 20), span = m.step * (m.marks - 1);
    const X = (v) => pad + ((v - m.from) / span) * (W - 2 * pad);
    let g = `<line x1="${pad}" y1="62" x2="${W - pad}" y2="62" stroke="var(--ink)" stroke-width="3"></line>`;
    const labs = Array.from({ length: m.marks }, (_, i) => { const v = m.from + i * m.step, l = o.label(i, v); return { l, x: inX(X(v), l, fs, W) }; }), shown = labs.filter((t) => t.l !== '');
    // two numbers side by side near the right end ("900", "1000"): the left one moves a little to the left
    for (let i = shown.length - 2; i >= 0; i--) shown[i].x = Math.min(shown[i].x, shown[i + 1].x - (txtW(shown[i].l, fs) + txtW(shown[i + 1].l, fs)) / 2 - 5);
    for (let i = 0; i < m.marks; i++) {
      const v = m.from + i * m.step, x = X(v);
      g += `<line x1="${x}" y1="52" x2="${x}" y2="72" stroke="var(--ink)" stroke-width="2"></line>`;
      const l = labs[i].l;
      if (l !== '') g += `<text x="${labs[i].x}" y="104" text-anchor="middle" font-size="${fs}"${o.hlVals && o.hlVals.includes(v) ? ' class="nl-hl"' : ''}>${l}</text>`;
    }
    // hop labels that would touch are thinned out: every second (or third) one, always the last
    const arcs = o.arcs || [], gap = arcs.length > 1 ? X(arcs[1].to) - X(arcs[0].to) : W, skip = Math.max(1, Math.ceil((Math.max(0, ...arcs.map((a) => txtW(a.label || '', fs))) + 4) / Math.max(1, gap)));
    if (skip > 1 && arcs.length > 2) arcs.forEach((a, i) => { if ((arcs.length - 1 - i) % skip) a.label = ''; });
    // two dots close together: their numbers move apart, and a short hop's number goes above them
    const named = (o.dots || []).filter((d) => d.label !== undefined).sort((p, q) => p.v - q.v), at = new Map(named.map((d) => [d, X(d.v)]));
    named.forEach((d, i) => { if (!i) return; const p = named[i - 1], need = (txtW(p.label, fs) + txtW(d.label, fs)) / 2 + 6, over = need - (at.get(d) - at.get(p)); if (over > 0) { at.set(p, at.get(p) - over / 2); at.set(d, at.get(d) + over / 2); } });
    arcs.forEach((a) => { const x1 = X(a.from), x2 = X(a.to); const top = a.high ? 12 : 26; g += `<path d="M${x1} 58 Q ${(x1 + x2) / 2} ${top} ${x2} 58" fill="none" stroke="${a.hl ? 'var(--clue)' : 'var(--river)'}" stroke-width="${a.hl ? 4 : 3}"></path>`; if (a.label) g += `<text x="${inX((x1 + x2) / 2, a.label, fs, W)}" y="${a.word || (named.length && x2 - x1 < fs * 4) ? 16 : top + 12}" text-anchor="middle" font-size="${fs}" class="nl-arc">${a.label}</text>`; });
    (o.dots || []).forEach((d) => { g += `<circle cx="${X(d.v)}" cy="62" r="${d.big ? 9 : 6}" fill="var(--lantern)" stroke="var(--ink)" stroke-width="1.5"></circle>`; if (d.label !== undefined) g += `<text x="${inX(at.get(d), d.label, fs, W)}" y="${d.low ? 104 : 40}" text-anchor="middle" font-size="${fs}" class="nl-hl">${d.label}</text>`; });
    if (o.arrow !== undefined && o.arrow !== null) { const x = X(o.arrow); g += `<path d="M${x} 48 l-9 -16 h18 z" fill="var(--clue)"></path>`; }
    return `<svg class="nl" viewBox="0 0 ${W} ${H}" width="560" role="img" aria-label="Number line from ${m.from} to ${m.from + span}">${g}</svg>`;
  }

  function arrayStep(rows, cols, o = {}) {
    const lit = o.lit === undefined ? rows : o.lit;
    let html = '<div class="arr-wrap">';
    for (let r = 0; r < rows; r++) {
      if (o.gapAfter === r) html += '<div class="arr-gap"></div>';
      const gone = o.goneRow === r;
      html += `<div class="arr-row${gone ? ' gone' : ''}${r < lit ? ' lit' : ''}">${'<i></i>'.repeat(cols)}${o.count && r < lit && !gone ? `<span class="arr-count num">${cols * (r + 1)}</span>` : ''}</div>`;
    }
    return html + '</div>';
  }

  function tenFramesStep(a, b, moved, ghost) {
    const total = a + moved + b, frames = Math.max(1, Math.ceil(total / 10));
    let k = 0, html = '';
    for (let f = 0; f < frames; f++) {
      let cells = '';
      for (let c = 0; c < 10; c++) {
        const cls = k < a ? 'a' : k < a + moved ? 'm' : k < total ? (ghost ? 'g' : 'b') : '';
        cells += `<i>${cls ? `<b class="${cls}">${cls === 'g' ? k + 1 : ''}</b>` : ''}</i>`; k++;
      }
      html += `<div class="tf">${cells}</div>`;
    }
    return `<div class="row" aria-label="Ten-frames with ${total} counters">${html}</div>`;
  }

  // The picture for step k of a worked example (k = -1 is the question before any step).
  function stepVisual(item, k) { return objHero(item.model) + stepVisualCore(item, k); }
  function stepVisualCore(item, k) {
    const m = item.model, steps = item.steps || [], n = steps.length, last = k >= n - 1, sk = item.skill, s = steps[k] || '';
    if (m.type === 'paper') return paperHtml(item, k);
    if (NEW_MODELS.has(m.type)) return newModel(item, 4, k) + (k >= 0 ? paperHtml(item, k) : '');
    // make 10: the empty boxes fill up when the answer is known
    if (sk === 'C104') return last ? tenFramesStep(m.a, 10 - m.a, 0) + cap(`${m.a} + ${10 - m.a} = 10`) : tenFramesStep(m.a, 0, 0);
    // a round number first: the ones move over, then the two new numbers are added
    if (sk === 'AS09' && m.type === 'add') {
      const a = m.a, b = m.b, up = 10 - (a % 10), bt = Math.floor(b / 10), bo = b % 10, short = bo < up ? 1 : 0;
      const pair = (x, y) => `<div class="row" style="gap:28px">${x}<span class="plus">+</span>${y}</div>`;
      if (k < 0) return pair(blocksHtml(0, Math.floor(a / 10), a % 10), blocksHtml(0, bt, bo)) + cap(`${a} + ${b}`);
      if (last) return pair(blocksHtml(0, (a + up) / 10, 0), blocksHtml(0, Math.floor((b - up) / 10), (b - up) % 10)) + cap(`${a + up} + ${b - up} = ${a + b}`);
      return pair(k === 0 ? blocksTake(Math.floor(a / 10), 10, 0, 0, up) : blocksHtml(0, (a + up) / 10, 0), blocksTake(bt - short, bo + 10 * short, 0, up)) + cap(k === 0 ? `${a} + ${up} = ${a + up}` : `${b} − ${up} = ${b - up}`);
    }
    if (m.type === 'tenframe' && m.remove) return tenFrames(m.a, 0, k >= 0 ? m.remove : 0) + (last ? cap(`${m.a} − ${m.remove} = ${m.a - m.remove}`) : k >= 0 ? cap(`Cross out ${m.remove}.`) : '');
    if (m.type === 'add' || m.type === 'sub') {
      if (sk === 'AS17') {
        const a = m.a, b = m.b, o = (a % 10) + (b % 10), t = Math.floor(a / 10) + Math.floor(b / 10);
        if (k < 0) return colWork(item, -1);
        if (k === 0) return blocksStep(0, t, o, new Set(['ones']), new Set(['ones']), { place: 'ones' }) + cap(`${o} ones: ten of them can join together.`);
        return blocksStep(0, t + 1, o - 10, new Set(['tens']), new Set(['tens', 'ones'])) + cap('10 ones became 1 new ten. That is the 1 we write in the tens.');
      }
      return colWork(item, k);
    }
    if (m.type === 'blocks') {
      const all = new Set(PLACE_WORDS);
      if (sk === 'PV04') {
        const lit = k >= 0 ? new Set([PLACE_WORDS[item.highlight.pos]]) : new Set();
        return pvTable([{ n: item.highlight.n, hl: k >= 0 }], 3, item.highlight.pos) + blocksStep(m.h, m.t, m.o, lit, last ? lit : new Set());
      }
      if (sk === 'PV12') {
        const place = /tens/.test(steps[0]) ? 'tens' : 'hundreds', plus = item.op === '+';
        const ans = Number(item.answer), d = E.digits(ans, 3);
        if (k < 0) return blocksStep(m.h, m.t, m.o, new Set(), new Set());
        if (k === 0) return `<div class="blocks">${blocksStep(m.h, m.t, m.o, new Set([place]), new Set())}</div>` + cap(plus ? `Add one ${place === 'tens' ? 'ten' : 'hundred'}. Only the ${place} change.` : `Take away one ${place === 'tens' ? 'ten' : 'hundred'}. Only the ${place} change.`);
        return blocksStep(d[0], d[1], d[2], new Set([place]), all) + cap(`Now it shows ${ans}.`);
      }
      if (sk === 'MU14') {
        const g = item.a, t = Math.round(item.b / 10);
        if (k <= 0) return blocksStep(0, t, 0, new Set(k === 0 ? ['tens'] : []), new Set(k === 0 ? ['tens'] : []));
        return `<div class="groups">${Array.from({ length: g }, () => `<div class="grp tens-grp">${'<span class="ten"></span>'.repeat(t)}</div>`).join('')}</div>` + cap(`${g} groups of ${t} tens = ${g * t} tens = ${g * t * 10}`);
      }
      if (m.o >= 10 || m.t >= 10) { // PV01 / PV02: trade 10 for 1
        const small = m.o >= 10 ? 'ones' : 'tens';
        if (k < 0) return blocksStep(m.h, m.t, m.o, new Set(), new Set());
        if (k === 0) return blocksStep(m.h, m.t, m.o, new Set([small]), new Set(), { place: small }) + cap(`Ring 10 ${small}. They make ${small === 'ones' ? '1 ten' : '100'}.`);
        const h2 = small === 'tens' ? m.h + 1 : m.h, t2 = small === 'tens' ? m.t - 10 : m.t + 1, o2 = small === 'ones' ? m.o - 10 : m.o;
        return blocksStep(h2, t2, o2, last ? all : new Set([small === 'ones' ? 'tens' : 'hundreds']), last ? all : new Set()) + (last ? cap(`Together: ${h2 * 100 + t2 * 10 + o2}`) : '');
      }
      const lit = new Set(), labels = new Set();
      for (let i = 0; i <= k && i < n; i++) {
        const words = PLACE_WORDS.filter((p) => new RegExp('\\b' + p.slice(0, -1) + 's?\\b', 'i').test(steps[i]));
        if (i === k) words.forEach((w) => lit.add(w));
        words.forEach((w) => labels.add(w));
      }
      if (last) PLACE_WORDS.forEach((p) => labels.add(p));
      const total = m.h * 100 + m.t * 10 + m.o;
      return blocksStep(m.h, m.t, m.o, k < 0 ? new Set() : (last ? all : lit), k < 0 ? new Set() : labels) + (last ? cap(`Together: ${total}`) : '');
    }
    if (m.type === 'numberline') {
      const base = (i, v) => { if (sk === 'PV07') return i < 3 ? v : '?'; if (sk === 'F403') return i === 0 || i === m.marks - 1 ? v.toLocaleString('en-US') : ''; if (['PV11', 'PV13', 'PV14', 'AS09', 'AS10'].includes(sk)) return i === 0 || i === m.marks - 1 ? v : ''; if (sk === 'MU04') return i === 0 ? v : ''; if (m.hide !== undefined) return i === m.hide ? (last ? v : '?') : i > m.hide ? '' : v; return v; };
      if (sk === 'C101') return nlDraw(m, { label: base, arcs: k >= 0 ? [{ from: m.from + 3, to: m.from + 4, label: '+1', hl: true }] : [], hlVals: last ? [m.from + 4] : [] });
      const end = m.from + m.step * (m.marks - 1);
      if (sk === 'PV07') {
        const arcs = k >= 0 ? [0, 1, 2].map((i) => ({ from: m.from + i * m.step, to: m.from + (i + 1) * m.step, label: '+' + m.step, hl: i === 2 })) : [];
        return nlDraw(m, { label: (i, v) => (i === 3 && last ? v : base(i, v)), arcs, hlVals: last ? [m.from + 3 * m.step] : [] });
      }
      if (sk === 'PV11') {
        const target = m.from + m.arrowAt * m.step;
        const jumps = k < 0 ? 0 : k === 0 ? 1 : m.arrowAt;
        const arcs = Array.from({ length: jumps }, (_, i) => ({ from: m.from + i * m.step, to: m.from + (i + 1) * m.step, label: k === 0 ? '+' + m.step : String(i + 1) }));
        return nlDraw(m, { label: (i, v) => (last && i === m.arrowAt ? v : base(i, v)), arcs, arrow: target, hlVals: last ? [target] : [] }) + (k >= 1 ? cap(`${m.arrowAt} jumps of ${m.step}`) : '');
      }
      if (sk === 'PV13' || sk === 'PV14' || sk === 'F403') {
        const v = m.from + m.arrowAt * m.step, near = (v - m.from) < (end - v) ? m.from : end;
        const o = { label: base, arrow: k < 0 ? v : null, hlVals: k >= 0 ? [m.from, end] : [] };
        if (k >= 0) o.dots = [{ v, label: v.toLocaleString('en-US') }];
        if (k >= 1) { o.arcs = [{ from: v, to: near, hl: true, label: 'closer', word: true }]; o.hlVals = [near]; o.dots.push({ v: near, big: true }); }
        return nlDraw(m, o);
      }
      if (sk === 'AS09') {
        const a = m.from + m.arrowAt * m.step, b = nums(steps[0])[1];
        const o = { label: base, dots: [{ v: a, label: a }] };
        if (k >= 0) { o.arcs = [{ from: a, to: a + nums(steps[0])[0], hl: true, label: '+' + nums(steps[0])[0] }]; }
        if (k >= 1) { o.dots = [{ v: a + nums(steps[0])[0], label: a + nums(steps[0])[0], big: true }]; }
        return nlDraw(m, o) + (k >= 1 ? cap(`${a} + ${b} is the same as ${steps[1].match(/= (\d+)/)[1]} + ${steps[1].match(/= (\d+)\.?$/)[1]}`) : '');
      }
      if (sk === 'AS10') {
        const [h0, h1, h2] = m.hops;
        const arcs = [];
        if (k >= 0) arcs.push({ from: h0, to: h1, label: String(h1 - h0), hl: k === 0 });
        if (k >= 1) arcs.push({ from: h1, to: h2, label: String(h2 - h1), hl: k === 1, high: true });
        return nlDraw(m, { label: base, arcs, dots: [{ v: h0, label: h0 }, { v: h2, label: h2 }].concat(k >= 0 ? [{ v: h1, label: h1 }] : []) }) + (last ? cap(`${h1 - h0} + ${h2 - h1} = ${h2 - h0}`) : '');
      }
      if (sk === 'MU04') {
        const hops = k < 0 ? [] : m.hops;
        let prev = m.from;
        const arcs = hops.map((v) => { const a = { from: prev, to: v, label: String(v) }; prev = v; return a; });
        return nlDraw(m, { label: base, arcs, dots: last ? [{ v: m.hops[m.hops.length - 1], big: true }] : [] });
      }
      return numberLine(item, m);
    }
    if (m.type === 'tenframe') {
      if (sk === 'AS02') {
        const need = 10 - m.a;
        if (k < 0) return tenFramesStep(m.a, m.b, 0);
        if (k === 0) return tenFramesStep(m.a, m.b - need, need) + cap(`Move ${need} to fill the frame: ${m.a} + ${need} = 10`);
        return tenFramesStep(10, m.b - need, 0) + cap(`10 + ${m.b - need} = ${m.a + m.b}`);
      }
      // taking away: the ones counted back are crossed out (this used to be drawn as adding 0)
      if (item.op === '−') return tenFrames(m.a, 0, k >= 0 ? item.b : 0) + (k < 0 ? '' : cap(last ? `${m.a} − ${item.b} = ${m.a - item.b}` : `Start at ${m.a} and count back ${item.b}.`));
      if (k < 0) return tenFramesStep(m.a, m.b, 0);
      // counting on starts at the bigger number, in the picture as in Pip's words (test/count_on.test.js)
      const big = Math.max(m.a, m.b), small = Math.min(m.a, m.b);
      if (!last) return tenFramesStep(big, small, 0, true) + cap(`Start at ${big}, count on ${small}.`);
      return tenFramesStep(big, small, 0) + cap(`${m.a} + ${m.b} = ${m.a + m.b}`);
    }
    if (m.type === 'bar') {
      if (sk === 'WP05') {
        const strip = (t) => t.replace(/^Step \d+:\s*/, ''); const [a, b, ab] = nums(strip(steps[0])), [, c, res] = nums(strip(steps[1]));
        if (k <= 0) return `<div class="barm"><div><span class="${k < 0 ? 'unk' : 'whole found'}" style="flex:1">${k < 0 ? '?' : ab}</span></div><div><span class="p0" style="flex:${a}">${a}</span><span class="p1" style="flex:${b}">${b}</span></div></div>`;
        return `<div class="barm"><div><span class="whole" style="flex:1">${ab}</span></div><div><span class="found" style="flex:${res}">${res}</span><span class="gone-part" style="flex:${c}">${c}</span></div></div>` + cap(`Gave away ${c}: ${ab} − ${c} = ${res}`);
      }
      const ans = m.unknown === -1 ? m.whole : m.parts[m.unknown];
      if (!last) return barModel(m);
      const filled = { whole: m.whole, parts: m.parts, unknown: null };
      return barModel(filled).replace(m.unknown === -1 ? 'class="whole"' : `class="p${m.unknown}"`, m.unknown === -1 ? 'class="whole found"' : 'class="found"') + cap(`The missing number is ${ans}.`);
    }
    if (m.type === 'compareBar') {
      return `<div class="barm"><div><span class="whole" style="flex:${m.big}">${m.big}</span></div><div><span class="p0" style="flex:${m.small}">${m.small}</span><span class="${last ? 'found' : 'unk'}" style="flex:${m.big - m.small}">${last ? m.big - m.small : '?'}</span></div></div>`;
    }
    if (m.type === 'compare') {
      if (sk === 'AS16') {
        const [a, ra, b, rb] = nums(steps[0]);
        const lines = [`<div class="est"><span class="num">${a}</span><span class="arrow">→</span><span class="num chipn">${k >= 0 ? ra : '?'}</span></div>`, `<div class="est"><span class="num">${b}</span><span class="arrow">→</span><span class="num chipn">${k >= 0 ? rb : '?'}</span></div>`];
        if (k >= 1) lines.push(`<div class="est big num">${ra} + ${rb} = ${ra + rb}</div>`);
        if (k >= 2) lines.push(`<div class="est num">Exact: ${a + b} — close to ${ra + rb} ✓</div>`);
        return lines.join('');
      }
      const da = E.digits(m.a, 3), db = E.digits(m.b, 3);
      let pos = 0; while (pos < 2 && da[pos] === db[pos]) pos++;
      const sign = m.a > m.b ? '>' : m.a < m.b ? '<' : '=';
      return pvTable([{ n: m.a, hl: k >= 0 }, { n: m.b, hl: k >= 0 }], 3, k >= 0 ? pos : -1) + (k >= 0 ? cap(pos === 0 ? 'Hundreds first.' : `Hundreds are the same, so look at the ${PLACE_WORDS[pos]}.`) : '') + (last ? `<p class="prompt num">${m.a} ${sign} ${m.b}</p>` : '');
    }
    if (m.type === 'groups') {
      const showCount = k >= 0 && (last || n === 1);
      return `<div class="groups" aria-label="${m.g} groups of ${m.s}">${Array.from({ length: m.g }, (_, i) => `<div class="gcol">${grpHtml(m)}${showCount ? `<span class="arr-count num">${m.s * (i + 1)}</span>` : ''}</div>`).join('')}</div>`;
    }
    if (m.type === 'array') {
      if (sk === 'MU10') {
        const x = nums(steps[0])[1];
        if (k < 0) return arrayStep(9, x);
        if (k === 0) return arrayStep(10, x, { lit: 10 }) + cap(`10 groups of ${x} = ${10 * x}`);
        return arrayStep(10, x, { goneRow: 9 }) + cap(`Take one group away: ${10 * x} − ${x} = ${9 * x}`);
      }
      if (sk === 'MU11') {
        const x = nums(steps[1])[1];
        if (k < 0) return arrayStep(7, x);
        if (k === 0) return arrayStep(7, x, { gapAfter: 5 }) + cap('5 rows and 2 rows');
        if (k === 1) return arrayStep(7, x, { gapAfter: 5 }) + cap(`5 × ${x} = ${5 * x} and 2 × ${x} = ${2 * x}`);
        return arrayStep(7, x, { gapAfter: 5, count: true }) + cap(`${5 * x} + ${2 * x} = ${7 * x}`);
      }
      if (sk === 'MU05') {
        if (k <= 0) return arrayStep(m.cols, m.rows) + cap(`${m.cols} rows of ${m.rows}`);
        return arrayStep(m.rows, m.cols) + cap(`Turned: ${m.rows} rows of ${m.cols}. Same ${m.rows * m.cols} dots.`);
      }
      if (k < 0) return arrayStep(m.rows, m.cols, sk === 'MU13' ? { lit: 0 } : {});
      const lit = n <= 1 || last ? m.rows : Math.max(1, Math.ceil(m.rows * (k + 1) / n));
      return arrayStep(m.rows, m.cols, { lit, count: true }) + (last ? cap(`${m.rows} rows of ${m.cols} = ${m.rows * m.cols}`) : '');
    }
    if (m.type === 'pairs') return modelHtml(item, 4) + (k >= 0 ? cap(m.n % 2 ? 'One dot has no partner.' : 'Every dot has a partner.') : '');
    if (m.type === 'addlist') {
      const total = m.xs.reduce((a, b) => a + b, 0), P = total > 99 ? 3 : 2;
      const onesSum = m.xs.reduce((a, x) => a + (x % 10), 0), tensSum = m.xs.reduce((a, x) => a + Math.floor(x / 10) % 10, 0);
      const hl = k === 0 ? P - 1 : k === 1 ? P - 2 : -1;
      const rows = m.xs.map((x, i) => ({ n: x, op: i === m.xs.length - 1 ? '+' : '', hl: true })).concat([{ n: total, total: true, blank: !last }]);
      const notes = [];
      if (sk === 'C106') { // three one-digit numbers: make a ten first, no tens line
        const z = total - 10;
        return pvTable(rows, P, -1) + (k < 0 ? '' : cap('Make a ten first.') + cap(last ? `10 + ${z} = ${total}` : /\d+ \+ \d+ = 10/.exec(steps[0])[0]));
      }
      if (k >= 0) notes.push(`Ones: ${onesSum}`);
      if (k >= 1 && tensSum) notes.push(`Tens: ${tensSum} tens = ${tensSum * 10}`);
      if (last && tensSum) notes.push(`${tensSum * 10} + ${onesSum} = ${total}`);
      return pvTable(rows, P, hl) + (notes.length ? cap(notes.join(' · ')) : '');
    }
    if (m.type === 'complement') {
      const places = m.base === 100 ? 2 : 3, d = E.digits(m.n, places);
      const from = d.map((_, i) => (i < places - 1 ? 9 : 10));
      const res = d.map((x, i) => from[i] - x);
      const cell = (i, v) => `<td class="${k === i ? 'hl' : ''}">${v}</td>`;
      const shownRes = (i) => (k >= i || last ? `<span class="${k === i ? 'new' : ''}">${res[i]}</span>` : '&nbsp;');
      return `<p style="font-weight:800">All from 9, the last from 10:</p><table class="pv work-pv"><tr><td class="op">from</td>${from.map((v, i) => cell(i, `<span class="carry">${v}</span>`)).join('')}</tr><tr><td class="op">−</td>${d.map((v, i) => cell(i, v)).join('')}</tr><tr class="total"><td></td>${d.map((_, i) => cell(i, shownRes(i))).join('')}</tr></table>` + (last ? cap(`${m.base} − ${m.n} = ${m.base - m.n}`) : '');
    }
    return modelHtml(item, 4);
  }

  // Frames: Pip introduces the idea, poses the example, shows each step, then cheers.
  function lessonFrames(id, demo) {
    const c = C[id];
    const frames = [{ pose: 'wave', text: c.hook, idea: c.teach, visual: stepVisual(demo, -1) }];
    // Every Number Has a Friend (Phase 2): the skill's Number Friends picture, once, right after the hook
    if (NF_SKILL[id]) frames.push({ pose: 'point', text: NF_LINE[NF_SKILL[id]], visual: numberFriendsHtml(NF_SKILL[id], animLevel() === 'still'), friends: NF_SKILL[id] });
    frames.push({ pose: 'think', text: 'Let’s solve one together: ' + demo.prompt + (/[.?!]$/.test(demo.prompt) ? '' : '.') + ' Get your paper and pencil and write it down. Then we’ll work it out step by step.', visual: stepVisual(demo, -1) });
    const x = X && X.explain(demo), steps = x ? x.say : (demo.steps || []);
    // what the numbers mean, before any step
    if (x && x.meaning && x.meaning.length) frames.push({ pose: 'point', text: x.meaning.join(' '), visual: stepVisual(demo, -1) });
    steps.forEach((s, i) => frames.push({ pose: 'point', text: (steps.length > 1 && !/^Step \d/.test(s) ? `Step ${i + 1}: ` : '') + s, visual: stepVisual(demo, i) }));
    // check the answer another way
    if (x && x.check) frames.push({ pose: 'think', text: x.check, visual: stepVisual(demo, steps.length - 1) });
    frames.push({ pose: 'cheer', text: 'That’s how it works! Now it’s your turn.', visual: stepVisual(demo, steps.length - 1), history: c.history });
    // a question with no picture and nothing to write yet still shows its words
    frames.forEach((f) => { if (!String(f.visual || '').trim()) f.visual = `<p class="prompt">${escM(demo.prompt)}</p>`; });
    return frames;
  }

  const footerLinks = () => `<p class="hint-text" style="display:flex;gap:16px;flex-wrap:wrap"><button class="btn" style="min-height:44px" data-act="doc" data-to="privacy">Privacy notice</button><button class="btn" style="min-height:44px" data-act="doc" data-to="terms">Terms of use</button></p>`;
  let docReturn = 'welcome';

