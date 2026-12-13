(() => {
  'use strict';

  const { $, esc, readSaved, readProgress, saveProgress, showToast } = Utils;
  const { mapLines, unitFinished, onboarding: STEPS } = Content.queenb;
  const IC = {
    done: '<svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none"/></svg>',
    play: '<svg class="icon-forward" viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="2.2" stroke-linejoin="round"><path d="M18 5v14L6 12z"/></svg>',
    cup: '<svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" stroke-width="1.8"><path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8l-1-4H9z"/></svg>',
  };
  /* כמה כל שלב במסלול זז הצידה. התבנית חוזרת אם יש יותר שלבים */
  const OFF = [0, 34, 58, 34, 0];
  const offset = (i) => OFF[i % OFF.length];
  const { STAGE_COUNT, isLastStage } = SQU;
  /* מה ששלבים שומרים בנפרד מהניקוד (SQU.saveForUnit). שלב ששומר מפתח משלו צריך להופיע גם כאן, כדי שהאיפוס
     ימחק אותו. האיפוס מוחק רק את היחידה הפעילה */
  const STAGE_STORAGE_KEYS = [
    'sqCase', // stage-1.js: תיק החקירה
    'sqWorlds', // stage-2.js: העולמות שנפתחו
  ];
  function resetProgress() {
    const saved = readProgress();
    if (saved.prog) delete saved.prog[SQU.cur.id];
    saveProgress(saved);
    STAGE_STORAGE_KEYS.forEach((key) => SQU.removeForUnit(key));
  }
  function streak(s) {
    const d = new Date(),
      today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      y = new Date(d - 864e5),
      yest = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
    if (s.last !== today) {
      s.streak = s.last === yest ? (s.streak || 1) + 1 : 1;
      s.last = today;
      saveProgress(s);
    }
    return s.streak || 1;
  }
  const UC = ['#E4DBFF', '#A2EADF', '#CFF5EE', '#FFD95A', '#E7D6FF'];
  /* תאריך ההגשה בהקצאה לדוגמה */
  const DEMO_DUE = new Date(2026, 11, 20);
  const unitKind = (u) =>
    u.mine ? I18n.t('map.unit.byTeacher') : u.demo ? I18n.t('map.unit.sample') : I18n.t('map.unit.topic');
  function render() {
    const s = readProgress();
    if (s.done && !s.prog) {
      s.prog = { stranger: s.done };
      delete s.done;
      saveProgress(s);
    }
    const U = SQU.cur,
      prog = (s.prog || {})[U.id] || {},
      done = prog,
      ST = SQU.STAGES,
      cur = ST.findIndex((_, i) => !done[i + 1]),
      all = !!s.all;
    /* היחידה הפעילה תמיד במפה, גם כשהיא בשפה אחרת מהממשק */
    const listed = SQU.listed(),
      units = listed.some((u) => u.id === U.id) ? listed : [U, ...listed],
      ui = units.findIndex((u) => u.id === U.id);
    $('#ubig').textContent = ui + 1;
    $('#uk').textContent = I18n.t('map.unit.label', { n: ui + 1, kind: unitKind(U) });
    $('#ut').textContent = U.title;
    $('#us').textContent = U.summary;
    I18n.markLang($('#ut'), U.lang);
    I18n.markLang($('#us'), U.lang);
    $('#ucard').style.background = U.rich ? '' : UC[ui % 5];
    $('#ucard').style.color = U.rich ? '' : '#2D2545';
    $('#uas').innerHTML =
      U.rich || U.mine
        ? `<span class="assign"><svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" stroke-width="2.2"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>${esc(I18n.t('map.unit.assigned', { due: I18n.formatDate(DEMO_DUE, { day: 'numeric', month: 'numeric' }) }))}</span> <span class="demo">${esc(I18n.t('common.demo'))}</span>`
        : `<span class="demo">${esc(I18n.t('map.unit.sample'))}</span>`;
    const days = streak(s);
    $('#streak').textContent = days;
    $('#streakDays').textContent = I18n.t('common.stats.days', { count: days });
    const P = s.prog || {};
    $('#total').textContent = I18n.formatNumber(
      Object.values(P).reduce((a, p) => a + Object.values(p).reduce((x, y) => x + y, 0), 0),
    );
    $('#certs').textContent = Object.values(P).filter((p) => p[STAGE_COUNT]).length;
    const doneCount = Object.keys(done).length,
      bar = $('#ubar');
    bar.setAttribute('aria-valuenow', doneCount);
    bar.setAttribute('aria-valuetext', I18n.t('map.progress', { done: doneCount, total: STAGE_COUNT }));
    bar.firstElementChild.style.width = (doneCount / STAGE_COUNT) * 100 + '%';
    $('#all').setAttribute('aria-pressed', all);
    $('#others').innerHTML = units
      .map((u, i) => {
        if (u.id === U.id) return '';
        const p = Object.keys(P[u.id] || {}).length;
        const tag = u.mine
          ? `<span class="tag">${esc(I18n.t('map.unit.byTeacher'))}</span>`
          : u.demo
            ? `<span class="tag" style="background:#A2EADF">${esc(I18n.t('map.unit.sampleTag'))}</span>`
            : '';
        return `<button type="button" class="box unitbtn" data-unit="${esc(u.id)}"><span class="n" style="background:${UC[i % 5]}">${i + 1}</span><span><b><span${I18n.langAttrs(u.lang)}>${esc(u.title)}</span>${tag}</b><small${I18n.langAttrs(u.lang)}>${esc(u.summary)}</small></span><span class="pr" style="${p ? '' : 'background:var(--card);color:var(--ink)'}">${p === STAGE_COUNT ? esc(I18n.t('map.unit.completed')) : `${p}/${STAGE_COUNT}`}</span></button>`;
      })
      .join('');
    const rows = ST.map((st, i) => {
      const n = i + 1,
        isDone = !!done[n],
        isCur = i === cur,
        open = isDone || isCur || all,
        cls = isDone ? 'done' : isCur ? 'cur' : open ? 'cur' : 'lock';
      const ic = !open ? IC.lock : isLastStage(n) ? IC.cup : isDone ? IC.done : IC.play;
      const buddy =
        isCur || (cur === -1 && isLastStage(n))
          ? `<span class="buddy${offset(i) >= 30 ? ' side' : ''}"><span class="mascot qbm">${QB.svg({}, { expr: cur === -1 ? 'joy' : 'happy' })}</span><span class="say">${cur === -1 ? unitFinished : mapLines[i]}</span></span>`
          : '';
      const label = [
        isCur && I18n.t('map.stage.start'),
        I18n.t('map.stage.label', { n, name: st.name }),
        isDone ? I18n.t('map.stage.done') : !open && I18n.t('map.stage.locked'),
      ]
        .filter(Boolean)
        .join(' · ');
      return `<div class="row" style="--o:${offset(i)}"><button type="button" class="node ${cls}" data-n="${n}" data-open="${open ? 1 : 0}" aria-label="${esc(label)}">${isCur ? `<span class="go">${esc(I18n.t('map.stage.start'))}</span>` : ''}<span class="disc">${ic}</span></button><span class="lab${open ? '' : ' lockd'}"><b>${n}. ${st.name}</b><small>${st.goal} · ${st.game}</small>${isDone ? `<span class="x" dir="ltr">+${done[n]} XP</span>` : ''}</span>${buddy}</div>`;
    }).join('');
    $('#path').innerHTML = '<svg class="road" id="road" aria-hidden="true"></svg>' + rows;
    road();
  }
  function road() {
    const svg = $('#road'),
      p = $('#path').getBoundingClientRect(),
      pts = [...document.querySelectorAll('.node')].map((b) => {
        const r = b.getBoundingClientRect();
        return [r.left + r.width / 2 - p.left, r.top + r.height / 2 - 4 - p.top];
      });
    if (pts.length < 2) return;
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1],
        [x1, y1] = pts[i],
        my = (y0 + y1) / 2;
      d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`;
    }
    svg.innerHTML = `<path d="${d}" fill="none" stroke="var(--line)" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="var(--card)" stroke-width="9" stroke-linecap="round" stroke-dasharray="2 16"/>`;
  }
  $('#path').addEventListener('click', (e) => {
    const b = e.target.closest('.node');
    if (!b) return;
    if (b.dataset.open === '1') {
      location.href = 'pages/student/' + SQU.stagePage(+b.dataset.n);
      return;
    }
    b.classList.remove('shake');
    void b.offsetWidth;
    b.classList.add('shake');
    showToast(I18n.t('map.stage.lockedToast'));
  });
  $('#all').onclick = () => {
    const s = readProgress();
    s.all = !s.all;
    saveProgress(s);
    render();
    showToast(s.all ? I18n.t('map.tools.allOpen') : I18n.t('map.tools.inOrder'));
  };
  $('#reset').onclick = () => {
    resetProgress();
    render();
    showToast(I18n.t('map.tools.resetDone'));
  };
  $('#others').addEventListener('click', (e) => {
    const b = e.target.closest('[data-unit]');
    if (!b) return;
    SQU.selectUnit(b.dataset.unit);
    location.reload();
  });
  const ro = new ResizeObserver(() => road());
  ro.observe($('#path'));
  window.addEventListener('pageshow', render);
  render();

  /* ===== QueenB: הארון והכניסה הראשונה ===== */
  function hdr() {
    $('#hbee').innerHTML = QB.svg({}, { still: 1 });
    const st = QB.stats(),
      all = Object.values(QB.ITEMS)
        .flat()
        .filter((i) => i.req),
      op = all.filter((i) => QB.unlocked(i, st)).length,
      seen = +readSaved('sqSeen') || 0;
    const nxt = all
      .filter((i) => !QB.unlocked(i, st) && i.req.xp != null)
      .sort((a, b) => a.req.xp - b.req.xp)[0];
    $('#closetc').innerHTML =
      `<span class="cb">${QB.svg({}, { expr: 'wink' })}</span><span><b>${esc(I18n.t('common.closet'))}${op > seen ? `<span class="newb">${esc(I18n.t('map.closet.new'))}</span>` : ''}</b><small>${esc(nxt ? I18n.t('map.closet.openedNext', { open: op, total: all.length, xp: nxt.req.xp }) : I18n.t('map.closet.opened', { open: op, total: all.length }))}</small></span><span class="go2">${esc(I18n.t('map.closet.dress'))}</span>`;
  }
  hdr();
  document.addEventListener('queenb', hdr);
  /* כניסה ראשונה */
  let step = 0,
    pick = QB.get();
  function drawBee(pop) {
    $('#obBee').innerHTML = QB.svg(pick, { expr: STEPS[step].expr || 'happy' });
    if (pop) {
      const s = $('#obBee .qb');
      s.classList.remove('pop');
      void s.getBoundingClientRect();
      s.classList.add('pop');
    }
  }
  function ob() {
    const S = STEPS[step];
    $('#obDots').innerHTML = STEPS.map(
      (_, i) => `<i class="${i === step ? 'on' : i < step ? 'past' : ''}"></i>`,
    ).join('');
    const say = $('#obSay');
    say.textContent = S.say;
    say.style.animation = 'none';
    void say.offsetWidth;
    say.style.animation = '';
    let h = '';
    if (S.kind === 'color')
      h = QB.COLORS.filter((c) => QB.unlocked(c))
        .map(
          (c) =>
            `<button type="button" class="sw" data-c="${c.id}" aria-pressed="${pick.color === c.id}"><i style="background:${c.c}"></i>${esc(c.n)}</button>`,
        )
        .join('');
    else if (S.kind) {
      const L = QB.ITEMS[S.kind].filter((i) => QB.unlocked(i));
      h = L.map(
        (i) =>
          `<button type="button" class="it" data-s="${S.kind}" data-i="${i.id}" aria-pressed="${pick[S.kind] === i.id}"><span class="pv">${QB.svg(Object.assign({}, pick, { [S.kind]: i.id }), { still: 1 })}</span>${esc(i.n)}</button>`,
      ).join('');
    }
    $('#obOpts').innerHTML = h;
    $('#obOpts').style.display = h ? '' : 'none';
    $('#obHint').textContent = S.kind && S.kind !== 'color' ? I18n.t('map.onboarding.moreItems') : '';
    $('#obBack').style.visibility = step ? 'visible' : 'hidden';
    $('#obNext').textContent = S.next || I18n.t('common.continue');
    drawBee(false);
  }
  $('#obOpts').addEventListener('click', (e) => {
    const c = e.target.closest('[data-c]'),
      t = e.target.closest('[data-i]');
    if (c) pick.color = c.dataset.c;
    else if (t) pick[t.dataset.s] = t.dataset.i;
    else return;
    document
      .querySelectorAll('#obOpts [aria-pressed]')
      .forEach((b) => b.setAttribute('aria-pressed', b === (c || t)));
    drawBee(true);
    if (t)
      document.querySelectorAll('#obOpts .it').forEach((b) => {
        b.querySelector('.pv').innerHTML = QB.svg(Object.assign({}, pick, { [b.dataset.s]: b.dataset.i }), {
          still: 1,
        });
      });
  });
  $('#obNext').onclick = () => {
    if (step < STEPS.length - 1) {
      step++;
      ob();
    } else {
      QB.set(Object.assign(pick, { done: true }));
      $('#ob').classList.remove('on');
      document.body.style.overflow = '';
      render();
    }
  };
  $('#obBack').onclick = () => {
    if (step) {
      step--;
      ob();
    }
  };
  $('#reob').onclick = () => {
    QB.set({ done: false });
    step = 0;
    pick = QB.get();
    $('#ob').classList.add('on');
    document.body.style.overflow = 'hidden';
    ob();
  };
  if (!QB.get().done) {
    $('#ob').classList.add('on');
    document.body.style.overflow = 'hidden';
    ob();
    setTimeout(() => $('#obNext').focus(), 100);
  }
})();
