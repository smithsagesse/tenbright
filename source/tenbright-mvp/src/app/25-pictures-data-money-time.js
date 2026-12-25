  // ---------- Data and graphs (Dec 1, 2026) ----------
  // each description says what the chart shows, built from short translated pieces (like the coins), so a child using a
  // screen reader can answer; category words are the story things, translated in every language
  const DATA_OBJ = { shells: 'shell', leaves: 'leaf', acorns: 'acorn', beads: 'bead', marbles: 'marble', stamps: 'stamp', stickers: 'sticker', cards: 'card' };
  const DATA_COL = ['#2D6FD1', '#E07A10', '#1F8A5B', '#7A3E8C'];
  const dataSep = () => (lang() === 'zh' ? '' : ' ');
  const dataLabel = (head, parts) => [T(head)].concat(parts.map((x) => T(x))).join(dataSep());
  const capWord = (t) => { const w = T(t); return lang() === 'en' ? w.charAt(0).toUpperCase() + w.slice(1) : w; };
  function tallyHtml(m) {
    const marks = (n) => { let g = '', x = 6; for (let i = 0; i < n; i++) { const five = i % 5 === 4; if (five) g += `<line x1="${x - 4 * 11 - 4}" y1="30" x2="${x - 4}" y2="6" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"></line>`; else g += `<line x1="${x}" y1="4" x2="${x}" y2="32" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"></line>`; x += five ? 18 : 11; } return `<svg viewBox="0 0 ${x + 8} 36" width="${x + 8}" height="36" aria-hidden="true">${g}</svg>`; };
    const label = dataLabel('A tally chart.', m.cats.map((c) => c.n + ' ' + c.t + '.'));
    return `<div class="dg-tally" role="img" data-notr aria-label="${esc(label)}"><table aria-hidden="true">${m.cats.map((c) => `<tr><th scope="row"><span class="dg-ico">${objImg(DATA_OBJ[c.t], 'oi', 30)}</span>${esc(capWord(c.t))}</th><td>${marks(c.n)}</td></tr>`).join('')}</table></div>`;
  }
  function barGraphHtml(m) {
    const n = m.cats.length, x0 = 52, top = 16, ph = 240, bw = 56, gap = 30, W = x0 + n * (bw + gap) + 10, fs = picFs(W), Y = (v) => top + ph - (v / m.max) * ph;
    let g = '';
    for (let v = 0; v <= m.max; v += m.scale) g += `<line x1="${x0}" y1="${Y(v)}" x2="${W - 6}" y2="${Y(v)}" stroke="${v ? '#C9CED6' : INK}" stroke-width="${v ? 1 : 2.5}"></line>` + svgT(x0 - 22, Y(v) + fs * .36, v, fs);
    // words that would touch take turns on two rows
    const words = m.cats.map((c) => capWord(c.t)), two = words.some((w, i) => i && (txtW(w, fs) + txtW(words[i - 1], fs)) / 2 > bw + gap - 4);
    g += `<line x1="${x0}" y1="${top}" x2="${x0}" y2="${top + ph}" stroke="${INK}" stroke-width="2.5"></line>`;
    m.cats.forEach((c, i) => { const x = x0 + gap / 2 + i * (bw + gap); g += `<rect x="${x}" y="${Y(c.n)}" width="${bw}" height="${(c.n / m.max) * ph}" rx="4" fill="${DATA_COL[i % 4]}"></rect>` + svgT(inX(x + bw / 2, words[i], fs, W), top + ph + 10 + fs * (two && i % 2 ? 1.95 : .85), esc(words[i]), fs); });
    const head = m.scale === 1 ? 'A bar graph.' : 'A bar graph. The scale counts by ' + m.scale + '.';
    const label = dataLabel(head, m.cats.map((c) => c.n + ' ' + c.t + '.'));
    return `<svg class="mpic" viewBox="0 0 ${W} ${top + ph + 16 + Math.round(fs * (two ? 2.1 : 1))}" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  function pictoHtml(m) {
    const k = (c) => (m.scale === 1 ? c.n : c.k), h = (c) => (m.scale === 1 ? 0 : c.h);
    const most = Math.max(...m.cats.map((c) => k(c) + (h(c) ? 1 : 0)));
    const row = (c) => `<tr><th scope="row">${esc(capWord(c.t))}</th><td><span class="dg-icons" style="--n:${most}">${Array.from({ length: k(c) }, () => objImg(DATA_OBJ[c.t], 'oi', 28)).join('')}${h(c) ? `<span class="dg-half">${objImg(DATA_OBJ[c.t], 'oi', 28)}</span>` : ''}</span></td></tr>`;
    const parts = m.cats.map((c) => (h(c) ? k(c) + ' and a half pictures of ' + c.t + '.' : k(c) + ' pictures of ' + c.t + '.'));
    const label = dataLabel('A picture graph. Each picture stands for ' + m.scale + '.', parts);
    return `<div class="dg-picto" role="img" data-notr aria-label="${esc(label)}"><table aria-hidden="true">${m.cats.map(row).join('')}</table><p class="dg-key" aria-hidden="true">${esc(T('Key: each picture stands for ' + m.scale + '.'))}</p></div>`;
  }
  // a table of big and small units: rows 1 to 3 filled, then the asked row with "?"
  function convTableHtml(m) {
    const rows = [1, 2, 3].map((n) => [n, n * m.f]).concat([[m.k, '?']]);
    const label = [T('A table of ' + m.big + ' and ' + m.small + '.')].concat(rows.map(([a, b]) => (b === '?' ? T(a + ': not known.') : T(a + ': ' + b + '.')))).join(dataSep());
    return `<div class="dg-conv" role="img" data-notr aria-label="${esc(label)}"><table aria-hidden="true"><tr><th>${esc(capWord(m.big))}</th><th>${esc(capWord(m.small))}</th></tr>${rows.map(([a, b], i) => `<tr${i === 3 ? ' class="ask"' : ''}><td class="num">${a}</td><td class="num">${b}</td></tr>`).join('')}</table></div>`;
  }
  // a line plot: X marks stacked above each length on a number line
  function linePlotHtml(m) {
    const n = m.hi - m.lo, x0 = 34, sp = Math.max(44, Math.ceil(240 / n)), W = x0 * 2 + n * sp, fs = picFs(W, 18), base = Math.max(82, 34 * Math.max(...m.counts) + 14), X = (v) => x0 + (v - m.lo) * sp;
    let g = `<line x1="${x0 - 16}" y1="${base}" x2="${W - x0 + 16}" y2="${base}" stroke="${INK}" stroke-width="3"></line>`;
    // quarters (m.q = 4): every mark is a quarter, whole numbers get a longer mark and bold labels
    const lab = (v) => (m.q ? (Math.floor(v / 4) && v % 4 ? Math.floor(v / 4) + ' ' : '') + (v % 4 ? (v % 4) + '/4' : String(v / 4)) : String(v));
    const vals = Array.from({ length: n + 1 }, (_, i) => m.lo + i), two = vals.some((v) => txtW(lab(v), fs) > sp - 3), low = two ? fs * 1.15 : 0; // two rows when the labels would touch
    for (let v = m.lo; v <= m.hi; v++) {
      const whole = !m.q || v % 4 === 0;
      g += `<line x1="${X(v)}" y1="${base - (whole ? 12 : 7)}" x2="${X(v)}" y2="${base + (whole ? 12 : 7)}" stroke="${INK}" stroke-width="${whole ? 3 : 2}"></line>` + svgT(X(v), base + 14 + fs * .85 + ((v - m.lo) % 2 ? low : 0), lab(v), fs);
      for (let j = 0; j < m.counts[v - m.lo]; j++) g += svgT(X(v), base - 18 - j * 34, '×', 34, 'fill="#1F5FBF"');
    }
    g += svgT(W / 2, base + 14 + fs * 2.05 + low, esc(T(m.unit)), fs);
    const label = [T('A line plot of the ' + m.t + ', in ' + m.unit + '.')].concat(m.counts.map((c, i) => T('Above ' + lab(m.lo + i) + ': ' + c + '.'))).join(dataSep());
    return `<svg class="mpic" viewBox="0 0 ${W} ${Math.round(base + 20 + fs * 2.2 + low)}" role="img" data-notr aria-label="${esc(label)}">${g}</svg>`;
  }
  // a price line: one point per week, joined; the description reads each week's price
  function priceLineHtml(m) {
    const W = 400, H = 252, x0 = 50, y0 = 34, ph = 176, max = 14, fs = picFs(W), X = (i) => x0 + 40 + i * ((W - x0 - 80) / (m.prices.length - 1)), Y = (v) => y0 + ph - (v / max) * ph;
    let g = `<line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 + ph}" stroke="${INK}" stroke-width="2"></line><line x1="${x0}" y1="${y0 + ph}" x2="${W - 10}" y2="${y0 + ph}" stroke="${INK}" stroke-width="2"></line>`;
    for (let v = 0; v <= max; v += 2) g += `<line x1="${x0 - 5}" y1="${Y(v)}" x2="${W - 10}" y2="${Y(v)}" stroke="#C9CED6" stroke-width="1"></line>` + svgT(x0 - 24, Y(v) + fs * .36, v, fs);
    g += `<polyline points="${m.prices.map((v, i) => X(i) + ',' + Y(v)).join(' ')}" fill="none" stroke="#2D6FD1" stroke-width="4"></polyline>`;
    m.prices.forEach((v, i) => { g += `<circle cx="${X(i)}" cy="${Y(v)}" r="7" fill="#2D6FD1" stroke="#FFFFFF" stroke-width="2"></circle>` + svgT(X(i), y0 + ph + 26, i + 1, fs) + svgT(X(i), Y(v) - 14, '$' + v, fs); });
    const label = 'A price line. ' + m.prices.map((v, i) => 'Week ' + (i + 1) + ': ' + v + ' dollars.').join(' ');
    return `<svg class="mpic" viewBox="0 0 ${W} ${H + 10}" role="img" aria-label="${esc(label)}">${g}</svg>`;
  }
  function rulerHtml(m) {
    const u = m.max > 12 ? 26 : 30, x0 = 21, W = m.max * u + 42, fs = picFs(W), rib = m.cm ? '#C0392B' : '#1F5FBF';
    const low = m.max > 12 ? 20 : 0, dn = (i) => (low && i > 10 && i % 2 ? low : 0); // 11, 13 and 15 one row lower: side by side they ran together ("101112")
    let g = `<rect x="${x0 + m.start * u}" y="14" width="${(m.end - m.start) * u}" height="26" rx="6" fill="${rib}"></rect>`;
    g += `<rect x="${x0 - 17}" y="52" width="${m.max * u + 34}" height="${62 + low}" rx="6" fill="#FFE9A8" stroke="${INK}" stroke-width="2"></rect>`;
    for (let i = 0; i <= m.max; i++) { const x = x0 + i * u; g += `<line x1="${x}" y1="52" x2="${x}" y2="${76 + dn(i)}" stroke="${INK}" stroke-width="2.5"></line>` + svgT(x, 102 + dn(i), i, fs); if (i < m.max && !m.cm) g += `<line x1="${x + u / 2}" y1="52" x2="${x + u / 2}" y2="66" stroke="${INK}" stroke-width="1.5"></line>`; }
    g += `<line x1="${x0 + m.start * u}" y1="40" x2="${x0 + m.start * u}" y2="52" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"></line><line x1="${x0 + m.end * u}" y1="40" x2="${x0 + m.end * u}" y2="52" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3"></line>`;
    const label = (m.cm ? 'A ruler in centimeters, from 0 to ' : 'A ruler in inches, from 0 to ') + m.max + '. The object starts at ' + m.start + ' and ends at ' + m.end + '.';
    return `<svg class="mpic" viewBox="0 0 ${W} ${124 + low}" role="img" aria-label="${esc(label)}">${g}</svg>`;
  }
  function lengthsHtml(m) {
    const big = Math.max(m.a, m.b), full = 380, wa = Math.max(40, full * m.a / big), wb = Math.max(40, full * m.b / big), ua = unitAb(m.cm);
    const g = `<rect x="10" y="10" width="${wa}" height="40" rx="8" fill="#B3261E"></rect><text x="${10 + wa / 2}" y="37" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF">${m.a} ${ua}</text>`
      + `<rect x="10" y="66" width="${wb}" height="40" rx="8" fill="#1F5FBF"></rect><text x="${10 + wb / 2}" y="93" text-anchor="middle" font-size="20" font-weight="800" fill="#FFFFFF">${m.b} ${ua}</text>`;
    return `<svg class="mpic" viewBox="0 0 400 116" role="img" aria-label="${esc('Two ribbons. The red ribbon is ' + m.a + ' long. The blue ribbon is ' + m.b + ' long.')}">${g}</svg>`;
  }
  function rectHtml(m) {
    if (m.show === 'grid') {
      const c = 32, W = m.w * c, H = m.h * c;
      let g = `<rect x="4" y="4" width="${W}" height="${H}" fill="#CDEBDD" stroke="${INK}" stroke-width="4"></rect>`;
      for (let i = 1; i < m.w; i++) g += `<line x1="${4 + i * c}" y1="4" x2="${4 + i * c}" y2="${4 + H}" stroke="${INK}" stroke-width="1.5"></line>`;
      for (let j = 1; j < m.h; j++) g += `<line x1="4" y1="${4 + j * c}" x2="${4 + W}" y2="${4 + j * c}" stroke="${INK}" stroke-width="1.5"></line>`;
      return `<svg class="mpic sq" viewBox="0 0 ${W + 8} ${H + 8}" role="img" aria-label="${esc('A rectangle covered by squares: ' + m.h + ' rows, ' + m.w + ' squares in each row.')}">${g}</svg>`;
    }
    const sc = Math.min(260 / m.w, 150 / m.h, 32), W = m.w * sc, H = m.h * sc, x0 = 20, y0 = 34, ua = unitAb(m.cm), hl = m.unknownH ? '?' : m.h + ' ' + ua;
    const g = `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#CDEBDD" stroke="${INK}" stroke-width="4"></rect>` + svgT(x0 + W / 2, y0 - 10, m.w + ' ' + ua, 18) + svgT(x0 + W + 34, y0 + H / 2 + 6, hl, 18) + (m.area ? svgT(x0 + W / 2, y0 + H / 2 + 6, esc(T('Area: ' + m.area)), 18, 'data-notr') : '');
    const label = 'A rectangle. The length is ' + m.w + '. The width is ' + (m.unknownH ? 'not known' : m.h) + '.' + (m.area ? ' The area is ' + m.area + '.' : '');
    return `<svg class="mpic sq" viewBox="0 0 ${x0 + W + 76} ${y0 + H + 14}" role="img" aria-label="${esc(label)}">${g}</svg>`;
  }
  function shapeHtml(m) {
    const cx = 110, cy = 112, R = 86, pts = [];
    for (let i = 0; i < m.n; i++) { const a = (m.rot + i * 360 / m.n) * Math.PI / 180, rr = R * (i % 2 ? 0.86 : 1); pts.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1)); }
    return `<svg class="mpic sq" viewBox="0 0 220 224" role="img" aria-label="${esc('A closed shape with ' + m.n + ' straight sides.')}"><polygon points="${pts.join(' ')}" fill="#F7C6D4" stroke="${INK}" stroke-width="5" stroke-linejoin="round"></polygon></svg>`;
  }
  function angleHtml(m) {
    const rad = (d) => d * Math.PI / 180;
    if (m.total === 90) {
      const vx = 40, vy = 200, L = 170, ex = vx + L * Math.cos(rad(m.a)), ey = vy - L * Math.sin(rad(m.a));
      const g = `<line x1="${vx}" y1="${vy}" x2="${vx + L}" y2="${vy}" stroke="${INK}" stroke-width="5" stroke-linecap="round"></line><line x1="${vx}" y1="${vy}" x2="${vx}" y2="${vy - L}" stroke="${INK}" stroke-width="5" stroke-linecap="round"></line>`
        + `<line x1="${vx}" y1="${vy}" x2="${ex}" y2="${ey}" stroke="#1F5FBF" stroke-width="5" stroke-linecap="round"></line><rect x="${vx}" y="${vy - 18}" width="18" height="18" fill="none" stroke="${INK}" stroke-width="2"></rect>`
        + svgT(vx + 95 * Math.cos(rad(m.a / 2)), vy - 95 * Math.sin(rad(m.a / 2)) + 7, m.a + '°', 20) + svgT(vx + 95 * Math.cos(rad((90 + m.a) / 2)), vy - 95 * Math.sin(rad((90 + m.a) / 2)) + 7, '?', 22);
      return `<svg class="mpic sq" viewBox="0 0 230 214" role="img" aria-label="${esc('A right angle split into two parts. One part is ' + m.a + ' degrees. The other part is not known.')}">${g}</svg>`;
    }
    const vx = 200, vy = 170, L = 170, ex = vx + L * Math.cos(rad(m.a)), ey = vy - L * Math.sin(rad(m.a));
    const g = `<line x1="${vx - L}" y1="${vy}" x2="${vx + L}" y2="${vy}" stroke="${INK}" stroke-width="5" stroke-linecap="round"></line><line x1="${vx}" y1="${vy}" x2="${ex}" y2="${ey}" stroke="#1F5FBF" stroke-width="5" stroke-linecap="round"></line><circle cx="${vx}" cy="${vy}" r="6" fill="${INK}"></circle>`
      + svgT(vx + 90 * Math.cos(rad(m.a / 2)), vy - 90 * Math.sin(rad(m.a / 2)) + 7, m.a + '°', 20) + svgT(vx + 90 * Math.cos(rad((180 + m.a) / 2)), vy - 90 * Math.sin(rad((180 + m.a) / 2)) + 7, '?', 22);
    return `<svg class="mpic" viewBox="0 0 400 190" role="img" aria-label="${esc('A straight angle split into two parts. One part is ' + m.a + ' degrees. The other part is not known.')}">${g}</svg>`;
  }
  function gridHtml(m) {
    const c = 30, x0 = 34, top = 12, H = m.max * c;
    let g = '';
    for (let i = 0; i <= m.max; i++) { g += `<line x1="${x0 + i * c}" y1="${top}" x2="${x0 + i * c}" y2="${top + H}" stroke="#7C8490" stroke-width="${i ? 1 : 3}"></line><line x1="${x0}" y1="${top + H - i * c}" x2="${x0 + H}" y2="${top + H - i * c}" stroke="#7C8490" stroke-width="${i ? 1 : 3}"></line>` + svgT(x0 + i * c, top + H + 22, i, 18) + svgT(x0 - 16, top + H - i * c + 6, i, 18); }
    const sx = x0 + m.x * c, sy = top + H - m.y * c, star = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 5.5 : 13, a = (k * 36 - 90) * Math.PI / 180; star.push((sx + r * Math.cos(a)).toFixed(1) + ',' + (sy + r * Math.sin(a)).toFixed(1)); }
    g += `<polygon points="${star.join(' ')}" fill="#E0A100" stroke="${INK}" stroke-width="2"></polygon>`;
    return `<svg class="mpic sq" viewBox="0 0 ${x0 + H + 16} ${top + H + 32}" role="img" aria-label="${esc('A grid numbered 0 to ' + m.max + ' across the bottom and up the side. The star is ' + m.x + ' across and ' + m.y + ' up.')}">${g}</svg>`;
  }
  // ---------- Phase 7: coins and clocks ----------
  const COIN_LOOK = { 1: { r: 30, fill: '#C8743A', ring: '#8A4A1E', name: ['penny', 'pennies'] }, 5: { r: 34, fill: '#C9CED6', ring: '#7C8490', name: ['nickel', 'nickels'] }, 10: { r: 27, fill: '#D8DDE4', ring: '#7C8490', name: ['dime', 'dimes'] }, 25: { r: 40, fill: '#D0D5DC', ring: '#6C7480', name: ['quarter', 'quarters'] } };
  function coinsHtml(coins) {
    const counts = {}; coins.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
    // built from short pieces so each language translates them once
    const parts = Object.keys(counts).sort((a, b) => b - a).map((v) => counts[v] + ' ' + COIN_LOOK[v].name[counts[v] === 1 ? 0 : 1]);
    const label = lang() === 'en' ? 'Coins: ' + parts.join(', ') : T('Coins:') + ' ' + parts.map((x) => T(x)).join(lang() === 'zh' ? '、' : lang() === 'ar' ? '، ' : ', ');
    // real US coins (official US Mint images, public domain) at their true relative sizes: a dime is smaller than a penny
    return `<div class="coins-row" role="img" data-notr aria-label="${esc(label)}">${coins.map((v) => { const f = COIN_FILE[v]; const d = Math.round(COIN_MM[v] * (coins.length <= 2 ? 3.6 : 2.97)); return `<img class="coin-img" src="art/coin-${f}.webp" alt="" width="${d}" height="${d}" decoding="async" draggable="false">`; }).join('')}</div>`;
  }
  const COIN_FILE = { 1: 'penny', 5: 'nickel', 10: 'dime', 25: 'quarter' };
  const COIN_MM = { 1: 19.05, 5: 21.21, 10: 17.91, 25: 24.26 }; // US Mint coin diameters
  // the description says where the hands are, never the time, so it gives the same clues the picture gives
  function clockHtml(h, m) {
    const R = 100, cx = 110, cy = 110, ang = (deg) => (deg - 90) * Math.PI / 180;
    let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#FFFDF6" stroke="#1E2A3B" stroke-width="6"></circle>`;
    for (let k = 0; k < 60; k++) { const a = ang(k * 6), r1 = k % 5 ? R - 8 : R - 14; g += `<line x1="${cx + r1 * Math.cos(a)}" y1="${cy + r1 * Math.sin(a)}" x2="${cx + (R - 3) * Math.cos(a)}" y2="${cy + (R - 3) * Math.sin(a)}" stroke="#1E2A3B" stroke-width="${k % 5 ? 1.5 : 3}"></line>`; }
    const ha = ang(((h % 12) + m / 60) * 30), ma = ang(m * 6);
    g += `<line x1="${cx}" y1="${cy}" x2="${cx + 52 * Math.cos(ha)}" y2="${cy + 52 * Math.sin(ha)}" stroke="#1E2A3B" stroke-width="9" stroke-linecap="round"></line>`;
    g += `<line x1="${cx}" y1="${cy}" x2="${cx + 91 * Math.cos(ma)}" y2="${cy + 91 * Math.sin(ma)}" stroke="#2E86FF" stroke-width="5" stroke-linecap="round"></line><circle cx="${cx}" cy="${cy}" r="7" fill="#1E2A3B"></circle>`;
    // the numbers last, with a light outline, so the long hand never crosses out the number it points at
    for (let n = 1; n <= 12; n++) { const a = ang(n * 30); g += `<text x="${cx + (R - 30) * Math.cos(a)}" y="${cy + (R - 30) * Math.sin(a) + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="#1E2A3B" stroke="#FFFDF6" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${n}</text>`; }
    const next = h === 12 ? 1 : h + 1, num5 = Math.floor(m / 5), extra = m % 5;
    const shortTxt = m === 0 ? 'Short hand at ' + h + '.' : 'Short hand between ' + h + ' and ' + next + '.';
    const longTxt = extra === 0 ? 'Long hand pointing at ' + (num5 || 12) + '.' : 'Long hand ' + extra + (extra === 1 ? ' mark' : ' marks') + ' past ' + (num5 || 12) + '.';
    return `<svg class="clock-svg" viewBox="0 0 220 220" role="img" aria-label="${esc('A clock. ' + shortTxt + ' ' + longTxt)}">${g}</svg>`;
  }
  function newModel(item, hint, k) {
    const m = item.model, steps = item.steps || [], last = k >= steps.length - 1;
    switch (m.type) {
      case 'trio': return trioHtml(m, k);
      case 'twopies': return twoPiesHtml(m);
      case 'estimate': return estimateHtml(m);
      case 'twounits': return twoUnitsHtml(m);
      case 'tri': return triHtml(m);
      case 'twopat': return twoPatHtml(m);
      case 'protractor': return protractorHtml(m);
      case 'ribbons': return ribbonsHtml(m);
      case 'clips': return clipsHtml(m);
      case 'quad': return quadHtml(m);
      case 'flat': return flatHtml(m);
      case 'solid': return solidHtml(m);
      case 'thing': return thingHtml(m);
      case 'compose': return composeHtml(m);
      case 'sym': return symHtml(m);
      case 'shares': return sharesHtml(m);
      case 'bond': return bondHtml(m, k >= 0 && last);
      case 'jug': return jugHtml(m);
      case 'angle1': return angle1Html(m);
      case 'lines': return linesHtml(m);
      case 'tally': return tallyHtml(m);
      case 'convtable': return convTableHtml(m);
      case 'lineplot': return linePlotHtml(m);
      case 'bargraph': return barGraphHtml(m);
      case 'picto': return pictoHtml(m);
      case 'priceline': return priceLineHtml(m);
      case 'ruler': return rulerHtml(m);
      case 'lengths': return lengthsHtml(m);
      case 'rect': return rectHtml(m);
      case 'shape': return shapeHtml(m);
      case 'angle': return angleHtml(m);
      case 'grid': return gridHtml(m);
      case 'coins': return coinsHtml(m.coins);
      case 'clock': return clockHtml(m.h, m.m);
      case 'clock2': return `<div class="clock-pair"><div><p class="eyebrow">Start</p>${clockHtml(m.h, m.m)}</div><div><p class="eyebrow">End</p>${clockHtml(m.eh, m.em)}</div></div>`;
      case 'pairsum': return pairSumHtml(m);
      case 'compare2': return pvTable([{ n: m.a, hl: k >= 0 }, { n: m.b, hl: k >= 0 }], 2, k >= 0 ? (Math.floor(m.a / 10) === Math.floor(m.b / 10) ? 1 : 0) : -1) + (last ? `<p class="prompt num">${m.a} ${m.a > m.b ? '>' : m.a < m.b ? '<' : '='} ${m.b}</p>` : '');
      case 'fracbar': return fracBarsHtml(m.bars, last, k >= 0);
      case 'fracline': return fracLineHtml(m, k >= 1 || (k >= 0 && steps.length === 1) ? m.at : 0, last);
      case 'pvbig': return pvBigHtml([m.n], k >= 0 ? m.pos : -1);
      case 'pvbig2': { const a = String(m.a), b = String(m.b); let pos = -1; if (k >= 0 && a.length === b.length) { pos = 0; while (pos < a.length - 1 && a[pos] === b[pos]) pos++; } return pvBigHtml([m.a, m.b], pos); }
      case 'area': return areaHtml(m, steps, k);
      case 'divgroups': return hint < 2 && k < 0 ? '<p class="hint-text" style="font-size:16px">Tap Hint for a picture of the groups.</p>' : divGroupsHtml(m, k >= 1 ? 1 : 0);
      case 'timesbar': return timesBarHtml(m);
      case 'decgrid': return decGridHtml(m.hundredths, k >= 0 ? m.hundredths + ' hundredths' : '');
      case 'decgrid2': return `<div class="row" style="gap:20px">${decGridHtml(m.a, k >= 0 ? m.a + ' hundredths' : '')}${decGridHtml(m.b, k >= 0 ? m.b + ' hundredths' : '')}</div>`;
      case 'pvdec': return pvDecHtml([m.s], k >= 0 ? m.pos : -1);
      case 'pvdec2': return pvDecHtml([m.a, m.b], -1);
      case 'deccol': return k < 0 ? '<p class="hint-text" style="font-size:16px">Line up the decimal points on your paper.</p>' : decColHtml(m, last);
      case 'fracarea': return fracAreaHtml(m, last ? 1 : k);
      case 'volume': return volumeHtml(m, k < 0 ? 0 : k === 0 ? 1 : m.h);
      case 'paper': return k < 0 ? paperCard(item) : '';
      default: return '';
    }
  }

