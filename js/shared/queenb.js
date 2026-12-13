/* QueenB · הדמות המלווה. רכיב אחד לכל העמודים */
(function () {
  'use strict';

  const NAVY = '#2D2545';
  /* req: xp = נקודות מצטברות, cert = תעודות, streak = ימים ברצף. פריט בלי req פתוח מההתחלה */
  const ITEMS = {
    color: [
      { id: 'sun', n: I18n.t('queenb.items.color.sun'), c: '#FFD23F' },
      { id: 'peach', n: I18n.t('queenb.items.color.peach'), c: '#FFB38A' },
      { id: 'pink', n: I18n.t('queenb.items.color.pink'), c: '#FF9EC0' },
      { id: 'lav', n: I18n.t('queenb.items.color.lav'), c: '#B9A6FF' },
      { id: 'sky', n: I18n.t('queenb.items.color.sky'), c: '#9FD4FF' },
      { id: 'teal', n: I18n.t('queenb.items.color.teal'), c: '#6FDCCB' },
      { id: 'mint', n: I18n.t('queenb.items.color.mint'), c: '#A6E3B0' },
      { id: 'coral', n: I18n.t('queenb.items.color.coral'), c: '#FF7F6E', req: { xp: 40 } },
      { id: 'lime', n: I18n.t('queenb.items.color.lime'), c: '#C6EB5A', req: { xp: 80 } },
      { id: 'berry', n: I18n.t('queenb.items.color.berry'), c: '#D96BC6', req: { xp: 120 } },
      { id: 'night', n: I18n.t('queenb.items.color.night'), c: '#5B5FB0', req: { xp: 180 } },
      {
        id: 'gold',
        n: I18n.t('queenb.items.color.gold'),
        c: '#F5C542',
        grad: ['#FFE680', '#E8A317'],
        req: { xp: 300 },
      },
      {
        id: 'cotton',
        n: I18n.t('queenb.items.color.cotton'),
        c: '#FFC2E0',
        grad: ['#FFC2E0', '#B9D9FF'],
        req: { xp: 420 },
      },
      {
        id: 'rainbow',
        n: I18n.t('queenb.items.color.rainbow'),
        c: '#FFB0B0',
        grad: ['#FF9EC0', '#FFD43B', '#A6E3B0', '#9FD4FF', '#B9A6FF'],
        req: { cert: 1 },
      },
    ],
    eyes: [
      { id: 'round', n: I18n.t('queenb.items.eyes.round') },
      { id: 'sparkle', n: I18n.t('queenb.items.eyes.sparkle'), req: { xp: 30 } },
      { id: 'sleepy', n: I18n.t('queenb.items.eyes.sleepy'), req: { xp: 70 } },
      { id: 'anime', n: I18n.t('queenb.items.eyes.anime'), req: { xp: 150 } },
      { id: 'star', n: I18n.t('queenb.items.eyes.star'), req: { xp: 240 } },
      { id: 'heart', n: I18n.t('queenb.items.eyes.heart'), req: { xp: 360 } },
      { id: 'gem', n: I18n.t('queenb.items.eyes.gem'), req: { streak: 5 } },
    ],
    lashes: [
      { id: 'none', n: I18n.t('queenb.items.lashes.none') },
      { id: 'short', n: I18n.t('queenb.items.lashes.short') },
      { id: 'long', n: I18n.t('queenb.items.lashes.long'), req: { xp: 50 } },
      { id: 'curly', n: I18n.t('queenb.items.lashes.curly'), req: { xp: 120 } },
      { id: 'pink', n: I18n.t('queenb.items.lashes.pink'), req: { xp: 210 } },
      { id: 'blue', n: I18n.t('queenb.items.lashes.blue'), req: { xp: 290 } },
      { id: 'sparkle', n: I18n.t('queenb.items.lashes.sparkle'), req: { xp: 480 } },
    ],
    cheeks: [
      { id: 'pink', n: I18n.t('queenb.items.cheeks.pink') },
      { id: 'peach', n: I18n.t('queenb.items.cheeks.peach') },
      { id: 'none', n: I18n.t('queenb.items.cheeks.none') },
      { id: 'hearts', n: I18n.t('queenb.items.cheeks.hearts'), req: { xp: 60 } },
      { id: 'freckles', n: I18n.t('queenb.items.cheeks.freckles'), req: { xp: 100 } },
      { id: 'stars', n: I18n.t('queenb.items.cheeks.stars'), req: { xp: 260 } },
      { id: 'swirl', n: I18n.t('queenb.items.cheeks.swirl'), req: { xp: 390 } },
    ],
    head: [
      { id: 'none', n: I18n.t('queenb.items.head.none') },
      { id: 'crown', n: I18n.t('queenb.items.head.crown') },
      { id: 'flower', n: I18n.t('queenb.items.head.flower') },
      { id: 'cap', n: I18n.t('queenb.items.head.cap') },
      { id: 'beanie', n: I18n.t('queenb.items.head.beanie'), req: { xp: 60 } },
      { id: 'party', n: I18n.t('queenb.items.head.party'), req: { xp: 90 } },
      { id: 'detective', n: I18n.t('queenb.items.head.detective'), req: { xp: 120 } },
      { id: 'phones', n: I18n.t('queenb.items.head.phones'), req: { xp: 200 } },
      { id: 'chef', n: I18n.t('queenb.items.head.chef'), req: { xp: 280 } },
      { id: 'beret', n: I18n.t('queenb.items.head.beret'), req: { xp: 340 } },
      { id: 'tiara', n: I18n.t('queenb.items.head.tiara'), req: { xp: 450 } },
      { id: 'grad', n: I18n.t('queenb.items.head.grad'), req: { cert: 1 } },
    ],
    face: [
      { id: 'none', n: I18n.t('queenb.items.face.none') },
      { id: 'glasses', n: I18n.t('queenb.items.face.glasses') },
      { id: 'sun', n: I18n.t('queenb.items.face.sun'), req: { xp: 90 } },
      { id: 'hearts', n: I18n.t('queenb.items.face.hearts'), req: { xp: 240 } },
      { id: 'stars', n: I18n.t('queenb.items.face.stars'), req: { streak: 3 } },
      { id: 'mono', n: I18n.t('queenb.items.face.mono'), req: { xp: 380 } },
      { id: 'mask', n: I18n.t('queenb.items.face.mask'), req: { xp: 520 } },
    ],
    ear: [
      { id: 'none', n: I18n.t('queenb.items.ear.none') },
      { id: 'studs', n: I18n.t('queenb.items.ear.studs'), req: { xp: 25 } },
      { id: 'pearls', n: I18n.t('queenb.items.ear.pearls'), req: { xp: 110 } },
      { id: 'hoops', n: I18n.t('queenb.items.ear.hoops'), req: { xp: 180 } },
      { id: 'stars', n: I18n.t('queenb.items.ear.stars'), req: { xp: 260 } },
      { id: 'cherries', n: I18n.t('queenb.items.ear.cherries'), req: { xp: 340 } },
      { id: 'hearts', n: I18n.t('queenb.items.ear.hearts'), req: { xp: 430 } },
      { id: 'drops', n: I18n.t('queenb.items.ear.drops'), req: { cert: 1 } },
    ],
    neck: [
      { id: 'none', n: I18n.t('queenb.items.neck.none') },
      { id: 'bow', n: I18n.t('queenb.items.neck.bow') },
      { id: 'scarf', n: I18n.t('queenb.items.neck.scarf') },
      { id: 'tie', n: I18n.t('queenb.items.neck.tie'), req: { xp: 130 } },
      { id: 'pack', n: I18n.t('queenb.items.neck.pack'), req: { xp: 150 } },
      { id: 'pearls', n: I18n.t('queenb.items.neck.pearls'), req: { xp: 200 } },
      { id: 'cape', n: I18n.t('queenb.items.neck.cape'), req: { xp: 250 } },
      { id: 'lei', n: I18n.t('queenb.items.neck.lei'), req: { xp: 360 } },
      { id: 'medal', n: I18n.t('queenb.items.neck.medal'), req: { cert: 1 } },
    ],
    wings: [
      { id: 'classic', n: I18n.t('queenb.items.wings.classic') },
      { id: 'pink', n: I18n.t('queenb.items.wings.pink'), req: { xp: 70 } },
      { id: 'sparkle', n: I18n.t('queenb.items.wings.sparkle'), req: { xp: 190 } },
      { id: 'rainbow', n: I18n.t('queenb.items.wings.rainbow'), req: { xp: 320 } },
      { id: 'heart', n: I18n.t('queenb.items.wings.heart'), req: { xp: 480 } },
      { id: 'crystal', n: I18n.t('queenb.items.wings.crystal'), req: { xp: 650 } },
    ],
    tips: [
      { id: 'balls', n: I18n.t('queenb.items.tips.balls') },
      { id: 'hearts', n: I18n.t('queenb.items.tips.hearts'), req: { xp: 45 } },
      { id: 'stars', n: I18n.t('queenb.items.tips.stars'), req: { xp: 130 } },
      { id: 'flowers', n: I18n.t('queenb.items.tips.flowers'), req: { xp: 230 } },
      { id: 'bulbs', n: I18n.t('queenb.items.tips.bulbs'), req: { xp: 400 } },
    ],
    stripes: [
      { id: 'navy', n: I18n.t('queenb.items.stripes.navy'), c: '#2B2D6E' },
      { id: 'purple', n: I18n.t('queenb.items.stripes.purple'), c: '#6B4FD8', req: { xp: 35 } },
      { id: 'pink', n: I18n.t('queenb.items.stripes.pink'), c: '#E0457B', req: { xp: 85 } },
      { id: 'teal', n: I18n.t('queenb.items.stripes.teal'), c: '#13897A', req: { xp: 150 } },
      { id: 'choc', n: I18n.t('queenb.items.stripes.choc'), c: '#6B3F2A', req: { xp: 210 } },
      { id: 'gold', n: I18n.t('queenb.items.stripes.gold'), c: '#D99A00', req: { xp: 500 } },
    ],
    shoes: [
      { id: 'feet', n: I18n.t('queenb.items.shoes.feet') },
      { id: 'sneakers', n: I18n.t('queenb.items.shoes.sneakers'), req: { xp: 55 } },
      { id: 'rain', n: I18n.t('queenb.items.shoes.rain'), req: { xp: 140 } },
      { id: 'slippers', n: I18n.t('queenb.items.shoes.slippers'), req: { xp: 230 } },
      { id: 'sparkle', n: I18n.t('queenb.items.shoes.sparkle'), req: { xp: 300 } },
      { id: 'skates', n: I18n.t('queenb.items.shoes.skates'), req: { xp: 420 } },
      { id: 'gold', n: I18n.t('queenb.items.shoes.gold'), req: { cert: 1 } },
    ],
  };
  const SLOTS = [
    ['color', I18n.t('queenb.slots.color')],
    ['eyes', I18n.t('queenb.slots.eyes')],
    ['lashes', I18n.t('queenb.slots.lashes')],
    ['cheeks', I18n.t('queenb.slots.cheeks')],
    ['head', I18n.t('queenb.slots.head')],
    ['face', I18n.t('queenb.slots.face')],
    ['ear', I18n.t('queenb.slots.ear')],
    ['neck', I18n.t('queenb.slots.neck')],
    ['wings', I18n.t('queenb.slots.wings')],
    ['tips', I18n.t('queenb.slots.tips')],
    ['stripes', I18n.t('queenb.slots.stripes')],
    ['shoes', I18n.t('queenb.slots.shoes')],
  ];
  const CROP = {
    eyes: '52 82 96 60',
    lashes: '52 80 96 60',
    cheeks: '46 92 108 60',
    face: '50 82 100 64',
    ear: '26 80 148 76',
    tips: '46 4 108 70',
    shoes: '54 170 92 38',
    stripes: '30 120 140 85',
  };
  const DEFAULT_LOOK = {
    color: 'sun',
    eyes: 'round',
    lashes: 'none',
    cheeks: 'pink',
    head: 'none',
    face: 'none',
    ear: 'none',
    neck: 'none',
    wings: 'classic',
    tips: 'balls',
    stripes: 'navy',
    shoes: 'feet',
  };
  function get() {
    return { ...DEFAULT_LOOK, done: false, ...Utils.readSaved('sqBee') };
  }
  function set(o) {
    const b = Object.assign(get(), o);
    Utils.save('sqBee', b);
    document.dispatchEvent(new CustomEvent('queenb', { detail: b }));
    return b;
  }
  function stats() {
    const s = Utils.readProgress(),
      P = s.prog || {};
    return {
      xp: Object.values(P).reduce((a, p) => a + Object.values(p).reduce((x, y) => x + y, 0), 0),
      /* תעודה = השלב האחרון הושלם */
      cert: Object.values(P).filter((p) => p[SQU.STAGE_COUNT]).length,
      streak: s.streak || 1,
    };
  }
  const demoAll = (v) => (v === undefined ? !!Utils.readSaved('sqBeeAll') : Utils.save('sqBeeAll', !!v));
  /* האם ההתקדמות מספיקה לפריט, בלי להתחשב במצב ההצגה */
  function earned(it, st) {
    const r = it.req || {};
    return (
      (r.xp == null || st.xp >= r.xp) &&
      (r.cert == null || st.cert >= r.cert) &&
      (r.streak == null || st.streak >= r.streak)
    );
  }
  const unlocked = (it, st = stats()) => demoAll() || earned(it, st);
  function reqText(it) {
    const r = it.req || {};
    return r.xp != null
      ? I18n.t('queenb.unlock.xp', { xp: r.xp })
      : r.cert != null
        ? I18n.t('queenb.unlock.certificate')
        : r.streak != null
          ? I18n.t('queenb.unlock.streak', { count: r.streak })
          : '';
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16),
      r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255,
      f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  const find = (s, id) => ITEMS[s].find((x) => x.id === id) || ITEMS[s][0];
  const star = (x, y, r, f, st = '') => {
    let p = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        rr = i % 2 ? r * 0.45 : r;
      p += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1);
    }
    return `<path d="${p}Z" fill="${f}" ${st}/>`;
  };
  const heart = (x, y, s, f) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6-3-12 0-10 5C-8 9-3 11 0 14C3 11 8 9 10 5C12 0 6-3 0 4Z" fill="${f}"/>`;
  let uid = 0;
  /* ציור */
  function svg(o = {}, opt = {}) {
    const b = Object.assign(get(), o),
      CI = find('color', b.color),
      C = CI.c,
      D = shade(C, -0.22),
      L = shade(C, 0.45),
      id = 'qb' + ++uid,
      ex = opt.expr || 'happy';
    const SC = find('stripes', b.stripes).c,
      open = ['happy', 'think', 'sad'].includes(ex),
      ty = ex === 'think' ? -4 : ex === 'sad' ? 2 : 0,
      tx = ex === 'think' ? 2 : 0;
    const body =
      'M100 46C146 46 162 86 162 124C162 166 138 190 100 190C62 190 38 166 38 124C38 86 54 46 100 46Z';
    const fillB = CI.grad ? `url(#${id}g)` : C;
    const gdef = CI.grad
      ? `<linearGradient id="${id}g" x1="0" y1="0" x2="${CI.grad.length > 2 ? 1 : 0}" y2="1">${CI.grad.map((c, i) => `<stop offset="${i / (CI.grad.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
      : '';
    /* עיניים */
    const EYE = {
      round: (x, y) =>
        `<ellipse cx="${x}" cy="${y}" rx="7.5" ry="9.5" fill="${NAVY}"/><circle cx="${x + 2.5}" cy="${y - 4}" r="2.8" fill="#fff"/>`,
      sparkle: (x, y) =>
        `<ellipse cx="${x}" cy="${y}" rx="9" ry="11" fill="${NAVY}"/><circle cx="${x + 3}" cy="${y - 4.5}" r="3.6" fill="#fff"/><circle cx="${x - 3}" cy="${y + 4}" r="1.8" fill="#fff"/>${star(x + 5.5, y + 4, 2.2, '#fff')}`,
      sleepy: (x, y) =>
        `<path d="M${x - 8} ${y - 1}a8 8 0 0 0 16 0z" fill="${NAVY}"/><path d="M${x - 9} ${y - 1.5}h18" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/><circle cx="${x + 2.5}" cy="${y + 2.5}" r="1.8" fill="#fff"/>`,
      anime: (x, y) =>
        `<ellipse cx="${x}" cy="${y}" rx="10" ry="13" fill="${NAVY}"/><ellipse cx="${x}" cy="${y + 4}" rx="7" ry="7" fill="#5A6BD8"/><ellipse cx="${x + 3}" cy="${y - 5}" rx="4" ry="5" fill="#fff"/><circle cx="${x - 3.5}" cy="${y + 6}" r="2" fill="#fff"/>`,
      star: (x, y) => star(x, y, 10, NAVY) + `<circle cx="${x + 2}" cy="${y - 2}" r="1.8" fill="#fff"/>`,
      heart: (x, y) =>
        heart(x, y - 6, 1.05, '#E0457B') + `<circle cx="${x - 4}" cy="${y - 2}" r="2" fill="#fff"/>`,
      gem: (x, y) =>
        `<path d="M${x} ${y - 11}L${x + 9} ${y - 2}L${x} ${y + 11}L${x - 9} ${y - 2}Z" fill="#26A396"/><path d="M${x} ${y - 11}L${x + 9} ${y - 2}H${x - 9}Z" fill="#7FB8FF"/><circle cx="${x + 2}" cy="${y - 5}" r="1.8" fill="#fff"/>`,
    };
    const ef = EYE[b.eyes] || EYE.round;
    const eyes = {
      happy: () => ef(82, 112) + ef(118, 112),
      think: () => ef(82, 112) + ef(118, 112),
      sad: () =>
        ef(82, 112) +
        ef(118, 112) +
        `<path d="M72 98l12 4M128 98l-12 4" stroke="${NAVY}" stroke-width="3.5" stroke-linecap="round"/>`,
      wink: () =>
        `<path d="M75 113q7-7 14 0" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
        ef(118, 112),
      joy: () =>
        `<path d="M75 114q7-9 14 0M111 114q7-9 14 0" stroke="${NAVY}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    };
    /* ריסים: רק על עין פתוחה */
    const LC = { short: NAVY, long: NAVY, curly: NAVY, pink: '#E0457B', blue: '#3A6BFF', sparkle: NAVY }[
      b.lashes
    ];
    const lash = (x, y, side) => {
      if (!LC) return '';
      const s = side,
        len = { short: 5, long: 8, curly: 8, pink: 8, blue: 8, sparkle: 8 }[b.lashes],
        top = y - (b.eyes === 'anime' ? 13 : b.eyes === 'sparkle' ? 11 : 9.5);
      const L = [
        [-0.2, 1],
        [0.35, 1],
        [0.85, 0.85],
      ]
        .slice(b.lashes === 'short' ? 1 : 0)
        .map(([a, k]) => {
          const x0 = x + s * 7 * a,
            y0 = top + Math.abs(a) * 2.5,
            x1 = x0 + s * len * 0.55 * k,
            y1 = y0 - len * k;
          return b.lashes === 'curly'
            ? `<path d="M${x0} ${y0}Q${x1} ${y0 - len * 0.3} ${x1} ${y1}q${s * 3} -1 ${s * 2} 3" stroke="${LC}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
            : `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${LC}" stroke-width="2.8" stroke-linecap="round"/>`;
        })
        .join('');
      return L + (b.lashes === 'sparkle' ? star(x + s * 12, top - 6, 3.4, '#FFD95A') : '');
    };
    const lashes = open ? lash(82, 112, -1) + lash(118, 112, 1) : ex === 'wink' ? lash(118, 112, 1) : '';
    const mouth = {
      happy: `<path d="M92 128q8 8 16 0" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      wink: `<path d="M91 127q9 10 18 0" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      joy: `<path d="M89 125h22q-2 14-11 14t-11-14z" fill="${NAVY}"/><path d="M94 133q6 4 12 0" fill="#FF7EA8"/>`,
      think: `<ellipse cx="104" cy="130" rx="4.5" ry="5" fill="${NAVY}"/>`,
      sad: `<path d="M92 133q8-7 16 0" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    };
    /* לחיים */
    const cheeks =
      {
        pink: `<ellipse cx="68" cy="126" rx="9" ry="5.5" fill="#FF8FB1" opacity=".75"/><ellipse cx="132" cy="126" rx="9" ry="5.5" fill="#FF8FB1" opacity=".75"/>`,
        peach: `<ellipse cx="68" cy="126" rx="9" ry="5.5" fill="#FF9F6E" opacity=".7"/><ellipse cx="132" cy="126" rx="9" ry="5.5" fill="#FF9F6E" opacity=".7"/>`,
        none: '',
        hearts: heart(68, 121, 0.62, '#FF6F9C') + heart(132, 121, 0.62, '#FF6F9C'),
        freckles: [
          [63, 124],
          [69, 128],
          [72, 122],
          [128, 122],
          [131, 128],
          [137, 124],
        ]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${shade(C, -0.45)}"/>`)
          .join(''),
        stars: star(68, 126, 6, '#FFB800') + star(132, 126, 6, '#FFB800'),
        swirl: `<path d="M68 126m-6 0a6 6 0 1 0 6-6a3.5 3.5 0 1 0 3.5 3.5" stroke="#FF6F9C" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M132 126m-6 0a6 6 0 1 0 6-6a3.5 3.5 0 1 0 3.5 3.5" stroke="#FF6F9C" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
      }[b.cheeks] || '';
    /* כנפיים */
    const W = {
      classic: (x, r) =>
        `<ellipse cx="${x}" cy="84" rx="26" ry="18" transform="rotate(${r} ${x} 84)" fill="#EAF4FF" stroke="#C9DEF5" stroke-width="2.5"/>`,
      pink: (x, r) =>
        `<ellipse cx="${x}" cy="84" rx="26" ry="18" transform="rotate(${r} ${x} 84)" fill="#FFE1EE" stroke="#FFB3CE" stroke-width="2.5"/>`,
      sparkle: (x, r) =>
        `<ellipse cx="${x}" cy="84" rx="26" ry="18" transform="rotate(${r} ${x} 84)" fill="#F1E9FF" stroke="#CDB8FF" stroke-width="2.5"/>${star(x - 6, 80, 3.4, '#FFD95A')}${star(x + 7, 90, 2.6, '#fff')}${star(x + 2, 74, 2.2, '#FF9EC0')}`,
      rainbow: (x, r) =>
        `<ellipse cx="${x}" cy="84" rx="26" ry="18" transform="rotate(${r} ${x} 84)" fill="url(#${id}rw)" stroke="#fff" stroke-width="2.5" opacity=".95"/>`,
      heart: (x, r) =>
        `<g transform="translate(${x} 72) rotate(${r}) scale(2.4)">${heart(0, 0, 1, '#FFC2DA').replace('/>', ' stroke="#FF8FB1" stroke-width="1"/>')}</g>`,
      crystal: (x, r) =>
        `<path d="M${x} ${62}L${x + (r < 0 ? -24 : 24)} 78L${x + (r < 0 ? -14 : 14)} 104L${x + (r < 0 ? 8 : -8)} 98Z" fill="#D7F3FF" stroke="#7FC8F0" stroke-width="2.5" stroke-linejoin="round" opacity=".92"/><path d="M${x} 62L${x + (r < 0 ? -14 : 14)} 104" stroke="#7FC8F0" stroke-width="1.6"/>`,
    };
    const wf = W[b.wings] || W.classic;
    const wdef =
      b.wings === 'rainbow'
        ? `<linearGradient id="${id}rw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB3CE"/><stop offset=".35" stop-color="#FFE680"/><stop offset=".65" stop-color="#B8F0C8"/><stop offset="1" stop-color="#B9D9FF"/></linearGradient>`
        : '';
    /* מחושים */
    const tipF =
      {
        balls: (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="${D}"/>`,
        hearts: (x, y) => heart(x, y - 6, 0.75, '#FF5C8D'),
        stars: (x, y) => star(x, y, 8.5, '#FFC93C'),
        flowers: (x, y) =>
          [0, 1, 2, 3, 4]
            .map(
              (k) =>
                `<circle cx="${(x + Math.cos(k * 1.256) * 5).toFixed(1)}" cy="${(y + Math.sin(k * 1.256) * 5).toFixed(1)}" r="4" fill="#FF9EC0"/>`,
            )
            .join('') + `<circle cx="${x}" cy="${y}" r="3" fill="#FFD95A"/>`,
        bulbs: (x, y) =>
          `<circle cx="${x}" cy="${y - 1}" r="9" fill="#FFF3A6" opacity=".55"/><circle cx="${x}" cy="${y - 1}" r="6.5" fill="#FFE14D"/><rect x="${x - 3.5}" y="${y + 4}" width="7" height="5" rx="1.5" fill="#9AA0B5"/>`,
      }[b.tips] || (() => '');
    /* נעליים */
    const SH = {
      feet: (x) => `<ellipse cx="${x}" cy="192" rx="13" ry="8" fill="${NAVY}"/>`,
      sneakers: (x) =>
        `<path d="M${x - 15} 196q0-14 14-14q14 0 16 10v4z" fill="#FF4D4D"/><rect x="${x - 16}" y="194" width="32" height="6" rx="3" fill="#fff"/><path d="M${x - 5} 186l6 4M${x - 1} 184l6 4" stroke="#fff" stroke-width="2"/>`,
      rain: (x) =>
        `<path d="M${x - 11} 178h20v16q6 0 6 6h-28v-6z" fill="#FFD43B"/><rect x="${x - 13}" y="197" width="28" height="4" rx="2" fill="#E0A800"/>`,
      slippers: (x) =>
        `<ellipse cx="${x}" cy="193" rx="15" ry="8.5" fill="#fff"/><ellipse cx="${x}" cy="190" rx="10" ry="5" fill="#FFC2DA"/><circle cx="${x - 6}" cy="185" r="3" fill="#fff"/><circle cx="${x + 6}" cy="185" r="3" fill="#fff"/>`,
      sparkle: (x) =>
        `<path d="M${x - 15} 196q0-13 14-13q14 0 16 9v4z" fill="#C77DFF"/>${star(x - 5, 189, 2.4, '#fff')}${star(x + 5, 192, 2, '#FFE14D')}<rect x="${x - 16}" y="195" width="32" height="5" rx="2.5" fill="#9B4DFF"/>`,
      skates: (x) =>
        `<path d="M${x - 14} 192q0-12 13-12q13 0 15 8v4z" fill="#26A396"/><rect x="${x - 15}" y="191" width="30" height="5" rx="2" fill="#1C8379"/><circle cx="${x - 9}" cy="200" r="4" fill="#8A6EE8"/><circle cx="${x + 9}" cy="200" r="4" fill="#8A6EE8"/>`,
      gold: (x) =>
        `<path d="M${x - 15} 196q0-13 14-13q14 0 16 9v4z" fill="#F5C542"/><rect x="${x - 16}" y="195" width="32" height="5" rx="2.5" fill="#D99A00"/>${star(x + 2, 188, 2.6, '#fff')}`,
    };
    const sh = SH[b.shoes] || SH.feet;
    /* עגילים */
    const EAR = {
      studs: (x) => `<circle cx="${x}" cy="104" r="3.6" fill="#FFC93C" stroke="#D99A00" stroke-width="1.2"/>`,
      pearls: (x) =>
        `<circle cx="${x}" cy="103" r="2" fill="#D99A00"/><circle cx="${x}" cy="111" r="5" fill="#FFFDF5" stroke="#E8DCC4" stroke-width="1.2"/><circle cx="${x - 1.5}" cy="109.5" r="1.4" fill="#fff"/>`,
      hoops: (x) => `<circle cx="${x}" cy="111" r="7.5" fill="none" stroke="#F5B800" stroke-width="2.6"/>`,
      stars: (x) =>
        `<path d="M${x} 102v4" stroke="#D99A00" stroke-width="1.6"/>` + star(x, 112, 6, '#FFC93C'),
      cherries: (x) =>
        `<path d="M${x} 101q2 6-4 11M${x} 101q2 6 5 12" stroke="#2E8B57" stroke-width="1.8" fill="none"/><circle cx="${x - 4}" cy="114" r="4" fill="#E0213C"/><circle cx="${x + 5}" cy="115" r="4" fill="#E0213C"/>`,
      hearts: (x) =>
        `<path d="M${x} 102v4" stroke="#D99A00" stroke-width="1.6"/>` + heart(x, 106, 0.55, '#8A6EE8'),
      drops: (x) =>
        `<path d="M${x} 102v3" stroke="#D99A00" stroke-width="1.6"/><path d="M${x} 105q6 8 0 12q-6-4 0-12z" fill="#FFB000" stroke="#D98500" stroke-width="1"/>`,
    }[b.ear];
    const ear = EAR ? EAR(46) + EAR(154) : '';
    /* ראש, פנים, צוואר וגב */
    const back =
      {
        cape: `<path d="M62 112Q24 168 36 200Q100 212 164 200Q176 168 138 112Q100 128 62 112Z" fill="#8A6EE8"/><path d="M62 112Q100 128 138 112" stroke="#7354D1" stroke-width="5" fill="none" stroke-linecap="round"/>`,
        pack: `<rect x="138" y="108" width="34" height="48" rx="12" fill="#26A396"/><rect x="144" y="128" width="22" height="14" rx="5" fill="#1C8379"/>`,
      }[b.neck] || '';
    const neck =
      {
        bow: `<g transform="translate(100 150)"><path d="M0 0L-16-9V9ZM0 0L16-9V9Z" fill="#8A6EE8"/><circle r="5" fill="#7354D1"/></g>`,
        scarf: `<path d="M52 140Q100 158 148 140L150 152Q100 172 50 152Z" fill="#FF6B6B"/><path d="M126 152l6 30 12-3-4-30Z" fill="#FF6B6B"/><path d="M60 146v8M76 151v8M92 154v8M108 154v8M124 151v8M140 146v8" stroke="#fff" stroke-width="3" opacity=".7"/>`,
        tie: `<path d="M93 141h14l-3 7h-8z" fill="#26A396"/><path d="M96 148h8l5 26-9 8-9-8z" fill="#26A396"/><path d="M98 156l6 4M97 165l7 4" stroke="#FFD95A" stroke-width="2.4"/>`,
        pack: `<path d="M146 98Q158 126 150 156" stroke="#1C8379" stroke-width="7" fill="none" stroke-linecap="round"/>`,
        pearls:
          `<path d="M60 136Q100 162 140 136" fill="none" stroke="none"/>` +
          Array.from({ length: 11 }, (_, k) => {
            const t = k / 10,
              x = 60 + 80 * t,
              y = 136 + 26 * 4 * t * (1 - t);
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#FFFDF5" stroke="#E2D6BE" stroke-width="1"/>`;
          }).join(''),
        cape: `<circle cx="70" cy="128" r="6" fill="#FFD95A"/><circle cx="130" cy="128" r="6" fill="#FFD95A"/>`,
        lei: Array.from({ length: 9 }, (_, k) => {
          const t = k / 8,
            x = 58 + 84 * t,
            y = 138 + 26 * 4 * t * (1 - t),
            c = ['#FF7EA8', '#FFD43B', '#FF9F6E', '#B9A6FF'][k % 4];
          return (
            [0, 1, 2, 3, 4]
              .map(
                (j) =>
                  `<circle cx="${(x + Math.cos(j * 1.256) * 4).toFixed(1)}" cy="${(y + Math.sin(j * 1.256) * 4).toFixed(1)}" r="3.4" fill="${c}"/>`,
              )
              .join('') + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#fff"/>`
          );
        }).join(''),
        medal:
          `<path d="M88 132l12 22 12-22" stroke="#26A396" stroke-width="7" fill="none"/><circle cx="100" cy="160" r="12" fill="#FFC93C" stroke="#E0A000" stroke-width="3"/>` +
          star(100, 160, 6.5, '#fff'),
      }[b.neck] || '';
    const face =
      {
        glasses: `<g fill="none" stroke="${NAVY}" stroke-width="4"><circle cx="82" cy="112" r="14"/><circle cx="118" cy="112" r="14"/><path d="M96 112h8"/></g><circle cx="82" cy="112" r="12" fill="#fff" opacity=".18"/><circle cx="118" cy="112" r="12" fill="#fff" opacity=".18"/>`,
        sun: `<path d="M64 102h72v6q0 18-18 18-14 0-17-12h-2q-3 12-17 12-18 0-18-18z" fill="#1d1a2e"/><path d="M70 106h14M106 106h14" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>`,
        hearts: `<g transform="translate(82 104) scale(1.6)">${heart(0, 0, 1, '#8A6EE8')}</g><g transform="translate(118 104) scale(1.6)">${heart(0, 0, 1, '#8A6EE8')}</g><path d="M96 111h8" stroke="#7354D1" stroke-width="3"/>`,
        stars: `<g stroke="#7354D1" stroke-width="2">${star(82, 112, 15, '#8A6EE8')}${star(118, 112, 15, '#8A6EE8')}</g><path d="M96 111h8" stroke="#7354D1" stroke-width="3"/>`,
        mono: `<circle cx="118" cy="112" r="14" fill="#fff" fill-opacity=".2" stroke="#D99A00" stroke-width="3.5"/><path d="M131 118q10 14 4 30" stroke="#D99A00" stroke-width="2" fill="none"/>`,
        mask: `<path d="M62 104q38-14 76 0q4 12-6 18q-14 4-22-6h-20q-8 10-22 6q-10-6-6-18z" fill="#7354D1"/><path d="M62 106l-10-6M138 106l10-6" stroke="#7354D1" stroke-width="5" stroke-linecap="round"/>`,
      }[b.face] || '';
    const maskEyes =
      b.face === 'mask'
        ? `<ellipse cx="82" cy="111" rx="7" ry="6" fill="#fff"/><ellipse cx="118" cy="111" rx="7" ry="6" fill="#fff"/><circle cx="83" cy="111" r="3.4" fill="${NAVY}"/><circle cx="119" cy="111" r="3.4" fill="${NAVY}"/>`
        : '';
    const head =
      {
        crown: `<path d="M80 52L84 30L94 42L100 26L106 42L116 30L120 52Z" fill="#8A6EE8" stroke="#7354D1" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="44" r="3.5" fill="#FFD95A"/>`,
        flower: `<g transform="translate(130 58)"><circle cx="0" cy="-9" r="7" fill="#FF7EA8"/><circle cx="8.5" cy="-3" r="7" fill="#FF7EA8"/><circle cx="5.5" cy="7" r="7" fill="#FF7EA8"/><circle cx="-5.5" cy="7" r="7" fill="#FF7EA8"/><circle cx="-8.5" cy="-3" r="7" fill="#FF7EA8"/><circle r="5.5" fill="#FFD95A"/></g>`,
        cap: `<path d="M62 70Q64 40 100 40Q136 40 138 70Z" fill="#26A396"/><path d="M62 70Q100 62 138 70Q150 72 168 78Q150 84 138 76Q100 70 62 76Z" fill="#1C8379"/><circle cx="100" cy="42" r="4" fill="#FFD95A"/>`,
        beanie: `<path d="M60 76Q60 38 100 38Q140 38 140 76Z" fill="#3FC0B2"/><rect x="56" y="68" width="88" height="14" rx="7" fill="#26A396"/><circle cx="100" cy="34" r="10" fill="#fff"/><path d="M78 48v18M92 42v22M108 42v22M122 48v18" stroke="#26A396" stroke-width="3" opacity=".6"/>`,
        party: `<path d="M80 60L100 10L120 60Z" fill="#8A6EE8"/><path d="M86 46l28-8M92 32l16-5" stroke="#FFD95A" stroke-width="4"/><circle cx="100" cy="10" r="7" fill="#8A6EE8"/><ellipse cx="100" cy="60" rx="21" ry="5" fill="#7354D1"/>`,
        detective: `<path d="M58 74Q58 36 100 36Q142 36 142 74Z" fill="#B07A4A"/><path d="M50 74Q100 64 150 74Q100 86 50 74Z" fill="#8A5A30"/><rect x="60" y="62" width="80" height="8" rx="4" fill="#5A3A1E"/><path d="M70 44l60 22M70 60l58-20" stroke="#8A5A30" stroke-width="2" opacity=".5"/>`,
        phones: `<path d="M52 104Q50 46 100 46Q150 46 148 104" stroke="#8A6EE8" stroke-width="9" fill="none" stroke-linecap="round"/><rect x="38" y="94" width="20" height="30" rx="9" fill="#8A6EE8"/><rect x="142" y="94" width="20" height="30" rx="9" fill="#8A6EE8"/><rect x="42" y="100" width="12" height="18" rx="5" fill="#7354D1"/><rect x="146" y="100" width="12" height="18" rx="5" fill="#7354D1"/>`,
        chef: `<rect x="72" y="46" width="56" height="20" rx="4" fill="#fff" stroke="#E2E2EE" stroke-width="2"/><circle cx="78" cy="38" r="14" fill="#fff"/><circle cx="100" cy="28" r="17" fill="#fff"/><circle cx="122" cy="38" r="14" fill="#fff"/><path d="M84 52v10M100 52v10M116 52v10" stroke="#E2E2EE" stroke-width="2"/>`,
        beret: `<ellipse cx="96" cy="56" rx="44" ry="15" fill="#E0213C" transform="rotate(-8 96 56)"/><circle cx="92" cy="40" r="4" fill="#B5121F"/>`,
        tiara: `<path d="M70 58Q100 40 130 58L126 62Q100 48 74 62Z" fill="#D9DEEA"/><path d="M84 52L88 38L94 48L100 30L106 48L112 38L116 52" fill="#E9EDF6" stroke="#B8C0D6" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="40" r="4.5" fill="#7FB8FF"/><circle cx="88" cy="46" r="2.5" fill="#FF9EC0"/><circle cx="112" cy="46" r="2.5" fill="#FF9EC0"/>`,
        grad: `<path d="M100 30L150 46L100 62L50 46Z" fill="${NAVY}"/><path d="M72 54v14Q100 80 128 68V54L100 62Z" fill="#1d1f55"/><path d="M146 47v26" stroke="#FFD95A" stroke-width="3"/><circle cx="146" cy="76" r="5" fill="#FFD95A"/>`,
      }[b.head] || '';
    const hideAnt = ['cap', 'beanie', 'detective', 'grad', 'chef', 'beret', 'party'].includes(b.head);
    const anim = opt.still ? '' : ' qb-live';
    const vb = opt.crop && CROP[opt.crop] ? CROP[opt.crop] : '0 0 200 215';
    return `<svg xmlns="http://www.w3.org/2000/svg" class="qb${anim}" viewBox="${vb}" role="img" aria-label="QueenB" ${opt.size ? `width="${opt.size}"` : ''} ${opt.crop ? 'style="overflow:hidden"' : ''}>
<defs>${gdef}${wdef}<clipPath id="${id}c"><path d="${body}"/></clipPath></defs>
<ellipse cx="100" cy="204" rx="46" ry="7" fill="${NAVY}" opacity=".12" class="qb-sh"/>
<g class="qb-all">
${back}
<g class="qb-wl" ${opt.wing != null ? `transform="rotate(${-opt.wing} 72 96)"` : ''}>${wf(54, -28)}</g><g class="qb-wr" ${opt.wing != null ? `transform="rotate(${opt.wing} 128 96)"` : ''}>${wf(146, 28)}</g>
${hideAnt ? '' : `<path d="M86 50Q80 30 70 24M114 50Q120 30 130 24" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>${tipF(69, 23)}${tipF(131, 23)}`}
<path d="${body}" fill="${fillB}"/>
<g clip-path="url(#${id}c)"><rect x="30" y="152" width="140" height="13" fill="${SC}"/><rect x="30" y="174" width="140" height="30" fill="${SC}"/><ellipse cx="78" cy="78" rx="30" ry="20" fill="${L}" opacity=".55"/></g>
${sh(78)}${sh(122)}
<ellipse cx="40" cy="130" rx="8" ry="11" fill="${D}"/><ellipse cx="160" cy="130" rx="8" ry="11" fill="${D}"/>
${ear}
<g class="qb-eyes"><g transform="translate(${tx} ${ty})">${b.face === 'mask' ? '' : eyes[ex] ? eyes[ex]() : eyes.happy()}${b.face === 'mask' ? '' : lashes}</g></g>
${cheeks}
${mouth[ex] || mouth.happy}
${neck}${face}${maskEyes}${head}
</g></svg>`;
  }

  /* דמות לעולם התלת־ממדי: בובת קרטון שתמיד פונה למצלמה */
  function sprite3D(T, o = {}) {
    const H = o.height || 1.3,
      W = (H * 200) / 215,
      RES = 384,
      g = new T.Group(),
      body = new T.Group();
    g.add(body);
    const cache = {};
    let cur = '',
      fr = 0;
    function frames(expr) {
      if (cache[expr]) return cache[expr];
      const pair = [0, 1].map((k) => {
        const cv = document.createElement('canvas');
        cv.width = RES;
        cv.height = Math.round((RES * 215) / 200);
        const tx = new T.CanvasTexture(cv);
        tx.encoding = T.sRGBEncoding;
        tx.anisotropy = 4;
        const im = new Image();
        im.onload = () => {
          const c = cv.getContext('2d');
          c.clearRect(0, 0, cv.width, cv.height);
          c.drawImage(im, 0, 0, cv.width, cv.height);
          tx.needsUpdate = true;
        };
        im.src =
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(
            svg(o.look || {}, { still: 1, expr, wing: k ? -16 : 12 }).replace(
              /<ellipse cx="100" cy="204"[^>]*\/>/,
              '',
            ),
          );
        return tx;
      });
      return (cache[expr] = pair);
    }
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.45,
      side: T.DoubleSide,
      toneMapped: false,
    });
    const plane = new T.Mesh(new T.PlaneGeometry(W, H), mat);
    plane.position.y = o.lift ?? H * 0.421 - 0.38;
    plane.castShadow = true;
    plane.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      alphaTest: 0.45,
    });
    body.add(plane);
    function setExpr(e) {
      if (e === cur) return;
      cur = e;
      const f = frames(e);
      mat.map = f[fr];
      plane.customDepthMaterial.map = f[fr];
      mat.needsUpdate = true;
      plane.customDepthMaterial.needsUpdate = true;
    }
    setExpr('happy');
    const qP = new T.Quaternion(),
      qT = new T.Quaternion(),
      e = new T.Euler(),
      v = new T.Vector3(),
      s = new T.Vector3();
    plane.onBeforeRender = (r, sc, cam) => {
      const nf = Math.floor(performance.now() / (g.flap || 70)) % 2;
      if (nf !== fr) {
        fr = nf;
        const f = frames(cur);
        mat.map = f[fr];
        plane.customDepthMaterial.map = f[fr];
      }
      const fl = Math.cos(g.rotation.y),
        sx = Math.sign(fl || 1) * Math.min(1, Math.abs(fl) * 3);
      body.matrixWorld.decompose(v, qP, s);
      qT.copy(cam.quaternion).multiply(qP.setFromEuler(e.set(0, 0, body.rotation.z * Math.sign(fl || 1))));
      body.matrixWorld.decompose(v, qP, s);
      plane.quaternion.copy(qP.invert().multiply(qT));
      plane.scale.set(sx, 1, 1);
      plane.updateMatrix();
      plane.matrixWorld.multiplyMatrices(body.matrixWorld, plane.matrix);
      plane.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, plane.matrixWorld);
      plane.normalMatrix.getNormalMatrix(plane.modelViewMatrix);
    };
    plane.layers.enable(1);
    g.body = body;
    g.plane = plane;
    g.setExpr = setExpr;
    g.tint = (k) => mat.color.setScalar(k);
    g.wings = [new T.Object3D(), new T.Object3D()];
    return g;
  }
  /* אנימציות, פעם אחת */
  const css = `.qb{display:block;overflow:visible;width:100%;height:auto}
.qb-live .qb-all{animation:qbFloat 2.6s ease-in-out infinite;transform-origin:100px 190px}
.qb-live .qb-sh{animation:qbSh 2.6s ease-in-out infinite;transform-origin:100px 204px}
.qb-live .qb-wl{animation:qbWl .28s ease-in-out infinite alternate;transform-origin:72px 96px}
.qb-live .qb-wr{animation:qbWr .28s ease-in-out infinite alternate;transform-origin:128px 96px}
.qb-live .qb-eyes{animation:qbBlink 4.2s infinite;transform-origin:100px 112px}
.qb.pop .qb-all{animation:qbPop .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes qbFloat{50%{transform:translateY(-7px)}}
@keyframes qbSh{50%{transform:scaleX(.82);opacity:.08}}
@keyframes qbWl{to{transform:rotate(-14deg)}}
@keyframes qbWr{to{transform:rotate(14deg)}}
@keyframes qbBlink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
@keyframes qbPop{0%{transform:scale(.85) rotate(-6deg)}60%{transform:scale(1.08) rotate(3deg)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){.qb *{animation:none!important}}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.append(st);
  window.QB = {
    sprite3D,
    look: () => {
      const b = get();
      return { body: find('color', b.color).c, stripes: find('stripes', b.stripes).c };
    },
    earned,
    DEFAULT_LOOK,
    COLORS: ITEMS.color,
    ITEMS,
    SLOTS,
    CROP,
    get,
    set,
    stats,
    unlocked,
    reqText,
    svg,
    demoAll,
  };
})();
