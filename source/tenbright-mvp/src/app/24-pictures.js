  // ---------- models ----------
  // a number with no hundreds is told as tens and ones only: no empty hundreds place in the picture or its description
  const blocksLabel = (h, t, o) => (h ? `${h} hundreds, ` : '') + `${t} tens, ${o} ones`;
  function blocksHtml(h, t, o) {
    return `<div class="blocks" aria-label="${blocksLabel(h, t, o)}">
      ${h ? `<div class="bgroup">${'<span class="hund"></span>'.repeat(h)}</div>` : ''}
      <div class="bgroup">${'<span class="ten"></span>'.repeat(t)}</div>
      <div class="bgroup" style="max-width:60px">${'<span class="one"></span>'.repeat(o)}</div></div>`;
  }
  // tens and ones with some crossed out (taken away) or ringed (just moved over)
  function blocksTake(t, o, goneT, goneO, ringO) {
    const row = (cls, n, gone, ring) => Array.from({ length: n }, (_, i) => `<span class="${cls}${i >= n - gone ? ' gone-b' : ring && i >= n - ring ? ' ringed' : ''}"></span>`).join('');
    return `<div class="blocks" aria-label="${blocksLabel(0, t - goneT, o - goneO)}"><div class="bgroup">${row('ten', t, goneT)}</div><div class="bgroup" style="max-width:60px">${row('one', o, goneO, ringO)}</div></div>`;
  }
  // one heading over every digit; four-place tables show Th, H, T, O where the full words do not fit (style .pv4)
  const pvHeads = (names) => names.map((h) => (names.length > 3 ? `<span class="pl-full">${h}</span><span class="pl-short" aria-hidden="true" data-notr>${h === 'THOUSANDS' ? 'Th' : h[0]}</span>` : h));
  function pvTable(rows, places, hlPos) {
    const heads = pvHeads(['THOUSANDS', 'HUNDREDS', 'TENS', 'ONES'].slice(-Math.max(2, places)));
    return `<table class="pv${places > 3 ? ' pv4' : ''}"><tr><th><span class="sr-only">Sign</span></th>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr class="${r.total ? 'total' : ''}"><td class="op">${r.op || ''}</td>${E.digits(r.n, places).map((d, i) => `<td class="${hlPos === i && r.hl ? 'hl' : ''}">${r.blank ? '&nbsp;' : (i === 0 && d === 0 && places > 1 && r.n < Math.pow(10, places - 1) ? '&nbsp;' : d)}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  // ---------- pictures of what is being learned (owner's rule, Nov 27, 2026) ----------
  // story objects: Microsoft Fluent Emoji (MIT licence) plus a few drawn to match, in art/obj/; real US coins in art/coin-*.webp;
  // bills are cartoon banknotes (no realistic currency images). Pictures repeat only what the question says, so they are
  // hidden from screen readers (the question text carries the facts).
  const objImg = (key, cls, size) => `<img class="${cls || 'oi'}" src="art/obj/${key}.svg" alt="" ${size ? `width="${size}" height="${size}"` : ''} decoding="async" draggable="false">`;
  function billHtml(v) { return `<span class="bill"><img src="art/obj/bill.svg" alt="" decoding="async" draggable="false"><b>$${v}</b></span>`; }
  function sceneHtml(scene) {
    if (!scene || !scene.length) return '';
    const part = (p) => {
      if (p.op) return `<span class="sc-op">${p.op}</span>`;
      if (p.coins) return `<div class="sc-item">${coinsHtml(p.coins).replace(' role="img"', ' aria-hidden="true"').replace(/ aria-label="[^"]*"/, '')}</div>`;
      if (p.bills) return `<div class="sc-item"><div class="sc-bills">${p.bills.map(billHtml).join('')}</div></div>`;
      if (p.shares) return `<div class="sc-item">${sharesSvg(p.shares, p.mine)}</div>`;
      const n = p.n || 1, many = n > 10;
      const icons = many ? objImg(p.obj, 'oi big') + `<span class="sc-times">× ${n}</span>` : objImg(p.obj, n > 1 ? 'oi' : 'oi big').repeat(n);
      return `<div class="sc-item">${p.label ? `<span class="sc-label">${p.label}</span>` : ''}<div class="sc-objs${n > 5 && !many ? ' wrap' : ''}">${icons}</div>${p.tag ? `<span class="sc-tag">${esc(p.tag)}</span>` : ''}</div>`;
    };
    return `<div class="scene" aria-hidden="true" data-notr>${scene.map(part).join('')}</div>`;
  }
  // a share circle: T equal shares, the first "mine" filled
  function sharesSvg(T, mine) {
    const R = 46, c = 50; let g = '';
    for (let i = 0; i < T; i++) { const a0 = -Math.PI / 2 + i * 2 * Math.PI / T, a1 = a0 + 2 * Math.PI / T;
      g += `<path d="M${c} ${c} L${(c + R * Math.cos(a0)).toFixed(2)} ${(c + R * Math.sin(a0)).toFixed(2)} A${R} ${R} 0 ${T === 1 ? 1 : 0} 1 ${(c + R * Math.cos(a1)).toFixed(2)} ${(c + R * Math.sin(a1)).toFixed(2)} Z" fill="${i < mine ? '#F4A425' : '#FFF3DA'}" stroke="#1E2A3B" stroke-width="2.5"></path>`; }
    return `<svg width="100" height="100" viewBox="0 0 100 100" aria-hidden="true">${g}</svg>`;
  }
  // one group: the story's own things in a rounded box when they fit (12 or fewer), otherwise the usual dots
  const grpHtml = (m) => (m.obj && m.s <= 12 ? `<div class="grp og" style="--c:${Math.ceil(Math.sqrt(m.s))}">${objImg(m.obj, 'gi').repeat(m.s)}</div>` : `<div class="grp">${'<i></i>'.repeat(m.s)}</div>`);
  const objHero = (m) => (m && m.obj && m.type !== 'groups' && m.type !== 'trio' ? `<div class="obj-hero" aria-hidden="true">${objImg(m.obj, 'oi big')}</div>` : '') + (m && m.scene ? sceneHtml(m.scene) : '');
  function modelHtml(item, hint) { return objHero(item.model) + modelHtmlCore(item, hint); }
  function modelHtmlCore(item, hint) {
    const m = item.model;
    if (NEW_MODELS.has(m.type)) return newModel(item, hint, -1);
    if (m.type === 'tenframe' && m.remove) return tenFrames(m.a, 0);
    if (m.type === 'blocks') {
      const extra = item.skill === 'PV04' ? pvTable([{ n: item.highlight.n, hl: true }], 3, item.highlight.pos) : '';
      return extra + blocksHtml(m.h, m.t, m.o);
    }
    if (m.type === 'add' || m.type === 'sub') {
      const op = m.type === 'add' ? '+' : '−';
      let html = pvTable([{ n: m.a }, { n: m.b, op }, { n: 0, total: true, blank: true }], m.places);
      if (hint >= 2 && m.places === 2) {
        html += `<div class="row" style="gap:28px"><div>${blocksHtml(0, Math.floor(m.a / 10), m.a % 10)}</div><div>${blocksHtml(0, Math.floor(m.b / 10), m.b % 10)}</div></div>`;
      }
      return html;
    }
    if (m.type === 'compare') return pvTable([{ n: m.a }, { n: m.b }], 3);
    if (m.type === 'groups') return `<div class="groups" aria-label="${m.g} groups of ${m.s}">${Array.from({ length: m.g }, () => `${grpHtml(m)}`).join('')}</div>`;
    if (m.type === 'array') return `<div class="arr" style="--cols:${m.cols}" aria-label="${m.rows} rows of ${m.cols}">${'<i></i>'.repeat(m.rows * m.cols)}</div>`;
    if (m.type === 'complement') {
      const places = m.base === 100 ? 2 : 3;
      let html = pvTable([{ n: m.base - 1, op: '' }, { n: m.n, op: '−' }], places);
      html = `<p style="font-weight:800">Think of ${m.base} as ${m.base - 1} + 1:</p>` + html;
      if (hint >= 2) html += `<p style="font-weight:700">${E.digits(m.n, places).map((d, i) => (i < places - 1 ? `9 − ${d} = ${9 - d}` : `10 − ${d} = ${10 - d}`)).join(' · ')}</p>`;
      return html;
    }
    if (m.type === 'soroban') return sorobanHtml(session.soroban, true);
    if (m.type === 'numberline') return numberLine(item, m);
    if (m.type === 'tenframe') return tenFrames(m.a, m.b);
    if (m.type === 'bar') return (/^WP/.test(item.skill) && hint < 2) ? '<p class="hint-text" style="font-size:16px">Tap Hint for a picture of the story.</p>' : barModel(m);
    if (m.type === 'compareBar') return hint < 2 ? '<p class="hint-text" style="font-size:16px">Tap Hint for a picture of the story.</p>' : `<div class="barm"><div><span class="whole" style="flex:${m.big}">${m.big}</span></div><div><span class="p0" style="flex:${m.small}">${m.small}</span><span class="unk" style="flex:${m.big - m.small}">?</span></div></div>`;
    if (m.type === 'pairs') { const k = Math.ceil(m.n / 2); return `<div class="pairs" style="--p:${k}" aria-label="${m.n} dots in pairs">${Array.from({ length: m.n }, (_, i) => `<i class="${m.n % 2 && i === m.n - 1 ? 'odd' : ''}"></i>`).join('')}</div>`; }
    if (m.type === 'addlist') return pvTable(m.xs.map((x, i) => ({ n: x, op: i === m.xs.length - 1 ? '+' : '' })).concat([{ n: 0, total: true, blank: true }]), m.xs.reduce((s, x) => s + x, 0) > 99 ? 3 : 2);
    return '';
  }
  // a picture's labels stay 15 px or more on a phone, where the narrowest picture is 308 px wide: a drawing W units wide gets
  // letters of W x 0.049 units. A label near an edge moves inward, never outside the picture.
  const picFs = (W, least) => Math.max(least || 15, Math.ceil(W * 0.049));
  const txtW = (t, fs) => [...String(t)].reduce((a, c) => a + (/[.,:' ]/.test(c) ? .3 : c > '\u2e80' ? 1 : .6), 0) * fs;
  const inX = (x, t, fs, W) => { const h = txtW(t, fs) / 2 + 2; return h * 2 >= W ? W / 2 : Math.min(W - h, Math.max(h, x)); };
  function numberLine(item, m) {
    const W = 400, pad = 30, H = 96, fs = picFs(W), span = m.step * (m.marks - 1);
    const X = (v) => pad + ((v - m.from) / span) * (W - 2 * pad);
    const labelFor = (i) => {
      const v = m.from + i * m.step;
      if (item.skill === 'PV07') return i < 3 ? v : '?';
      if (item.skill === 'MU04') return i === 0 ? v : '';
      if (item.skill === 'AS10' || item.skill === 'AS09') return i === 0 || i === m.marks - 1 ? v : '';
      if (['PV11', 'PV13', 'PV14', 'F403'].includes(item.skill)) return i === 0 || i === m.marks - 1 ? v.toLocaleString('en-US') : '';
      if (m.hide !== undefined) return i === m.hide ? '?' : i > m.hide ? '' : v;
      return v;
    };
    let g = `<line x1="${pad}" y1="50" x2="${W - pad}" y2="50" stroke="var(--ink)" stroke-width="3"></line>`;
    for (let i = 0; i < m.marks; i++) { const x = X(m.from + i * m.step); g += `<line x1="${x}" y1="40" x2="${x}" y2="60" stroke="var(--ink)" stroke-width="2"></line>`; const l = labelFor(i); if (l !== '') g += `<text x="${inX(x, l, fs, W)}" y="84" text-anchor="middle" font-size="${fs}">${l}</text>`; }
    if (m.arrowAt !== null && m.arrowAt !== undefined) { const x = X(m.from + m.arrowAt * m.step); g += `<path d="M${x} 36 l-9 -16 h18 z" fill="var(--clue)"></path>`; }
    if (m.hops) { let prev = item.skill === 'MU04' ? m.from : null; m.hops.forEach((v) => { if (prev !== null) { const x1 = X(prev), x2 = X(v); g += `<path d="M${x1} 46 Q ${(x1 + x2) / 2} ${item.skill === 'AS10' ? 6 : 14} ${x2} 46" fill="none" stroke="var(--river)" stroke-width="3"></path>`; } else if (item.skill === 'AS10') { g += `<circle cx="${X(v)}" cy="50" r="6" fill="var(--lantern)"></circle><text x="${inX(X(v), v, fs, W)}" y="28" text-anchor="middle" font-size="${fs}" font-weight="700">${v}</text>`; } prev = v; }); if (item.skill === 'AS10') { const b = m.hops[m.hops.length - 1]; g += `<circle cx="${X(b)}" cy="50" r="6" fill="var(--lantern)"></circle><text x="${inX(X(b), b, fs, W)}" y="28" text-anchor="middle" font-size="${fs}">${b}</text>`; } }
    return `<svg class="nl" viewBox="0 0 ${W} ${H}" width="560" role="img" aria-label="Number line from ${m.from}">${g}</svg>`;
  }
  function tenFrames(a, b, remove) {
    const total = a + b, frames = Math.max(1, Math.ceil(total / 10));
    let k = 0, html = '';
    for (let f = 0; f < frames; f++) { let cells = ''; for (let c = 0; c < 10; c++) { const gone = remove && k >= a - remove && k < a; const cls = k < a ? (gone ? 'a x' : 'a') : k < total ? 'b' : ''; cells += `<i>${cls ? `<b class="${cls}"></b>` : ''}</i>`; k++; } html += `<div class="tf">${cells}</div>`; }
    return `<div class="row" aria-label="Ten-frames showing ${a}${b ? ' and ' + b : ''}${remove ? ', ' + remove + ' crossed out' : ''}">${html}</div>`;
  }
  function barModel(m) {
    const lab = (i, v) => (m.unknown === i ? '?' : v);
    return `<div class="barm" aria-label="Bar model"><div><span class="${m.unknown === -1 ? 'unk' : 'whole'}" style="flex:1">${m.unknown === -1 ? '?' : m.whole}</span></div><div>${m.parts.map((p, i) => `<span class="${m.unknown === i ? 'unk' : 'p' + i}" style="flex:${Math.max(p, 1)}">${lab(i, p)}</span>`).join('')}</div></div>`;
  }
  function sorobanHtml(vals, interactive) {
    const labels = ['H', 'T', 'O'];
    const rods = vals.map((v, r) => {
      const heavenOn = v >= 5, earth = v % 5;
      const earthBeads = [1, 2, 3, 4].map((k) => `<button class="bead ${k <= earth ? 'on' : ''}" data-act="earth" data-rod="${r}" data-k="${k}" aria-label="${labels[r]} rod, one-bead ${k}${k <= earth ? ', pushed up' : ''}" ${interactive ? '' : 'disabled'}></button>`);
      return `<div class="rod">
        <span class="rod-label">${['HUNDREDS', 'TENS', 'ONES'][r]}</span>
        <div class="heaven ${heavenOn ? 'on' : ''}"><button class="bead ${heavenOn ? 'on' : ''}" data-act="heaven" data-rod="${r}" aria-label="${labels[r]} rod, five-bead${heavenOn ? ', pushed down' : ''}" ${interactive ? '' : 'disabled'}></button></div>
        <div class="beam"></div>
        <div class="earth"><div class="earth-top">${earthBeads.slice(0, earth).join('')}</div><div style="flex:1"></div><div class="earth-top">${earthBeads.slice(earth).join('')}</div></div>
        <span class="rod-val num">${v}</span></div>`;
    }).join('');
    const total = vals[0] * 100 + vals[1] * 10 + vals[2];
    return `<div class="soroban${interactive ? ' tap' : ''}" role="group" aria-label="Soroban showing ${total}">${rods}</div><p class="sor-total">The soroban shows <span class="num">${total}</span></p>`;
  }

  // ---------- pictures for Grades 1, 4 and 5 ----------
  // Fractions in text are drawn stacked: "3/4" becomes a small top-over-bottom fraction.
  const fracHtml = (html) => String(html).replace(/(^|[^\d.\/])(\d+|\?)\/(\d+|\?)(?![\d\/])/g, (m0, pre, a, b) => `${pre}<span class="frac" aria-label="${a === '?' ? 'what' : a} over ${b === '?' ? 'what' : b}"><span>${a}</span><span>${b}</span></span>`);
  // text from lessons and the math engine is translated as whole sentences before it is drawn
  // a group in parentheses stays on one line
  const keepGroup = (h) => h.replace(/\(\d[\d +−×÷]*\)/g, '<span class="nw">$&</span>');
  const escM = (s) => (lang() === 'en' ? keepGroup(fracHtml(esc(s))) : `<span class="tr">${keepGroup(fracHtml(esc(T(s))))}</span>`);
  function fracBarsHtml(bars, reveal, takeOn) {
    return `<div class="fbars">${bars.map((b) => {
      const hidden = b.ask && !reveal;
      const whole = Math.max(1, Math.ceil(b.n / b.d));
      let row = '';
      for (let w = 0; w < whole; w++) {
        row += `<div class="fcells" style="grid-template-columns:repeat(${b.d},minmax(0,1fr))">${Array.from({ length: b.d }, (_, i) => {
          const k = w * b.d + i, on = !hidden && k < b.n, tk = takeOn && b.take && k >= b.n - b.take && k < b.n;
          return `<i class="${tk ? 'take' : on ? 'on' : ''}"></i>`;
        }).join('')}</div>`;
      }
      return `<div class="fbar" role="img" aria-label="${b.d === 1 && !hidden && b.n >= 1 ? (whole > 1 ? whole + ' whole bars' : 'A whole bar') + ', all shaded' : `${whole > 1 ? whole + ' bars' : 'A bar'} cut into ${b.d} equal parts each, ${hidden ? 'unknown number' : b.n} shaded`}"><div class="fwholes">${row}</div><span class="flabel num">${fracHtml(b.lab && !reveal ? b.lab : hidden ? '?/' + b.d : b.take && takeOn ? (reveal ? (b.n - b.take) + '/' + b.d : '?/' + b.d) : b.n + '/' + b.d)}</span></div>`;
    }).join('')}</div>`;
  }
  function fracLineHtml(m, jumps, reveal) {
    const W = 400, pad = 30, X = (i) => pad + (i / m.d) * (W - 2 * pad);
    let g = `<line x1="${pad}" y1="62" x2="${W - pad}" y2="62" stroke="var(--ink)" stroke-width="3"></line>`;
    for (let i = 0; i <= m.d; i++) g += `<line x1="${X(i)}" y1="50" x2="${X(i)}" y2="74" stroke="var(--ink)" stroke-width="2"></line>`;
    g += `<text x="${X(0)}" y="104" text-anchor="middle" font-size="22">0</text><text x="${X(m.d)}" y="104" text-anchor="middle" font-size="22">1</text>`;
    for (let i = 0; i < jumps; i++) g += `<path d="M${X(i)} 58 Q ${(X(i) + X(i + 1)) / 2} 22 ${X(i + 1)} 58" fill="none" stroke="var(--river)" stroke-width="3"></path><text x="${(X(i) + X(i + 1)) / 2}" y="30" text-anchor="middle" font-size="20" class="nl-arc">${i + 1}</text>`;
    g += `<path d="M${X(m.at)} 46 l-9 -16 h18 z" fill="var(--clue)"></path>`;
    if (reveal) g += `<text x="${X(m.at)}" y="104" text-anchor="middle" font-size="22" class="nl-hl">${m.at}/${m.d}</text>`;
    return `<svg class="nl" viewBox="0 0 ${W} 116" width="560" role="img" aria-label="Number line from 0 to 1 in ${m.d} equal jumps">${g}</svg>`;
  }
  const BIG_PLACES = ['HUNDRED THOUSANDS', 'TEN THOUSANDS', 'THOUSANDS', 'HUNDREDS', 'TENS', 'ONES'];
  function pvBigHtml(rows, hlPos) {
    const len = Math.max(...rows.map((n) => String(n).length));
    const heads = BIG_PLACES.slice(6 - len), shortOf = (h) => (/^HUNDRED/.test(h) ? 'H' : /^TEN/.test(h) ? 'T' : 'O');
    const periods = len > 3 ? `<tr class="pv-periods"><th colspan="${len - 3}" class="pv-per">THOUSANDS</th><th colspan="3" class="pv-per comma">ONES</th></tr>` : '';
    return `<div class="table-wrap" tabindex="0" role="region" aria-label="Place value chart"><table class="pv pvbig">${periods}<tr>${heads.map((h, i) => `<th class="${i === len - 4 ? 'comma' : ''}"><span class="pl-full">${h}</span><span class="pl-short" aria-hidden="true">${shortOf(h)}</span></th>`).join('')}</tr>${rows.map((n) => { const s = String(n).padStart(len, ' '); return `<tr>${s.split('').map((c, i) => `<td class="${hlPos === i ? 'hl' : ''} ${i === len - 4 ? 'comma' : ''}">${c === ' ' ? '' : c}</td>`).join('')}</tr>`; }).join('')}</table></div>`;
  }
  function pvDecHtml(strs, hlPos) {
    const heads = ['ONES', '', 'TENTHS', 'HUNDREDTHS', 'THOUSANDTHS'], short = ['O', '', '1/10', '1/100', '1/1000'];
    return `<div class="table-wrap" tabindex="0" role="region" aria-label="Place value chart"><table class="pv pvdec"><tr>${heads.map((h, i) => `<th>${h ? `<span class="pl-full">${h}</span><span class="pl-short" aria-hidden="true" data-notr>${short[i]}</span>` : ''}</th>`).join('')}</tr>${strs.map((s) => { const [w, f = ''] = s.split('.'); const fr = f.padEnd(3, ' '); return `<tr><td>${w}</td><td class="pt">.</td>${fr.split('').map((c, i) => `<td class="${hlPos === i ? 'hl' : ''}">${c === ' ' ? '<span class="pad0">0</span>' : c}</td>`).join('')}</tr>`; }).join('')}</table></div>`;
  }
  // area model: rows × cols with the products filled in once a step names them
  function areaHtml(m, steps, upto) {
    const filled = (rv, cv) => { for (let i = 0; i <= upto && i < steps.length; i++) { const s = steps[i]; if (s.indexOf(rv + ' × ' + cv + ' = ') >= 0 || s.indexOf(cv + ' × ' + rv + ' = ') >= 0) return true; } return false; };
    const colW = m.cols.map((c) => Math.max(1, Math.log10(c + 1)));
    return `<div class="area" role="img" aria-label="Area model, ${m.rows.join(' and ')} by ${m.cols.join(' and ')}"><div class="area-row head"><span class="area-lab"></span>${m.cols.map((c, j) => `<span class="area-lab num" style="flex:${colW[j]}">${c}</span>`).join('')}</div>${m.rows.map((rv) => `<div class="area-row"><span class="area-lab num">${rv}</span>${m.cols.map((cv, j) => { const on = filled(rv, cv); return `<span class="area-cell num ${on ? 'on' : ''}" style="flex:${colW[j]}">${on ? (rv * cv).toLocaleString('en-US') : ''}</span>`; }).join('')}</div>`).join('')}</div>`;
  }
  function divGroupsHtml(m, stage) {
    // stage 0: groups drawn; stage 1: leftovers lit
    const groups = Array.from({ length: m.groups }, () => `<div class="grp dg">${'<i></i>'.repeat(m.each)}</div>`).join('');
    if (!m.left) return `<div class="groups" aria-label="${m.groups} groups of ${m.each}">${groups}</div>`; // nothing left over: no empty box
    return `<div class="groups" aria-label="${m.groups} groups of ${m.each}, ${m.left} left over">${groups}<div class="left ${stage >= 1 ? 'lit' : ''}">${'<i></i>'.repeat(m.left)}<span>left over</span></div></div>`;
  }
  function timesBarHtml(m) {
    const unit = m.unit === '?' ? '?' : m.unit;
    return `<div class="barm times" aria-label="One amount and ${m.k} times as much"><div><span class="p0" style="flex:0 0 ${100 / m.k}%">${unit}</span></div><div>${Array.from({ length: m.k }, () => `<span class="p1" style="flex:1">${unit}</span>`).join('')}</div>${m.total ? `<p class="cap">Total: ${m.total}</p>` : ''}</div>`;
  }
  function decGridHtml(n, label) {
    return `<div class="dgrid-wrap"><div class="dgrid" role="img" aria-label="${n} hundredths shaded">${Array.from({ length: 100 }, (_, i) => { const col = i % 10, row = Math.floor(i / 10), idx = col * 10 + row; return `<i class="${idx < n ? 'on' : ''}"></i>`; }).join('')}</div>${label ? `<span class="flabel num">${label}</span>` : ''}</div>`;
  }
  function decColHtml(m, reveal) {
    const w = Math.max(m.a.length, m.b.length, m.res.length);
    const row = (s, op) => `<tr><td class="op">${op || ''}</td>${s.padStart(w, ' ').split('').map((c) => `<td class="${c === '.' ? 'pt' : ''}">${c === ' ' ? '' : c}</td>`).join('')}</tr>`;
    return `<table class="pv deccol">${row(m.a)}${row(m.b, m.op)}<tr class="total"><td></td>${m.res.padStart(w, ' ').split('').map((c) => `<td class="${c === '.' ? 'pt' : ''}">${reveal && c !== ' ' ? `<span class="new">${c}</span>` : (c === '.' ? '.' : '&nbsp;')}</td>`).join('')}</tr></table>`;
  }
  function volumeHtml(m, lit) {
    const layer = (on) => `<div class="vlayer ${on ? 'on' : ''}" style="grid-template-columns:repeat(${m.l},14px)">${'<i></i>'.repeat(m.l * m.w)}</div>`;
    return `<div class="volume" role="img" aria-label="Box ${m.l} by ${m.w} by ${m.h} cubes">${Array.from({ length: m.h }, (_, i) => layer(i < lit)).reverse().join('')}<span class="cap">${m.h} layers of ${m.l} × ${m.w}</span></div>`;
  }
  function fracAreaHtml(m, stage) {
    const cells = [];
    for (let r = 0; r < m.d; r++) for (let c = 0; c < m.b; c++) { const A = c < m.a, B = r < m.c; cells.push(`<i class="${A && B && stage >= 1 ? 'both' : A ? 'ca' : ''} ${B && stage >= 0 ? 'rb' : ''}"></i>`); }
    return `<div class="farea-wrap"><div class="farea" style="grid-template-columns:repeat(${m.b},1fr);grid-template-rows:repeat(${m.d},1fr)" role="img" aria-label="Square split into ${m.b} columns and ${m.d} rows">${cells.join('')}</div>${stage >= 1 ? `<span class="cap">${m.a * m.c} of ${m.b * m.d} small pieces are in both</span>` : ''}</div>`;
  }
  const pairSumHtml = (m) => `<div class="balance" role="img" aria-label="Balance: ${m.a} + ${m.b} and ${m.c} + ${m.d}"><span class="pan num">${m.a} + ${m.b}</span><span class="eq">=</span><span class="pan num">${m.c} + ${m.d}</span></div>`;
  // What the child puts on paper first (content review V9, Dec 23, 2026). A question with a number sentence is written down.
  // A story is drawn. A question about a picture (a clock, a graph, a shape) has nothing to copy, so it gets no card.
  let onPaper = false; // true while a worksheet or cheat sheet is drawn: screen-only cards stay off the page
  const NSENT = /(?:\(\s*)?(?:\$?\d[\d,]*(?:\.\d+)?(?:\/\d+)?|\?)(?:\s*\))?(?:\s*[+−×÷=]\s*(?:\(\s*)?(?:\$?\d[\d,]*(?:\.\d+)?(?:\/\d+)?|\?(?:\/\d+)?)(?:\s*\))?)+/;
  const hasMath = (t) => { const m = NSENT.exec(String(t)); return !!m && /[+−×÷=]/.test(m[0]); };
  function paperProblem(item) {
    if (item.skill === 'EX01' || /Do not work it out\./.test(item.prompt)) return ''; // the question asks for thinking, not a sum to copy
    if (item.signs) return `${item.a}  ⬚  ${item.b}`;
    const p = String(item.prompt), m = hasMath(p) && NSENT.exec(p);
    if (!m) return '';
    const words = p.replace(/\d+|[+−×÷=?().,\/]/g, ' ').trim().split(/\s+/).filter((w) => w.length > 2).length;
    return words > 6 ? m[0].trim() : p; // a long question: only its number sentence
  }
  const isStory = (item) => !/^(GE|MS10|TM|EX)/.test(item.skill) && !(item.model && WB_PIC.has(item.model.type)) && /[.!?]\s+\S/.test(item.prompt) && (item.prompt.match(/\d+/g) || []).length > 1;
  const paperKind = (item) => (paperProblem(item) ? 'math' : isStory(item) ? 'story' : '');
  function paperCard(item) {
    const kind = onPaper ? '' : paperKind(item);
    if (!kind) return '';
    return kind === 'math' ? `<div class="paper-sheet"><span class="paper-tag">Write it on your paper</span><ol><li class="ptitle">${escM(paperProblem(item))}</li></ol></div>`
      : '<div class="paper-sheet"><span class="paper-tag">On your paper</span><ol><li class="ptitle">Draw the story on your paper.</li></ol></div>';
  }
  // the number sentence and the steps with numbers to write; a step that is only words stays in Pip's bubble
  function paperHtml(item, k) {
    if (onPaper) return '';
    const steps = item.steps || [], title = paperProblem(item), lines = title ? [`<li class="ptitle">${escM(title)}</li>`] : [];
    for (let i = 0; i <= k && i < steps.length; i++) if (hasMath(steps[i])) lines.push(`<li class="${i === k ? 'now' : ''}">${escM(steps[i])}</li>`);
    if (!lines.length) return '';
    return `<div class="paper-sheet" aria-label="What to write on paper"><span class="paper-tag">On your paper</span><ol>${lines.join('')}</ol></div>`;
  }
  // a picture box, or nothing when the question has no picture
  const modelBox = (html) => (html.trim() ? `<div class="model">${html}</div>` : '');
  const NEW_MODELS = new Set(['trio', 'twopies', 'estimate', 'twounits', 'tri', 'twopat', 'bond', 'flat', 'solid', 'thing', 'compose', 'protractor', 'ribbons', 'clips', 'quad', 'sym', 'shares', 'jug', 'angle1', 'lines', 'tally', 'bargraph', 'picto', 'convtable', 'lineplot', 'priceline', 'ruler', 'lengths', 'rect', 'shape', 'angle', 'grid', 'coins', 'clock', 'clock2', 'pairsum', 'compare2', 'fracbar', 'fracline', 'pvbig', 'pvbig2', 'area', 'divgroups', 'timesbar', 'decgrid', 'decgrid2', 'pvdec', 'pvdec2', 'deccol', 'paper', 'fracarea', 'volume']);
  // the picture in the practice screen (k = -1: nothing solved yet)
  // ---------- Phase 7: measuring and shapes ----------
  // pictures use the app's ink colors; each description gives what the picture shows, in words (the grid says where
  // the star is, so a child using a screen reader can answer: owner's decision, Nov 26, 2026)
  const INK = '#1E2A3B', unitAb = (cm) => (cm ? 'cm' : 'in'); // the screen translator handles "{N} cm" and "{N} in"
  const svgT = (x, y, t, size, extra) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size || 18}" font-weight="800" fill="${INK}" ${extra || ''}>${t}</text>`;
  // a quadrilateral with its marks: small squares at right angles, ticks on sides of the same length
  function quadHtml(m) {
    const P = { para: [[70, 40], [235, 40], [190, 160], [25, 160]], square: [[60, 30], [200, 30], [200, 170], [60, 170]], rectangle: [[30, 50], [230, 50], [230, 150], [30, 150]], rhombus: [[130, 20], [215, 100], [130, 180], [45, 100]], trapezoid: [[80, 40], [180, 40], [235, 160], [25, 160]] }[m.kind];
    let g = `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="#F7C6D4" stroke="${INK}" stroke-width="5" stroke-linejoin="round"></polygon>`;
    const tick = (a, b, n) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, tx = dx / L, ty = dy / L; let t = ''; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 7; t += `<line x1="${(mx + o * tx - 9 * nx).toFixed(1)}" y1="${(my + o * ty - 9 * ny).toFixed(1)}" x2="${(mx + o * tx + 9 * nx).toFixed(1)}" y2="${(my + o * ty + 9 * ny).toFixed(1)}" stroke="#1F5FBF" stroke-width="3"></line>`; } return t; };
    const sides = [0, 1, 2, 3].map((i) => [P[i], P[(i + 1) % 4]]);
    if (m.kind === 'square' || m.kind === 'rhombus') sides.forEach(([a, b]) => { g += tick(a, b, 1); });
    if (m.kind === 'rectangle' || m.kind === 'para') sides.forEach(([a, b], i) => { g += tick(a, b, i % 2 ? 2 : 1); });
    if (m.kind === 'square' || m.kind === 'rectangle') P.forEach((p, i) => { const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1; g += `<path d="M${p[0] + 16 * sx} ${p[1]} V${p[1] + 16 * sy} H${p[0]}" fill="none" stroke="#1F5FBF" stroke-width="3"></path>`; });
    const label = { square: 'A quadrilateral with 4 sides of the same length and 4 square corners.', rectangle: 'A quadrilateral with opposite sides of the same length and 4 square corners.', rhombus: 'A quadrilateral with 4 sides of the same length and no square corners.', trapezoid: 'A quadrilateral with one pair of parallel sides.', para: 'A quadrilateral with 2 pairs of parallel sides and no square corners.' }[m.kind];
    return `<svg class="mpic sq" viewBox="0 0 260 200" role="img" data-notr aria-label="${esc(T(label))}">${g}</svg>`;
  }
  // ---------- Shape Families (Dec 1, 2026): pictures from the shape engine (src/shapes.js, window.TBShapes) ----------
  // Each description says what the picture shows in words (sides, corners, faces), so a child using a screen reader can
  // answer; the sentences are short translated pieces, like the coins' and the graphs'.
  const SHP = window.TBShapes;
  const FLAT_SAY = { circle: 'A round shape with no corners.', oval: 'A stretched round shape with no corners.', semicircle: 'A shape with 1 curved side, 1 straight side and 2 corners.', square: 'A shape with 4 straight sides of the same length and 4 square corners.', rectangle: 'A shape with 4 straight sides and 4 square corners. 2 sides are longer.', trapezoid: 'A shape with 4 straight sides. Only 2 of them go the same way.' };
  function flatSay(id) {
    const D = SHP.SHAPES_2D[id];
    return T(FLAT_SAY[id] || 'A shape with {N} straight sides and {N} corners.'.replace('{N}', D.sides).replace('{N}', D.vertices)) + (D.irregular ? ' ' + T('The sides have different lengths.') : '');
  }
  function flatHtml(m) {
    const svg = SHP.svg2d(m.id, { color: m.color, rot: m.rot, variant: m.variant, marks: m.marks });
    return svg.replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(flatSay(m.id))}" `).replace(' aria-hidden="true"', '');
  }
  const SOLID_SAY = { sphere: 'A round solid like a ball, with no flat faces.', hemisphere: 'Half of a ball: 1 flat circle face and a curved side.', cylinder: 'A solid with 2 flat circle faces and a curved side.', cone: 'A solid with 1 flat circle face. Its curved side comes to a point.', cube: 'Every face is a square.', cuboid: 'The faces are rectangles.', triprism: '2 of the faces are triangles. The others are rectangles.', squarepyramid: 'The bottom is a square. The other faces are triangles that meet at a point.', tripyramid: 'Every face is a triangle.', hexprism: '2 of the faces are hexagons. The others are rectangles.', pentpyramid: 'The bottom is a pentagon. The other faces are triangles that meet at a point.', octahedron: 'Every face is a triangle.' };
  function solidSay(id) {
    const D = SHP.SHAPES_3D[id];
    if (D.curved) return T(SOLID_SAY[id]);
    return T('A solid with {N} flat faces, {N} edges and {N} corners.'.replace('{N}', D.faces).replace('{N}', D.edges).replace('{N}', D.vertices)) + ' ' + T(SOLID_SAY[id]);
  }
  function solidHtml(m) {
    const svg = SHP.svg3d(m.id, { color: m.color, show: m.show || { hidden: true }, highlight: m.hl });
    return svg.replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(solidSay(m.id))}" `).replace(' aria-hidden="true"', '');
  }
  function thingHtml(m) {
    const O = SHP.OBJECTS[m.id];
    return SHP.svgObject(m.id, {}).replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(T('A picture of ' + (/^[aeiou]/.test(O.name) ? 'an ' : 'a ') + O.name + '.'))}" `).replace(' aria-hidden="true"', '');
  }
  function composeHtml(m) {
    const C = SHP.COMPOSE[m.id], same = C.piece === C.whole, piece = (same ? 'small ' : '') + C.piece, whole = (same ? 'big ' : '') + C.whole;
    const say = m.placed >= C.n ? T('{N} ' + SHP.SHAPES_2D[C.piece].plural + ' fit together with no gaps.').replace('{N}', C.n) : T('The outline of a ' + whole + ', with 1 ' + piece + ' inside it.');
    return SHP.svgCompose(m.id, m.placed, {}).replace('<svg ', `<svg class="mpic sq shp" role="img" data-notr aria-label="${esc(say)}" `).replace(' aria-hidden="true"', '');
  }
  // a shape with (for Yes/No questions) a dashed line: through the middle, or off to one side
  function symHtml(m) {
    const cx = 130, cy = 105, reg = (n, R, rot) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; });
    const pts = { square: [[60, 35], [200, 35], [200, 175], [60, 175]], rectangle: [[25, 55], [235, 55], [235, 155], [25, 155]], parallelogram: [[70, 50], [235, 50], [190, 160], [25, 160]], triangle: reg(3, 90, -90).map(([x, y]) => [x, y + 15]), hexagon: reg(6, 85, -90), pentagon: reg(5, 88, -90).map(([x, y]) => [x, y + 6]) }[m.kind];
    let g = `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="#CFE6FF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"></polygon>`;
    if (m.line) { const x = m.line === 'yes' ? cx : cx - 48; g += `<line x1="${x}" y1="8" x2="${x}" y2="202" stroke="#B3261E" stroke-width="4" stroke-dasharray="10 8"></line>`; }
    const name = { square: 'A square.', rectangle: 'A rectangle that is not a square.', parallelogram: 'A slanted quadrilateral with no square corners.', triangle: 'A triangle with 3 sides of the same length.', hexagon: 'A hexagon with 6 sides of the same length.', pentagon: 'A pentagon with 5 sides of the same length.' }[m.kind];
    const label = T(name) + (m.line ? ' ' + T(m.line === 'yes' ? 'A dashed line goes down the middle.' : 'A dashed line goes down the shape, to one side of the middle.') : '');
    return `<svg class="mpic sq" viewBox="0 0 260 210" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // a protractor drawn large enough to read: marks every 10 degrees, an outer row (0 on the right) and an inner row (0 on
  // the left), and the two sides of the angle from the center. The description says where each side points on the outer
  // row, as the ruler's says where an object starts and ends.
  function protractorHtml(m) {
    const cx = 230, cy = 230, R = 200, rad = (d) => d * Math.PI / 180, P = (d, r) => [cx + r * Math.cos(rad(d)), cy - r * Math.sin(rad(d))];
    let g = `<path d="M${cx - R} ${cy} A${R} ${R} 0 0 1 ${cx + R} ${cy} Z" fill="#FFF6D6" stroke="${INK}" stroke-width="3"></path>`;
    for (let d = 0; d <= 180; d += 5) { const big = d % 10 === 0, [x1, y1] = P(d, R), [x2, y2] = P(d, R - (big ? 18 : 9)); g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${INK}" stroke-width="${big ? 2 : 1}"></line>`; }
    // the sides first, then the numbers with a light outline, so a side never hides the number it points at
    [m.s, m.e].forEach((d, i) => { const [x, y] = P(d, R + 14); g += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${i ? '#1F5FBF' : '#B3261E'}" stroke-width="5" stroke-linecap="round"></line>`; });
    const halo = 'stroke="#FFF6D6" stroke-width="3" paint-order="stroke"';
    for (let d = 0; d <= 180; d += 10) { const up = d % 180 ? 0 : 12, [ox, oy] = P(d, R - 29).map((v, i) => v - i * up), [ix, iy] = P(d, R - 62).map((v, i) => v - i * up); /* 0 and 180 sit above the base line, not on it */ g += svgT(ox.toFixed(1), (oy + 6).toFixed(1), d, 18, halo) + `<text x="${ix.toFixed(1)}" y="${(iy + 5).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="700" fill="#3C4654" ${halo}>${180 - d}</text>`; }
    g += `<circle cx="${cx}" cy="${cy}" r="6" fill="${INK}"></circle>`;
    const label = T('A protractor with an outer row and an inner row of numbers.') + dataSep() + (m.s === 0 ? T('One side lies on 0 of the outer row.') : T('One side points at ' + m.s + ' on the outer row.')) + dataSep() + T('The other side points at ' + m.e + ' on the outer row.');
    return `<svg class="mpic prot" viewBox="14 6 432 240" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // ---------- Grade 1 measuring (Dec 1, 2026) ----------
  const RIB_COL = { red: '#C0392B', blue: '#1F5FBF', green: '#1F8A5B' };
  // three ribbons lined up at the left, each made of squares so the length can be counted
  function ribbonsHtml(m) {
    const u = 32, x0 = 10;
    let g = `<line x1="${x0}" y1="4" x2="${x0}" y2="${m.rib.length * 52 + 4}" stroke="${INK}" stroke-width="3"></line>`;
    m.rib.forEach((rb, i) => { const y = 12 + i * 52; for (let k = 0; k < rb.n; k++) g += `<rect x="${x0 + 2 + k * u}" y="${y}" width="${u - 2}" height="32" rx="4" fill="${RIB_COL[rb.c]}" stroke="#FFFFFF" stroke-width="1.5"></rect>`; });
    const label = [T('Three ribbons lined up at one end.')].concat(m.rib.map((rb) => T('The ' + rb.c + ' ribbon is ' + rb.n + ' squares long.'))).join(dataSep());
    return `<svg class="mpic" viewBox="0 0 ${x0 + 10 * u + 12} ${m.rib.length * 52 + 10}" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // an object with paper clips laid end to end under it, from its left end to its right end
  function clipsHtml(m) {
    const cw = 34, x0 = 14, W = m.n * cw;
    const clip = (x) => `<path d="M${x + 4} 92 h24 a6 6 0 0 1 0 12 h-20 a4 4 0 0 1 0 -8 h16" fill="none" stroke="#5A6472" stroke-width="2.5" stroke-linecap="round"></path>`;
    // the object ends exactly where the last clip ends (a pencil's tip is part of its length)
    const tip = m.thing === 'pencil' ? 22 : 0;
    let g = `<rect x="${x0}" y="22" width="${W - tip}" height="${m.thing === 'ribbon' ? 18 : 26}" rx="${m.thing === 'ribbon' ? 4 : 12}" fill="${{ pencil: '#F4C542', crayon: '#2D6FD1', ribbon: '#C0392B' }[m.thing]}" stroke="${INK}" stroke-width="2.5"></rect>`;
    if (tip) g += `<path d="M${x0 + W - tip} 22 l${tip} 13 l-${tip} 13 Z" fill="#F6E1B8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"></path>`;
    g += `<line x1="${x0}" y1="12" x2="${x0}" y2="112" stroke="#9AA6B8" stroke-dasharray="4 4"></line><line x1="${x0 + W}" y1="12" x2="${x0 + W}" y2="112" stroke="#9AA6B8" stroke-dasharray="4 4"></line>`;
    for (let k = 0; k < m.n; k++) g += clip(x0 + k * cw);
    const label = T('A ' + m.thing + ' with paper clips laid end to end under it, from one end to the other.');
    return `<svg class="mpic" viewBox="0 0 ${x0 + W + 40} 120" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // ---------- Shapes and measuring, Dec 1, 2026 (fourth slice) ----------
  // a circle or rectangle cut into 2, 3 or 4 parts; unequal cuts are clearly unequal
  // the number bond (Every Number Has a Friend, Dec 11, 2026): the whole above, two parts below; the unknown circle shows
  // "?" until the last step of a worked example. The question carries the numbers; the label says the same for screen readers.
  function bondHtml(m, reveal) {
    const [p, o] = m.parts, hideW = m.hide === 'w' && !reveal, hideO = m.hide === 1 && !reveal;
    const label = hideW ? T('A number bond. The parts are ' + p + ' and ' + o + '. The whole is missing.') : hideO ? T('A number bond. The whole is ' + m.whole + '. One part is ' + p + '. The other part is missing.') : T('A number bond. The whole is ' + m.whole + '. The parts are ' + p + ' and ' + o + '.');
    const circ = (cx, cy, r, fill, v, fs) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="4"></circle><text x="${cx}" y="${cy + fs / 3}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${INK}">${v}</text>`;
    return `<svg class="mpic bond-svg" viewBox="0 0 260 200" role="img" aria-label="${esc(label)}" data-notr><line x1="130" y1="58" x2="62" y2="140" stroke="${INK}" stroke-width="4"></line><line x1="130" y1="58" x2="198" y2="140" stroke="${INK}" stroke-width="4"></line>${circ(130, 50, 40, '#FFF3D6', hideW ? '?' : m.whole, 32)}${circ(62, 150, 36, '#E6F2FF', p, 30)}${circ(198, 150, 36, '#E6F2FF', hideO ? '?' : o, 30)}</svg>`;
  }
  function sharesHtml(m) {
    const cut = m.equal ? Array.from({ length: m.n }, () => 1 / m.n) : ({ 2: [0.32, 0.68], 3: [0.18, 0.32, 0.5], 4: [0.12, 0.2, 0.3, 0.38] })[m.n];
    const fill = ['#FFE7A8', '#CFE6FF', '#CDEBDD', '#F7C6D4'];
    let g = '';
    if (m.shape === 'circle') {
      const cx = 110, cy = 110, R = 92; let a0 = -90;
      cut.forEach((f, i) => { const a1 = a0 + f * 360, p = (a) => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)].map((v) => v.toFixed(1)).join(' '); g += `<path d="M${cx} ${cy} L${p(a0)} A${R} ${R} 0 ${f > 0.5 ? 1 : 0} 1 ${p(a1)} Z" fill="${fill[i]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"></path>`; a0 = a1; });
      return `<svg class="mpic sq" viewBox="0 0 220 220" role="img" aria-label="${esc(T(m.equal ? 'A circle cut into ' + m.n + ' parts that are all the same size.' : 'A circle cut into ' + m.n + ' parts that are not the same size.'))}" data-notr>${g}</svg>`;
    }
    const W = 300, H = 150; let x = 10;
    cut.forEach((f, i) => { g += `<rect x="${x.toFixed(1)}" y="10" width="${(f * W).toFixed(1)}" height="${H}" fill="${fill[i]}" stroke="${INK}" stroke-width="4"></rect>`; x += f * W; });
    return `<svg class="mpic" viewBox="0 0 320 170" role="img" aria-label="${esc(T(m.equal ? 'A rectangle cut into ' + m.n + ' parts that are all the same size.' : 'A rectangle cut into ' + m.n + ' parts that are not the same size.'))}" data-notr>${g}</svg>`;
  }
  // a jug marked in liters from 0 to max, with water up to a mark
  function jugHtml(m) {
    const top = 20, bot = 260, x0 = 80, w = 130, Y = (v) => bot - (v / m.max) * (bot - top);
    let g = `<rect x="${x0}" y="${Y(m.level)}" width="${w}" height="${bot - Y(m.level)}" fill="#7EC3FF"></rect><path d="M${x0} ${top - 6} V${bot} H${x0 + w} V${top - 6}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"></path><path d="M${x0 + w} ${top + 30} q36 0 36 40 q0 40 -36 40" fill="none" stroke="${INK}" stroke-width="5"></path>`;
    for (let v = 1; v <= m.max; v++) g += `<line x1="${x0}" y1="${Y(v)}" x2="${x0 + (v % 2 ? 18 : 30)}" y2="${Y(v)}" stroke="${INK}" stroke-width="3"></line>` + (v % 2 ? '' : svgT(x0 - 26, Y(v) + 6, v, 18));
    g += svgT(x0 - 26, bot + 6, 0, 18) + svgT(x0 + w / 2, bot + 30, esc(T('liters')), 18);
    return `<svg class="mpic sq" viewBox="0 0 260 300" role="img" data-notr aria-label="${esc(T('A jug marked from 0 to ' + m.max + ' liters. The water reaches the mark for ' + m.level + '.'))}">${g}</svg>`;
  }
  // one angle (its size is said only when the question gives it)
  function angle1Html(m) {
    const rad = (d) => d * Math.PI / 180, vx = 120, vy = 150, L = 110, r0 = rad(m.rot), r1 = rad(m.rot + m.a);
    const P = (r, l) => [vx + l * Math.cos(r), vy - l * Math.sin(r)].map((v) => v.toFixed(1)).join(' ');
    let g = `<path d="M${P(r0, L)} L${vx} ${vy} L${P(r1, L)}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"></path>`;
    if (m.a === 90) { const q = 18, a = [Math.cos(r0), -Math.sin(r0)], b = [Math.cos(r1), -Math.sin(r1)]; g += `<path d="M${vx + q * a[0]} ${vy + q * a[1]} L${vx + q * (a[0] + b[0])} ${vy + q * (a[1] + b[1])} L${vx + q * b[0]} ${vy + q * b[1]}" fill="none" stroke="#1F5FBF" stroke-width="3"></path>`; }
    else g += `<path d="M${P(r0, 30)} A30 30 0 0 0 ${P(r1, 30)}" fill="none" stroke="#1F5FBF" stroke-width="3"></path>`;
    if (m.show) g += svgT(vx + 58 * Math.cos(rad(m.rot + m.a / 2)), vy - 58 * Math.sin(rad(m.rot + m.a / 2)) + 6, m.a + '°', 18);
    const label = m.show ? 'An angle of ' + m.a + ' degrees.' : m.a === 90 ? 'An angle with a square corner mark.' : 'An angle with two straight sides.';
    return `<svg class="mpic sq" viewBox="0 0 260 190" role="img" data-notr aria-label="${esc(T(label))}">${g}</svg>`;
  }
  // ---------- the missing topics (Dec 25, 2026) ----------
  // two round pizzas side by side, each cut into equal parts with some shaded: the same size, or a small one and a big one
  function twoPiesHtml(m) {
    const pie = (p, cx, cy) => {
      let g = '';
      for (let i = 0; i < p.d; i++) {
        const at = (a) => { const t = (a * 360 / p.d - 90) * Math.PI / 180; return (cx + p.r * Math.cos(t)).toFixed(1) + ' ' + (cy + p.r * Math.sin(t)).toFixed(1); };
        g += `<path d="M${cx} ${cy} L${at(i)} A${p.r} ${p.r} 0 0 1 ${at(i + 1)} Z" fill="${i < p.n ? '#F2A33A' : '#FFF3D6'}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"></path>`;
      }
      return g;
    };
    const say = (p) => T('A circle is cut into ' + p.d + ' equal parts, and ' + p.n + (p.n === 1 ? ' is shaded.' : ' are shaded.'));
    const label = [T(m.a.r === m.b.r ? 'Two circles of the same size.' : 'A small circle and a big circle.'), say(m.a), say(m.b)].join(dataSep());
    return `<svg class="mpic" viewBox="0 0 300 150" role="img" data-notr aria-label="${esc(label)}">${pie(m.a, 75, 75)}${pie(m.b, 222, 75)}</svg>`;
  }
  // a blue ribbon with its length and a longer red ribbon without one: how many blue ones fit along it?
  function estimateHtml(m) {
    const full = 300, u = full / m.m, fs = 20;
    const g = `<rect x="10" y="10" width="${u}" height="40" rx="8" fill="#1F5FBF"></rect><text x="${10 + u / 2}" y="37" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#FFFFFF">${m.a} ${unitAb(m.cm)}</text><rect x="10" y="66" width="${full}" height="40" rx="8" fill="#B3261E"></rect><text x="${10 + full / 2}" y="93" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#FFFFFF">?</text>`;
    const label = T('Two ribbons.') + dataSep() + T('The red ribbon is about ' + m.m + ' times as long as the blue ribbon.');
    return `<svg class="mpic" viewBox="0 0 320 116" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // one thing measured twice: a row of long blocks and a row of cubes under it
  function twoUnitsHtml(m) {
    const W = 300, x0 = 10, row = (n, y, h, fill) => Array.from({ length: n }, (_, i) => `<rect x="${(x0 + i * W / n).toFixed(1)}" y="${y}" width="${(W / n).toFixed(1)}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="2.5"></rect>`).join('');
    const tip = m.thing === 'pencil' ? 22 : 0;
    let g = `<rect x="${x0}" y="8" width="${W - tip}" height="26" rx="${m.thing === 'ribbon' ? 4 : 10}" fill="${{ pencil: '#F4C542', crayon: '#2D6FD1', ribbon: '#C0392B' }[m.thing]}" stroke="${INK}" stroke-width="2.5"></rect>`;
    if (tip) g += `<path d="M${x0 + W - tip} 8 l${tip} 13 l-${tip} 13 Z" fill="#F6E1B8" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"></path>`;
    g += row(m.big, 50, 26, '#CDEBDD') + row(m.small, 92, W / m.small > 26 ? 26 : W / m.small, '#FFE7A8');
    const label = [T('A ' + m.thing + ' with a row of long blocks and a row of cubes under it.'), T('The long blocks: ' + m.big + '.'), T('The cubes: ' + m.small + '.')].join(dataSep());
    return `<svg class="mpic" viewBox="0 0 320 126" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // a triangle from one corner of a degrees between sides p and q; a square corner gets its mark
  function triHtml(m) {
    const rad = (d) => d * Math.PI / 180, r0 = rad(m.rot), r1 = rad(m.rot + m.a);
    let P = [[0, 0], [m.p * Math.cos(r0), -m.p * Math.sin(r0)], [m.q * Math.cos(r1), -m.q * Math.sin(r1)]];
    const mid = (k) => (Math.min(...P.map((v) => v[k])) + Math.max(...P.map((v) => v[k]))) / 2, dx = 120 - mid(0), dy = 105 - mid(1);
    P = P.map(([x, y]) => [x + dx, y + dy]);
    let g = `<polygon points="${P.map((v) => v.map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="#D9CCF5" stroke="${INK}" stroke-width="5" stroke-linejoin="round"></polygon>`;
    if (m.a === 90) { const s = 18, a = [Math.cos(r0), -Math.sin(r0)], b = [Math.cos(r1), -Math.sin(r1)], at = (i, j) => (P[0][0] + s * (i * a[0] + j * b[0])).toFixed(1) + ' ' + (P[0][1] + s * (i * a[1] + j * b[1])).toFixed(1); g += `<path d="M${at(1, 0)} L${at(1, 1)} L${at(0, 1)}" fill="none" stroke="#1F5FBF" stroke-width="3.5"></path>`; }
    const label = m.a === 90 ? 'A triangle with a square corner mark.' : m.a > 90 ? 'A triangle with one corner wider than a square corner.' : 'A triangle with 3 corners narrower than a square corner.';
    return `<svg class="mpic sq" viewBox="0 ${(Math.min(...P.map((v) => v[1])) - 12).toFixed(0)} 240 ${(Math.max(...P.map((v) => v[1])) - Math.min(...P.map((v) => v[1])) + 24).toFixed(0)}" role="img" data-notr aria-label="${esc(T(label))}">${g}</svg>`;
  }
  // three groups to add: the story's own things (or dots in the story's colors); from step 1 the two numbers added first share a ring
  function trioHtml(m, k) {
    const cols = ['#C62F3E', '#1F5FBF', '#2E8B57'];
    const grp = (i) => `<span class="trio-g"><span class="trio-o">${(m.colors ? `<i style="background:${cols[i]}"></i>` : objImg(m.obj, 'oi')).repeat(m.xs[i])}</span><b class="num">${m.xs[i]}</b></span>`;
    const [p, q] = m.first, z = 3 - p - q;
    const body = k < 0 ? [0, 1, 2].map(grp).join('') : `<span class="trio-ring">${grp(p)}${grp(q)}<b class="num trio-sum">${m.xs[p] + m.xs[q]}</b></span>${grp(z)}`;
    return `<div class="trio" role="img" data-notr aria-label="${esc(T('Three groups: ' + m.xs[0] + ', ' + m.xs[1] + ' and ' + m.xs[2] + '.'))}">${body}</div>`;
  }
  // two patterns side by side: the first four rows, then the asked row
  function twoPatHtml(m) {
    const rows = [0, 1, 2, 3].map((i) => [i * m.x, i * m.y]).concat(m.at ? [[m.at, '?']] : []);
    const label = [T('A table of two patterns.')].concat(rows.map(([a, b]) => (b === '?' ? T(a + ': not known.') : T(a + ': ' + b + '.')))).join(dataSep());
    return `<div class="dg-conv" role="img" data-notr aria-label="${esc(label)}"><table aria-hidden="true"><tr><th>${esc(T('Pattern A'))}</th><th>${esc(T('Pattern B'))}</th></tr>${rows.map(([a, b]) => `<tr${b === '?' ? ' class="ask"' : ''}><td class="num">${a}</td><td class="num">${b}</td></tr>`).join('')}</table></div>`;
  }
  // two lines: parallel, perpendicular or neither
  function linesHtml(m) {
    const cx = 130, cy = 100, rad = (d) => d * Math.PI / 180, seg = (x, y, d, l) => `<line x1="${(x - l * Math.cos(rad(d))).toFixed(1)}" y1="${(y + l * Math.sin(rad(d))).toFixed(1)}" x2="${(x + l * Math.cos(rad(d))).toFixed(1)}" y2="${(y - l * Math.sin(rad(d))).toFixed(1)}" stroke="${INK}" stroke-width="6" stroke-linecap="round"></line>`;
    let g;
    if (m.kind === 'parallel') g = seg(cx - 30 * Math.sin(rad(m.rot)), cy - 30 * Math.cos(rad(m.rot)), m.rot, 100) + seg(cx + 30 * Math.sin(rad(m.rot)), cy + 30 * Math.cos(rad(m.rot)), m.rot, 100);
    else g = seg(cx, cy, m.rot, 100) + seg(cx, cy, m.rot + (m.kind === 'perpendicular' ? 90 : 50), 80);
    const label = m.kind === 'parallel' ? 'Two straight lines that stay the same distance apart.' : m.kind === 'perpendicular' ? 'Two straight lines that cross and make square corners.' : 'Two straight lines that cross, but not at square corners.';
    return `<svg class="mpic" viewBox="0 0 260 200" role="img" data-notr aria-label="${esc(T(label))}">${g}</svg>`;
  }
