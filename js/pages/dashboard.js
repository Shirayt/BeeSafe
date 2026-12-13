(() => {
  'use strict';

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
    ASSIGNED = new Date(2026, 10, 24),
    DUE = new Date(2026, 11, 20);
  /* היחידה והכיתה שהדשבורד מציג */
  const DEMO_UNIT = 'stranger',
    CLASS_NAME = I18n.t('teacher.demoClasses.c2');
  /* {שם} ו־{שלב} בהודעת עידוד: המורה כותבת אותם, וכל תלמיד מקבל את השם והשלב שלו */
  const NAME_TOKEN = I18n.t('dashboard.cheer.nameToken'),
    STAGE_TOKEN = I18n.t('dashboard.cheer.stageToken');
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
  const daysAgo = (d) =>
    d === null
      ? I18n.t('dashboard.lastSeen.never')
      : d === 0
        ? I18n.t('dashboard.lastSeen.today')
        : d === 1
          ? I18n.t('dashboard.lastSeen.yesterday')
          : I18n.t('dashboard.lastSeen.daysAgo', { count: d });
  const status = (s) =>
    s.done === STAGE_COUNT
      ? ['done', I18n.t('dashboard.status.done')]
      : s.last === null
        ? ['none', I18n.t('dashboard.status.none')]
        : s.last >= 5
          ? ['stuck', I18n.t('dashboard.status.stuck')]
          : ['go', I18n.t('dashboard.status.go')];
  const fmt = (d) => I18n.formatDate(d, { day: 'numeric', month: 'numeric' });
  const percent = (n) => I18n.formatNumber(n / 100, { style: 'percent' });
  /* ===== מצב ממשק ===== */
  const sel = new Set();
  let filter = 'all',
    q = '',
    sort = ['prog', -1],
    target = [];
  const FILTERS = [
    ['all', I18n.t('dashboard.filters.all')],
    ['stuck', I18n.t('dashboard.filters.stuck')],
    ['none', I18n.t('dashboard.filters.none')],
    ['go', I18n.t('dashboard.filters.go')],
    ['done', I18n.t('dashboard.filters.done')],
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
        `<div class="frow${i === at ? ' low' : ''}"><b title="${esc(n)}">${i + 1}. ${esc(n)}</b><div class="bar"><i style="width:0" data-w="${(counts[i] / N) * 100}"></i></div><span dir="ltr">${counts[i]}/${N}</span></div>`,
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
      I18n.t('dashboard.activity.label', { days: days.map((v, d) => `${daysAgo(d)}: ${v}`).join(', ') }),
    );
    $('#act').innerHTML = days
      .map(
        (v, d) =>
          `<i class="${d === 0 ? 't' : ''}" style="height:0" data-h="${(v / mx) * 100}" data-v="${esc(I18n.t('dashboard.activity.day', { count: v, day: daysAgo(d) }))}"></i>`,
      )
      .join('');
    requestAnimationFrame(() =>
      document.querySelectorAll('#act i').forEach((i) => (i.style.height = i.dataset.h + '%')),
    );
  }
  function filters() {
    $('#filters').innerHTML = FILTERS.map(
      ([k, l]) =>
        `<button type="button" class="chip" data-f="${k}" aria-pressed="${filter === k}">${esc(l)}<span>${k === 'all' ? S.length : S.filter((s) => status(s)[0] === k).length}</span></button>`,
    ).join('');
  }
  function list() {
    const L = S.filter((s) => (filter === 'all' || status(s)[0] === filter) && I18n.matches(s.n, q));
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
      return (typeof x === 'string' ? I18n.compare(x, y) : x - y) * d;
    });
    return L;
  }
  function rows() {
    const L = list();
    $('#rows').innerHTML = L.length
      ? L.map((s) => {
          const [sc, sl] = status(s),
            sent = s.cheers.length && s.cheers[s.cheers.length - 1].today;
          return `<tr class="${sel.has(s.id) ? 'sel' : ''}"><td><input type="checkbox" class="ck" data-sel="${s.id}" ${sel.has(s.id) ? 'checked' : ''} aria-label="${esc(I18n.t('dashboard.table.select', { name: s.n }))}"></td>
    <td><button type="button" class="nm" data-open="${s.id}"><i style="background:${s.c}">${esc(s.n[0])}</i><span>${esc(s.n)}</span></button></td>
    <td class="c-dots"><span class="dots" role="img" aria-label="${esc(I18n.t('dashboard.table.progress', { done: s.done, total: STAGE_COUNT }))}">${STAGES.map((_, i) => `<i class="${i < s.done ? 'd' : i === s.done && s.inProg ? 'p' : ''}"></i>`).join('')}</span></td>
    <td class="c-st"><span class="st ${sc}">${esc(sl)}</span></td><td class="num c-xp">${I18n.formatNumber(s.xp)}</td><td class="c-last">${esc(daysAgo(s.last))}</td>
    <td class="c-act"><button type="button" class="cheer${sent ? ' sent' : ''}" data-cheer="${s.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M21 3L3 10l7 3 3 7z"/><path d="M10 13l11-10"/></svg>${esc(sent ? I18n.t('dashboard.table.sentToday') : I18n.t('dashboard.table.cheer'))}</button></td></tr>`;
        }).join('')
      : `<tr><td colspan="7" class="empty">${esc(I18n.t('dashboard.table.empty'))}</td></tr>`;
    const vis = L.map((s) => s.id);
    $('#all').checked = vis.length && vis.every((i) => sel.has(i));
    $('#bulk').classList.toggle('on', sel.size > 0);
    $('#bulkN').textContent = I18n.t('dashboard.table.selected', { count: sel.size });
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
      `<div class="dh"><i style="background:${s.c}">${esc(s.n[0])}</i><div><h2>${esc(s.n)}</h2><span class="st ${sc}">${esc(sl)}</span> · <span dir="ltr">${esc(I18n.t('common.xp', { xp: s.xp }))}</span></div></div>
  <h3 style="font-size:19px;margin-bottom:10px">${esc(I18n.t('dashboard.drawer.progress'))}</h3>
  <ul class="tl">${STAGES.map((n, i) => {
    const d = i < s.done,
      p = i === s.done && s.inProg;
    return `<li><span class="b ${d ? 'd' : p ? 'p' : ''}">${d ? '✓' : i + 1}</span><span><b>${esc(n)}</b><small>${esc(d ? I18n.t('dashboard.drawer.done') : p ? I18n.t('dashboard.drawer.inProgress') : I18n.t('dashboard.drawer.notYet'))}</small></span><span style="color:var(--soft);font-size:14px">${d ? fmt(s.dates[i]) : ''}</span></li>`;
  }).join('')}</ul>
  <div class="hist"><b>${esc(I18n.t('dashboard.drawer.lastActive'))}</b> ${esc(daysAgo(s.last))}<br><b>${esc(I18n.t('dashboard.drawer.cheersSent'))}</b> ${s.cheers.length ? s.cheers.map((c) => esc(c.t)).join('<br>') : esc(I18n.t('dashboard.drawer.noCheers'))}</div>
  <p style="font-size:13px;color:var(--soft);margin:0 0 14px">${esc(I18n.t('dashboard.drawer.privacy'))}</p>
  <button type="button" class="btn" data-cheer="${s.id}" style="width:100%">${esc(I18n.t('dashboard.drawer.sendCheer', { name: s.n }))}</button>`;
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
      ? I18n.t('dashboard.cheer.toOne', { name: one.n, done: one.done, total: STAGE_COUNT })
      : I18n.t('dashboard.cheer.toMany', { count: ids.length });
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
      ({ label }, i) =>
        `<button type="button" data-t="${i}" aria-pressed="${i === def}">${esc(label)}</button>`,
    ).join('');
    $('#msg').value = CHEERS[def].text;
    $('#modal').classList.add('on');
    setTimeout(() => $('#msg').focus(), 50);
  }
  function fill(t, s) {
    return t.replaceAll(NAME_TOKEN, s.n).replaceAll(STAGE_TOKEN, STAGES[Math.min(s.done, STAGE_COUNT - 1)]);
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
    toast(
      target.length === 1
        ? I18n.t('dashboard.cheer.sentOne', { name: S[target[0]].n })
        : I18n.t('dashboard.cheer.sentMany', { count: target.length }),
    );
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
        return `<div class="sg ${c}"><span><b>${esc(x.name)}</b><small>${esc(I18n.t('dashboard.signs.met', { count: x.students }))}</small></span><div class="bar" role="img" aria-label="${esc(I18n.t('dashboard.signs.correct', { percent: percent(x.correctPercent) }))}"><i style="background:${col}" data-w="${x.correctPercent}"></i></div><span class="pc" dir="ltr">${percent(x.correctPercent)}</span><span class="q"><em>"${esc(x.example)}"</em><br>${percent(100 - x.correctPercent)} ${esc(x.mistake)}</span>${x.correctPercent < 75 ? `<button type="button" class="mini" data-lesson="${esc(x.name)}">${esc(I18n.t('dashboard.signs.lesson'))}</button>` : '<span></span>'}</div>`;
      }).join('') +
      NA.map(
        (x) =>
          `<div class="sg na"><span><b>${esc(x.name)}</b><small>${esc(I18n.t('dashboard.signs.met', { count: x.students }))}</small></span><div class="bar"></div><span class="pc">–</span><span class="q">${esc(I18n.t('dashboard.signs.tooFew'))}</span><span></span></div>`,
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
    $('#due').innerHTML = I18n.tHtml('dashboard.dueHtml', {
      count: Math.round((DUE - TODAY) / 864e5),
      date: fmt(DUE),
    });
    $('#strip').innerHTML =
      `<span><b dir="ltr">${percent(avg)}</b> ${esc(I18n.t('dashboard.strip.average'))}</span><span><b dir="ltr">${fin}/${N}</b> ${esc(I18n.t('dashboard.strip.finished'))}</span><span><b>${act}</b> ${esc(I18n.t('dashboard.strip.active'))}</span><span><b>${S.reduce((a, s) => a + s.cheers.length, 0)}</b> ${esc(I18n.t('dashboard.strip.cheers'))}</span>`;
    const need = S.filter((s) => ['stuck', 'none'].includes(status(s)[0])),
      fresh = need.filter((s) => !(s.cheers.length && s.cheers[s.cheers.length - 1].today));
    const w = SIGNS.filter((x) => x.students >= MIN_N).sort((a, b) => a.correctPercent - b.correctPercent),
      a = w[0],
      b = w[1],
      pushNames = need
        .slice(0, 4)
        .map((s) => s.n)
        .join(', ');
    $('#today').innerHTML = `
  <article class="card tc t1"><span class="tag">${esc(I18n.t('dashboard.today.pushTag'))}</span><h3>${esc(I18n.t('dashboard.today.pushTitle', { count: need.length }))}</h3>
    <div class="avs">${need
      .slice(0, 6)
      .map((s) => `<i style="background:${s.c}" title="${esc(s.n)}">${esc(s.n[0])}</i>`)
      .join('')}</div>
    <p>${esc(
      need.length > 4
        ? I18n.t('dashboard.today.pushNamesMore', { names: pushNames })
        : I18n.t('dashboard.today.pushNames', { names: pushNames }),
    )}</p>
    ${fresh.length ? `<button type="button" class="btn" data-cheerall>${esc(I18n.t('dashboard.today.cheerAll'))}</button>` : `<button type="button" class="btn alt" data-f="stuck">${esc(I18n.t('dashboard.today.allCheered'))}</button>`}</article>
  <article class="card tc t2"><span class="tag">${esc(I18n.t('dashboard.today.weakestTag'))}</span><h3>${esc(a.name)}</h3>
    <span class="big" dir="ltr">${percent(a.correctPercent)}</span><p>${esc(I18n.t('dashboard.today.weakestText'))}</p>
    <div class="ex"><small>${esc(a.from)}</small>"${esc(a.example)}"</div>
    <button type="button" class="btn alt" data-goto="umap">${esc(I18n.t('dashboard.today.allSigns'))}</button></article>
  <article class="card tc t3"><span class="tag">${esc(I18n.t('dashboard.today.lessonTag'))}</span><h3>${esc(I18n.t('dashboard.lesson.title'))}</h3>
    <p>${I18n.tHtml('dashboard.today.lessonTextHtml', { first: a.name, second: b.name })}</p>
    <p style="font-size:13px">${esc(I18n.t('dashboard.today.lessonNote'))}</p>
    <button type="button" class="btn" data-lesson="${esc(a.name)}|${esc(b.name)}">${esc(I18n.t('dashboard.today.lessonButton'))}</button></article>`;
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
    return I18n.t('dashboard.lesson.prompt', {
      signs: xs
        .map((x) =>
          I18n.t('dashboard.lesson.promptSign', {
            name: x.name,
            percent: x.correctPercent,
            example: x.example,
            why: x.why,
          }),
        )
        .join('\n'),
    });
  }
  function validL(r) {
    return (
      r && r.title && Array.isArray(r.parts) && r.parts.length >= 3 && r.parts.every((p) => p.t && p.text)
    );
  }
  function drawLesson(L, usedAI) {
    $('#lt').textContent = L.title;
    $('#lsrc').innerHTML = usedAI
      ? esc(I18n.t('dashboard.lesson.byAi'))
      : `<span class="demo">${esc(I18n.t('dashboard.lesson.sample'))}</span> ${esc(AI === null ? I18n.t('dashboard.lesson.noAi') : I18n.t('dashboard.lesson.aiFailed'))}`;
    $('#lbody').innerHTML =
      `<p style="margin:0"><b>${esc(I18n.t('dashboard.lesson.goal'))}</b> ${esc(L.goal || '')}</p>` +
      L.parts
        .map(
          (p) =>
            `<section class="${p.take ? 'take' : ''}"><h4>${esc(p.t)}<span>${esc(I18n.t('dashboard.lesson.minutes', { n: p.m || '' }))}</span></h4><p>${esc(p.text)}</p>${p.board ? `<div class="board"><small>${esc(I18n.t('dashboard.lesson.board'))}${p.boardFrom ? ' · ' + esc(p.boardFrom) : ''}</small>"${esc(p.board)}"</div>` : ''}${p.qs ? `<ul>${p.qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}${p.take ? `<p style="margin-top:6px"><b>${esc(p.take)}</b></p>` : ''}</section>`,
        )
        .join('');
    lessonText = [
      L.title,
      I18n.t('dashboard.lesson.goal') + ' ' + (L.goal || ''),
      ...L.parts.map(
        (p) =>
          `${p.t} (${I18n.t('dashboard.lesson.minutes', { n: p.m })}): ${p.text}${p.board ? '\n' + I18n.t('dashboard.lesson.boardCopy', { text: p.board }) : ''}${p.qs ? '\n' + p.qs.map((q) => '- ' + q).join('\n') : ''}${p.take ? '\n' + p.take : ''}`,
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
    $('#lt').textContent = I18n.t('dashboard.lesson.preparing');
    $('#lsrc').textContent = I18n.t('dashboard.lesson.claudeReading');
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
      toast(I18n.t('dashboard.lesson.copied'));
    } catch {
      toast(I18n.t('dashboard.lesson.copyFailed'));
    }
  };
  $('#lesson').addEventListener('click', (e) => {
    if (e.target.id === 'lesson') $('#lesson').classList.remove('on');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') $('#lesson').classList.remove('on');
  });

  $('#assigned').textContent = I18n.t('dashboard.assigned', { date: fmt(ASSIGNED) });
  $('#heading').textContent = I18n.t('dashboard.heading', {
    unit: SQU.byId(DEMO_UNIT).title,
    className: CLASS_NAME,
  });
  const [thisClass, nextClass] = $('#classPick').options;
  thisClass.textContent = I18n.t('teacher.classOption', {
    className: CLASS_NAME,
    students: I18n.t('teacher.students', { count: S.length }),
  });
  nextClass.textContent = I18n.t('teacher.classSoon', { className: I18n.t('teacher.demoClasses.c3') });
  $('#cheerHint').textContent = I18n.t('dashboard.cheer.hint', { name: NAME_TOKEN, stage: STAGE_TOKEN });
  side();
  all();
  umap();
})();
