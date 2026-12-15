(() => {
  'use strict';

  const { $, esc, showTitledToast, showXp, setUpModeButtons, throwConfetti } = Utils;
  const { melody } = Sound;
  const tone = (frequency, seconds, type) => Sound.chirp(frequency, seconds, type, 0.18);
  /* ===== התוכן: הסיפור הכללי, או הראיות של היחידה הפעילה. המנוע למטה משותף לשניהם. ===== */
  const STORY = Content.stage1Generic;
  const CASE = { clues: STORY.clues, chain: STORY.chain };
  const ordinaryItems = { ...STORY.ordinaryItems };
  const APPS = window.UNIT
    ? [
        ['chat', I18n.t('stage1Generic.apps.chat'), '#8A6EE8'],
        ['group', I18n.t('stage1Generic.apps.group'), '#3FC0B2'],
        ['alerts', I18n.t('stage1Generic.apps.alerts'), '#FFD95A'],
      ]
    : [
        ['chat', I18n.t('stage1Generic.apps.chat'), '#8A6EE8'],
        ['profile', I18n.t('stage1Generic.apps.profile'), '#3FC0B2'],
        ['search', I18n.t('stage1Generic.apps.search'), '#FFD95A'],
      ];
  /* יחידה בתבנית (units.js): הראיות מ־s1 שלה, וההודעות הרגילות בין הראיות הן ההודעות הבטוחות מ־s2.
     בלי screen: שתי הראיות הראשונות בצ'אט, שתיים בקבוצה ושתיים בהתראות. בשרשרת בסוף: step, ומתחתיו שם הראיה */
  if (window.UNIT) {
    const U = window.UNIT,
      { otherUnits: OTHER } = STORY,
      BY_ORDER = ['chat', 'chat', 'group', 'group', 'alerts', 'alerts'],
      clues = U.s1.clues.slice(0, SQU.LIMITS.clues[1]);
    CASE.clues = {};
    clues.forEach((c, i) => {
      CASE.clues['c' + i] = { app: c.screen ?? BY_ORDER[i], title: c.title, why: c.why, ev: c.text };
    });
    CASE.chain = clues.slice(0, 4).map((c) => (c.step ? [c.step, c.title] : [c.title, '']));
    CASE.ok = U.s2.messages.filter((x) => !x.flag);
    const ps = document.querySelectorAll('#brief p');
    document.querySelector('#brief h2').textContent = U.s1.case;
    ps[0].textContent = U.s1.intro;
    ps[1].textContent = OTHER.instructions;
    document.querySelector('.mission b').textContent = Object.keys(CASE.clues).length;
    document.querySelector('.mission span').textContent = OTHER.mission;
    document.querySelector('#reveal h2').textContent = OTHER.endingTitle;
    document.querySelector('#reveal .lead').textContent = OTHER.endingText;
    document.querySelector('#reveal .key').textContent = U.s1.lesson ?? U.summary;
  }
  function gapp(app) {
    const NM = {
        chat: I18n.t('stage1Generic.apps.chat'),
        group: I18n.t('stage1Generic.apps.classGroup'),
        alerts: I18n.t('stage1Generic.apps.alerts'),
      },
      idx = SQU.SCREENS.indexOf(app);
    const ks = Object.keys(CASE.clues).filter((k) => CASE.clues[k].app === app),
      dec = CASE.ok.filter((_, i) => i % 3 === idx).slice(0, 2);
    const list = [];
    ks.forEach((k, i) => {
      if (dec[i]) list.push({ d: dec[i], i: 'g' + idx + '_' + i });
      list.push({ k });
    });
    list.forEach((m) => {
      if (m.d) ordinaryItems[m.i] = I18n.t('stage1Generic.looksFineWhy', { why: m.d.why });
    });
    const tm = ['18:02', '18:40', '19:15', '20:31', '21:05', '21:47'];
    $('#view').innerHTML =
      bar(
        esc(NM[app]),
        esc(app === 'alerts' ? I18n.t('stage1Generic.recentAlerts') : I18n.t('stage1Generic.today')),
      ) +
      `<div class="chat"><span class="day">${esc(I18n.t('stage1Generic.today'))}</span>${list.map((m, j) => (m.k ? `<div class="msg him tap" data-clue="${m.k}" tabindex="0" role="button">${esc(CASE.clues[m.k].ev)}<time>${tm[j % 6]}</time></div>` : `<div class="msg him tap" data-decoy="${m.i}" tabindex="0" role="button">${esc(m.d.text)}<time>${tm[j % 6]}</time></div>`)).join('')}</div>`;
    marks();
  }
  /* ===== מנוע השלב ===== */
  const TOTAL = Object.keys(CASE.clues).length;
  let found = new Set(),
    mode = 'easy',
    xp = 0;
  const glasses =
    '<svg viewBox="0 0 60 60"><circle cx="30" cy="22" r="13" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M8 58c2-14 11-20 22-20s20 6 22 20" fill="#fff" stroke="#2D2545" stroke-width="3"/><rect x="17" y="17" width="11" height="7" rx="3" fill="#2D2545"/><rect x="32" y="17" width="11" height="7" rx="3" fill="#2D2545"/><path d="M28 20h4" stroke="#2D2545" stroke-width="2"/></svg>';
  const ic = {
    chat: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    profile:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="2"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5" stroke-width="3" stroke-linecap="round"/></svg>',
    group:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2 20c1-4 3-6 6-6s5 2 6 6zM12 20c.6-3 2-5 4-5 3 0 5 2 6 5z"/></svg>',
    alerts:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
  };

  function setXp(d) {
    xp = Math.max(0, xp + d);
    showXp(xp);
  }

  function slots() {
    $('#slots').innerHTML = Array.from(
      { length: TOTAL },
      (_, i) => `<div class="slot" data-i="${i}">?</div>`,
    ).join('');
    $('#count').textContent = I18n.t('stage1Generic.count', { found: 0, total: TOTAL });
  }

  function home() {
    $('#view').innerHTML =
      `<div class="home"><div class="clock">21:47</div><div class="date">${esc(I18n.t('stage1Generic.homeDate', { owner: window.UNIT ? I18n.t('stage1Generic.checkedPhone') : STORY.homeScreen.phoneOwner }))}</div>
  <div class="apps">${APPS.map(([k, n, c]) => `<button type="button" class="app" data-app="${k}"><span class="ic" style="background:${c}">${ic[k]}</span>${esc(n)}${k === 'chat' ? '<span class="badge">3</span>' : ''}</button>`).join('')}</div>
  ${window.UNIT ? '' : `<div class="notif"><b>${STORY.homeScreen.notice.from}</b>${STORY.homeScreen.notice.text}</div>`}</div>`;
    refresh();
  }
  function bar(name, sub) {
    return `<div class="bar"><button type="button" class="back" data-home aria-label="${esc(I18n.t('stage1Generic.backHome'))}">›</button><span class="ava">${esc(name[0])}</span><span><b>${name}</b><small>${sub}</small></span></div>`;
  }
  function chat() {
    $('#view').innerHTML =
      bar(STORY.contact.name, STORY.contact.status) +
      `<div class="chat"><span class="day">${esc(I18n.t('stage1Generic.today'))}</span>${STORY.chat.map((m, i) => `<div class="msg ${m.mine ? 'me' : 'him'}${m.clue || m.ordinary ? ' tap' : ''}" ${m.clue ? `data-clue="${m.clue}"` : ''} ${m.ordinary ? `data-decoy="${i}"` : ''} ${m.clue || m.ordinary ? 'tabindex="0" role="button"' : ''}>${m.text}<time>${m.time}</time></div>`).join('')}<div class="typing" aria-label="${esc(I18n.t('stage1Generic.typing', { name: STORY.contact.name }))}"><i></i><i></i><i></i></div></div>`;
    marks();
    const v = $('#view');
    v.scrollTop = v.scrollHeight;
  }
  function profile() {
    const { title, username, name, bio, about, stats } = STORY.profile;
    $('#view').innerHTML =
      bar(title, username) +
      `<div class="prof"><div class="cover"></div><div class="pinfo">
  <button type="button" class="bigava tap" data-decoy="photo" aria-label="${esc(I18n.t('stage1Generic.profilePhoto'))}">${glasses}</button>
  <div><div class="pname">${name}</div><small style="color:#5F5A78">${bio}</small></div>
  <button type="button" class="field tap" data-decoy="about"><small>${esc(I18n.t('stage1.phone.about'))}</small>${about}</button>
  <button type="button" class="field tap" data-clue="fresh"><small>${esc(I18n.t('stage1.phone.account'))}</small><div class="stats"><span><b>${stats.days}</b>${esc(I18n.t('stage1Generic.daysOnApp'))}</span><span><b>${stats.friends}</b>${esc(I18n.t('stage1.phone.friends'))}</span><span><b>${stats.posts}</b>${esc(I18n.t('stage1.phone.posts'))}</span></div></button>
  </div></div>`;
    marks();
  }
  function search() {
    const done = found.has('stolen');
    $('#view').innerHTML =
      bar(esc(I18n.t('stage1Generic.apps.search')), esc(I18n.t('stage1Generic.searchSubtitle'))) +
      `<div class="search"><div class="scanbox">${glasses}${done ? '' : '<div class="scanline" id="scan" hidden></div>'}</div>
  <div id="sres">${done ? resHtml() : `<p style="margin:0">${STORY.imageSearch.question}</p><button type="button" class="btn" id="scanGo" style="width:100%">${esc(I18n.t('stage1Generic.scan'))}</button>`}</div></div>`;
    marks();
  }
  function resHtml() {
    const { title, match, otherMatch } = STORY.imageSearch;
    return `<div class="found-n">${title}</div>
  <button type="button" class="field tap result" data-clue="stolen"><span class="thumb">${glasses}</span><span><small>${match.source}</small>${match.text}</span></button>
  <button type="button" class="field tap result" data-decoy="otherMatch"><span class="thumb">${glasses}</span><span><small>${otherMatch.source}</small>${otherMatch.text}</span></button>`;
  }

  function open(app) {
    (window.UNIT && app !== 'home' ? () => gapp(app) : { home, chat, profile, search }[app])();
    tone(520, 0.08);
  }
  function marks() {
    document.querySelectorAll('[data-clue]').forEach((e) => {
      if (found.has(e.dataset.clue) && !e.classList.contains('got')) {
        e.classList.add('got');
        e.insertAdjacentHTML('beforeend', `<span class="stamp">${esc(I18n.t('stage1Generic.clue'))}</span>`);
      }
    });
  }
  function refresh() {
    $('#hint').disabled = mode === 'hard' || found.size === TOTAL;
  }

  function hit(el) {
    const k = el.dataset.clue;
    if (found.has(k)) return;
    found.add(k);
    marks();
    const c = CASE.clues[k];
    tone(660, 0.12);
    setTimeout(() => tone(990, 0.18), 110);
    setXp(20);
    const slot = $(`.slot[data-i="${found.size - 1}"]`),
      a = el.getBoundingClientRect(),
      b = slot.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'fly';
    f.textContent = c.title;
    f.style.left = a.left + 'px';
    f.style.top = a.top + 'px';
    document.body.append(f);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        f.style.transform = `translate(${b.left - a.left}px,${b.top - a.top}px) scale(.6)`;
        f.style.opacity = '.2';
      }),
    );
    setTimeout(() => {
      f.remove();
      slot.className = 'slot full';
      slot.innerHTML = '';
      const t = document.createElement('b');
      t.textContent = c.title;
      slot.append(t, document.createTextNode(c.why));
    }, 620);
    $('#count').textContent = I18n.t('stage1Generic.count', { found: found.size, total: TOTAL });
    showTitledToast(I18n.t('stage1Generic.found', { title: c.title }), c.why, true);
    refresh();
    if (found.size === TOTAL) setTimeout(reveal, 1700);
  }
  function miss(el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    tone(220, 0.18, 'sawtooth');
    const d = el.dataset.decoy,
      txt = ordinaryItems[d] || STORY.chat[d].ordinary;
    if (mode === 'hard') {
      setXp(-5);
      showTitledToast(I18n.t('stage1Generic.notClue', { xp: '\u200e−5' }), txt);
    } else showTitledToast(I18n.t('stage1Generic.looksFine'), txt);
  }
  function hint() {
    const k = Object.keys(CASE.clues).find((x) => !found.has(x));
    if (!k) return;
    const app = CASE.clues[k].app,
      v = $('#view');
    const t =
      v.querySelector(`[data-clue="${k}"]`) ||
      (app === 'search' && v.querySelector('#scanGo')) ||
      v.querySelector(`[data-app="${app}"] .ic`) ||
      v.querySelector('[data-home]');
    if (t) {
      t.classList.remove('glow');
      void t.offsetWidth;
      t.classList.add('glow');
      t.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    tone(440, 0.1);
  }
  function reveal() {
    $('#game').classList.remove('on');
    const r = $('#reveal');
    r.classList.add('on');
    $('#chain').innerHTML = CASE.chain
      .map(
        ([t, s], i) =>
          (i
            ? `<span class="arr" style="animation-delay:${i * 0.35 - 0.15}s">${I18n.arrows.next}</span>`
            : '') +
          `<div class="link" style="animation-delay:${i * 0.35}s"><b>${esc(t)}</b><span>${esc(s)}</span></div>`,
      )
      .join('');
    $('#xpEnd').textContent = I18n.t('common.xp', { xp: xp + 50 });
    setXp(50);
    melody([523, 659, 784, 1046], 130, (f) => tone(f, 0.25));
    throwConfetti();
    r.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function start() {
    found = new Set();
    xp = 0;
    setXp(0);
    $('#brief').style.display = 'none';
    $('#reveal').classList.remove('on');
    $('#game').classList.add('on');
    slots();
    home();
    tone(440, 0.1);
  }

  setUpModeButtons((picked) => {
    mode = picked;
    tone(600, 0.06);
  });
  $('#go').onclick = start;
  $('#again').onclick = start;
  $('#hint').onclick = hint;
  Sound.setUpMuteButton($('#snd'));
  $('#view').addEventListener('click', (e) => {
    const a = e.target.closest('[data-app]');
    if (a) return open(a.dataset.app);
    if (e.target.closest('[data-home]')) return open('home');
    if (e.target.closest('#scanGo')) {
      const s = $('#scan');
      s.hidden = false;
      e.target.closest('#scanGo').remove();
      tone(300, 0.9, 'sine');
      setTimeout(() => {
        s.remove();
        $('#sres').innerHTML = resHtml();
        tone(880, 0.15);
      }, 1600);
      return;
    }
    const c = e.target.closest('[data-clue]');
    if (c) return hit(c);
    const d = e.target.closest('[data-decoy]');
    if (d) return miss(d);
  });
  $('#view').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.msg.tap')) {
      e.preventDefault();
      e.target.click();
    }
  });
})();
