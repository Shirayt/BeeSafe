(() => {
  'use strict';

  const { $, esc, showTitledToast, showXp, setUpModeButtons, throwConfetti } = Utils;
  const { chirp: tone, melody } = Sound;
  /* ===== תוכן: הפיד ואני ===== */
  const STORY = Content.stage1Feed;
  const { clues: CLUES, apps: APPS, posts: POSTS, ordinary: ORDINARY } = STORY;
  const ORDER = Object.keys(CLUES),
    TOTAL = ORDER.length;
  const IC = {
    pixo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="#fff"/></svg>',
    msgs: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    gallery:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6" fill="none"/><circle cx="16" cy="9" r="1.6" fill="#2D2545"/></svg>',
    notes:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5" fill="none"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    time: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M5 20V12M10 20V6M15 20v-9M20 20V9" stroke-width="3" stroke-linecap="round"/></svg>',
    notif:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0" fill="none"/></svg>',
    settings:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke-linecap="round"/></svg>',
  };
  /* איורי פוסטים: חפצים ונופים, בלי דמויות */
  function art(n) {
    const W = (bg1, bg2, body) =>
      `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="a${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="100" height="100" fill="url(#a${n})"/>${body}</svg>`;
    const desk =
      '<rect x="10" y="62" width="80" height="6" fill="#2D2545"/><rect x="18" y="40" width="30" height="22" rx="3" fill="#fff" stroke="#2D2545" stroke-width="2.5"/><rect x="21" y="43" width="24" height="15" fill="#A2EADF"/><rect x="60" y="48" width="12" height="14" rx="2" fill="#fff" stroke="#2D2545" stroke-width="2.5"/><path d="M72 52h4v5h-4" fill="none" stroke="#2D2545" stroke-width="2"/><path d="M64 44q2-4 0-7M68 44q2-4 0-7" stroke="#bbb" stroke-width="1.5" fill="none"/><circle cx="82" cy="54" r="6" fill="#3FC0B2" stroke="#2D2545" stroke-width="2"/><path d="M82 60v2" stroke="#2D2545" stroke-width="2"/>';
    const beach =
      '<circle cx="50" cy="56" r="14" fill="#FFF3C4"/><rect y="60" width="100" height="40" fill="#26A396"/><path d="M0 68q25-6 50 0t50 0v32H0z" fill="#2F5BE0"/><path d="M0 84q25-5 50 0t50 0v16H0z" fill="#F4D8A0"/>';
    const A = {
      desk: W('#FFF0F6', '#ECE6FF', desk),
      deskRaw: W(
        '#e8e4ef',
        '#cfc9da',
        desk +
          '<g stroke="#2D2545" stroke-width="2" fill="#fff"><rect x="2" y="70" width="18" height="10" transform="rotate(-8 11 75)"/><rect x="80" y="72" width="16" height="9" transform="rotate(10 88 76)"/><circle cx="30" cy="80" r="5"/><circle cx="40" cy="83" r="5"/><path d="M50 74l12 10M62 74l-12 10"/></g>',
      ),
      beach: W('#FB8C69', '#FFD95A', beach),
      beachRaw: W(
        '#9aa3b5',
        '#c3c8d3',
        '<rect y="60" width="100" height="40" fill="#6c7a99"/><path d="M0 84q25-5 50 0t50 0v16H0z" fill="#b9ae96"/><g fill="#7d8597"><ellipse cx="30" cy="25" rx="22" ry="10"/><ellipse cx="65" cy="20" rx="26" ry="12"/></g><g stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M20 40l-3 8M40 42l-3 8M60 38l-3 8M80 42l-3 8"/></g>',
      ),
      bottle: W(
        '#FFE6F0',
        '#E0CCFF',
        '<rect x="38" y="30" width="24" height="48" rx="8" fill="#8A6EE8" stroke="#2D2545" stroke-width="3"/><rect x="44" y="20" width="12" height="12" rx="2" fill="#2D2545"/><path d="M44 50h12" stroke="#fff" stroke-width="3"/><g fill="#FFD95A" stroke="#2D2545" stroke-width="1.5"><path d="M20 30l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z"/><path d="M78 56l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z"/></g>',
      ),
      cat: W(
        '#CFF5EE',
        '#CFF5EE',
        '<ellipse cx="50" cy="66" rx="26" ry="16" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><circle cx="34" cy="54" r="13" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><path d="M24 46l2-10 7 6M44 46l-2-10-7 6" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><path d="M29 54q2 2 4 0M36 54q2 2 4 0" stroke="#2D2545" stroke-width="2" fill="none"/>',
      ),
      drawing: W(
        '#fff',
        '#F6F3FF',
        '<rect x="16" y="14" width="68" height="72" fill="#fff" stroke="#2D2545" stroke-width="3"/><circle cx="66" cy="32" r="8" fill="#FFD95A"/><path d="M22 76l18-24 12 14 10-10 16 20z" fill="#3FC0B2" stroke="#2D2545" stroke-width="2"/><path d="M28 30q8-6 16 0" stroke="#26A396" stroke-width="3" fill="none"/>',
      ),
      cake: W(
        '#FFE6F0',
        '#E4DBFF',
        '<rect x="26" y="48" width="48" height="30" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M26 58q8 6 16 0t16 0 16 0" stroke="#8A6EE8" stroke-width="4" fill="none"/><g stroke="#2D2545" stroke-width="2"><path d="M38 48V38M50 48V36M62 48V38"/></g><g fill="#FFD95A"><path d="M38 34q3 3 0 5q-3-2 0-5z"/><path d="M50 32q3 3 0 5q-3-2 0-5z"/><path d="M62 34q3 3 0 5q-3-2 0-5z"/></g><g fill="#26A396"><circle cx="15" cy="20" r="3"/><circle cx="85" cy="25" r="3"/><circle cx="80" cy="85" r="3"/></g>',
      ),
      cakeRaw: W(
        '#d9d4e2',
        '#bdb6cb',
        '<rect x="26" y="48" width="48" height="30" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M26 58q8 6 16 0t16 0 16 0" stroke="#8A6EE8" stroke-width="4" fill="none"/><g fill="#fff" stroke="#2D2545" stroke-width="2"><rect x="6" y="80" width="14" height="10"/><rect x="80" y="78" width="14" height="10"/></g><g stroke="#2D2545" stroke-width="2"><path d="M38 48V38M50 48V36M62 48V38"/></g>',
      ),
      coffee: W(
        '#FFF3C4',
        '#FFE680',
        '<ellipse cx="50" cy="72" rx="30" ry="8" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M32 40h36v22a10 10 0 0 1-10 10H42a10 10 0 0 1-10-10z" fill="#fff" stroke="#2D2545" stroke-width="3"/><ellipse cx="50" cy="40" rx="18" ry="5" fill="#8B5A3C" stroke="#2D2545" stroke-width="2"/><path d="M45 39q5-3 10 0" stroke="#fff" stroke-width="2" fill="none"/>',
      ),
    };
    return A[n];
  }
  /* ===== מנוע ===== */
  let mode = 'easy',
    found = [],
    xp = 0,
    cur = 'home',
    tab = 'feed',
    flipped = new Set(),
    whys = new Set(),
    fx = new Set(),
    meter = 25;
  const need = () => (mode === 'hard' ? 8 : 6);
  function setXp(d) {
    xp = Math.max(0, xp + d);
    showXp(xp);
  }
  function pic(i) {
    /* איורים פשוטים לגלריה: נוף, חפצים וחיות, בלי דמויות */
    const P = [
      [
        '#FB8C69',
        '#FFD95A',
        '<circle cx="50" cy="58" r="16" fill="#FFF3C4"/><rect y="62" width="100" height="38" fill="#26A396"/><path d="M0 70q25-6 50 0t50 0v30H0z" fill="#2F5BE0"/>',
      ],
      [
        '#FFE6F0',
        '#ECE6FF',
        '<ellipse cx="50" cy="66" rx="24" ry="18" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><circle cx="50" cy="42" r="15" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><path d="M38 32l3-10 7 7M62 32l-3-10-7 7" fill="#FB8C69" stroke="#2D2545" stroke-width="3"/><circle cx="45" cy="42" r="2" fill="#2D2545"/><circle cx="55" cy="42" r="2" fill="#2D2545"/>',
      ],
      [
        '#FFF3C4',
        '#FFD95A',
        '<circle cx="50" cy="52" r="30" fill="#FFB347" stroke="#2D2545" stroke-width="3"/><circle cx="50" cy="52" r="24" fill="#FFD95A"/><circle cx="42" cy="44" r="4" fill="#E0413C"/><circle cx="58" cy="50" r="4" fill="#E0413C"/><circle cx="47" cy="62" r="4" fill="#E0413C"/>',
      ],
      [
        '#fff',
        '#F6F3FF',
        '<path d="M20 70q15-40 30-10t30-20" fill="none" stroke="#8A6EE8" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="30" r="10" fill="#26A396"/><rect x="58" y="58" width="22" height="22" fill="#3FC0B2" transform="rotate(12 69 69)"/>',
      ],
      [
        '#A2EADF',
        '#6DD8CB',
        '<path d="M0 80l30-45 20 25 15-18 35 38z" fill="#5A4FCF" stroke="#2D2545" stroke-width="3"/><path d="M30 35l8 12-8 3-7-4z" fill="#fff"/>',
      ],
      [
        '#1E1450',
        '#3A2A8A',
        '<circle cx="20" cy="22" r="2" fill="#fff"/><circle cx="60" cy="15" r="2.5" fill="#fff"/><circle cx="80" cy="40" r="2" fill="#fff"/><circle cx="35" cy="50" r="1.5" fill="#fff"/><path d="M70 70a14 14 0 1 1-10-24 11 11 0 0 0 10 24z" fill="#FFD95A"/>',
      ],
      [
        '#CFF5EE',
        '#CFF5EE',
        '<g stroke="#2D2545" stroke-width="2.5"><path d="M30 90V55M50 90V45M70 90V58" stroke="#196962"/><circle cx="30" cy="50" r="9" fill="#8A6EE8"/><circle cx="50" cy="40" r="10" fill="#FFD95A"/><circle cx="70" cy="52" r="8" fill="#7354D1"/></g>',
      ],
      [
        '#FFF3C4',
        '#FFE680',
        '<g fill="none" stroke="#2D2545" stroke-width="4"><circle cx="30" cy="62" r="14"/><circle cx="72" cy="62" r="14"/><path d="M30 62l15-22h20l7 22M45 40l-4-8h-6"/></g>',
      ],
      [
        '#ECE6FF',
        '#E4DBFF',
        '<rect x="26" y="46" width="48" height="32" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M26 58h48" stroke="#8A6EE8" stroke-width="5"/><path d="M50 46V34" stroke="#2D2545" stroke-width="3"/><path d="M50 24q5 5 0 9q-5-4 0-9z" fill="#FB8C69"/>',
      ],
      [
        '#fff',
        '#F6F3FF',
        '<rect x="26" y="18" width="48" height="64" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M34 34h32M34 44h32M34 54h24M34 64h28" stroke="#26A396" stroke-width="3"/>',
      ],
      [
        '#6DD8CB',
        '#6E86D6',
        '<g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M20 20l-5 12M45 15l-5 12M70 22l-5 12M30 50l-5 12M58 48l-5 12M82 52l-5 12"/></g>',
      ],
      [
        '#CFF5EE',
        '#3FC0B2',
        '<rect y="70" width="100" height="30" fill="#0a9a6a"/><circle cx="50" cy="56" r="16" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M50 40l6 9-6 8-6-8z" fill="#2D2545"/>',
      ],
    ];
    const [a, b, s] = P[i % P.length];
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g${i})"/>${s}</svg>`;
  }

  function bar(t, sub, av, c, back) {
    return `<div class="bar"><button type="button" class="back" data-go="${back || 'home'}" aria-label="${esc(I18n.t('common.back'))}">›</button>${av ? `<span class="ava" style="background:${c}">${av}</span>` : ''}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
  }
  const T = (k) => ` tap" data-clue="${k}" tabindex="0" role="button`;
  const D = (m) => ` tap" data-dec="${encodeURIComponent(m)}" tabindex="0" role="button`;
  /* פריט בסיפור: ראיה, או פריט רגיל עם הסבר. general = ההסבר כשאין לפריט הסבר משלו */
  const TD = ({ clue, ordinary }, general) => (clue ? T(clue) : D(ordinary || general));
  function feed() {
    const tabs = `<div class="ftabs"><button type="button" data-tab="feed" aria-current="${tab === 'feed'}">${esc(I18n.t('stage1Feed.tabs.home'))}</button><button type="button" data-tab="me" aria-current="${tab === 'me'}">${esc(I18n.t('stage1.phone.myProfile'))}</button><button type="button" data-tab="act" aria-current="${tab === 'act'}">${esc(I18n.t('stage1Feed.tabs.activity'))}</button></div>`;
    if (tab === 'feed')
      return (
        tabs +
        `<div class="fd">${POSTS.map(
          (
            p,
            i,
          ) => `<div class="post"><div class="ph2"><span class="ava" style="background:${p.color}">${p.initial}</span><span><b>${p.account}</b><small>${p.detail}</small></span>${p.sponsored ? `<span class="adtag${T('ad')}" style="margin-inline-start:auto">${esc(I18n.t('stage1Feed.post.sponsored'))}</span>` : ''}</div>
    <div class="pimg${flipped.has(i) ? ' flip' : ''}" id="pi${i}"><div class="pin2"><div class="face">${art(p.image)}</div><div class="face raw">${art(p.rawImage)}<div class="anno${TD(p.behindTheScenes, ORDINARY.post)}">${p.behindTheScenes.text}</div></div></div></div>
    <div class="pact"><button type="button" class="bts" data-bts="${i}">${esc(flipped.has(i) ? I18n.t('stage1Feed.post.backToPost') : I18n.t('stage1Feed.post.behind'))}</button><button type="button" class="whyb" data-why="${i}">${esc(I18n.t('stage1Feed.post.why'))}</button><span class="lk">♥ ${p.likes}</span></div>
    <div class="cap"><b>${p.account}</b> ${p.caption}</div>
    <button type="button" class="whyp${TD(p.reason, ORDINARY.reason)}" ${whys.has(i) ? '' : 'hidden'}><b style="display:block;font-size:12px;color:#26A396">${esc(I18n.t('stage1Feed.post.why'))}</b>${p.reason.text}</button></div>`,
        ).join('')}</div>`
      );
    if (tab === 'me') {
      const { name, initial, stats, photos, archive } = STORY.profile;
      return (
        tabs +
        `<div class="pad"><div style="display:flex;gap:12px;align-items:center"><span class="ava" style="width:64px;height:64px;font-size:28px;background:#FFD95A">${initial}</span><div><b style="font-family:Fredoka;font-weight:600;font-size:22px">${name}</b><div class="stats" style="gap:14px"><span><b>${stats.posts}</b>${esc(I18n.t('stage1.phone.posts'))}</span><span><b>${stats.followers}</b>${esc(I18n.t('stage1Feed.profile.followers'))}</span><span><b>${stats.following}</b>${esc(I18n.t('stage1Feed.profile.following'))}</span></div></div></div>
    <div class="gal" style="border-radius:12px;overflow:hidden">${photos.map((i) => `<button type="button" class="${D(ORDINARY.profilePhoto).slice(1)}" style="aspect-ratio:1;border:0;padding:0">${pic(i)}</button>`).join('')}</div>
    <div class="cardx${T(archive.clue)}"><small>${esc(I18n.t('stage1Feed.profile.archive'))}</small><b>${archive.title}</b>${archive.detail}</div></div>`
      );
    }
    const { items, checks } = STORY.activity;
    return (
      tabs +
      `<div class="list">${items
        .map(
          ({ text, time }) =>
            `<div class="row${D(ORDINARY.activity)}"><span class="m"><b>${text}</b></span><time>${time}</time></div>`,
        )
        .join('')}
    <div class="row${T(checks.clue)}"><span class="m"><b>${checks.title}</b><small>${checks.detail}</small></span><time>${esc(I18n.t('stage1Generic.today'))}</time></div></div>`
    );
  }
  const findApp = (id) => APPS.find((app) => app.id === id);
  const settingHtml = (row) =>
    `<div class="set${TD(row, ORDINARY.setting)}"><span class="m"><b>${row.title}</b><small>${row.detail}</small></span><span class="tg${row.isOn ? ' on' : ''}"></span></div>`;
  const messageHtml = (m) =>
    `<div class="msg ${m.mine ? 'me' : 'him'}${m.clue || m.ordinary ? TD(m) : ''}">${m.text}<time>${m.time}</time></div>`;
  function render(app, arg) {
    cur = app;
    const v = $('#view');
    v.classList.remove('in');
    void v.offsetWidth;
    v.classList.add('in');
    const sb = $('#sbar');
    sb.style.color = app === 'home' || app === 'lock' ? '#fff' : '#2D2545';
    sb.style.background = app === 'home' ? '#8A6EE8' : app === 'lock' ? '#5B45D9' : '#fff';
    let h = '';
    if (app === 'lock') {
      const { code, date, notices, hint } = STORY.lockScreen;
      h = `<div class="lock"><div class="t">${STORY.clock}</div><div class="d">${date}</div>${notices.map(({ from, text }) => `<div class="nt"><b>${from}</b>${text}</div>`).join('')}
    <div class="pin" id="pin">${'<i></i>'.repeat(code.length)}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => (k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${k}</button>`)).join('')}</div><div class="hint">${hint}</div></div>`;
    } else if (app === 'home')
      h = `<div class="home" style="background:linear-gradient(165deg,#8A6EE8 0%,#FB8C69 50%,#FFD95A 100%)"><div class="widget"><div><div class="t">${STORY.clock}</div><small>${STORY.homeScreen.date}</small></div><div style="text-align:end"><b>${esc(I18n.t('stage1Feed.home.screenTimeToday'))}</b><br><small>${STORY.homeScreen.screenTime}</small></div></div>
    <div class="apps">${APPS.map(({ id, name, color, badge }) => `<button type="button" class="app" data-app="${id}"><span class="ic" style="background:${color}">${IC[id]}</span>${name}${badge ? `<span class="app-badge">${badge}</span>` : ''}${ORDER.some((x) => CLUES[x].app === id && found.includes(x)) ? '<span class="fd"></span>' : ''}</button>`).join('')}</div>
    <div class="dock">${STORY.dock
      .map(findApp)
      .map(
        (a) =>
          `<button type="button" class="app" data-app="${a.id}" aria-label="${a.name}"><span class="ic" style="background:${a.color}">${IC[a.id]}</span></button>`,
      )
      .join('')}</div></div>`;
    else if (app === 'pixo') h = bar(findApp('pixo').name, '') + feed();
    else if (app === 'msgs' && !arg)
      h =
        bar(findApp('msgs').name, esc(I18n.t('stage1.phone.threads', { count: STORY.threads.length }))) +
        `<div class="list">${STORY.threads.map((t) => `<button type="button" class="row" data-go="msgs" data-arg="${t.id}"><span class="ava" style="background:${t.color}">${t.initial}</span><span class="m"><b>${t.name}</b><small>${t.preview}</small></span><span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><time>${t.time}</time>${t.unread ? `<span class="un">${t.unread}</span>` : ''}</span></button>`).join('')}</div>`;
    else if (app === 'msgs') {
      const t = STORY.threads.find((x) => x.id === arg);
      h =
        bar(t.name, '', t.initial, t.color, 'msgs') +
        `<div class="chat">${t.days.map(({ date, messages }) => `<span class="day">${date}</span>${messages.map(messageHtml).join('')}`).join('')}</div>`;
    } else if (app === 'gallery' && arg == null)
      h =
        bar(
          findApp('gallery').name,
          esc(I18n.t('stage1.phone.photos', { count: STORY.photos.length + STORY.photoBurst.count })),
        ) +
        `<div class="gal"><button type="button" data-go="gallery" data-arg="burst" aria-label="${esc(I18n.t('stage1Feed.gallery.burst'))}" style="position:relative">${art('coffee')}<span style="position:absolute;top:6px;inset-inline-start:6px;background:var(--deep);color:#FFD95A;border-radius:8px;padding:0 6px;font-weight:800;font-size:12px">×${STORY.photoBurst.count}</span></button>${STORY.photos.map((p, i) => `<button type="button" data-go="gallery" data-arg="${i}" aria-label="${p.title}">${pic(i)}</button>`).join('')}</div>`;
    else if (app === 'gallery' && arg === 'burst') {
      const { title, date, taken, posted, deleted, clue } = STORY.photoBurst;
      h =
        bar(title, date, '', '', 'gallery') +
        `<div class="big">${art('coffee')}<div class="meta${T(clue)}"><div><span>${esc(I18n.t('stage1Feed.gallery.taken'))}</span><b>${taken}</b></div><div><span>${esc(I18n.t('stage1Feed.gallery.posted', { app: findApp('pixo').name }))}</span><b>${posted}</b></div><div><span>${esc(I18n.t('stage1Feed.gallery.deleted'))}</span><b>${deleted}</b></div></div></div>`;
    } else if (app === 'gallery') {
      const p = STORY.photos[+arg];
      h =
        bar(p.title, p.date, '', '', 'gallery') +
        `<div class="big">${pic(+arg)}<div class="meta${D(ORDINARY.photo)}"><div><span>${esc(I18n.t('stage1.phone.taken'))}</span><b dir="ltr">${p.date}.2026</b></div><div><span>${esc(I18n.t('stage1.phone.place'))}</span><b>${p.place}</b></div></div></div>`;
    } else if (app === 'notes' && !arg)
      h =
        bar(findApp('notes').name, esc(I18n.t('stage1.phone.notes', { count: STORY.notes.length }))) +
        `<div class="list">${STORY.notes
          .map(
            ({ id, name, preview }) =>
              `<button type="button" class="row" data-go="notes" data-arg="${id}"><span class="m"><b>${name}</b><small>${preview}</small></span></button>`,
          )
          .join('')}</div>`;
    else if (app === 'notes') {
      const { name, entries } = STORY.notes.find((note) => note.id === arg);
      h =
        bar(name, '', '', '', 'notes') +
        `<div class="note">${entries.map((e) => `<button type="button" class="en${TD(e, ORDINARY.note)}">${e.date ? `<b>${e.date}</b>` : ''}${e.text}</button>`).join('')}</div>`;
    } else if (app === 'web')
      h =
        bar(findApp('web').name, esc(I18n.t('stage1.phone.searchHistory'))) +
        `<div class="list">${STORY.searches.map((s) => `<div class="row${TD(s, ORDINARY.search)}"><span class="m"><b>${s.query}</b><small>${esc(I18n.t('stage1Feed.search'))}</small></span><time>${s.time}</time></div>`).join('')}</div>`;
    else if (app === 'time') {
      const { dailyAverage, detail, hourlyUse, nightHours, clue } = STORY.screenTime;
      const peak = Math.max(...hourlyUse);
      h =
        bar(findApp('time').name, esc(I18n.t('stage1.phone.thisWeek'))) +
        `<div class="pad"><div class="cardx${D(ORDINARY.dailyAverage)}"><small>${esc(I18n.t('stage1.phone.dailyAverage'))}</small><b style="font-family:Fredoka;font-size:30px;font-weight:600">${dailyAverage}</b><small>${detail}</small></div>
    <div class="cardx${T(clue)}" style="padding:6px"><small style="padding:4px 6px">${esc(I18n.t('stage1.phone.useByHour'))}</small><div class="chart">${hourlyUse.map((v, i) => `<i class="${i < nightHours ? 'n' : ''}" style="height:${(v / peak) * 100}%"></i>`).join('')}</div><div class="cax"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div></div>`;
    } else if (app === 'notif')
      h =
        bar(findApp('notif').name, esc(I18n.t('stage1Generic.today'))) +
        `<div class="list">${STORY.notifications.map((n) => `<div class="row${TD(n, ORDINARY.notification)}"><span class="m"><b>${n.from}</b><small style="white-space:normal">${n.text}</small></span><time>${n.time}</time></div>`).join('')}</div>`;
    else if (app === 'settings')
      h =
        bar(findApp('settings').name, findApp('pixo').name) +
        `<div class="list">${STORY.settings.map(({ title, rows }) => `<div class="sect">${title}</div>${rows.map(settingHtml).join('')}`).join('')}</div>`;
    v.innerHTML = h;
    marks();
    if (app === 'msgs' && arg) v.scrollTop = v.scrollHeight;
    else v.scrollTop = 0;
  }
  function marks() {
    document.querySelectorAll('#view [data-clue]').forEach((e) => {
      if (found.includes(e.dataset.clue) && !e.classList.contains('got')) {
        e.classList.add('got');
        e.insertAdjacentHTML('beforeend', `<span class="stamp">${esc(I18n.t('stage1Generic.clue'))}</span>`);
      }
    });
  }
  function hud() {
    $('#cn').textContent = `${found.length}/${TOTAL}`;
    $('#dots').innerHTML = ORDER.map(
      (_, i) => `<i class="${i < found.length ? 'on' : ''}${i < need() ? ' req' : ''}"></i>`,
    ).join('');
    $('#finish').disabled = found.length < need();
    $('#finish').textContent =
      found.length < need()
        ? I18n.t('stage1Feed.toFixLeft', { count: need() - found.length })
        : I18n.t('stage1Feed.toFix');
    $('#hint').style.display = mode === 'hard' ? 'none' : '';
    $('#ev').innerHTML = found.length
      ? found
          .map(
            (k) =>
              `<div class="evc"><small>${findApp(CLUES[k].app).name}</small><b>${CLUES[k].title}</b>${CLUES[k].why}</div>`,
          )
          .join('')
      : `<div class="evempty">${esc(I18n.t('stage1Feed.board.empty'))}</div>`;
    $('#dsub').textContent = I18n.t('stage1Feed.board.count', {
      found: found.length,
      total: TOTAL,
      need: need(),
    });
  }
  function hit(el) {
    const k = el.dataset.clue;
    if (found.includes(k)) {
      showTitledToast(I18n.t('stage1Feed.alreadyFound'), CLUES[k].title);
      return;
    }
    found.push(k);
    marks();
    tone(660, 0.12);
    setTimeout(() => tone(990, 0.18), 110);
    setXp(20);
    const a = el.getBoundingClientRect(),
      b = $('#count').getBoundingClientRect(),
      f = document.createElement('div');
    f.className = 'fly';
    f.textContent = CLUES[k].title;
    f.style.left = a.left + 'px';
    f.style.top = a.top + 'px';
    document.body.append(f);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        f.style.transform = `translate(${b.left - a.left}px,${b.top - a.top}px) scale(.5)`;
        f.style.opacity = '.1';
      }),
    );
    setTimeout(() => {
      f.remove();
      hud();
      const c = $('#count');
      c.classList.add('bump');
      setTimeout(() => c.classList.remove('bump'), 220);
    }, 650);
    showTitledToast(I18n.t('stage1Generic.found', { title: CLUES[k].title }), CLUES[k].why, true);
    if (found.length === need())
      setTimeout(() => {
        showTitledToast(I18n.t('stage1Feed.enough.title'), I18n.t('stage1Feed.enough.text'), true);
        tone(1046, 0.2);
      }, 1500);
  }
  function miss(el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    tone(220, 0.18, 'sawtooth');
    const t = decodeURIComponent(el.dataset.dec);
    if (mode === 'hard') {
      setXp(-5);
      showTitledToast(I18n.t('stage1Generic.notClue', { xp: '\u200e−5' }), t);
    } else showTitledToast(I18n.t('stage1Feed.looksNormal'), t);
  }
  function glow(t) {
    if (!t) return;
    t.classList.remove('glow');
    void t.offsetWidth;
    t.classList.add('glow');
    t.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function hint() {
    const k = ORDER.find((x) => !found.includes(x));
    if (!k) return;
    const c = CLUES[k],
      v = $('#view');
    tone(440, 0.1);
    const t = v.querySelector(`[data-clue="${k}"]`);
    if (t && t.closest('.whyp') && t.hidden) {
      const i = POSTS.findIndex((p) => p.reason.clue === k);
      return glow(v.querySelector(`[data-why="${i}"]`));
    }
    if (t && t.closest('.raw')) {
      const pi = t.closest('.pimg');
      if (!pi.classList.contains('flip')) return glow(pi.parentElement.querySelector('.bts'));
    }
    if (t) return glow(t);
    if (cur === c.app) {
      if (c.app === 'pixo' && c.tab && tab !== c.tab) return glow(v.querySelector(`[data-tab="${c.tab}"]`));
      if (cur === 'msgs') return glow(v.querySelector('[data-arg="adi"]'));
      if (cur === 'notes') return glow(v.querySelector('[data-arg="diary"]'));
      if (cur === 'gallery') return glow(v.querySelector('[data-arg="burst"]'));
    }
    glow(v.querySelector(`.app[data-app="${c.app}"] .ic`) || v.querySelector('[data-go]'));
  }
  let pin = '';
  function key(k) {
    const p = $('#pin');
    if (k === '⌫') pin = pin.slice(0, -1);
    else if (pin.length < STORY.lockScreen.code.length) pin += k;
    tone(700, 0.04);
    p.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
    if (pin.length === STORY.lockScreen.code.length) {
      if (pin === STORY.lockScreen.code) {
        melody([600, 800, 1000], 80, (f) => tone(f, 0.12));
        setXp(30);
        showTitledToast(I18n.t('stage1.lock.opened'), STORY.lockScreen.opened, true);
        setTimeout(() => render('home'), 400);
      } else {
        p.classList.add('bad');
        tone(200, 0.3, 'sawtooth');
        setTimeout(() => {
          p.classList.remove('bad');
          pin = '';
          p.querySelectorAll('i').forEach((d) => d.classList.remove('on'));
        }, 450);
        showTitledToast(I18n.t('stage1.lock.wrongCode'), STORY.lockScreen.wrongCode);
      }
    }
  }
  function drawer(on) {
    $('#drawer').classList.toggle('on', on);
    $('#drawer').setAttribute('aria-hidden', !on);
    $('#scrim').classList.toggle('on', on);
  }
  /* --- תיקון הפיד --- */
  function fixView() {
    $('#game').classList.remove('on');
    $('#tl').classList.add('on');
    fx = new Set();
    meter = 25;
    acts();
    mini();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function acts() {
    $('#acts').innerHTML = STORY.actions
      .map(
        (a) =>
          `<button type="button" class="act${a.harmful ? ' bad' : ''}" data-act="${a.id}" aria-pressed="${fx.has(a.id)}"><span class="ck">${fx.has(a.id) ? (a.harmful ? '✗' : '✓') : ''}</span><span><b>${a.title}</b>${a.detail ? `<small>${a.detail}</small>` : ''}</span></button>`,
      )
      .join('');
  }
  function mini() {
    const v = Math.max(0, Math.min(100, meter));
    $('#mval').textContent = v + '%';
    const f = $('#mfill');
    f.style.width = v + '%';
    f.style.background = v < 45 ? 'var(--pink)' : v < 80 ? 'var(--yel)' : 'var(--mint)';
    $('#mlab').textContent =
      v < 45
        ? I18n.t('stage1Feed.meter.tiring')
        : v < 65
          ? I18n.t('stage1Feed.meter.better')
          : v < 80
            ? I18n.t('stage1Feed.meter.almost')
            : I18n.t('stage1Feed.meter.good');
    const { preview } = STORY;
    const post = ({ name, text, likes, color }) =>
      `<div class="mp"><i style="background:${color}"></i><span><b>${name}</b><small>${text}${likes && !fx.has('likes') ? ` · ♥ ${likes}` : ''}</small></span></div>`;
    const P = [];
    if (fx.has('talk')) P.push(post(preview.friendReply));
    if (fx.has('break')) P.push(`<div class="mban">${preview.breakReminder}</div>`);
    if (fx.has('night'))
      P.push(`<div class="mban" style="background:#3A2A8A;color:#fff">${preview.sleepMode}</div>`);
    if (fx.has('hobby')) P.push(...preview.hobbies.map(post));
    if (!fx.has('mute')) P.push(...preview.perfectAccounts.map(post));
    if (fx.has('more')) P.push(post(preview.morePerfect));
    P.push(post(preview.friendPost));
    $('#mini').innerHTML = P.join('');
    $('#fixDone').disabled = v < 80;
  }
  function toggle(k) {
    const a = STORY.actions.find((x) => x.id === k),
      on = !fx.has(k);
    on ? fx.add(k) : fx.delete(k);
    meter += on ? a.effect : -a.effect;
    acts();
    mini();
    const b = document.querySelector(`[data-act="${k}"]`);
    if (a.harmful && on) {
      b.classList.add('shake');
      tone(200, 0.25, 'sawtooth');
      $('#tlmsg').textContent = I18n.t('stage1Feed.fix.worse', { why: a.why });
    } else if (on) {
      tone(700 + meter * 3, 0.12);
      $('#tlmsg').textContent = meter >= 80 ? STORY.feedIsGood : '';
    } else {
      tone(400, 0.08);
      $('#tlmsg').textContent = '';
    }
  }
  function reveal() {
    const r = $('#reveal'),
      st = found.length >= 9 ? 3 : found.length >= 7 ? 2 : 1;
    $('#stars').setAttribute('aria-label', I18n.t('stage.rating', { count: st, total: 3 }));
    $('#stars').innerHTML = [0, 1, 2]
      .map((i) => `<span class="${i < st ? 'on' : ''}" style="animation-delay:${i * 0.2}s">★</span>`)
      .join('');
    $('#lead').textContent = I18n.t('stage1Feed.end.lead', {
      found: found.length,
      total: TOTAL,
      conclusion: STORY.conclusion,
    });
    const good = [...fx].filter((k) => !STORY.actions.find((a) => a.id === k).harmful).length;
    setXp(30 + good * 5);
    $('#xpEnd').textContent = I18n.t('common.xp', { xp });
    r.classList.add('on');
    melody([523, 659, 784, 1046], 130, (f) => tone(f, 0.25));
    throwConfetti();
    setTimeout(() => r.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }
  function start() {
    found = [];
    xp = 0;
    setXp(0);
    pin = '';
    tab = 'feed';
    flipped = new Set();
    whys = new Set();
    $('#brief').style.display = 'none';
    $('#tl').classList.remove('on');
    $('#reveal').classList.remove('on');
    $('#game').classList.add('on');
    hud();
    render(mode === 'hard' ? 'lock' : 'home');
    tone(440, 0.1);
    window.scrollTo({ top: 0 });
  }
  setUpModeButtons((picked) => {
    mode = picked;
    tone(600, 0.06);
  });
  $('#go').onclick = start;
  $('#again').onclick = start;
  $('#hint').onclick = hint;
  $('#boardBtn').onclick = () => drawer(true);
  $('#dx').onclick = () => drawer(false);
  $('#scrim').onclick = () => drawer(false);
  $('#finish').onclick = () => {
    drawer(false);
    fixView();
  };
  $('#homebar').onclick = () => {
    if (cur !== 'lock') render('home');
  };
  Sound.setUpMuteButton($('#snd'));
  $('#acts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) toggle(b.dataset.act);
  });
  $('#fixDone').onclick = () => {
    $('#fixDone').disabled = true;
    reveal();
  };
  $('#view').addEventListener('click', (e) => {
    const k = e.target.closest('[data-k]');
    if (k) return key(k.dataset.k);
    const a = e.target.closest('[data-app]');
    if (a) {
      if (a.dataset.app === 'pixo') tab = 'feed';
      return render(a.dataset.app);
    }
    const tb = e.target.closest('[data-tab]');
    if (tb) {
      tab = tb.dataset.tab;
      return render('pixo');
    }
    const bt = e.target.closest('[data-bts]');
    if (bt) {
      const i = +bt.dataset.bts,
        p = $('#pi' + i);
      flipped.has(i) ? flipped.delete(i) : flipped.add(i);
      p.classList.toggle('flip');
      bt.textContent = flipped.has(i)
        ? I18n.t('stage1Feed.post.backToPost')
        : I18n.t('stage1Feed.post.behind');
      tone(flipped.has(i) ? 520 : 420, 0.1);
      return;
    }
    const w = e.target.closest('[data-why]');
    if (w) {
      const i = +w.dataset.why,
        p = w.closest('.post').querySelector('.whyp');
      whys.has(i) ? whys.delete(i) : whys.add(i);
      p.hidden = !whys.has(i);
      tone(560, 0.06);
      return;
    }
    const g = e.target.closest('[data-go]');
    if (g) return render(g.dataset.go, g.dataset.arg);
    const c = e.target.closest('[data-clue]');
    if (c) return hit(c);
    const d = e.target.closest('[data-dec]');
    if (d) return miss(d);
  });
  $('#view').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.tap')) {
      e.preventDefault();
      e.target.click();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') drawer(false);
  });
})();
