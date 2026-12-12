{
  const { $, esc, connectClaude, showToast } = Utils;
  const {
    students: NAMES,
    cheers: CHEERS,
    signs: SIGNS,
    sampleLesson: SAMPLE_LESSON,
    impersonationSign: IMPERSONATION,
  } = Content.dashboard;
  /* ===== נתוני דמו ===== */
  const STAGES = SQU.STAGES.map((stage) => stage.name);
  const { STAGE_COUNT } = SQU;
  const COLS = ['#ECE6FF', '#CFF5EE', '#CFF5EE', '#FFF3C4', '#E7D6FF'];
  const TODAY = new Date(2026, 11, 5),
    DUE = new Date(2026, 11, 20);
  /* כיתה לדוגמה, קבועה (אותו seed בכל טעינה). ההתפלגות כתובה למסלול של 5 שלבים, ולכן done מוגבל ל־STAGE_COUNT */
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const S = NAMES.map((n, i) => {
    const r = rnd(),
      done = Math.min(
        r < 0.17 ? 0 : r < 0.3 ? 1 : r < 0.48 ? 2 : r < 0.72 ? 3 : r < 0.86 ? 4 : 5,
        STAGE_COUNT,
      );
    const last =
      done === 0
        ? rnd() < 0.5
          ? null
          : 10 + Math.floor(rnd() * 5)
        : Math.floor(rnd() * (done < 3 && rnd() < 0.4 ? 9 : 4));
    const xp = done ? [0, 170, 330, 480, 620, 780][done] + Math.floor(rnd() * 40) : 0;
    /* last = לפני כמה ימים נכנס/ה */
    const inProg = done < STAGE_COUNT && last !== null && last < 5;
    const dates = Array.from(
      { length: done },
      (_, k) => new Date(TODAY - 864e5 * (last + (done - 1 - k) * 2)),
    );
    return { id: i, n, c: COLS[i % 5], done, inProg, last, xp, dates, cheers: [] };
  });
  [27, 28].forEach((i) => Object.assign(S[i], { done: 0, last: null, inProg: false, xp: 0, dates: [] }));
  const daysAgo = (d) => (d === null ? 'לא נכנס/ה' : d === 0 ? 'היום' : d === 1 ? 'אתמול' : `לפני ${d} ימים`);
  const status = (s) =>
    s.done === STAGE_COUNT
      ? ['done', 'סיים/ה']
      : s.last === null
        ? ['none', 'לא התחיל/ה']
        : s.last >= 5
          ? ['stuck', 'תקוע/ה']
          : ['go', 'בדרך'];
  const fmt = (d) => `${d.getDate()}.${d.getMonth() + 1}`;
  /* ===== מצב ממשק ===== */
  const sel = new Set();
  let filter = 'all',
    q = '',
    sort = ['prog', -1],
    target = [];
  const FILTERS = [
    ['all', 'הכול'],
    ['stuck', 'תקועים'],
    ['none', 'לא התחילו'],
    ['go', 'בדרך'],
    ['done', 'סיימו'],
  ];
  const toast = (text) => showToast(text, { duration: 2800 });

  function side() {
    const N = S.length,
      counts = STAGES.map((_, i) => S.filter((s) => s.done > i).length);
    let drop = 0,
      at = 0;
    counts.forEach((c, i) => {
      const prev = i ? counts[i - 1] : N;
      if (prev - c > drop) {
        drop = prev - c;
        at = i;
      }
    });
    $('#funnel').innerHTML = STAGES.map(
      (n, i) =>
        `<div class="frow${i === at ? ' low' : ''}"><b title="${n}">${i + 1}. ${n}</b><div class="bar"><i style="width:0" data-w="${(counts[i] / N) * 100}"></i></div><span dir="ltr">${counts[i]}/${N}</span></div>`,
    ).join('');
    requestAnimationFrame(() =>
      document.querySelectorAll('#funnel i').forEach((i) => (i.style.width = i.dataset.w + '%')),
    );
    const days = Array.from(
      { length: 14 },
      (_, d) =>
        S.filter((s) => s.last === d).length + (d < 10 ? Math.round(4 + 6 * Math.abs(Math.sin(d * 1.7))) : 1),
    );
    const mx = Math.max(...days);
    $('#act').setAttribute(
      'aria-label',
      'מספר תלמידים פעילים בכל יום. ' + days.map((v, d) => `${daysAgo(d)}: ${v}`).join(', '),
    );
    $('#act').innerHTML = days
      .map(
        (v, d) =>
          `<i class="${d === 0 ? 't' : ''}" style="height:0" data-h="${(v / mx) * 100}" data-v="${v} פעילים · ${daysAgo(d)}"></i>`,
      )
      .join('');
    requestAnimationFrame(() =>
      document.querySelectorAll('#act i').forEach((i) => (i.style.height = i.dataset.h + '%')),
    );
  }
  function filters() {
    $('#filters').innerHTML = FILTERS.map(
      ([k, l]) =>
        `<button type="button" class="chip" data-f="${k}" aria-pressed="${filter === k}">${l}<span>${k === 'all' ? S.length : S.filter((s) => status(s)[0] === k).length}</span></button>`,
    ).join('');
  }
  function list() {
    const L = S.filter((s) => (filter === 'all' || status(s)[0] === filter) && s.n.includes(q));
    const [k, d] = sort,
      key = {
        name: (s) => s.n,
        prog: (s) => s.done + (s.inProg ? 0.5 : 0),
        xp: (s) => s.xp,
        last: (s) => (s.last === null ? 999 : s.last),
      }[k];
    L.sort((a, b) => {
      const x = key(a),
        y = key(b);
      return (x > y ? 1 : x < y ? -1 : 0) * d;
    });
    return L;
  }
  function rows() {
    const L = list();
    $('#rows').innerHTML = L.length
      ? L.map((s) => {
          const [sc, sl] = status(s),
            sent = s.cheers.length && s.cheers[s.cheers.length - 1].today;
          return `<tr class="${sel.has(s.id) ? 'sel' : ''}"><td><input type="checkbox" class="ck" data-sel="${s.id}" ${sel.has(s.id) ? 'checked' : ''} aria-label="בחירת ${esc(s.n)}"></td>
    <td><button type="button" class="nm" data-open="${s.id}"><i style="background:${s.c}">${esc(s.n[0])}</i><span>${esc(s.n)}</span></button></td>
    <td class="c-dots"><span class="dots" role="img" aria-label="${s.done} מתוך ${STAGE_COUNT} שלבים">${STAGES.map((_, i) => `<i class="${i < s.done ? 'd' : i === s.done && s.inProg ? 'p' : ''}"></i>`).join('')}</span></td>
    <td class="c-st"><span class="st ${sc}">${sl}</span></td><td class="num c-xp">${s.xp}</td><td class="c-last">${daysAgo(s.last)}</td>
    <td class="c-act"><button type="button" class="cheer${sent ? ' sent' : ''}" data-cheer="${s.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M21 3L3 10l7 3 3 7z"/><path d="M10 13l11-10"/></svg>${sent ? 'נשלח היום' : 'עידוד'}</button></td></tr>`;
        }).join('')
      : `<tr><td colspan="7" class="empty">אין תלמידים שמתאימים לסינון</td></tr>`;
    const vis = L.map((s) => s.id);
    $('#all').checked = vis.length && vis.every((i) => sel.has(i));
    $('#bulk').classList.toggle('on', sel.size > 0);
    $('#bulkN').textContent = `${sel.size} נבחרו`;
  }
  function all() {
    today();
    filters();
    rows();
  }

  function openDrawer(id) {
    const s = S[id],
      [sc, sl] = status(s);
    $('#dbody').innerHTML =
      `<div class="dh"><i style="background:${s.c}">${esc(s.n[0])}</i><div><h2>${esc(s.n)}</h2><span class="st ${sc}">${sl}</span> · <span dir="ltr">${s.xp} XP</span></div></div>
  <h3 style="font-size:19px;margin-bottom:10px">ההתקדמות במסלול</h3>
  <ul class="tl">${STAGES.map((n, i) => {
    const d = i < s.done,
      p = i === s.done && s.inProg;
    return `<li><span class="b ${d ? 'd' : p ? 'p' : ''}">${d ? '✓' : i + 1}</span><span><b>${n}</b><small>${d ? 'הושלם' : p ? 'בתהליך' : 'עוד לא'}</small></span><span style="color:var(--soft);font-size:14px">${d ? fmt(s.dates[i]) : ''}</span></li>`;
  }).join('')}</ul>
  <div class="hist"><b>פעילות אחרונה:</b> ${daysAgo(s.last)}<br><b>עידודים שנשלחו:</b> ${s.cheers.length ? s.cheers.map((c) => esc(c.t)).join('<br>') : 'עדיין לא'}</div>
  <p style="font-size:13px;color:var(--soft);margin:0 0 14px">מוצגים רק שלבים ותאריכים. התשובות במשחקים לא נשמרות אצל המורה.</p>
  <button type="button" class="btn" data-cheer="${s.id}" style="width:100%">שליחת עידוד ל${esc(s.n)}</button>`;
    $('#drawer').classList.add('on');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('on');
    setTimeout(() => $('#dx').focus(), 50);
  }
  function closeDrawer() {
    $('#drawer').classList.remove('on');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('on');
  }

  function openCheer(ids) {
    target = ids;
    const one = ids.length === 1 ? S[ids[0]] : null;
    $('#mto').textContent = one
      ? `אל: ${one.n} · ${one.done}/${STAGE_COUNT} שלבים`
      : `אל: ${ids.length} תלמידים · כל אחד יקבל את ההודעה עם השם שלו`;
    const def = one
      ? one.done === STAGE_COUNT
        ? 3
        : one.last === null || one.last >= 5
          ? 1
          : one.done >= 3
            ? 2
            : 0
      : 1;
    $('#tpl').innerHTML = CHEERS.map(
      ({ label }, i) => `<button type="button" data-t="${i}" aria-pressed="${i === def}">${label}</button>`,
    ).join('');
    $('#msg').value = CHEERS[def].text;
    $('#modal').classList.add('on');
    setTimeout(() => $('#msg').focus(), 50);
  }
  function fill(t, s) {
    return t.replaceAll('{שם}', s.n).replaceAll('{שלב}', STAGES[Math.min(s.done, STAGE_COUNT - 1)]);
  }
  function send() {
    const t = $('#msg').value.trim();
    if (!t) {
      $('#msg').focus();
      return;
    }
    target.forEach((id) => S[id].cheers.push({ t: fill(t, S[id]), today: 1 }));
    const from = document.querySelector(`[data-cheer="${target[0]}"]`);
    $('#modal').classList.remove('on');
    if (from) {
      const r = from.getBoundingClientRect(),
        p = document.createElement('div');
      p.className = 'plane';
      p.innerHTML =
        '<svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" stroke-width="1.8" stroke-linejoin="round"><path d="M21 3L3 10l7 3 3 7z"/><path d="M10 13l11-10" fill="none"/></svg>';
      p.style.left = r.left + 'px';
      p.style.top = r.top + 'px';
      document.body.append(p);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          p.style.transform = 'translate(-260px,-240px) rotate(-20deg) scale(1.4)';
          p.style.opacity = '0';
        }),
      );
      setTimeout(() => p.remove(), 950);
    }
    toast(target.length === 1 ? `ההודעה נשלחה ל${S[target[0]].n}` : `נשלחו ${target.length} הודעות אישיות`);
    sel.clear();
    closeDrawer();
    all();
  }

  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-f]');
    if (f) {
      filter = f.dataset.f;
      all();
      if (!e.target.closest('#filters')) $('.tbl').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const o = e.target.closest('[data-open]');
    if (o) return openDrawer(+o.dataset.open);
    const c = e.target.closest('[data-cheer]');
    if (c) return openCheer([+c.dataset.cheer]);
    const t = e.target.closest('[data-t]');
    if (t) {
      document.querySelectorAll('#tpl button').forEach((b) => b.setAttribute('aria-pressed', b === t));
      $('#msg').value = CHEERS[+t.dataset.t].text;
      return;
    }
    const so = e.target.closest('[data-sort]');
    if (so) {
      const k = so.dataset.sort;
      sort = [k, sort[0] === k ? -sort[1] : k === 'name' || k === 'last' ? 1 : -1];
      rows();
      return;
    }
  });
  $('#rows').addEventListener('change', (e) => {
    const c = e.target.closest('[data-sel]');
    if (!c) return;
    const id = +c.dataset.sel;
    c.checked ? sel.add(id) : sel.delete(id);
    rows();
  });
  $('#all').addEventListener('change', (e) => {
    list().forEach((s) => (e.target.checked ? sel.add(s.id) : sel.delete(s.id)));
    rows();
  });
  $('#q').addEventListener('input', (e) => {
    q = e.target.value.trim();
    rows();
  });
  $('#bulkSend').onclick = () => openCheer([...sel]);
  $('#bulkClear').onclick = () => {
    sel.clear();
    rows();
  };
  $('#msend').onclick = send;
  $('#mcancel').onclick = () => $('#modal').classList.remove('on');
  $('#modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') $('#modal').classList.remove('on');
  });
  $('#dx').onclick = closeDrawer;
  $('#scrim').onclick = closeDrawer;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('#modal').classList.remove('on');
      closeDrawer();
    }
  });

  /* ===== מפת ההבנה (נתוני דמו כיתתיים) ===== */
  const MIN_N = 5;
  function umap() {
    const L = SIGNS.filter((x) => x.students >= MIN_N).sort((a, b) => a.correctPercent - b.correctPercent),
      NA = SIGNS.filter((x) => x.students < MIN_N);
    $('#signs').innerHTML =
      L.map((x) => {
        const c = x.correctPercent < 50 ? 'low' : x.correctPercent < 75 ? 'mid' : 'ok',
          col = x.correctPercent < 50 ? 'var(--pink)' : x.correctPercent < 75 ? 'var(--yel)' : 'var(--mint)';
        return `<div class="sg ${c}"><span><b>${esc(x.name)}</b><small>${x.students} תלמידים נתקלו</small></span><div class="bar" role="img" aria-label="${x.correctPercent}% החלטות נכונות"><i style="background:${col}" data-w="${x.correctPercent}"></i></div><span class="pc" dir="ltr">${x.correctPercent}%</span><span class="q"><em>"${esc(x.example)}"</em><br>${100 - x.correctPercent}% ${esc(x.mistake)}</span>${x.correctPercent < 75 ? `<button type="button" class="mini" data-lesson="${esc(x.name)}">שיעור על זה</button>` : '<span></span>'}</div>`;
      }).join('') +
      NA.map(
        (x) =>
          `<div class="sg na"><span><b>${esc(x.name)}</b><small>${x.students} תלמידים נתקלו</small></span><div class="bar"></div><span class="pc">–</span><span class="q">עוד אין מספיק תלמידים כדי להציג בלי לחשוף מישהו</span><span></span></div>`,
      ).join('');
    requestAnimationFrame(() =>
      document.querySelectorAll('#signs .bar i').forEach((i) => (i.style.width = i.dataset.w + '%')),
    );
  }
  function today() {
    const N = S.length,
      avg = Math.round((S.reduce((a, s) => a + s.done, 0) / (N * STAGE_COUNT)) * 100),
      fin = S.filter((s) => s.done === STAGE_COUNT).length,
      act = S.filter((s) => s.last !== null && s.last < 7).length;
    $('#daysLeft').textContent = Math.round((DUE - TODAY) / 864e5);
    $('#strip').innerHTML =
      `<span><b dir="ltr">${avg}%</b> התקדמות ממוצעת</span><span><b dir="ltr">${fin}/${N}</b> סיימו וקיבלו תעודה</span><span><b>${act}</b> פעילים השבוע</span><span><b>${S.reduce((a, s) => a + s.cheers.length, 0)}</b> הודעות עידוד נשלחו</span>`;
    const need = S.filter((s) => ['stuck', 'none'].includes(status(s)[0])),
      fresh = need.filter((s) => !(s.cheers.length && s.cheers[s.cheers.length - 1].today));
    const w = SIGNS.filter((x) => x.students >= MIN_N).sort((a, b) => a.correctPercent - b.correctPercent),
      a = w[0],
      b = w[1];
    $('#today').innerHTML = `
  <article class="card tc t1"><span class="tag">דחיפה</span><h3>${need.length} תלמידים צריכים דחיפה</h3>
    <div class="avs">${need
      .slice(0, 6)
      .map((s) => `<i style="background:${s.c}" title="${esc(s.n)}">${esc(s.n[0])}</i>`)
      .join('')}</div>
    <p>${esc(
      need
        .slice(0, 4)
        .map((s) => s.n)
        .join(', '),
    )}${need.length > 4 ? ' ועוד' : ''}. לא נכנסו 5 ימים או יותר, או עוד לא התחילו.</p>
    ${fresh.length ? `<button type="button" class="btn" data-cheerall>עידוד אישי לכולם</button>` : `<button type="button" class="btn alt" data-f="stuck">כולם קיבלו עידוד היום</button>`}</article>
  <article class="card tc t2"><span class="tag">הסימן הכי חלש</span><h3>${esc(a.name)}</h3>
    <span class="big" dir="ltr">${a.correctPercent}%</span><p>מהכיתה זיהו אותו נכון. על ההודעה הזו נפלו הכי הרבה:</p>
    <div class="ex"><small>${esc(a.from)}</small>"${esc(a.example)}"</div>
    <button type="button" class="btn alt" data-goto="umap">לכל הסימנים</button></article>
  <article class="card tc t3"><span class="tag">מוכן למחר</span><h3>שיעור של 10 דקות</h3>
    <p>דיון קצר על <b>${esc(a.name)}</b> ועל <b>${esc(b.name)}</b>, עם הודעות אמיתיות מהמשחק ושאלות לכיתה.</p>
    <p style="font-size:13px">Claude מכין את המערך. את עוברת עליו ומחליטה.</p>
    <button type="button" class="btn" data-lesson="${esc(a.name)}|${esc(b.name)}">להכין את השיעור</button></article>`;
  }
  /* ===== מחולל שיעור ===== */
  let AI,
    lastKeys = [],
    lessonText = '';
  connectClaude('sample').then((ai) => {
    AI ??= ai;
  });
  /* מחזיר אותו מבנה ש־Claude מחזיר (ראו lessonPrompt) */
  function fallbackLesson([first, second]) {
    const { title, goal, opening, discussion, closing } = SAMPLE_LESSON;
    const version = second ? 'twoSigns' : 'oneSign';
    const fill = (text) =>
      text
        .replace('{sign}', first.name)
        .replace('{secondSign}', second?.name)
        .replace('{secondExample}', second?.example);
    const { impersonation, general } = discussion.howToCheck;
    return {
      title: fill(title[version]),
      goal: goal[version],
      parts: [
        {
          t: opening.title,
          m: opening.minutes,
          text: opening.text,
          board: first.example,
          boardFrom: first.from,
        },
        {
          t: discussion.title,
          m: discussion.minutes,
          text: discussion.text,
          qs: [
            discussion.whyReply,
            first.name === IMPERSONATION ? impersonation : general,
            fill(discussion.lastQuestion[version]),
          ],
        },
        {
          t: closing.title,
          m: closing.minutes,
          text: closing.text,
          take: [first.why, second?.why].filter(Boolean).join(' '),
        },
      ],
    };
  }
  function lessonPrompt(xs) {
    return `את/ה מסייע/ת למחנכת בחטיבת ביניים (כיתה ח'). הכיתה שיחקה במשחק על בטיחות ברשת. אלה הסימנים שהכיתה הכי פחות זיהתה, עם הודעה אמיתית מהמשחק:
${xs.map((x) => `- ${x.name}: ${x.correctPercent}% זיהו נכון. ההודעה: "${x.example}". ההסבר: ${x.why}`).join('\n')}
כתוב/כתבי מערך שיעור קצר של 10 דקות בעברית פשוטה, בטון חם ומכבד, מתאים לבית ספר דתי. בלי ספרות, בלי סרטים, בלי שמות אמיתיים. 
החזר JSON בלבד במבנה: {"title":"","goal":"","parts":[{"t":"פתיחה","m":2,"text":"","board":"הודעה לכתוב על הלוח"},{"t":"דיון","m":5,"text":"","qs":["","",""]},{"t":"סיכום","m":3,"text":"","take":"משפט סיכום"}]}`;
  }
  function validL(r) {
    return (
      r && r.title && Array.isArray(r.parts) && r.parts.length >= 3 && r.parts.every((p) => p.t && p.text)
    );
  }
  function drawLesson(L, usedAI) {
    $('#lt').textContent = L.title;
    $('#lsrc').innerHTML = usedAI
      ? 'נוצר ע"י Claude מנתוני הכיתה · כדאי לעבור לפני השיעור'
      : `<span class="demo">מערך לדוגמה</span> ${AI === null ? 'אין כאן חיבור ל-AI, לכן מוצג מערך מוכן מראש' : 'הניסוח האוטומטי לא הצליח, לכן מוצג מערך מוכן מראש'}`;
    $('#lbody').innerHTML =
      `<p style="margin:0"><b>המטרה:</b> ${esc(L.goal || '')}</p>` +
      L.parts
        .map(
          (p) =>
            `<section class="${p.take ? 'take' : ''}"><h4>${esc(p.t)}<span>${esc(p.m || '')} דק'</span></h4><p>${esc(p.text)}</p>${p.board ? `<div class="board"><small>על הלוח${p.boardFrom ? ' · ' + esc(p.boardFrom) : ''}</small>"${esc(p.board)}"</div>` : ''}${p.qs ? `<ul>${p.qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}${p.take ? `<p style="margin-top:6px"><b>${esc(p.take)}</b></p>` : ''}</section>`,
        )
        .join('');
    lessonText = [
      L.title,
      'המטרה: ' + (L.goal || ''),
      ...L.parts.map(
        (p) =>
          `${p.t} (${p.m} דק'): ${p.text}${p.board ? '\nעל הלוח: "' + p.board + '"' : ''}${p.qs ? '\n' + p.qs.map((q) => '- ' + q).join('\n') : ''}${p.take ? '\n' + p.take : ''}`,
      ),
    ].join('\n\n');
  }
  async function lesson(keys) {
    lastKeys = keys;
    const xs = keys.map((k) => SIGNS.find((x) => x.name === k)).filter(Boolean);
    if (xs.length === 1) {
      const o = SIGNS.filter((x) => x.students >= MIN_N && x.name !== xs[0].name).sort(
        (a, b) => a.correctPercent - b.correctPercent,
      )[0];
      if (o) xs.push(o);
    }
    $('#lt').textContent = 'מכין את השיעור...';
    $('#lsrc').textContent = 'Claude עובר על נתוני הכיתה';
    $('#lbody').innerHTML =
      '<div class="skel" style="width:70%"></div><div class="skel"></div><div class="skel" style="width:85%"></div><div class="skel" style="width:60%"></div>';
    $('#lesson').classList.add('on');
    AI ??= await connectClaude('sample', 3000);
    let L = null,
      used = false;
    if (AI) {
      try {
        const r = await AI.json(lessonPrompt(xs), { modelTier: 'default' });
        if (validL(r)) {
          L = r;
          used = true;
        }
      } catch (error) {
        console.warn('Claude could not write the lesson, using the sample lesson:', error);
        if (error?.code === 'not_granted') AI = null;
      }
    }
    if (!L) {
      await new Promise((r) => setTimeout(r, 1400));
      L = fallbackLesson(xs);
    }
    drawLesson(L, used);
    setTimeout(() => $('#lclose').focus(), 50);
  }
  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-lesson]');
    if (l) {
      lesson(l.dataset.lesson.split('|'));
      return;
    }
    if (e.target.closest('[data-cheerall]')) {
      openCheer(S.filter((s) => ['stuck', 'none'].includes(status(s)[0])).map((s) => s.id));
      return;
    }
    const g = e.target.closest('[data-goto]');
    if (g) {
      $('#' + g.dataset.goto).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  $('#lclose').onclick = () => $('#lesson').classList.remove('on');
  $('#lagain').onclick = () => lesson(lastKeys);
  $('#lprint').onclick = () => window.print();
  $('#lcopy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(lessonText);
      toast('המערך הועתק');
    } catch {
      toast('לא הצלחתי להעתיק. אפשר לסמן ולהעתיק ידנית');
    }
  };
  $('#lesson').addEventListener('click', (e) => {
    if (e.target.id === 'lesson') $('#lesson').classList.remove('on');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('#lesson').classList.remove('on');
  });

  side();
  all();
  umap();
}
