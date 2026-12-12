{
  const { $, esc, showToast } = Utils;
  const { myClass: MY_CLASS, posts: POSTS } = Content.educatorFeed;
  const ICON = {
    thx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M7 11v9H4v-9zM7 11l4-8c1.5 0 2.5 1 2.5 2.5V9h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  };
  const st = SQU.readFeed();
  const saveSt = () => SQU.saveFeed(st);
  const allPosts = () => [...st.mine, ...POSTS];
  let tag = 'הכול',
    kind = 'all',
    q = '',
    cur = null;
  /* html: טקסט שכבר עבר esc, ויכול לכלול קישור */
  function toast(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    showToast(template.content, { duration: 4200 });
  }
  const thx = (p) => p.thx + (st.thx[p.id] ? 1 : 0);
  function gain(p) {
    if (!p.gain) return '';
    const [a, b] = p.gain;
    return `<div class="gain"><span dir="ltr">${a}%</span><span class="tr" role="img" aria-label="זיהוי עלה מ־${a}% ל־${b}%"><i data-w="${b}"></i><s style="width:${a}%"></s></span><span dir="ltr" class="up">${b}%</span></div>`;
  }
  function fit() {
    const R = POSTS.filter((p) => p.tags.includes(MY_CLASS.sign))
      .sort((a, b) => (b.gain ? b.gain[1] - b.gain[0] : 0) - (a.gain ? a.gain[1] - a.gain[0] : 0))
      .slice(0, 3);
    $('#fit').innerHTML =
      `<span class="k">מתאים לכיתה שלך</span><h2 id="fitT">כיתה ${MY_CLASS.name} מזהה ${esc(MY_CLASS.sign)} רק ב־<b dir="ltr">${MY_CLASS.correctPercent}%</b></h2><p>אלה היחידות והשיעורים שעזרו הכי הרבה לכיתות אחרות בדיוק בזה. <a href="dashboard.html">לנתונים בדשבורד</a></p>
  <div class="recs">${R.map((p) => `<article class="rec"><span class="ty">${p.kind === 'u' ? 'יחידה' : 'שיעור 10 דקות'} · ${esc(p.who)}</span><h3>${esc(p.title)}</h3>${p.gain ? `${gain(p)}<small>זיהוי ${esc(MY_CLASS.sign)} ב־${p.classes} כיתות ששיחקו</small>` : `<small>${p.classes} כיתות השתמשו · ${thx(p)} תודות</small>`}<div class="row"><button type="button" class="btn sbtn" data-assign="${p.id}">${p.kind === 'u' ? 'להקצות לכיתה' : 'לשיעור מחר'}</button><button type="button" class="ib" data-go="${p.id}">לפרטים</button></div></article>`).join('')}</div>`;
  }
  function chips() {
    const T = ['הכול', ...new Set(allPosts().flatMap((p) => p.tags))].slice(0, 8);
    $('#chips').innerHTML = T.map(
      (t) =>
        `<button type="button" class="chip" data-tag="${esc(t)}" aria-pressed="${t === tag}">${esc(t)}</button>`,
    ).join('');
    $('#kinds').innerHTML = [
      ['all', 'כל הסוגים'],
      ['u', 'יחידות'],
      ['l', 'שיעורים'],
    ]
      .map(
        ([k, l]) =>
          `<button type="button" class="chip" data-kind="${k}" aria-pressed="${k === kind}">${l}</button>`,
      )
      .join('');
  }
  function post(p) {
    const sv = !!st.save[p.id],
      ty = !!st.thx[p.id];
    return `<article class="card post" id="${p.id}"><div class="ph"><span class="av" style="background:${p.col}">${esc(p.who[0])}</span><span><b>${esc(p.who)}${p.mine ? ' (את)' : ''}</b><small>${esc(p.role)} · ${esc(p.ago)}</small></span><span class="badge ${p.kind}">${p.kind === 'u' ? 'יחידה' : 'שיעור 10 דקות'}</span></div>
  <h3>${esc(p.title)}</h3><p class="sum">${esc(p.sum)}</p>${p.say ? `<p class="say">"${esc(p.say)}"</p>` : ''}
  ${p.kind === 'u' ? (p.peek ? `<div class="peek"><small>מתוך היחידה</small>${esc(p.peek)}</div>` : '') : `<div class="lsn">${p.parts.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`}
  <div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}<span>${esc(p.grade)}</span></div>
  ${p.gain ? `<div style="max-width:360px;margin-bottom:10px">${gain(p)}<small style="color:var(--soft)">זיהוי הסימן לפני ואחרי, ב־${p.classes} כיתות</small></div>` : ''}
  <div class="meta"><span class="ok">✓ עברה 5 אישורי בדיקה</span><span>${p.classes} כיתות</span><span class="grow"></span>
   <button type="button" class="ib ty" data-thx="${p.id}" aria-pressed="${ty}" aria-label="${thx(p)} תודות">${ICON.thx}<span>${thx(p)}</span></button>
   <button type="button" class="ib" data-save="${p.id}" aria-pressed="${sv}">${ICON.save}${sv ? 'נשמר' : 'שמירה'}</button>
   ${p.unit ? `<button type="button" class="ib" data-try="${p.unit}">לנסות כתלמידה</button>` : ''}
   <button type="button" class="btn sbtn" data-assign="${p.id}">${p.kind === 'u' ? 'להקצות' : 'לשיעור מחר'}</button></div></article>`;
  }
  function posts() {
    const L = allPosts().filter(
      (p) =>
        (tag === 'הכול' || p.tags.includes(tag)) &&
        (kind === 'all' || p.kind === kind) &&
        (p.title + p.sum).includes(q),
    );
    $('#posts').innerHTML = L.length
      ? L.map(post).join('')
      : '<div class="card empty">לא נמצא שיתוף שמתאים לחיפוש</div>';
    const T = [...POSTS].sort((a, b) => thx(b) - thx(a)).slice(0, 3);
    $('#top3').innerHTML = T.map(
      (p) =>
        `<li><span class="av" style="background:${p.col}">${esc(p.who[0])}</span><span><a href="#${p.id}" data-go="${p.id}">${esc(p.title)}</a><small>${thx(p)} תודות · ${p.classes} כיתות</small></span></li>`,
    ).join('');
    requestAnimationFrame(() =>
      document.querySelectorAll('.gain i').forEach((i) => (i.style.width = i.dataset.w + '%')),
    );
  }
  function all() {
    fit();
    chips();
    posts();
  }
  function openM(id) {
    $(id).classList.add('on');
    setTimeout(() => $(id).querySelector('select,input,textarea,button.btn:not(.alt)')?.focus(), 60);
  }
  function closeM() {
    document.querySelectorAll('.modal').forEach((m) => m.classList.remove('on'));
  }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-tag]');
    if (g) {
      tag = g.dataset.tag;
      chips();
      posts();
      return;
    }
    const k = e.target.closest('[data-kind]');
    if (k) {
      kind = k.dataset.kind;
      chips();
      posts();
      return;
    }
    const t = e.target.closest('[data-thx]');
    if (t) {
      const id = t.dataset.thx;
      st.thx[id] = !st.thx[id];
      saveSt();
      posts();
      fit();
      return;
    }
    const s = e.target.closest('[data-save]');
    if (s) {
      const id = s.dataset.save;
      st.save[id] = !st.save[id];
      saveSt();
      posts();
      toast(st.save[id] ? 'נשמר אצלך' : 'הוסר מהשמורים');
      return;
    }
    const go = e.target.closest('[data-go]');
    if (go) {
      e.preventDefault();
      tag = 'הכול';
      kind = 'all';
      q = '';
      $('#q').value = '';
      chips();
      posts();
      const el = document.getElementById(go.dataset.go);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.animate([{ boxShadow: '0 0 0 6px #FFD95A' }, { boxShadow: '0 3px 0 var(--pop)' }], {
          duration: 1400,
        });
      }
      return;
    }
    const a = e.target.closest('[data-assign]');
    if (a) {
      cur = allPosts().find((p) => p.id === a.dataset.assign);
      if (cur.kind === 'l') {
        toast(`"${esc(cur.title)}" נוסף לשיעור של מחר <a href="dashboard.html">לדשבורד</a>`);
        return;
      }
      $('#maSub').textContent = `"${cur.title}" · ${cur.who}. הכיתה תקבל עותק שאפשר לערוך.`;
      openM('#mAssign');
      return;
    }
    const tr = e.target.closest('[data-try]');
    if (tr) {
      SQU.selectUnit(tr.dataset.try);
      location.href = '../../index.html';
      return;
    }
    if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) closeM();
  });
  $('#q').addEventListener('input', (e) => {
    q = e.target.value.trim();
    posts();
  });
  $('#maGo').onclick = () => {
    closeM();
    const d = new Date($('#maDue').value);
    toast(
      `"${esc(cur.title)}" הוקצתה לכיתה ${MY_CLASS.name} עד ${isNaN(d) ? '' : d.getDate() + '.' + (d.getMonth() + 1)} ${cur.unit ? `<a href="#" data-try="${cur.unit}">לראות כתלמידה</a>` : ''}`,
    );
  };
  $('#share').onclick = () => {
    const A = window.SQU ? (typeof SQU.all === 'function' ? SQU.all() : SQU.all) : [],
      mine = A.filter((u) => u.mine),
      opts = mine.length ? mine : [];
    $('#msPick').innerHTML = opts.length
      ? opts
          .map(
            (u, i) =>
              `<label><input type="radio" name="u" value="${esc(u.id)}" ${i ? '' : 'checked'}><span><b>${esc(u.title)}</b><br><small>${esc(u.summary || '')}</small></span></label>`,
          )
          .join('')
      : `<div class="hint" style="border:2px dashed var(--rule);border-radius:12px;padding:12px">עוד לא יצרת יחידה. <a href="create-unit.html">ליצירת יחידה</a> · אחרי האישור היא תופיע כאן.</div>`;
    $('#msGo').disabled = !opts.length;
    openM('#mShare');
  };
  $('#msGo').onclick = () => {
    const id = document.querySelector('#msPick input:checked')?.value,
      u = window.SQU && SQU.byId(id);
    if (!u) return;
    st.mine.unshift(SQU.feedPost(u, { say: $('#msSay').value.trim() }));
    saveSt();
    closeM();
    $('#msSay').value = '';
    tag = 'הכול';
    kind = 'all';
    all();
    toast('היחידה שותפה בפיד');
    window.scrollTo({ top: $('#posts').offsetTop - 90, behavior: 'smooth' });
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeM();
  });
  all();
}
