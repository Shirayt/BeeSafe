(() => {
  'use strict';

  const { $, esc, showTitledToast, showXp, setUpModeButtons, shuffle, throwConfetti } = Utils;
  const { chirp: tone, melody } = Sound;

  /* כל הטקסטים של הסיפור: js/content/he/stage-1.js */
  const STORY = Content.stage1;

  /* תמונות הטלפון בבאקט phone-images בפרויקט Supabase של beesafe (ציבורי, לקריאה בלבד) */
  const IMAGE_DIR = 'https://uzqhvcmexrfgzkeggygg.supabase.co/storage/v1/object/public/phone-images/';

  const ICONS = {
    msgs: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" stroke-width="1.6"><path d="M12 2l2.6 6.3L21 9l-5 4.6L17.4 21 12 17.6 6.6 21 8 13.6 3 9l6.4-.7z"/></svg>',
    pixo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="#fff"/></svg>',
    gallery:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6" fill="none"/><circle cx="16" cy="9" r="1.6" fill="#2D2545"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" stroke-width="2.4"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5" stroke-linecap="round"/><path d="M8 9h4M10 7v4" stroke-width="1.8"/></svg>',
    notes:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5" fill="none"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
    time: '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M5 20V12M10 20V6M15 20v-9M20 20V9" stroke-width="3" stroke-linecap="round"/></svg>',
    notif:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0" fill="none"/></svg>',
    settings:
      '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke-linecap="round"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="#fff"/></svg>',
    calendar: '📅',
    mail: '✉️',
    calls: '☎️',
  };

  const ART = {
    sunset: {
      from: '#FB8C69',
      to: '#FFD95A',
      shapes:
        '<circle cx="50" cy="58" r="16" fill="#FFF3C4"/><rect y="62" width="100" height="38" fill="#26A396"/><path d="M0 70q25-6 50 0t50 0v30H0z" fill="#2F5BE0"/>',
    },
    pizza: {
      from: '#FFF3C4',
      to: '#FFD95A',
      shapes:
        '<circle cx="50" cy="52" r="30" fill="#FFB347" stroke="#2D2545" stroke-width="3"/><circle cx="50" cy="52" r="24" fill="#FFD95A"/><circle cx="42" cy="44" r="4" fill="#E0413C"/><circle cx="58" cy="50" r="4" fill="#E0413C"/><circle cx="47" cy="62" r="4" fill="#E0413C"/>',
    },
    drawing: {
      from: '#fff',
      to: '#F6F3FF',
      shapes:
        '<path d="M20 70q15-40 30-10t30-20" fill="none" stroke="#8A6EE8" stroke-width="6" stroke-linecap="round"/><circle cx="30" cy="30" r="10" fill="#26A396"/><rect x="58" y="58" width="22" height="22" fill="#3FC0B2" transform="rotate(12 69 69)"/>',
    },
    mountains: {
      from: '#A2EADF',
      to: '#6DD8CB',
      shapes:
        '<path d="M0 80l30-45 20 25 15-18 35 38z" fill="#5A4FCF" stroke="#2D2545" stroke-width="3"/><path d="M30 35l8 12-8 3-7-4z" fill="#fff"/>',
    },
    stars: {
      from: '#1E1450',
      to: '#3A2A8A',
      shapes:
        '<circle cx="20" cy="22" r="2" fill="#fff"/><circle cx="60" cy="15" r="2.5" fill="#fff"/><circle cx="80" cy="40" r="2" fill="#fff"/><circle cx="35" cy="50" r="1.5" fill="#fff"/><path d="M70 70a14 14 0 1 1-10-24 11 11 0 0 0 10 24z" fill="#FFD95A"/>',
    },
    flowers: {
      from: '#CFF5EE',
      to: '#CFF5EE',
      shapes:
        '<g stroke="#2D2545" stroke-width="2.5"><path d="M30 90V55M50 90V45M70 90V58" stroke="#196962"/><circle cx="30" cy="50" r="9" fill="#8A6EE8"/><circle cx="50" cy="40" r="10" fill="#FFD95A"/><circle cx="70" cy="52" r="8" fill="#7354D1"/></g>',
    },
    bike: {
      from: '#FFF3C4',
      to: '#FFE680',
      shapes:
        '<g fill="none" stroke="#2D2545" stroke-width="4"><circle cx="30" cy="62" r="14"/><circle cx="72" cy="62" r="14"/><path d="M30 62l15-22h20l7 22M45 40l-4-8h-6"/></g>',
    },
    cake: {
      from: '#ECE6FF',
      to: '#E4DBFF',
      shapes:
        '<rect x="26" y="46" width="48" height="32" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M26 58h48" stroke="#8A6EE8" stroke-width="5"/><path d="M50 46V34" stroke="#2D2545" stroke-width="3"/><path d="M50 24q5 5 0 9q-5-4 0-9z" fill="#FB8C69"/>',
    },
    notebook: {
      from: '#fff',
      to: '#F6F3FF',
      shapes:
        '<rect x="26" y="18" width="48" height="64" rx="4" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M34 34h32M34 44h32M34 54h24M34 64h28" stroke="#26A396" stroke-width="3"/>',
    },
    rain: {
      from: '#6DD8CB',
      to: '#6E86D6',
      shapes:
        '<g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M20 20l-5 12M45 15l-5 12M70 22l-5 12M30 50l-5 12M58 48l-5 12M82 52l-5 12"/></g>',
    },
    ball: {
      from: '#CFF5EE',
      to: '#3FC0B2',
      shapes:
        '<rect y="70" width="100" height="30" fill="#0a9a6a"/><circle cx="50" cy="56" r="16" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M50 40l6 9-6 8-6-8z" fill="#2D2545"/>',
    },
  };

  const DANI_PHOTO =
    '<svg viewBox="0 0 60 60" aria-hidden="true" data-visual="dani"><circle cx="30" cy="22" r="13" fill="#fff" stroke="#2D2545" stroke-width="3"/><path d="M8 58c2-14 11-20 22-20s20 6 22 20" fill="#fff" stroke="#2D2545" stroke-width="3"/><rect x="17" y="17" width="11" height="7" rx="3" fill="#2D2545"/><rect x="32" y="17" width="11" height="7" rx="3" fill="#2D2545"/><path d="M28 20h4" stroke="#2D2545" stroke-width="2"/></svg>';
  /* ===== הגדרות ===== */
  const LINKS_TO_WIN = 3;
  const XP_PER_LINK = 30;
  const XP_UNLOCK = 30;
  const XP_SOLVED = 50;
  const SCAN_MS = 1500;
  const STORAGE_KEY = 'sqCase'; /* נשמר לכל יחידה בנפרד. js/pages/map.js מוחק אותו באיפוס היחידה */
  const DRAG_TYPE = 'application/x-safequest';

  const state = {
    mode: 'easy',
    xp: 0,
    pin: '',
    app: 'home',
    arg: '',
    seenDaniProfile: false,
    daniPhotoScanned: false,
    cards: [],
    links: [],
    pendingCardId: null,
    solved: false,
    witness: STORY.witnesses[0],
  };
  /* כל פריט שהוצג במסך ואפשר לאסוף, לפי מזהה. גרירה מעבירה רק את המזהה. */
  const collectibles = new Map();

  /* ===== כלי עזר ===== */
  const findApp = (id) => STORY.apps.find((app) => app.id === id);
  const findPair = (id) => STORY.pairs.find((pair) => pairId(pair) === id);
  const pairId = (pair) => `${pair.a}+${pair.b}`;

  function setXp(value) {
    state.xp = value;
    showXp(value);
  }

  /* אפשר להמשיך לצבור ניקוד גם אחרי שהתיק נפתר, ולכן שומרים אז כל תוספת */
  function awardXp(amount) {
    setXp(state.xp + amount);
    if (!state.solved) return;
    $('#xpEnd').textContent = I18n.t('common.xp', { xp: state.xp });
    window.StageProgress?.saveXp(state.xp);
  }

  /* ===== תמונות ===== */
  let gradientCount = 0;
  function artSvg(name) {
    const { from, to, shapes } = ART[name];
    const gradientId = `art-${gradientCount++}`; /* מזהה ייחודי, כי אותו ציור יכול להופיע גם בטלפון וגם בלוח */
    return `<svg viewBox="0 0 100 100" aria-hidden="true" data-visual="${name}"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${gradientId})"/>${shapes}</svg>`;
  }

  /* מקבל שם של תמונה מוכרת ומחזיר HTML. שם לא מוכר מחזיר מחרוזת ריקה. */
  function visualHtml(name, className = '') {
    if (name === 'dani') return DANI_PHOTO;
    if (Object.hasOwn(ART, name)) return artSvg(name);
    if (Object.hasOwn(STORY.images, name)) {
      return `<img class="${className}" src="${IMAGE_DIR}${name}" alt="${STORY.images[name]}" data-visual="${name}">`;
    }
    return '';
  }

  /* ===== מסכי הטלפון ===== */
  const appBar = (title, subtitle = '', { back = 'home', avatar = '' } = {}) => `
  <div class="app-bar">
    <button type="button" class="back" data-go="${back}" aria-label="${esc(I18n.t('common.back'))}">›</button>${avatar}
    <span><b>${title}</b>${subtitle && `<small>${subtitle}</small>`}</span>
  </div>`;

  /* מסמן אלמנט כפריט שאפשר לאסוף ללוח. text נחוץ רק כשאין באלמנט טקסט משלו. */
  const item = (key = '', text = '') => `data-item="${key}"${text && ` data-text="${text}"`}`;

  const tile = (content, key) => `<div class="tile" ${item(key)}>${content}</div>`;
  const tileLink = (label, go, arg = '') =>
    `<div class="tile tile-link" ${item()}><button type="button" data-go="${go}" data-arg="${arg}">${label} ›</button></div>`;
  const avatarHtml = ({ color, initial }) =>
    `<span class="ava" style="background:${color}">${initial}</span>`;

  function lockScreen() {
    const { code, date, notices, hint } = STORY.lockScreen;
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'];
    return `<div class="lock">
    <div class="clock">${STORY.clock}</div>
    <div class="date">${date}</div>
    ${notices.map(({ from, text }) => `<div class="notice"><b>${from}</b>${text}</div>`).join('')}
    <div class="pin" id="pin">${'<i></i>'.repeat(code.length)}</div>
    <div class="keys">${keys
      .map((key) =>
        key === ''
          ? '<span></span>'
          : `<button type="button" data-key="${key}"${key === '⌫' ? ` aria-label="${esc(I18n.t('stage1.phone.delete'))}"` : ''}>${key}</button>`,
      )
      .join('')}</div>
    <div class="hint">${hint}</div>
  </div>`;
  }

  function homeScreen() {
    const { date, temperature, weather } = STORY.homeScreen;
    const icon = ({ id, color }) => `<span class="icon" style="background:${color}">${ICONS[id]}</span>`;
    return `<div class="home">
    <div class="widget">
      <div><div class="clock">${STORY.clock}</div><small>${date}</small></div>
      <div class="weather"><b>${temperature}</b><br><small>${weather}</small></div>
    </div>
    <div class="apps">${STORY.apps
      .map(
        (app) =>
          `<button type="button" class="app" data-go="${app.id}">${icon(app)}${app.name}${app.badge ? `<span class="badge">${app.badge}</span>` : ''}</button>`,
      )
      .join('')}</div>
    <div class="dock">${STORY.dock
      .map(findApp)
      .map(
        (app) =>
          `<button type="button" class="app" data-go="${app.id}" aria-label="${app.name}">${icon(app)}</button>`,
      )
      .join('')}</div>
  </div>`;
  }

  function threadListScreen() {
    const rows = STORY.threads.map(
      (thread) => `<div class="list-row" ${item()}>
      <button type="button" class="list-link" data-go="msgs" data-arg="${thread.id}">
        ${avatarHtml(thread)}
        <span class="main"><b>${thread.name}</b><small>${thread.preview}</small></span>
        <span class="side"><time>${thread.time}</time>${thread.unread ? `<span class="unread">${thread.unread}</span>` : ''}</span>
      </button>
    </div>`,
    );
    return `${appBar(findApp('msgs').name, esc(I18n.t('stage1.phone.threads', { count: STORY.threads.length })))}<div class="list">${rows.join('')}</div>`;
  }

  function threadScreen(id) {
    const thread = STORY.threads.find((entry) => entry.id === id);
    const days = thread.days.map(
      ({ date, messages }) =>
        `<span class="day">${date}</span>${messages
          .map(
            ({ text, time, mine, key }) =>
              `<div class="msg${mine ? ' me' : ''}" ${item(key)} data-date="${date}">${text}<time>${time}</time></div>`,
          )
          .join('')}`,
    );
    return `${appBar(thread.name, thread.status, { back: 'msgs', avatar: avatarHtml(thread) })}<div class="chat">${days.join('')}</div>`;
  }

  function gameScreen() {
    const { server, player, newFriend, gift, friends, serverChat, achievement } = STORY.game;
    const friendPhoto = (visual) =>
      visual === 'dani' ? `<span class="thumb">${DANI_PHOTO}</span>` : visualHtml(visual, 'thumb');
    return `${appBar(findApp('game').name, server)}<div class="pad">
    ${tile(`<small>${esc(I18n.t('stage1.phone.yourPlayer'))}</small>${visualHtml(player.visual, 'thumb')}<b>${player.name}</b>${player.detail}`)}
    ${tile(newFriend)}
    ${tile(`<small>${gift.label}</small><b>${gift.title}</b>${gift.detail}`, gift.key)}
    <div class="section-title">${esc(I18n.t('stage1.phone.gameFriends'))}</div>
    ${friends.map(({ name, detail, visual }) => tile(`${friendPhoto(visual)}<b>${name}</b><small>${detail}</small>`)).join('')}
    ${tile(`<small>${esc(I18n.t('stage1.phone.serverChat'))}</small><b>${serverChat}</b>`)}
    ${tile(`<small>${esc(I18n.t('stage1.phone.newAchievement'))}</small><b>${achievement}</b>`)}
  </div>`;
  }

  function profileScreen(id) {
    const profile = STORY.profiles[id];
    const { days, friends, posts } = profile.stats;
    return `${appBar(findApp('pixo').name, esc(I18n.t('stage1.phone.profileOf', { name: profile.name })), { back: 'pixo' })}<div class="cover"></div><div class="pad">
    <div class="profile-photo" ${item(profile.photoKey, esc(I18n.t('stage1.phone.profilePhotoOf', { name: profile.name })))}><span class="frame">${visualHtml(profile.visual)}</span></div>
    <div class="profile-name"><b>${profile.title}</b><small>${profile.bio}</small></div>
    ${tile(`<small>${esc(I18n.t('stage1.phone.account'))}</small><div class="stats"><span><b>${days}</b>${esc(I18n.t('stage1.phone.daysOnApp', { app: findApp('pixo').name }))}</span><span><b>${friends}</b>${esc(I18n.t('stage1.phone.friends'))}</span><span><b>${posts}</b>${esc(I18n.t('stage1.phone.posts'))}</span></div>`)}
    ${tile(`<small>${esc(I18n.t('stage1.phone.about'))}</small>${profile.about}`)}
    ${tile(`<small>${esc(I18n.t('stage1.phone.posts'))}</small>${profile.posts}`)}
  </div>`;
  }

  function myProfileScreen() {
    const { name, detail, visual, key } = STORY.myProfile;
    const links = Object.entries(STORY.profiles).map(([id, profile]) =>
      tileLink(esc(I18n.t('stage1.phone.profileOf', { name: profile.name })), 'pixo', id),
    );
    return `${appBar(findApp('pixo').name, esc(I18n.t('stage1.phone.myProfile')))}<div class="pad">
    ${tile(`${visualHtml(visual, 'post-image')}<b>${name}</b><small>${detail}</small>`, key)}
    ${links.join('')}
  </div>`;
  }

  function instagramScreen() {
    const { status, account, posts } = STORY.instagram;
    const postTiles = posts.map(({ title, detail, visual, key }) =>
      tile(
        `${visualHtml(visual, 'post-image')}<b>${title}</b>${detail ? `<small>${detail}</small>` : ''}`,
        key,
      ),
    );
    return `${appBar('Instagram', status)}<div class="pad">
    ${tile(`${visualHtml(account.visual, 'thumb')}<b>${account.name}</b><small>${account.detail}</small>`)}
    ${tileLink(esc(I18n.t('stage1.phone.storyArchive')), 'stories')}
    ${postTiles.join('')}
  </div>`;
  }

  function storiesScreen() {
    const tiles = STORY.instagram.stories.map((story) => tile(story));
    return `${appBar(esc(I18n.t('stage1.phone.storyArchive')), findApp('instagram').name, { back: 'instagram' })}<div class="pad">${tiles.join('')}</div>`;
  }

  const recordsScreen = (id) =>
    `${appBar(findApp(id).name)}<div class="pad">${STORY.records[id]
      .map(({ date, text, key }) => tile(`<small>${date}</small><b>${text}</b>`, key))
      .join('')}</div>`;

  function galleryScreen() {
    const shots = STORY.photos.map(
      ({ title, art }, index) =>
        `<div class="shot" ${item('', title)}><button type="button" data-go="gallery" data-arg="${index}" aria-label="${title}">${visualHtml(art)}</button></div>`,
    );
    return `${appBar(findApp('gallery').name, esc(I18n.t('stage1.phone.photos', { count: STORY.photos.length })))}<div class="gallery">${shots.join('')}</div>`;
  }

  function photoScreen(index) {
    const {
      title,
      date,
      place,
      art,
      sharedWith = esc(I18n.t('stage1.phone.sharedWithNobody')),
    } = STORY.photos[index];
    return `${appBar(title, date, { back: 'gallery' })}
    <div class="photo" ${item('', title)}>${visualHtml(art)}</div>
    <div class="meta" ${item()}>
      <div><span>${esc(I18n.t('stage1.phone.taken'))}</span><b dir="ltr">${date}.2026</b></div>
      <div><span>${esc(I18n.t('stage1.phone.place'))}</span><b>${place}</b></div>
      <div><span>${esc(I18n.t('stage1.phone.sharedWith'))}</span><b>${sharedWith}</b></div>
    </div>`;
  }

  function imageSearchScreen() {
    const { seenDaniProfile, daniPhotoScanned } = state;
    const daniButton = `<button type="button" data-scan="dani" aria-label="${esc(I18n.t('stage1.phone.profilePhotoOf', { name: STORY.profiles.dani.name }))}">${DANI_PHOTO}</button>`;
    const photoButtons = STORY.searchablePhotos.map((index) => {
      const { title, art } = STORY.photos[index];
      return `<button type="button" data-scan="${art}" aria-label="${title}">${visualHtml(art)}</button>`;
    });
    return `${appBar(findApp('search').name, esc(I18n.t('stage1.search.subtitle')))}<div class="pad">
    <div class="scan-box" id="scanBox">${daniPhotoScanned ? DANI_PHOTO : `<span>${esc(I18n.t('stage1.search.pick'))}</span>`}</div>
    <div class="pick">${seenDaniProfile ? daniButton : ''}${photoButtons.join('')}</div>
    ${seenDaniProfile ? '' : `<small class="tip">${esc(I18n.t('stage1.search.tip'))}</small>`}
    <div id="scanResults">${daniPhotoScanned ? daniMatchesHtml() : ''}</div>
  </div>`;
  }

  function daniMatchesHtml() {
    const { title, match, otherMatch } = STORY.danisPhotoMatches;
    return `<h3 class="match-title">${title}</h3>
  <div class="tile match" ${item(match.key)}>
    <span class="match-photo">${DANI_PHOTO}</span>
    <span class="main"><small>${match.source}</small>${match.text}</span>
  </div>
  ${tile(`<small>${otherMatch.source}</small>${otherMatch.text}`)}`;
  }

  function noteListScreen() {
    const rows = STORY.notes.map(
      ({ id, name, preview }) =>
        `<div class="list-row" ${item()}><button type="button" class="list-link" data-go="notes" data-arg="${id}"><span class="main"><b>${name}</b><small>${preview}</small></span></button></div>`,
    );
    return `${appBar(findApp('notes').name, esc(I18n.t('stage1.phone.notes', { count: STORY.notes.length })))}<div class="list">${rows.join('')}</div>`;
  }

  function noteScreen(id) {
    const { name, entries } = STORY.notes.find((note) => note.id === id);
    return `${appBar(name, '', { back: 'notes' })}<div class="note">${entries
      .map(
        ({ date, text, key }) =>
          `<div class="note-entry" ${item(key)}>${date ? `<b>${date}</b>` : ''}${text}</div>`,
      )
      .join('')}</div>`;
  }

  const listRow = (title, subtitle, time, key) =>
    `<div class="list-row" ${item(key)}><span class="main"><b>${title}</b><small>${subtitle}</small></span><time>${time}</time></div>`;

  const webScreen = () =>
    `${appBar(findApp('web').name, esc(I18n.t('stage1.phone.searchHistory')))}<div class="list">${STORY.webHistory.map(({ query, time }) => listRow(query, esc(I18n.t('stage1.phone.searchSource')), time)).join('')}</div>`;

  const notificationsScreen = () =>
    `${appBar(findApp('notif').name, esc(I18n.t('stage1.phone.notificationHistory')))}<div class="list">${STORY.notifications.map(({ from, text, time, key }) => listRow(from, text, time, key)).join('')}</div>`;

  function screenTimeScreen() {
    const { dailyAverage, change, hourlyUse, nightHours, key, mostUsed } = STORY.screenTime;
    const peak = Math.max(...hourlyUse);
    const bars = hourlyUse.map(
      (use, hour) =>
        `<i${hour < nightHours ? ' class="night"' : ''} style="height:${(use / peak) * 100}%"></i>`,
    );
    return `${appBar(findApp('time').name, esc(I18n.t('stage1.phone.thisWeek')))}<div class="pad">
    ${tile(`<small>${esc(I18n.t('stage1.phone.dailyAverage'))}</small><b class="big-number">${dailyAverage}</b><small>${change}</small>`)}
    ${tile(
      `<small>${esc(I18n.t('stage1.phone.useByHour'))}</small><div class="chart">${bars.join('')}</div><div class="chart-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>`,
      key,
    )}
    ${tile(`<small>${esc(I18n.t('stage1.phone.mostUsed'))}</small><b>${mostUsed}</b>`)}
  </div>`;
  }

  function settingsScreen() {
    const row = ({ title, detail, isOn }) =>
      `<div class="list-row" ${item()}><span class="main"><b>${title}</b><small>${detail}</small></span>${isOn ? '<span class="toggle"></span>' : '<span>›</span>'}</div>`;
    const sections = STORY.settings.map(
      ({ title, rows }) => `<div class="section-title">${title}</div>${rows.map(row).join('')}`,
    );
    return `${appBar(findApp('settings').name, esc(I18n.t('stage1.phone.privacy')))}<div class="list">${sections.join('')}</div>`;
  }

  const SCREENS = {
    lock: lockScreen,
    home: homeScreen,
    msgs: (id) => (id ? threadScreen(id) : threadListScreen()),
    game: gameScreen,
    pixo: (id) => (id ? profileScreen(id) : myProfileScreen()),
    instagram: instagramScreen,
    stories: storiesScreen,
    calendar: () => recordsScreen('calendar'),
    mail: () => recordsScreen('mail'),
    calls: () => recordsScreen('calls'),
    gallery: (index) => (index ? photoScreen(Number(index)) : galleryScreen()),
    search: imageSearchScreen,
    notes: (id) => (id ? noteScreen(id) : noteListScreen()),
    web: webScreen,
    time: screenTimeScreen,
    notif: notificationsScreen,
    settings: settingsScreen,
  };

  function openScreen(app, arg = '') {
    const view = $('#view');
    const hadFocus = view.contains(document.activeElement);
    if (app === 'pixo' && arg === 'dani') state.seenDaniProfile = true;
    Object.assign(state, { app, arg });
    $('#statusBar').dataset.app = app;
    view.innerHTML = SCREENS[app](arg);
    view.classList.remove('in');
    void view.offsetWidth; /* מאלץ ציור מחדש, כדי שהאנימציה תתחיל מההתחלה */
    view.classList.add('in');
    makeCollectible(view);
    view.scrollTop = app === 'msgs' && arg ? view.scrollHeight : 0;
    if (hadFocus) view.focus({ preventScroll: true }); /* הכפתור שנלחץ נמחק עם המסך הקודם */
  }

  /* ===== חיפוש תמונה ===== */
  function scanPhoto(button) {
    const name = button.dataset.scan;
    const box = $('#scanBox');
    const results = $('#scanResults');
    document
      .querySelectorAll('[data-scan]')
      .forEach((other) => other.setAttribute('aria-pressed', other === button));
    box.innerHTML = `${visualHtml(name)}<div class="scan-line"></div>`;
    results.innerHTML = '';
    tone(300, 0.9, 'sine');
    setTimeout(() => {
      if (!button.isConnected || button.getAttribute('aria-pressed') !== 'true')
        return; /* עברו מסך או תמונה */
      box.querySelector('.scan-line')?.remove();
      if (name === 'dani') state.daniPhotoScanned = true;
      results.innerHTML =
        name === 'dani'
          ? daniMatchesHtml()
          : tile(
              `<b>${esc(I18n.t('stage1.search.noMatches'))}</b><small>${esc(I18n.t('stage1.search.original'))}</small>`,
            );
      makeCollectible(results);
      tone(880, 0.15);
    }, SCAN_MS);
  }

  /* ===== קוד הנעילה ===== */
  function pressKey(key) {
    if (state.pin.length === STORY.lockScreen.code.length) return; /* הקוד הקודם עדיין נבדק */
    state.pin = key === '⌫' ? state.pin.slice(0, -1) : state.pin + key;
    tone(700, 0.04);
    updatePinDots();
    if (state.pin.length === STORY.lockScreen.code.length) checkPin();
  }

  function updatePinDots() {
    document
      .querySelectorAll('#pin i')
      .forEach((dot, index) => dot.classList.toggle('on', index < state.pin.length));
  }

  function checkPin() {
    if (state.pin === STORY.lockScreen.code) {
      melody([600, 800, 1000], 80, (frequency) => tone(frequency, 0.12));
      awardXp(XP_UNLOCK);
      showTitledToast(I18n.t('stage1.lock.opened'), STORY.lockScreen.opened, true);
      setTimeout(() => openScreen('home'), 400);
      return;
    }
    $('#pin').classList.add('bad');
    tone(200, 0.3, 'sawtooth');
    showTitledToast(I18n.t('stage1.lock.wrongCode'), STORY.lockScreen.wrongCode);
    setTimeout(() => {
      $('#pin').classList.remove('bad');
      state.pin = '';
      updatePinDots();
    }, 450);
  }

  /* ===== איסוף פריטים ===== */
  function sourceLabel() {
    const { app, arg } = state;
    if (app === 'stories') return `${findApp('instagram').name} · ${I18n.t('stage1.phone.storyArchive')}`;
    const details = {
      msgs: () => STORY.threads.find((thread) => thread.id === arg).name,
      notes: () => STORY.notes.find((note) => note.id === arg).name,
      pixo: () => STORY.profiles[arg].name,
      gallery: () => STORY.photos[Number(arg)].title,
    };
    return arg ? `${findApp(app).name} · ${details[app]()}` : findApp(app).name;
  }

  function makeCollectible(root) {
    root.querySelectorAll('[data-item]').forEach((element) => {
      const text = element.dataset.text || element.innerText.trim();
      const date = element.dataset.date || text.match(/\b\d{1,2}\.\d{1,2}\b/)?.[0] || '';
      const entry = {
        id: JSON.stringify([state.app, state.arg, date, text]),
        key: element.dataset.item,
        text,
        date,
        source: sourceLabel(),
        visual: element.querySelector('[data-visual]')?.dataset.visual ?? '',
      };
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'add-btn';
      button.dataset.collect = entry.id;
      element.append(button);
      makeDraggable(element, entry);
    });
    updateAddButtons();
  }

  function makeDraggable(element, entry) {
    collectibles.set(entry.id, entry);
    element.draggable = true;
    element.ondragstart = (event) => {
      event.dataTransfer.setData(DRAG_TYPE, entry.id);
      event.dataTransfer.effectAllowed = 'copy';
    };
  }

  const isCollected = (id) => state.cards.some((card) => card.id === id);

  function updateAddButtons() {
    document.querySelectorAll('#view [data-collect]').forEach((button) => {
      const collected = isCollected(button.dataset.collect);
      button.disabled = collected;
      button.textContent = collected ? '✓' : '＋';
      button.title = collected ? I18n.t('stage1.board.added') : I18n.t('stage1.board.add');
      button.setAttribute('aria-label', button.title);
    });
  }

  function collect(id) {
    const entry = collectibles.get(id);
    if (!entry || isCollected(id)) return;
    state.cards.push(entry);
    saveCase();
    renderBoard();
  }

  function removeCard(id) {
    state.cards = state.cards.filter((card) => card.id !== id);
    state.pendingCardId = null;
    saveCase();
    renderBoard();
  }

  /* ===== לוח החקירה ===== */
  function renderBoard() {
    const { cards, links, pendingCardId } = state;
    const cardHtml = ({ id, source, date, visual, text }) => `
    <div class="evidence${id === pendingCardId ? ' selected' : ''}">
      <small>${esc(source)} ${esc(date)}</small>
      ${visualHtml(visual)}
      <p>${esc(text)}</p>
      <button type="button" class="btn-small" data-connect="${esc(id)}">${esc(I18n.t('stage1.board.link'))}</button>
      <button type="button" class="btn-small" data-remove="${esc(id)}"${isLinked(id) ? ' disabled' : ''}>${esc(I18n.t('stage1.board.remove'))}</button>
    </div>`;
    $('#cards').innerHTML =
      cards.map(cardHtml).join('') || `<div class="cards-empty">${esc(I18n.t('stage1.board.empty'))}</div>`;

    const cardText = (id) => esc(cards.find((card) => card.id === id).text);
    $('#links').innerHTML = links
      .map(
        (link) => `<div class="evidence linked">
        <b>✓ ${esc(I18n.t('stage1.board.correctLink'))}</b><p>${cardText(link.a)}</p><div>↕</div><p>${cardText(link.b)}</p>
        <strong>${findPair(link.pair).answer}</strong>
      </div>`,
      )
      .join('');

    /* אחרי הניצחון אפשר להמשיך לחפש, ואז "5/3" כבר לא נכון */
    $('#linkCount').textContent =
      links.length > LINKS_TO_WIN
        ? I18n.t('stage1.board.links', { count: links.length })
        : I18n.t('stage1.board.linksOf', { found: links.length, total: LINKS_TO_WIN });
    $('#linkDots').innerHTML = Array.from(
      { length: LINKS_TO_WIN },
      (_, index) => `<i${index < links.length ? ' class="on"' : ''}></i>`,
    ).join('');
    updateAddButtons();
  }

  const isLinked = (cardId) => state.links.some((link) => link.a === cardId || link.b === cardId);

  function showLinkStatus(message, isBad = false) {
    $('#linkEditor').innerHTML =
      `<p role="status" class="link-status${isBad ? ' bad' : ''}">${esc(message)}</p>`;
  }

  function selectCard(id) {
    const firstId = state.pendingCardId;
    state.pendingCardId = firstId ? null : id;
    renderBoard();
    if (!firstId) showLinkStatus(I18n.t('stage1.board.pickSecond'));
    else if (firstId === id) showLinkStatus(I18n.t('stage1.board.cancelled'));
    else tryToLink(firstId, id);
  }

  function tryToLink(firstId, secondId) {
    const [first, second] = [firstId, secondId].map((id) => state.cards.find((card) => card.id === id));
    const pair = STORY.pairs.find(
      ({ a, b }) => (a === first.key && b === second.key) || (a === second.key && b === first.key),
    );
    if (!pair) {
      showLinkStatus(I18n.t('stage1.board.noLink'), true);
      tone(220, 0.15);
    } else if (state.links.some((link) => link.pair === pairId(pair))) {
      showLinkStatus(I18n.t('stage1.board.alreadyFound'));
    } else {
      askForExplanation(first, second, pair);
    }
  }

  function askForExplanation(first, second, pair) {
    const options = shuffle([pair.answer, ...pair.wrong]);
    const editor = $('#linkEditor');
    editor.innerHTML = `
    <div class="pair-preview"><b>${esc(first.text)}</b><span>↔</span><b>${esc(second.text)}</b></div>
    <form>
      <h3>${esc(I18n.t('stage1.board.whatLink'))}</h3>
      ${options
        .map(
          (option, index) =>
            `<label class="link-option"><input type="radio" name="relation" value="${index}" required> ${option}</label>`,
        )
        .join('')}
      <button type="submit" class="btn">${esc(I18n.t('stage1.board.check'))}</button>
      <p class="link-feedback" role="status"></p>
    </form>`;
    editor.scrollIntoView({ block: 'nearest' });
    editor.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault();
      const chosen = options[Number(new FormData(event.target).get('relation'))];
      if (chosen === pair.answer) addLink(first, second, pair);
      else editor.querySelector('.link-feedback').textContent = I18n.t('stage1.board.wrongReason');
    });
  }

  function addLink(first, second, pair) {
    state.links.push({ a: first.id, b: second.id, pair: pairId(pair) });
    awardXp(XP_PER_LINK);
    saveCase();
    renderBoard();
    showLinkStatus(I18n.t('stage1.board.wellDone', { answer: pair.answer }));
    tone(880, 0.2);
    showResultIfSolved();
  }

  /* ===== שמירה ===== */
  function saveCase() {
    SQU.saveForUnit(STORAGE_KEY, { cards: state.cards, links: state.links });
  }

  function loadCase() {
    const saved = SQU.readForUnit(STORAGE_KEY);
    const fields = ['id', 'key', 'text', 'date', 'source', 'visual'];
    const isCard = (card) => fields.every((field) => typeof card?.[field] === 'string');
    state.cards = Array.isArray(saved?.cards) ? saved.cards.filter(isCard) : [];
    state.links = Array.isArray(saved?.links)
      ? saved.links.filter((link) => isCollected(link?.a) && isCollected(link?.b) && findPair(link.pair))
      : [];
  }

  /* ===== QueenB ===== */
  function askBee() {
    const keys = new Set(state.cards.map((card) => card.key));
    const halfFound = STORY.pairs.find(
      (pair) =>
        keys.has(pair.a) !== keys.has(pair.b) && !state.links.some((link) => link.pair === pairId(pair)),
    );
    const { byPair, otherPair, noPair } = STORY.hints;
    const question = halfFound ? (byPair[halfFound.a] ?? otherPair) : noPair;
    $('#beeQuestion').textContent = question;
    window.Buddy?.say(question, { hint: 1, expr: 'think' });
  }

  /* ===== חקירת עדים ===== */
  function toggleWitnessPanel(isOpen) {
    $('#witnessPanel').hidden = !isOpen;
    $('#view').hidden = isOpen;
    if (isOpen) renderWitnessPanel();
  }

  function renderWitnessPanel() {
    const { name, answers } = state.witness;
    $('#witnessPanel').innerHTML = `
    <div class="witness-head"><h2>${esc(I18n.t('stage1.witness.title'))}</h2><button type="button" data-close>${esc(I18n.t('stage1.witness.backToPhone'))}</button></div>
    <p>${esc(I18n.t('stage1.witness.intro'))}</p>
    <div class="witness-people">${STORY.witnesses
      .map(
        (witness, index) =>
          `<button type="button" data-witness="${index}" aria-pressed="${witness === state.witness}">${witness.name}</button>`,
      )
      .join('')}</div>
    <h3>${name}</h3>
    <div class="witness-questions">${answers
      .map(({ question }, index) => `<button type="button" data-question="${index}">${question}</button>`)
      .join('')}</div>
    <div class="witness-answer" aria-live="polite"></div>`;
  }

  function showWitnessAnswer(index) {
    const { name, answers } = state.witness;
    const { question, answer } = answers[index];
    const id = `witness:${name}:${index}`;
    const element = $('.witness-answer');
    element.innerHTML = `
    <small>${esc(I18n.t('stage1.witness.notFact'))}</small>
    <p>${answer}</p>
    <button type="button" data-collect="${esc(id)}"${isCollected(id) ? ' disabled' : ''}>${isCollected(id) ? `✓ ${esc(I18n.t('stage1.board.added'))}` : `＋ ${esc(I18n.t('stage1.board.add'))}`}</button>`;
    makeDraggable(element, {
      id,
      key: '',
      text: `${question}\n${answer}`,
      date: '',
      source: I18n.t('stage1.witness.source', { name }),
      visual: '',
    });
  }

  function onWitnessClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const { witness, question, collect: collectId } = button.dataset;
    if ('close' in button.dataset) {
      toggleWitnessPanel(false);
    } else if (witness) {
      state.witness = STORY.witnesses[Number(witness)];
      renderWitnessPanel();
    } else if (question) {
      showWitnessAnswer(Number(question));
    } else if (collectId) {
      collect(collectId);
      button.disabled = true;
      button.textContent = `✓ ${I18n.t('stage1.board.added')}`;
    }
  }

  /* ===== סיום ===== */
  function showResultIfSolved() {
    const { links } = state;
    if (state.solved || links.length < LINKS_TO_WIN) return;
    state.solved = true;
    $('#lead').textContent = I18n.t('stage1.end.lead', { count: links.length });
    $('#findings').innerHTML = `${links.map((link) => `<p>✓ ${findPair(link.pair).answer}</p>`).join('')}
    <p>${STORY.conclusion}</p>`;
    /* הסדר חשוב: stage-progress.js שומר את הניקוד ברגע שהמחלקה on נוספת */
    setXp(state.xp + XP_SOLVED);
    $('#xpEnd').textContent = I18n.t('common.xp', { xp: state.xp });
    $('#reveal').classList.add('on');
    melody([523, 659, 784, 1046], 130, (frequency) => tone(frequency, 0.25));
    throwConfetti();
    setTimeout(() => $('#reveal').scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
  }

  /* ===== התחלה ואירועים ===== */
  function start() {
    loadCase();
    setXp(state.links.length * XP_PER_LINK);
    $('#brief').style.display = 'none';
    $('#game').classList.add('on');
    renderBoard();
    openScreen(state.mode === 'hard' ? 'lock' : 'home');
    tone(440, 0.1);
    window.scrollTo({ top: 0 });
    showResultIfSolved(); /* חזרה לתיק שכבר נפתר */
  }

  function restart() {
    SQU.removeForUnit(STORAGE_KEY);
    location.reload();
  }

  function setMode(mode) {
    state.mode = mode;
    tone(600, 0.06);
  }

  function goHome() {
    toggleWitnessPanel(false);
    if (state.app !== 'lock') openScreen('home');
  }

  function onPhoneClick(event) {
    const button = event.target.closest('button');
    if (!button) return;
    const { key, go, arg, scan, collect: collectId } = button.dataset;
    if (key) pressKey(key);
    else if (go) openScreen(go, arg);
    else if (scan) scanPhoto(button);
    else if (collectId) collect(collectId);
  }

  function onBoardClick(event) {
    const { connect, remove } = event.target.closest('button')?.dataset ?? {};
    if (connect) selectCard(connect);
    else if (remove) removeCard(remove);
  }

  setUpModeButtons(setMode);
  $('#startBtn').addEventListener('click', start);
  $('#againBtn').addEventListener('click', restart);
  Sound.setUpMuteButton($('#snd'));
  $('#hintBtn').addEventListener('click', askBee);
  $('#beeBtn').addEventListener('click', askBee);
  $('#boardBtn').addEventListener('click', () => $('#board').scrollIntoView({ block: 'nearest' }));
  $('#witnessBtn').addEventListener('click', () => toggleWitnessPanel(true));
  $('#homeBtn').addEventListener('click', goHome);
  $('#view').addEventListener('click', onPhoneClick);
  $('#witnessPanel').addEventListener('click', onWitnessClick);
  $('#cards').addEventListener('click', onBoardClick);
  $('#cards').addEventListener('dragover', (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  $('#cards').addEventListener('drop', (event) => {
    event.preventDefault();
    collect(event.dataTransfer.getData(DRAG_TYPE));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') toggleWitnessPanel(false);
  });
})();
