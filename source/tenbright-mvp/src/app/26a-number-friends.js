  // ---------- Every Number Has a Friend: the Number Friends pictures (Phase 2, Dec 11, 2026; docs/NUMBER_FRIENDS.md) ----------
  // Seven short pictures drawn in code, one per idea, shown as a lesson frame after Pip's hook for the skills that use it.
  // Fixed example numbers (never the lesson's own example), so a picture never gives away the worked answer. Every
  // element is drawn in its final place; with motion on, a CSS animation (fill "backwards") plays it in once, so under
  // Still or reduced motion the child sees the finished picture. Nothing flashes. Decorative: the frame's words carry it.
  const NF_SKILL = { C104: 'ten', NB01: 'ten', NB02: 'split', C107: 'split', C103: 'take', AS01: 'take', AS03: 'take', AS02: 'maketen', AS05: 'maketen', C105: 'double', MU10: 'nines', MU13: 'divide', DV01: 'divide' };
  const NF_LINE = {
    ten: 'Every number has a friend! 7 and 3 are friends. Together they make 10.',
    split: '7 can split into 3 and 4. Put 3 and 4 back together, and you have 7 again.',
    take: 'To take away, think adding. 4 and what make 9? 4 and 5 make 9. So 9 − 4 = 5.',
    maketen: '8 + 5: 8 needs 2 to make 10. Move 2 over. 10 + 3 = 13.',
    double: 'Zuri says a double is like a mirror. 6 on this side, 6 on that side. 6 + 6 = 12.',
    nines: '9 × 4: make 10 rows of 4. That is 40. Take one row away. 40 − 4 = 36.',
    divide: '56 ÷ 7 asks: 7 times what makes 56? Fill rows of 8. 7 × 8 = 56, so 56 ÷ 7 = 8.'
  };
  const NF_GOLD = '#F4B400', NF_TEAL = '#0E8A7E', NF_LIGHT = '#FFF3D6', NF_BLUE = '#E6F2FF';
  // a delay for the i-th piece of an animation, in seconds
  const nfAt = (s) => ` style="animation-delay:${s.toFixed(2)}s"`;
  function nfFrame(x0, y0, n, fill, from, cls, t0) {
    let g = '';
    for (let i = 0; i < 10; i++) {
      const cx = x0 + 18 + (i % 5) * 36, cy = y0 + 18 + Math.floor(i / 5) * 36;
      g += `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" fill="#fff" stroke="${INK}" stroke-width="3"></rect>`;
      if (i < n) g += `<circle cx="${cx}" cy="${cy}" r="12" fill="${i >= from ? fill[1] : fill[0]}"${i >= from ? ` class="${cls}"${nfAt(t0 + (i - from) * 0.35)}` : ''}></circle>`;
    }
    return g;
  }
  const nfText = (x, y, s, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size || 26}" font-weight="800" fill="${INK}">${s}</text>`;
  function nfBond(w, p, o, hideOther) {
    const circ = (cx, cy, r, fill, v, cls, t) => `<g class="${cls || ''}"${cls ? nfAt(t) : ''}><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="4"></circle>${nfText(cx, cy + 10, v, 30)}</g>`;
    return `<line class="nf-draw" x1="180" y1="62" x2="106" y2="140" stroke="${INK}" stroke-width="4"${nfAt(0.3)}></line><line class="nf-draw" x1="180" y1="62" x2="254" y2="140" stroke="${INK}" stroke-width="4"${nfAt(0.3)}></line>`
      + circ(180, 52, 38, NF_LIGHT, w) + circ(106, 150, 34, NF_BLUE, p, 'nf-left', 0.5) + circ(254, 150, 34, NF_BLUE, o, hideOther ? 'nf-reveal' : 'nf-right', hideOther ? 1.6 : 0.5)
      + (hideOther ? `<g class="nf-gone"${nfAt(1.6)}>${nfText(254, 160, '?', 30)}</g>` : '');
  }
  function numberFriendsHtml(kind, still) {
    let g = '', cap = '';
    if (kind === 'ten') { g = nfFrame(100, 18, 10, [NF_GOLD, NF_TEAL], 7, 'nf-pop', 0.6); cap = '7 + 3 = 10'; }
    else if (kind === 'split') { g = nfBond(7, 3, 4); cap = '7 = 3 + 4'; }
    else if (kind === 'take') { g = nfBond(9, 4, 5, true); cap = '4 + 5 = 9 → 9 − 4 = 5'; }
    else if (kind === 'maketen') {
      g = nfFrame(196, 18, 3, [NF_TEAL, NF_TEAL], 3, '', 0) + nfFrame(4, 18, 10, [NF_GOLD, NF_TEAL], 8, 'nf-hop', 0.6); // the first frame last, so the hopping counters pass over the second
      cap = '8 + 5 = 10 + 3 = 13';
    } else if (kind === 'double') {
      g = `<line x1="180" y1="20" x2="180" y2="170" stroke="${INK}" stroke-width="3" stroke-dasharray="8 6"></line>`;
      for (let i = 0; i < 6; i++) { const r = Math.floor(i / 3), c = i % 3, y = 60 + r * 50; g += `<circle cx="${150 - c * 40}" cy="${y}" r="15" fill="${NF_GOLD}"></circle><circle class="nf-mirror" cx="${210 + c * 40}" cy="${y}" r="15" fill="${NF_TEAL}"${nfAt(0.5 + i * 0.15)}></circle>`; }
      cap = '6 + 6 = 12';
    } else if (kind === 'nines') {
      for (let r = 0; r < 10; r++) for (let c = 0; c < 4; c++) g += `<circle cx="${126 + c * 36}" cy="${14 + r * 19}" r="7.5" fill="${r === 9 ? '#9AA5B1' : NF_GOLD}"${r === 9 ? ` class="nf-fade"${nfAt(1)}` : ''}></circle>`;
      g += `<line class="nf-draw" x1="110" y1="185" x2="250" y2="185" stroke="${INK}" stroke-width="4"${nfAt(1.4)}></line>`;
      cap = '10 × 4 = 40 → 40 − 4 = 36';
    } else if (kind === 'divide') {
      for (let r = 0; r < 7; r++) for (let c = 0; c < 8; c++) g += `<circle class="nf-pop" cx="${68 + c * 32}" cy="${24 + r * 22}" r="8" fill="${NF_TEAL}"${nfAt(0.3 + r * 0.3)}></circle>`;
      cap = '7 × 8 = 56 → 56 ÷ 7 = 8';
    }
    return `<figure class="nf-card"><p class="nf-title" data-notr>${kind === 'double' ? '<img class="nf-zuri" src="art/zuri-face.webp" alt="" decoding="async">' : ''}${esc(T('Every number has a friend!'))}</p><svg class="mpic nf-pic${still ? '' : ' nf-anim'}" viewBox="0 0 ${kind === 'maketen' ? 380 : 360} ${({ ten: 110, maketen: 110, double: 190, divide: 180 })[kind] || 200}" aria-hidden="true" data-notr>${g}</svg><p class="nf-cap num" data-notr>${cap}</p></figure>`;
  }
