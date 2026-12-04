  // ---------- badges: effort, persistence and curiosity, never speed or streaks ----------
  const BADGES = [
    { id: 'explorer', name: 'Explorer', how: 'Explore the map with Pip.', gift: { acc: 'hat' }, test: (ch) => ch.sessions.some((x) => x.mode === 'placement') },
    { id: 'first', name: 'First practice', how: 'Finish a practice session.', gift: { acc: 'bowtie' }, test: (ch) => ch.sessions.some((x) => x.mode !== 'placement' && x.mode !== 'line') },
    { id: 'persist', name: 'Never give up', how: 'Fix 5 answers after a clue.', gift: { acc: 'scarf' }, test: (ch) => ((ch.stats || {}).fixedAfterClue || 0) >= 5 },
    { id: 'detective', name: 'Detective', how: 'Fix 3 of Pip’s mistakes.', gift: { acc: 'glasses' }, test: (ch) => ((ch.stats || {}).mistakesFixed || 0) >= 3 },
    { id: 'warmup', name: 'Warm-up finisher', how: 'Finish 3 Lantern Line warm-ups.', gift: { acc: 'flower' }, test: (ch) => ch.sessions.filter((x) => x.mode === 'line').length >= 3 },
    { id: 'lantern1', name: 'First lantern', how: 'Light a lantern by practicing.', gift: { acc: 'crown' }, test: (ch) => practicedLit(ch) >= 1 },
    { id: 'why', name: 'Why explainer', how: 'Explain why it worked 3 times.', gift: { face: 'wink' }, test: (ch) => ((ch.stats || {}).whyRight || 0) >= 3 },
    { id: 'lantern10', name: 'Lantern keeper', how: 'Light 10 lanterns by practicing.', gift: { face: 'stars' }, test: (ch) => practicedLit(ch) >= 10 },
    { id: 'market', name: 'Market maker', how: 'Finish 3 money adventures.', gift: { acc: 'cap' }, test: (ch) => Object.values(ch.adventures || {}).reduce((a, x) => a + x.length, 0) >= 3 }
  ];
  const GIFT_NAME = { cap: 'sun cap', hat: 'party hat', bowtie: 'bow tie', scarf: 'scarf', glasses: 'glasses', flower: 'flower', crown: 'star crown', wink: 'wink', stars: 'star eyes' };
  const GIFT_LINE = { cap: 'Pip has a new sun cap to wear. Try it in your journal.', hat: 'Pip has a new party hat to wear. Try it in your journal.', bowtie: 'Pip has a new bow tie to wear. Try it in your journal.', scarf: 'Pip has a new scarf to wear. Try it in your journal.', glasses: 'Pip has new glasses to wear. Try them in your journal.', flower: 'Pip has a new flower to wear. Try it in your journal.', crown: 'Pip has a new star crown to wear. Try it in your journal.', wink: 'Pip learned a new happy face: a wink. Try it in your journal.', stars: 'Pip learned a new happy face: star eyes. Try it in your journal.' };
  const BADGE_COLOR = { explorer: '#2D6FD1', first: '#D9534F', persist: '#1F8A5B', detective: '#6B4FB8', warmup: '#E07AA0', lantern1: '#F4A425', why: '#2A9BB8', lantern10: '#C98A12', market: '#1F6E5A' };
  const practicedLit = (ch) => E.SKILL_ORDER.filter((id) => ['mastered', 'certified'].includes(ch.skills[id].status)).length;
  function awardBadges(ch) {
    if (!ch) return [];
    ch.badges = ch.badges || {};
    const fresh = BADGES.filter((b) => !ch.badges[b.id] && b.test(ch));
    fresh.forEach((b) => { ch.badges[b.id] = now(); });
    if (fresh.length) save();
    return fresh.map((b) => b.id);
  }
  function medalSvg(id, size, earned) {
    const c = earned ? BADGE_COLOR[id] : 'var(--dusk-line)';
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 4 L30 26 L24 30 L12 6 Z" fill="${earned ? '#2D6FD1' : 'var(--dusk-2)'}"></path><path d="M44 4 L34 26 L40 30 L52 6 Z" fill="${earned ? '#D9534F' : 'var(--dusk-2)'}"></path>
      <circle cx="32" cy="40" r="19" fill="${c}" stroke="${earned ? '#FFD27A' : 'var(--dusk-line)'}" stroke-width="3"></circle>${earned ? star(32, 40, 11, '#FFF9EF') : '<path d="M26 40 h12 M32 34 v12" stroke="var(--on-dusk-muted)" stroke-width="3" stroke-linecap="round"></path>'}</svg>`;
  }

  // ---------- celebrations: gentle confetti and sparkle bursts (Full animation only, no flashing) ----------
  function confetti(opts) {
    if (animLevel() !== 'full') return;
    opts = opts || {};
    try {
      const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      const dpr = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
      const cols = ['#F4A425', '#FFD27A', '#6FA2EE', '#1F8A5B', '#F0A36B', '#F7A8C4', '#FFF9EF'];
      const n = opts.n || Math.min(90, Math.round(W / 9));
      const ox = opts.x, oy = opts.y;
      const P = Array.from({ length: n }, (_, i) => ox !== undefined
        ? { x: ox, y: oy, vx: Math.cos(i / n * 6.283) * (1.5 + Math.random() * 2.5), vy: Math.sin(i / n * 6.283) * (1.5 + Math.random() * 2.5) - 1.5, r: 3 + Math.random() * 3, c: cols[i % cols.length], a: Math.random() * 6, s: 0.02 + Math.random() * 0.04, star: true }
        : { x: Math.random() * W, y: -20 - Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 1.6, vy: 1.6 + Math.random() * 2.2, r: 4 + Math.random() * 4, c: cols[i % cols.length], a: Math.random() * 6, s: 0.02 + Math.random() * 0.05, round: i % 3 === 0 });
      const life = opts.life || (ox !== undefined ? 900 : 2600), t0 = performance.now();
      const frame = (t) => {
        const k = (t - t0) / life;
        if (k >= 1 || !cv.isConnected) { cv.remove(); return; }
        g.clearRect(0, 0, W, H); g.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
        P.forEach((p) => {
          p.x += p.vx; p.y += p.vy; p.a += p.s;
          if (p.star) { p.vy += 0.06; p.vx *= 0.97; } else { p.vy = Math.min(p.vy + 0.03, 3.4); p.x += Math.sin(p.a) * 0.6; }
          g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a);
          if (p.round) { g.beginPath(); g.arc(0, 0, p.r * 0.6, 0, 6.283); g.fill(); }
          else if (p.star) { g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? p.r * 0.4 : p.r; g.lineTo(Math.cos(i * 0.785) * rr, Math.sin(i * 0.785) * rr); } g.fill(); }
          else g.fillRect(-p.r, -p.r * 0.35, p.r * 2, p.r * 0.7); // no width flipping, so pieces don't flicker
          g.restore();
        });
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    } catch (e) { /* no canvas */ }
  }
  function celebrate(r) {
    if (!r) return;
    if (r.small) { confetti({ n: 40, life: 2000 }); if (!(r.badges || []).length) sfx('complete'); }
    else if (r.placement) { confetti({ n: 50, life: 2200 }); sfx('complete'); }
    else { confetti(); sfx('complete'); }
    if (r.newLit) setTimeout(() => sfx('lantern'), 800);
    if ((r.badges || []).length) setTimeout(() => sfx('badge'), r.newLit ? 1600 : 800);
  }

