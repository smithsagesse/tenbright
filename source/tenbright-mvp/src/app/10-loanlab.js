  // ---------- Loan Lab (Real-World Math plan, step 4; owner's decision 2): Grades 4-5, behind a parent switch that is off ----------
  const loansOn = () => !!(S.settings && S.settings.loans);
  const llGradeOk = (ch) => Number(ch.grade) >= 4;
  const llOpen = (ch) => advOn() && loansOn() && llGradeOk(ch) && !!ch.skills.FN07 && LIT.includes(ch.skills.FN07.status);
  const LL_SAY = 'A loan is money you get now and pay back later. Each year you pay interest on what you still owe. The rest of your payment makes the loan smaller.';
  const LL_NOTE = 'The money is pretend. Real loans have their own extra costs and can grow faster or slower. A loan costs more than the money you get.';
  const llSummary = (sim) => 'You pay back ' + usd(sim.paid) + ' in ' + sim.years + ' years: the ' + usd(sim.P * 100) + ' loan plus ' + usd(sim.interest) + ' of interest.';
  function openLoanLab() {
    const ch = child(); if (!llOpen(ch)) return;
    view = { name: 'loanlab', ll: view.ll || { P: 500, t: 1, k: 1, extra: 0 } };
    session = null; render(); speak(LL_SAY + ' ' + llSummary(E.loanSim(view.ll.P, view.ll.t, view.ll.k, view.ll.extra)));
  }
  function llSet(k, v) {
    const g = Object.assign({}, view.ll); g[k] = Number(v); view.ll = g;
    render(); speak(llSummary(E.loanSim(g.P, g.t, g.k, g.extra)));
  }
  function llChart(sim) {
    const max = Math.max(...sim.rows.map((r) => r.payment));
    const bars = sim.rows.map((r) => `<div class="gl-col"><div class="gl-bars"><span class="ll-stack" style="height:${Math.max(3, Math.round(100 * r.payment / max))}%"><span class="ll-int" style="height:${Math.round(100 * r.interest / r.payment)}%"></span><span class="ll-down"></span></span></div><span class="gl-year">${r.y}</span></div>`).join('');
    return `<div class="gl-chart" aria-hidden="true">${bars}</div><p class="gl-axis" aria-hidden="true">Years</p>
      <div class="gl-key"><span><i class="gl-sw ll-i"></i>Interest</span><span><i class="gl-sw ll-d"></i>Pays down the loan</span></div>
      <div class="ll-scroll"><table class="gl-table"><thead><tr><th scope="col">Year</th><th scope="col" class="ll-start">Owed at the start</th><th scope="col">Interest</th><th scope="col">Payment</th><th scope="col">Still owed</th></tr></thead><tbody>${sim.rows.map((r) => `<tr><th scope="row" class="num">${r.y}</th><td class="num ll-start">${usd(r.start)}</td><td class="num">${usd(r.interest)}</td><td class="num">${usd(r.payment)}</td><td class="num">${usd(r.end)}</td></tr>`).join('')}</tbody></table></div>
      ${sim.rounded ? '<p class="hint-text">Interest is rounded to the nearest cent.</p>' : ''}`;
  }
  // the same loan with each payment: a smaller payment takes longer and costs more interest
  function llCompare(g) {
    return `<h3 class="ll-h">Compare the payments</h3><div class="ll-scroll"><table class="gl-table"><thead><tr><th scope="col">Payment each year</th><th scope="col">Years</th><th scope="col">Interest in all</th><th scope="col">Paid back in all</th></tr></thead><tbody>${E.LOAN_PAYS.map((_, k) => { const s = E.loanSim(g.P, g.t, k, g.extra); return `<tr${k === g.k ? ' class="ll-sel"' : ''}><th scope="row" class="num">${usd(E.loanPay(g.P, k) * 100)}</th><td class="num">${s.years}</td><td class="num">${usd(s.interest)}</td><td class="num">${usd(s.paid)}</td></tr>`; }).join('')}</tbody></table></div><p class="speech">A smaller payment takes more years and costs more interest.</p>`;
  }
  function startLoanQuiz() {
    const g = view.ll, q = E.loanQuiz(g.P, g.t, g.k);
    session = { mode: 'game', game: 'adventure', lab: 'loanlab', ll: g, intro: q.intro, rounds: q.steps, i: 0, first: 0, tries: 0, picked: null, slices: [], entry: '', fb: null, start: Date.now(), ideaRight: null };
    view = { name: 'game', ll: g }; react('hello'); sfx('start'); render(); speak(q.intro + ' ' + q.steps[0].prompt);
  }
