(() => {
  'use strict';

  const { $, esc, showXp, setUpModeButtons, shuffle, throwConfetti } = Utils;
  const { tone, melody } = Sound;
  /* ================================================================
   Bee Squad (נחיל העזרה) · step 4
   Everything in the arena is measured in CSS pixels. U = the arena's short
   side (clamped): sizes and bubble speeds use it. QueenB's speed uses the
   arena WIDTH, like the Lovable version.
   Saving: stage-progress.js (bottom of the page) reads #xp when #end gets .on.
   ================================================================ */
  const cv = $('#arena'),
    ctx = cv.getContext('2d');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ================= CONTENT: read the unit's s4, check it, fall back safely (B3) ================= */
  const { generalSquad: GENERIC, defaultWhy, brief: BRIEF, reachFriend, otherUnits: OTHER } = Content.stage4;
  /* יחידה בתבנית (units.js): החבר/ה יכול/ה להיות בן או בת, ולכן הטקסטים הקבועים מגיעים מ־otherUnits */
  const TEXTS = window.UNIT
    ? { howToPlay: OTHER.howToPlay, reachFriend: OTHER.reachFriend }
    : { howToPlay: BRIEF.howToPlay, reachFriend };
  if (window.UNIT) $('#end .key').textContent = UNIT.s4.lesson ?? OTHER.lesson;
  /* הפעולות, השם והתרחיש מ־s4 של היחידה הפעילה */
  const MAX = SQU.LIMITS.maxLength.action;
  function loadSquad() {
    const u = window.SQU && SQU.cur,
      raw = u && u.s4,
      who = u ? `unit "${u.id}"` : '(no unit)';
    const warn = (m) => console.warn(`[Bee Squad] ${who}: ${m}`);
    const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ') : '');
    const clean = (arr, name, dflt) => {
      if (!Array.isArray(arr)) {
        if (raw) warn(`"${name}" is missing or not a list`);
        return [];
      }
      const out = [];
      arr.forEach((x, i) => {
        let text = str(x && x.text);
        if (!text) {
          warn(`${name}[${i}] has no text, skipped`);
          return;
        }
        /* MAX = the longest text a bubble holds (SQU.LIMITS); 25 is the length that still fits on one line */
        if (text.length > 25)
          warn(
            `${name}[${i}] "${text}" is ${text.length} characters (aim for ~25): it wraps to 2 lines${text.length > MAX ? ` and is cut at ${MAX}` : ''}`,
          );
        if (text.length > MAX) text = text.slice(0, MAX - 1) + '…';
        let why = str(x.why);
        if (!why) {
          warn(`${name}[${i}] "${text}" has no "why", using a general line`);
          why = dflt;
        }
        out.push({ text, why });
      });
      return out;
    };
    if (!raw) warn('has no s4 content, using the general set');
    let helpful = clean(raw && raw.helpful, 'helpful', defaultWhy.helpful);
    let harmful = clean(raw && raw.harmful, 'harmful', defaultWhy.harmful);
    if (helpful.length < 4 || harmful.length < 3) {
      if (raw)
        warn(
          `needs at least 4 helpful and 3 harmful (has ${helpful.length} / ${harmful.length}), using the general set`,
        );
      helpful = GENERIC.helpful;
      harmful = GENERIC.harmful;
    }
    if (helpful.length > 10) {
      warn('more than 10 helpful items: using the first 10');
      helpful = helpful.slice(0, 10);
    }
    if (harmful.length > 8) {
      warn('more than 8 harmful items: using the first 8');
      harmful = harmful.slice(0, 8);
    }
    let friendName = str(raw && raw.friend);
    if (!friendName) {
      if (raw) warn('"friend" is missing');
      friendName = GENERIC.friend;
    }
    let scenario = str(raw && raw.scenario);
    if (!scenario) {
      if (raw) warn('"scenario" is missing');
      scenario = GENERIC.scenario;
    }
    return { scenario, friendName, helpful, harmful };
  }
  const SQ = loadSquad();
  const FN = SQ.friendName;
  $('#endScene').setAttribute('aria-label', I18n.t('stage4.end.sceneLabel', { name: FN }));
  const MAXSWARM = SQ.helpful.length * 2; // B5: +2 bees per helpful bubble

  /* brief screen text comes from the content too */
  $('#scen').textContent = SQ.scenario;
  const withFriend = (text) => esc(text.replaceAll('{friend}', FN));
  ['#partA', '#partB'].forEach((id, i) => {
    const { title, text } = TEXTS.howToPlay[i];
    $(id).innerHTML = `<b>${withFriend(title)}</b>${withFriend(text)}`;
  });

  /* ================= LEVELS (B16) ================= */
  /* speed: QueenB top speed in arena widths per second (Lovable version: .6)
   grace: s a new bubble can't be touched · drift: bubble speed px/s
   time: round length s · bad: share of harmful bubbles · life: s a bubble stays · gap: s between spawns */
  const LV = {
    basic: { speed: 0.6, grace: 1.1, drift: 14, time: 80, bad: 0.25, life: 22, gap: 2.2 },
    challenge: { speed: 0.7, grace: 0.8, drift: 28, time: 60, bad: 0.4, life: 10, gap: 1.5 },
  };
  const SHARED = {};
  let mode = 'basic';
  const P = {};

  /* ================= SOUND + XP (helpers: js/shared/sound.js, utils.js) ================= */
  const sfx = {
    /* honey is shot: a quick drop in pitch */
    plop: () => Sound.play(520, 0.12, { type: 'sine', volume: 0.14, slideTo: 140, slideSeconds: 0.09 }),
    good: () => melody([660, 880, 1175], 60, (f) => tone(f, 0.1)),
    bad: () => melody([300, 220], 90, (f) => tone(f, 0.16, 'sawtooth', 0.06)),
    friend: () => melody([523, 659, 784], 110, (f) => tone(f, 0.16)),
    join: () => melody([784, 988, 1175, 1568], 90, (f) => tone(f, 0.14)),
    end: () => melody([523, 659, 784, 1046], 130, (f) => tone(f, 0.25)),
    tap: () => tone(600, 0.06),
  };
  /* XP (B11): collect 80 shared over the helpful items, reach the friend +15,
   support circle up to 45 by swarm size, jars x 15. Max 185 = the same as the old step 4 (s4-quiet.html) */
  let XP = 0;
  function setXp(v) {
    XP = Math.max(0, Math.round(v));
    showXp(XP);
  }
  const collectXp = (n) => Math.round((80 * n) / SQ.helpful.length);

  /* ================= ARENA: size + devicePixelRatio ================= */
  let W = 0,
    H = 0,
    U = 400,
    DPR = 1;
  const TOP = 52;
  let BOT = 64; // bubbles stay below the HUD and above the feedback line (taller on phones: it wraps to 3 lines)
  const qSize = () => clamp(U * 0.11, 46, 70); // QueenB drawn width
  const qR = () => qSize() * 0.36; // her touch radius
  const fSize = () => qSize() * 1.25; // the friend is a bit bigger
  function resize() {
    if (!cv.clientWidth) return; // the game is hidden (brief, end): nothing to size
    W = cv.clientWidth;
    H = cv.clientHeight;
    DPR = Math.min(2.5, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); // draw in CSS px, sharp on phones
    U = Math.max(320, Math.min(720, Math.min(W, H)));
    BOT = W < 520 ? 96 : 64;
    if (S && S.q) {
      S.q.x = clamp(S.q.x, qR(), W - qR());
      S.q.y = clamp(S.q.y, TOP + qR(), H - qR());
      for (const b of S.bubbles) keepIn(b);
      if (S.f) {
        S.f.x = clamp(S.f.x, fSize(), W - fSize());
        S.f.y = clamp(S.f.y, TOP + fSize(), H - BOT - fSize() * 0.4);
      }
    }
    makeSprites();
  }
  new ResizeObserver(resize).observe(cv);

  /* ================= COLOURS: read the theme tokens so light/dark both work ================= */
  const C = {};
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  function isDark() {
    const selected = document.documentElement.dataset.theme;
    return selected ? selected === 'dark' : scheme.matches;
  }
  function readColours() {
    const p = document.createElement('span');
    document.body.append(p);
    const get = (v) => {
      p.style.color = v;
      return getComputedStyle(p).color;
    };
    Object.assign(C, {
      card: get('var(--card)'),
      ink: get('var(--ink)'),
      line: get('var(--line)'),
      soft: get('var(--soft)'),
      honey: get('light-dark(#8A5700,#FFD95A)'),
      dark: isDark(),
    });
    p.remove();
  }
  function themeLabel() {
    const dark = isDark(),
      button = $('#themeBtn');
    button.textContent = dark ? I18n.t('stage4.theme.light') : I18n.t('stage4.theme.dark');
    button.setAttribute('aria-label', dark ? I18n.t('stage4.theme.toLight') : I18n.t('stage4.theme.toDark'));
  }
  $('#themeBtn').onclick = () => {
    document.documentElement.dataset.theme = isDark() ? 'light' : 'dark';
    themeLabel();
    readColours();
  };
  scheme.addEventListener('change', () => {
    themeLabel();
    readColours();
  });
  themeLabel();

  /* ================= SPRITES: QB.svg rendered once to images (2 wing frames each) ================= */
  /* QueenB = the kid's saved look. The friend = the same drawing with a fixed plain look
   (every slot set, so the kid's accessories don't show on her) and another body colour (B20). */
  const SPR = { q: [], fsad: [], fjoy: [] };
  let sprW = 0;
  function friendLook() {
    const mine = window.QB ? QB.get().color : '';
    return { ...QB.DEFAULT_LOOK, color: mine === 'lav' ? 'teal' : 'lav' };
  }
  /* QB's 'sad' brows slope down to the middle and read as angry; for the friend they slope up (worried). Step 9 will fix QB itself */
  const friendSvg = (expr, o) => {
    const s = QB.svg(friendLook(), Object.assign({ still: 1, expr }, o));
    return expr === 'sad' ? s.replace('M72 98l12 4M128 98l-12 4', 'M72 101l12-5M128 101l-12-5') : s;
  };
  function svgToCanvas(svg, w, done) {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = Math.round((w * 215) / 200);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      done(c);
    };
    im.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(svg.replace(/<ellipse cx="100" cy="204"[^>]*\/>/, '')); // drop the floor shadow, like QB.sprite3D
  }
  function makeSprites() {
    if (!window.QB || !W) return;
    const w = Math.round(fSize() * DPR * 1.5);
    if (w === sprW) return;
    sprW = w; // re-render only when the size changes
    [12, -16].forEach((wing, k) => {
      svgToCanvas(QB.svg({}, { still: 1, expr: 'happy', wing }), w, (c) => (SPR.q[k] = c));
      svgToCanvas(friendSvg('sad', { wing }), w, (c) => (SPR.fsad[k] = c));
      svgToCanvas(friendSvg('joy', { wing }), w, (c) => (SPR.fjoy[k] = c));
    });
  }
  document.addEventListener('queenb', () => {
    sprW = 0;
    makeSprites();
  }); // the kid changed QueenB's look (e.g. "ללבוש עכשיו")

  /* ================= INPUT ================= */
  const keys = {};
  let target = null;
  const KM = {
    ArrowLeft: 'L',
    a: 'L',
    A: 'L',
    ש: 'L',
    ArrowRight: 'R',
    d: 'R',
    D: 'R',
    ג: 'R',
    ArrowUp: 'U',
    w: 'U',
    W: 'U',
    "'": 'U',
    ArrowDown: 'D',
    s: 'D',
    S: 'D',
    ד: 'D',
  };
  function pointAt(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  } // Lovable: the target is exactly under the pointer/finger
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.buttons === 0) return;
    target = pointAt(e);
  });
  cv.addEventListener('pointerdown', (e) => {
    target = pointAt(e);
    cv.setPointerCapture(e.pointerId);
  });
  document.addEventListener('keydown', (e) => {
    if (!S || !$('#game').classList.contains('on')) return;
    if (e.target.closest && e.target.closest('input,textarea,.bdp')) return; // typing to the buddy
    /* code ולא key: המקש P בכל פריסת מקלדת (גם עברית, שבה הוא פ) */
    if (e.code === 'KeyP' || e.key === 'Escape') {
      if (S.state === 'play' || S.state === 'pause') {
        togglePause();
        e.preventDefault();
      }
      return;
    }
    const k = KM[e.key];
    if (k && S.state === 'play') {
      keys[k] = 1;
      e.preventDefault();
    }
    if (e.key === ' ' && S.state === 'play' && !e.target.closest('button')) {
      e.preventDefault();
      if (!e.repeat) shootHoney();
    }
  });
  document.addEventListener('keyup', (e) => {
    const k = KM[e.key];
    if (k) keys[k] = 0;
  });

  /* ================= PAUSE: button, P/Esc, tab hidden, window blur, opening the buddy ================= */
  function togglePause() {
    if (S.state === 'play') pause();
    else if (S.state === 'pause') resume();
  }
  function pause() {
    if (!S || S.state !== 'play') return;
    S.state = 'pause';
    playing(false);
    for (const k in keys) keys[k] = 0;
    overlay(I18n.t('stage4.pause.title'), I18n.t('stage4.pause.text'), I18n.t('stage4.pause.resume'), resume);
  }
  function resume() {
    $('#screen .over')?.remove();
    S.state = 'play';
    playing(true);
    last = 0;
  }
  function playing(on) {
    document.body.classList.toggle('playing', on);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.addEventListener('blur', pause);
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest && e.target.closest('.bd,.bd-say')) pause();
    },
    true,
  );
  $('#pauseBtn').onclick = togglePause;
  $('#honeyBtn').onclick = shootHoney;
  function overlay(h, p, btn, fn) {
    $('#screen .over')?.remove();
    const o = document.createElement('div');
    o.className = 'over';
    o.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="overTitle"><h2 id="overTitle"></h2><p></p><button type="button" class="btn"></button></div>`;
    o.querySelector('h2').textContent = h;
    o.querySelector('p').textContent = p;
    const b = o.querySelector('button');
    b.textContent = btn;
    b.onclick = () => {
      o.remove();
      fn();
    };
    $('#screen').append(o);
    setTimeout(() => b.focus(), 30);
  }

  /* ================= GAME STATE =================
   state: ready | play | pause | over   (is the clock running?)
   phase: collect -> friend -> circle -> done   (what part of the game are we in?) */
  let S = null;
  function startFlight() {
    Object.assign(P, LV[mode], SHARED);
    setXp(0);
    $('#briefScene').style.display = 'none';
    $('#end').classList.remove('on');
    $('#game').classList.add('on');
    resize();
    S = {
      state: 'ready',
      phase: 'collect',
      t: 0,
      time: P.time,
      q: { x: W * 0.7, y: H * 0.45, vx: 0, vy: 0, facing: -1 }, // Lovable start spot
      path: [], // QueenB's recent positions, oldest first (the trail)
      bees: [], // followers: {x,y,ang}
      gone: [], // bees flying away after a harmful touch
      bubbles: [],
      fx: [],
      shots: [],
      lastShot: -1,
      shake: 0,
      spawnT: 0.4,
      deck: shuffle(SQ.helpful.map((x, i) => ({ ...x, i }))),
      got: [],
      avoid: [], // helpful collected / harmful touched (for the results)
      f: null,
      ct: 0,
    };
    S.path.push({ x: S.q.x, y: S.q.y });
    target = null;
    $('#fbBox').innerHTML = '';
    $('#honeyBtn').hidden = false;
    updateGarden();
    hud();
    window.scrollTo({
      top: $('#game').getBoundingClientRect().top + scrollY - 8,
      behavior: RM.matches ? 'auto' : 'smooth',
    });
    overlay(I18n.t('stage4.ready.title'), I18n.t('stage4.ready.text'), I18n.t('stage4.ready.go'), go);
  }
  function go() {
    $('#screen .over')?.remove();
    S.state = 'play';
    playing(true);
    last = 0;
    sfx.tap();
  }
  function addBee(x, y) {
    S.bees.push({ x, y, ang: 0 });
  }

  /* the trail is time-based like the Lovable version: bee i follows QueenB's position (i+1)*LAG frames ago */
  const LAG = 9;

  /* ================= BUBBLES ================= */
  function bubbleFont() {
    return clamp(Math.round(U * 0.028), 15, 19);
  }
  function layout(text) {
    // wrap Hebrew text into at most 2 lines that fit a bubble
    const fs = bubbleFont();
    ctx.font = `700 ${fs}px Rubik, Nunito, sans-serif`;
    const maxW = Math.min(200, W * 0.44),
      words = text.split(' '),
      lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length > 2) {
      lines.length = 2;
      let l = lines[1];
      while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
      lines[1] = l + '…';
    }
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    return { lines, fs, w: tw + 28, h: lines.length * fs * 1.3 + 18 };
  }
  const maxOnScreen = () => clamp(Math.round((W * H) / 115000), 3, 5); // slower, fewer bubbles so each card is readable
  function spawn() {
    const live = S.bubbles.filter((b) => b.st !== 'pop');
    if (live.length >= maxOnScreen()) return;
    const onScreenBad = new Set(live.filter((b) => !b.good).map((b) => b.i));
    let good = Math.random() >= P.bad;
    if (good && !S.deck.length) good = false;
    let item;
    if (good) item = S.deck.shift();
    else {
      const free = SQ.harmful.map((x, i) => ({ ...x, i })).filter((x) => !onScreenBad.has(x.i));
      if (!free.length) return;
      item = free[Math.floor(Math.random() * free.length)];
    }
    const lay = layout(item.text),
      far = Math.max(170, U * 0.35);
    for (let tries = 0; tries < 30; tries++) {
      // B9: never near QueenB, never on another bubble
      const x = lay.w / 2 + 8 + Math.random() * (W - lay.w - 16),
        y = TOP + lay.h / 2 + 8 + Math.random() * (H - TOP - BOT - lay.h - 16);
      if (Math.hypot(x - S.q.x, y - S.q.y) < far) continue;
      if (
        live.some(
          (b) => Math.abs(b.x - x) < (b.w + lay.w) / 2 + 14 && Math.abs(b.y - y) < (b.h + lay.h) / 2 + 14,
        )
      )
        continue;
      const a = Math.random() * Math.PI * 2,
        sp = P.drift * (0.6 + Math.random() * 0.6);
      S.bubbles.push({
        ...lay,
        item,
        i: item.i,
        good,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        age: 0,
        ph: Math.random() * 6.3,
        st: 'live',
        pt: 0,
      });
      return;
    }
    if (good) S.deck.push(item); // no free spot this time: put it back
  }
  function keepIn(b) {
    if (b.x < b.w / 2 + 4) {
      b.x = b.w / 2 + 4;
      b.vx = Math.abs(b.vx);
    }
    if (b.x > W - b.w / 2 - 4) {
      b.x = W - b.w / 2 - 4;
      b.vx = -Math.abs(b.vx);
    }
    if (b.y < TOP + b.h / 2) {
      b.y = TOP + b.h / 2;
      b.vy = Math.abs(b.vy);
    }
    if (b.y > H - BOT - b.h / 2) {
      b.y = H - BOT - b.h / 2;
      b.vy = -Math.abs(b.vy);
    }
  }
  function touching(b) {
    // circle (QueenB) vs box (bubble): nearest point test
    const nx = clamp(S.q.x, b.x - b.w / 2, b.x + b.w / 2),
      ny = clamp(S.q.y, b.y - b.h / 2, b.y + b.h / 2);
    return Math.hypot(S.q.x - nx, S.q.y - ny) < qR();
  }
  const HONEY_RANGE = 130;
  /* honey flight time in seconds: a little longer for far bubbles. The shot only counts when it lands */
  const HONEY_FLIGHT = { min: 0.28, max: 0.42, perPx: 0.0011 };
  function honeyTarget() {
    if (!S || S.state !== 'play' || S.phase !== 'collect') return null;
    let nearest = null,
      distance = HONEY_RANGE;
    for (const b of S.bubbles) {
      if (b.st !== 'live' || b.age < P.grace || b.incoming) continue; // honey already on its way to it
      const x = clamp(S.q.x, b.x - b.w / 2, b.x + b.w / 2),
        y = clamp(S.q.y, b.y - b.h / 2, b.y + b.h / 2);
      const d = Math.hypot(S.q.x - x, S.q.y - y);
      if (d < distance) {
        nearest = b;
        distance = d;
      }
    }
    return nearest;
  }
  function shootHoney() {
    if (!S || S.state !== 'play' || S.phase !== 'collect' || S.t - S.lastShot < 0.4) return;
    S.lastShot = S.t;
    const b = honeyTarget();
    if (!b) {
      feedback('', I18n.t('stage4.feedback.noBubble'), I18n.t('stage4.feedback.noBubbleText'));
      return;
    }
    if (RM.matches) {
      landHoney(b);
      return;
    } // reduced motion: no flight, the hit counts at once
    const distance = Math.hypot(b.x - S.q.x, b.y - S.q.y);
    b.incoming = true;
    S.shots.push({
      fromX: S.q.x,
      fromY: S.q.y,
      toX: b.x,
      toY: b.y,
      bubble: b,
      t: 0,
      dur: clamp(distance * HONEY_FLIGHT.perPx, HONEY_FLIGHT.min, HONEY_FLIGHT.max),
    });
    sfx.plop();
  }
  /* the honey reached its bubble: NOW it counts (feedback, sound, colour) */
  function landHoney(b) {
    b.incoming = false;
    if (b.st !== 'live') return; // QueenB touched it while the honey was flying: that touch already counted
    if (b.good) {
      feedback('bad', I18n.t('stage4.feedback.actuallyHelps', { text: b.item.text }), b.item.why);
      sfx.bad();
    } else {
      b.st = 'pop';
      b.pt = 0;
      b.honey = true;
      feedback('good', I18n.t('stage4.feedback.rightAvoid', { text: b.item.text }), b.item.why);
      sfx.good();
    }
  }
  function updateGarden() {
    const blooms = document.querySelectorAll('.blooms .bloom');
    const count = Math.ceil((S.got.length * blooms.length) / SQ.helpful.length);
    blooms.forEach((flower, i) => flower.classList.toggle('on', i < count));
  }
  function hit(b) {
    b.st = 'pop';
    b.pt = 0;
    const it = b.item;
    if (b.good) {
      S.got.push(it);
      for (let k = 0; k < 2; k++) addBee(b.x + (k ? 10 : -10), b.y); // new bees fly from the bubble into the trail
      updateGarden();
      S.fx.push({ x: b.x, y: b.y - b.h / 2, txt: '+2', good: 1, t: 0 });
      feedback('good', I18n.t('stage4.feedback.helps', { text: it.text }), it.why);
      sfx.good();
      setXp(collectXp(S.got.length));
    } else {
      if (!S.avoid.some((a) => a.text === it.text)) S.avoid.push(it);
      const n = Math.min(2, S.bees.length);
      for (let k = 0; k < n; k++) {
        const bee = S.bees.pop(),
          a = Math.atan2(bee.y - S.q.y, bee.x - S.q.x) + (Math.random() - 0.5);
        S.gone.push({ ...bee, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 - 80, t: 0 });
      }
      S.fx.push({ x: b.x, y: b.y - b.h / 2, txt: n ? '−' + n : '0', good: 0, t: 0 });
      if (!RM.matches) S.shake = 0.3;
      feedback('bad', I18n.t('stage4.feedback.avoid', { text: it.text }), it.why);
      sfx.bad();
    }
    hud();
  }
  let fbT;
  function feedback(kind, title, text, ms) {
    const d = document.createElement('div');
    d.className = 'fb msg ' + kind; // "msg good/bad": buddy.js reacts to these classes (mood, a hint after 2 misses)
    const b = document.createElement('b');
    b.textContent = title;
    d.append(b, document.createTextNode(text || ''));
    $('#fbBox').replaceChildren(d);
    clearTimeout(fbT);
    fbT = setTimeout(() => d.remove(), ms || 4800);
  }

  /* ================= THE FRIEND PHASE (B19) ================= */
  function startFriend() {
    for (const shot of S.shots) landHoney(shot.bubble); // honey still flying counts before the bubbles fade
    S.shots = [];
    S.phase = 'friend';
    $('#honeyBtn').hidden = true;
    for (const b of S.bubbles)
      if (b.st !== 'pop') {
        b.st = 'pop';
        b.pt = 0;
        b.fade = 1;
      } // remaining bubbles fade away
    const fs = fSize();
    let best = null;
    for (let k = 0; k < 40; k++) {
      const x = fs + Math.random() * (W - 2 * fs),
        y = TOP + fs + Math.random() * (H - TOP - BOT - fs * 1.4),
        d = Math.hypot(x - S.q.x, y - S.q.y);
      if (!best || d > best.d) best = { x, y, d };
      if (d > U * 0.55) break;
    }
    S.f = { x: best.x, y: best.y, t: 0, joy: 0 };
    feedback(
      'good',
      TEXTS.reachFriend.title.replaceAll('{friend}', FN),
      TEXTS.reachFriend.text.replaceAll('{friend}', FN),
      6000,
    );
    sfx.friend();
    hud();
  }
  function arrive() {
    S.phase = 'circle';
    S.ct = 0;
    target = null;
    const n = S.bees.length;
    feedback(
      'good',
      n ? I18n.t('stage4.arrive.swarm', { count: n, name: FN }) : I18n.t('stage4.arrive.alone', { name: FN }),
      n ? I18n.t('stage4.arrive.swarmText') : I18n.t('stage4.arrive.aloneText'),
      6000,
    );
    sfx.join();
  }

  /* ================= UPDATE: once per screen frame, DT = real frame time ================= */
  let DT = 1 / 60; // set every frame by the loop (Lovable: one update per screen frame, dt capped at 0.05 s)
  function update() {
    if (!S || S.state !== 'play') return;
    S.t += DT;
    if (S.phase === 'collect') S.time = Math.max(0, P.time - S.t);
    /* QueenB moves exactly like the Lovable version (HelpingSwarm.tsx): straight at her target at
     top speed, stopping on it; facing flips when the target is more than 4 px to either side */
    const q = S.q,
      top = P.speed * W,
      oldX = q.x,
      oldY = q.y;
    const fly = (tx, ty, stop) => {
      const ex = tx - q.x,
        ey = ty - q.y,
        d = Math.hypot(ex, ey);
      if (d > stop) {
        const st = Math.min(d, top * DT);
        q.x += (ex / d) * st;
        q.y += (ey / d) * st;
        if (Math.abs(ex) > 4) q.facing = ex > 0 ? 1 : -1;
      }
    };
    if (S.phase === 'circle')
      fly(S.f.x + fSize() * 0.75, S.f.y + fSize() * 0.15, 2); // she lands next to her friend
    else {
      /* keys push the target 4 steps of .55 widths/s ahead (Lovable); she keeps flying to it after release */
      const kx = (keys.R || 0) - (keys.L || 0),
        ky = (keys.D || 0) - (keys.U || 0),
        sp = W * 0.55 * DT;
      if (kx || ky) target = { x: q.x + kx * sp * 4, y: q.y + ky * sp * 4 };
      if (target) {
        target.x = clamp(target.x, 30, W - 30);
        target.y = clamp(target.y, 70, H - 110);
        fly(target.x, target.y, 1);
      }
    }
    q.vx = (q.x - oldX) / DT;
    q.vy = (q.y - oldY) / DT;
    /* trail, Lovable-style: remember where QueenB was on EVERY frame (newest last). Bee i sits where she
     was (i+1)*LAG frames ago, so the swarm stretches out when she flies fast and bunches up onto her
     when she stops. */
    S.path.push({ x: q.x, y: q.y });
    const keep = Math.max(400, (S.bees.length + 2) * LAG);
    if (S.path.length > keep) S.path.splice(0, S.path.length - keep);
    /* followers: on the trail (or on the circle around the friend) */
    const n = S.bees.length;
    /* Lovable draws QueenB half her size up-left of her real spot (Tailwind v4 translate + its own transform),
     so its swarm trails from her lower-right side and gathers there when she stops. Same look here:
     the trail is shifted half of QueenB's size right and down, + a small fixed up/down offset per bee.
     When she stops, every bee ends up on that same spot beside her, exactly as in Lovable. */
    const o = qSize() * 0.5,
      hb = (qSize() * 13) / 56; // hb = half a bee: keep bees fully inside the arena (the shift could push them past the right edge)
    const T = S.bees.map((b, i) => {
      const t = S.path[Math.max(0, S.path.length - 1 - (i + 1) * LAG)];
      return { x: clamp(t.x + o, hb, W - hb), y: clamp(t.y + o + Math.sin(i * 1.7) * 6, TOP, H - hb) };
    });
    S.bees.forEach((b, i) => {
      let p;
      if (S.phase === 'circle') {
        const ring = i < 12 ? 0 : 1,
          cnt = ring ? n - 12 : Math.min(n, 12),
          j = ring ? i - 12 : i,
          r = fSize() * (0.85 + ring * 0.38),
          a = (j / cnt) * Math.PI * 2 + S.ct * (ring ? -0.9 : 1.2) * (RM.matches ? 0.3 : 1);
        p = { x: S.f.x + Math.cos(a) * r, y: S.f.y + Math.sin(a) * r * 0.8 };
      } else p = T[i];
      b.j = (b.j || 0) + DT;
      /* a new bee flies in from its bubble for ~half a second, then sticks to its trail spot */
      const f = S.phase === 'circle' ? 1 - Math.exp(-6 * DT) : b.j < 0.5 ? 1 - Math.exp(-10 * DT) : 1,
        ox = b.x,
        oy = b.y;
      b.x += (p.x - b.x) * f;
      b.y += (p.y - b.y) * f;
      const mx = b.x - ox,
        my = b.y - oy;
      if (S.phase === 'circle') {
        if (Math.hypot(mx, my) > 0.3) b.ang = Math.atan2(my, mx);
      } else if (Math.abs(mx) > 0.5) b.ang = mx > 0 ? 0 : Math.PI;
    }); // no tilt (like Lovable); each bee faces where IT flies, not all at once
    S.gone = S.gone.filter((g) => {
      g.t += DT;
      g.x += g.vx * DT;
      g.y += g.vy * DT;
      g.vy -= 60 * DT;
      return g.t < 1.2;
    });
    /* bubbles: drift, bounce, age out (only while collecting) */
    if (S.phase === 'collect') {
      S.spawnT -= DT;
      if (S.spawnT <= 0) {
        spawn();
        S.spawnT = P.gap;
      }
    }
    for (const b of S.bubbles) {
      if (b.st === 'pop') {
        b.pt += DT;
        continue;
      }
      b.age += DT;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      keepIn(b);
      if (b.age > P.life && !b.incoming) {
        b.st = 'pop';
        b.pt = 0;
        b.fade = 1;
        if (b.good) S.deck.push(b.item);
        continue;
      } // B6: a missed helpful bubble goes back in the deck
      if (b.age >= P.grace && touching(b)) hit(b);
    }
    separate();
    S.bubbles = S.bubbles.filter((b) => b.st !== 'pop' || b.pt < 0.45);
    S.fx = S.fx.filter((f) => (f.t += DT) < 0.9);
    /* honey in flight: it follows its bubble and counts when it lands */
    S.shots = S.shots.filter((shot) => {
      shot.t += DT;
      shot.toX = shot.bubble.x;
      shot.toY = shot.bubble.y;
      if (shot.t < shot.dur) return true;
      landHoney(shot.bubble);
      return false;
    });
    S.shake = Math.max(0, S.shake - DT);
    /* phase changes */
    if (S.phase === 'collect') {
      const left = S.deck.length + S.bubbles.filter((b) => b.good && b.st !== 'pop').length;
      if (S.time <= 0 || left === 0) startFriend();
    } else if (S.phase === 'friend') {
      S.f.t += DT;
      if (Math.hypot(q.x - S.f.x, q.y - S.f.y) < qR() + fSize() * 0.45) arrive();
    } else if (S.phase === 'circle') {
      S.ct += DT;
      S.f.t += DT;
      if (S.ct > 1.4) S.f.joy = Math.min(1, S.f.joy + DT * 3);
      if (S.ct > 3.6) {
        S.phase = 'done';
        S.state = 'over';
        playing(false);
        finish(S.bees.length, S.got, S.avoid);
      }
    }
    if (Math.floor(S.t * 4) !== Math.floor((S.t - DT) * 4)) hud();
  }
  function separate() {
    // bubbles push each other apart so text never overlaps for long
    const L = S.bubbles.filter((b) => b.st !== 'pop');
    for (let i = 0; i < L.length; i++)
      for (let j = i + 1; j < L.length; j++) {
        const a = L[i],
          b = L[j],
          ox = (a.w + b.w) / 2 + 6 - Math.abs(a.x - b.x),
          oy = (a.h + b.h) / 2 + 6 - Math.abs(a.y - b.y);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const s = Math.sign(a.x - b.x) || 1;
            a.x += (s * ox) / 2;
            b.x -= (s * ox) / 2;
            [a.vx, b.vx] = [b.vx, a.vx];
          } else {
            const s = Math.sign(a.y - b.y) || 1;
            a.y += (s * oy) / 2;
            b.y -= (s * oy) / 2;
            [a.vy, b.vy] = [b.vy, a.vy];
          }
          keepIn(a);
          keepIn(b);
        }
      }
  }
  function hud() {
    const s = Math.ceil(S.time);
    $('#hTime').textContent =
      S.phase === 'collect'
        ? I18n.t('stage4.hud.time', { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` })
        : I18n.t('stage4.hud.toFriend', { name: FN });
    $('#hSwarm').textContent = I18n.t('stage4.hud.swarm', { count: S.bees.length });
  }

  /* ================= DRAWING ================= */
  let dbg = false;
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  }
  function drawBubble(b, now, selected) {
    let a = 1,
      sc = 1;
    if (b.st !== 'pop') a = Math.min(1, b.age / Math.max(0.15, P.grace)); // fade in during the grace time
    if (b.st === 'pop') {
      const k = b.pt / 0.45;
      a = 1 - k;
      sc = b.fade ? 1 : 1 + k * 0.25;
    }
    if (b.st !== 'pop' && b.age > P.life - 0.8) a = Math.min(a, (P.life - b.age) / 0.8); // fade out at the end of life
    const wob = RM.matches ? 0 : Math.sin(now * 1.7 + b.ph);
    ctx.save();
    ctx.globalAlpha = clamp(a, 0, 1);
    ctx.translate(b.x, b.y + wob * 3);
    ctx.rotate(wob * 0.025);
    ctx.scale(sc, sc);
    /* the SAME look for helpful and harmful until touched; colour only after contact */
    const popped = b.st === 'pop' && !b.fade;
    const fill = popped ? (b.honey ? '#FFF3B0' : b.good ? '#CFF5EE' : '#FFE1D6') : C.card,
      edge = popped ? (b.honey ? '#8A5700' : b.good ? '#1C8379' : '#C2410C') : C.line,
      ink = popped ? '#2D2545' : C.ink;
    ctx.shadowColor = C.dark ? 'rgba(0,0,0,.45)' : 'rgba(80,60,160,.18)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    rr(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    rr(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = edge;
    ctx.stroke();
    if (selected) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = C.honey;
      rr(-b.w / 2 - 5, -b.h / 2 - 5, b.w + 10, b.h + 10, b.h / 2 + 5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = ink;
    ctx.font = `700 ${b.fs}px Rubik, Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = I18n.dir;
    const lh = b.fs * 1.3,
      y0 = (-(b.lines.length - 1) * lh) / 2;
    b.lines.forEach((l, i) => ctx.fillText(l, 0, y0 + i * lh));
    ctx.restore();
    if (dbg) {
      ctx.save();
      ctx.strokeStyle = b.age < P.grace ? '#999' : b.good ? '#1C8379' : '#C2410C';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      ctx.restore();
    }
  }
  /* a small bee seen from the FRONT, copied shape-for-shape from the Lovable version (art.tsx Bee, viewBox 64,
   colours converted from its oklch values). The whole picture is D = 2.5*s px wide, centred on x,y.
   Wings flap like Lovable's CSS: height 1 -> .55 -> 1 every .18 s, squashing toward the bottom of the picture. */
  function drawBee(ctx, x, y, ang, s, now, i, still) {
    const D = s * 2.5,
      k = D / 64;
    ctx.save();
    ctx.translate(x, y + (RM.matches || still ? 0 : Math.sin(now * 9 + i) * 1.5));
    ctx.scale(k, k);
    ctx.translate(-32, -32);
    const ph = ((now + i * 0.073) / 0.18) % 1,
      fl = RM.matches ? 1 : 1 - 0.45 * (1 - Math.abs(1 - 2 * ph));
    ctx.save();
    ctx.translate(0, 64);
    ctx.scale(1, fl);
    ctx.translate(0, -64); // transform-origin: bottom centre of the picture
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.strokeStyle = '#6F819F';
    ctx.lineWidth = 1.5;
    for (const wx of [22, 42]) {
      ctx.beginPath();
      ctx.ellipse(wx, 18, 11, 14, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#FFC73A';
    ctx.strokeStyle = '#402712';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(32, 38, 18, 16, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(18, 36);
    ctx.lineTo(46, 36);
    ctx.moveTo(16, 44);
    ctx.lineTo(48, 44);
    ctx.stroke();
    ctx.fillStyle = '#2C1E13';
    for (const ex of [26, 38]) {
      ctx.beginPath();
      ctx.arc(ex, 31, 2.6, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha *= 0.8;
    ctx.fillStyle = '#F197C2';
    for (const cx of [22, 42]) {
      ctx.beginPath();
      ctx.arc(cx, 36, 2.4, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawSprite(set, x, y, sz, now, rot, facing = 1, context = ctx) {
    const img = set[RM.matches ? 0 : Math.floor(now / 0.07) % 2] || set[0];
    if (!img) return false;
    context.save();
    context.translate(x, y);
    if (rot) context.rotate(rot);
    if (facing < 0) context.scale(-1, 1);
    context.drawImage(img, -sz / 2, ((-sz * 215) / 200) * 0.55, sz, (sz * 215) / 200);
    context.restore();
    return true;
  }
  function drawFriend(now) {
    const f = S.f,
      fs = fSize(),
      bob = RM.matches ? 0 : Math.sin(now * 2.2) * 2;
    /* a soft pulsing ring so she's easy to find */
    if (S.phase === 'friend') {
      const p = RM.matches ? 0.5 : (Math.sin(now * 4) + 1) / 2;
      ctx.save();
      ctx.strokeStyle = '#3FC0B2';
      ctx.globalAlpha = 0.35 + p * 0.4;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x, f.y, fs * (0.7 + p * 0.12), 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    const sad = drawSprite(SPR.fsad, f.x, f.y + bob, fs, now * 0.6);
    if (f.joy > 0) {
      ctx.globalAlpha = f.joy;
      drawSprite(SPR.fjoy, f.x, f.y + bob, fs, now * 0.6);
    } // her face turns happy (cross-fade)
    if (!sad) {
      ctx.fillStyle = '#B9A6FF';
      ctx.beginPath();
      ctx.arc(f.x, f.y, fs * 0.4, 0, 7);
      ctx.fill();
    }
    /* her name on a pill under her */
    ctx.globalAlpha = Math.min(1, f.t / 0.5);
    ctx.font = '800 15px Rubik, Nunito, sans-serif';
    ctx.direction = I18n.dir;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(FN).width + 18,
      ny = f.y + fs * 0.62;
    rr(f.x - tw / 2, ny - 12, tw, 24, 12);
    ctx.fillStyle = C.card;
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.fillText(FN, f.x, ny + 1);
    ctx.restore();
  }
  function render(now) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (S.shake > 0) {
      const m = S.shake * 20;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    const selected = honeyTarget();
    for (const b of S.bubbles) drawBubble(b, now, b === selected);
    if (S.f) drawFriend(now);
    const bs = (qSize() * 26) / 56 / 2.5; // Lovable: small bee 26 px next to a 56 px QueenB
    for (let i = 0; i < S.bees.length; i++) {
      const b = S.bees[i];
      drawBee(ctx, b.x, b.y, b.ang, bs, now, i, S.phase !== 'circle');
    }
    for (const g of S.gone) {
      ctx.save();
      ctx.globalAlpha = 1 - g.t / 1.2;
      drawBee(ctx, g.x, g.y, Math.atan2(g.vy, g.vx), bs, now, 9);
      ctx.restore();
    }
    const q = S.q;
    if (!drawSprite(SPR.q, q.x, q.y, qSize(), now, 0, q.facing)) {
      ctx.fillStyle = '#FFD23F';
      ctx.beginPath();
      ctx.arc(q.x, q.y, qSize() * 0.4, 0, 7);
      ctx.fill();
    }
    for (const shot of S.shots) {
      const k = Math.min(1, shot.t / shot.dur),
        x = shot.fromX + (shot.toX - shot.fromX) * k,
        y = shot.fromY + (shot.toY - shot.fromY) * k;
      ctx.fillStyle = '#FFD95A';
      ctx.strokeStyle = '#8A5700';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (dbg) {
      ctx.save();
      ctx.strokeStyle = '#7354D1';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(q.x, q.y, qR(), 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    /* +2 / −2 floaters */
    for (const f of S.fx) {
      ctx.save();
      ctx.globalAlpha = 1 - f.t / 0.9;
      ctx.font = `800 ${bubbleFont() + 4}px Nunito, Rubik, sans-serif`;
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.lineWidth = 4;
      ctx.strokeStyle = C.card;
      ctx.fillStyle = f.good ? (C.dark ? '#5FD8C8' : '#1C8379') : C.dark ? '#FF9466' : '#C2410C';
      ctx.strokeText(f.txt, f.x, f.y - f.t * 30);
      ctx.fillText(f.txt, f.x, f.y - f.t * 30);
      ctx.restore();
    }
    ctx.restore();
  }

  const endCanvas = $('#endScene'),
    endCtx = endCanvas.getContext('2d');
  let endBees = 0;
  function renderEnd(now) {
    const size = endCanvas.clientWidth,
      dpr = Math.min(2.5, window.devicePixelRatio || 1),
      pixels = Math.round(size * dpr);
    if (!pixels) return;
    if (endCanvas.width !== pixels || endCanvas.height !== pixels) {
      endCanvas.width = pixels;
      endCanvas.height = pixels;
    }
    endCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    endCtx.clearRect(0, 0, size, size);
    const mid = size / 2,
      count = Math.min(16, Math.max(6, endBees));
    drawSprite(SPR.fjoy, mid, mid, size * 0.44, now, 0, 1, endCtx);
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count + (RM.matches ? 0 : (now * Math.PI * 2) / 9),
        radius = size * (i % 2 ? 0.41 : 0.35);
      drawBee(
        endCtx,
        mid + Math.cos(angle) * radius,
        mid + Math.sin(angle) * radius,
        0,
        size * 0.045,
        now,
        i,
      );
    }
  }

  /* ================= LOOP: like the Lovable version, ONE update per screen frame with the real frame time
   (capped at 0.05 s), so QueenB and the bees move on every frame the screen shows: no 0-or-2-steps judder ================= */
  let last = 0;
  function loop(ms) {
    const now = ms / 1000;
    if (last) {
      DT = Math.min(0.05, now - last);
      if (DT > 0) update();
    }
    last = now;
    if (S && S.q && $('#game').classList.contains('on')) render(now);
    if ($('#end').classList.contains('on')) renderEnd(now);
    requestAnimationFrame(loop);
  }

  /* ================= RESULTS ================= */
  function finish(bees, got, avoid) {
    endBees = bees;
    const pct = bees / MAXSWARM,
      jars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1;
    const xp = collectXp(got.length) + 15 + Math.round((45 * bees) / MAXSWARM) + jars * 15; // max 80+15+45+45 = 185
    $('#game').classList.remove('on');
    $('#endTitle').textContent =
      jars === 3 ? I18n.t('stage4.end.fullSwarm') : I18n.t('stage4.end.notAlone', { name: FN });
    $('#stars').innerHTML = [0, 1, 2]
      .map(
        (i) =>
          `<span class="${i < jars ? 'on' : ''}" style="animation-delay:${i * 0.2}s" aria-hidden="true"><svg viewBox="0 0 64 72"><rect x="12" y="19" width="40" height="41" rx="9" fill="var(--jar-fill)" stroke="currentColor" stroke-width="3"/><path class="honey" d="M14 37 Q20 32 26 37 T38 37 T50 37 V50 Q50 58 42 58 H22 Q14 58 14 50Z" fill="#FBC63F"/><rect x="9" y="10" width="46" height="11" rx="4" fill="currentColor"/><path d="M18 15h28" stroke="var(--jar-fill)" stroke-width="2" stroke-linecap="round"/></svg></span>`,
      )
      .join('');
    $('#stars').setAttribute('aria-label', I18n.t('stage4.end.rating', { count: jars, total: 3 }));
    $('#stats').innerHTML = [
      [`${bees}`, I18n.t('stage4.end.bees', { max: MAXSWARM })],
      [`${got.length}/${SQ.helpful.length}`, I18n.t('stage4.end.collected')],
      [`${avoid.length}`, I18n.t('stage4.end.avoided')],
    ]
      .map(([b, s]) => `<div class="stat"><b dir="ltr">${b}</b>${esc(s)}</div>`)
      .join('');
    const li = (L) => L.map((x) => `<li><q>${esc(x.text)}</q><span>${esc(x.why)}</span></li>`).join('');
    const more = SQ.helpful.filter((h) => !got.some((g) => g.text === h.text));
    $('#lGood ul').innerHTML = got.length
      ? li(got)
      : `<li class="none">${esc(I18n.t('stage4.end.noneCollected'))}</li>`;
    $('#lMore').hidden = !more.length;
    $('#lMore ul').innerHTML = li(more);
    $('#lAvoid').hidden = !avoid.length;
    $('#lAvoid ul').innerHTML = li(avoid);
    setXp(xp);
    $('#xpEnd').textContent = I18n.t('common.xp', { xp: XP });
    $('#end').classList.add('on'); // stage-progress.js sees this and saves #xp for step 4
    sfx.end();
    throwConfetti({ count: 60 });
    window.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
  }

  /* ================= BRIEF: levels + start ================= */
  setUpModeButtons((picked) => {
    mode = picked;
    sfx.tap();
  });
  $('#go').onclick = startFlight;
  $('#again').onclick = startFlight;
  Sound.setUpMuteButton($('#snd'));

  /* test helper, like stage 2's window.__bee: read the state, jump to the friend, show hit areas.
     Only with ?tune in the URL, so players and judges never get it */
  if (new URLSearchParams(location.search).has('tune'))
    window.__squad = {
      st: () =>
        S && {
          phase: S.phase,
          state: S.state,
          bees: S.bees.length,
          got: S.got.length,
          f: S.f && { x: S.f.x, y: S.f.y },
          q: { x: S.q.x, y: S.q.y },
        },
      friend: () => {
        if (S && S.phase === 'collect') startFriend();
      },
      debug: (v) => {
        dbg = !!v;
      },
      shots: () => S && S.shots.length,
      bubbles: () =>
        S
          ? S.bubbles
              .filter((b) => b.st === 'live' && b.age >= P.grace && !b.incoming)
              .map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h, good: b.good }))
          : [],
      addBees: (n) => {
        if (S)
          for (let i = 0; i < n; i++) {
            addBee(S.q.x, S.q.y);
            S.bees[S.bees.length - 1].j = 1;
          }
      },
    };

  /* ================= START: wait for the font of the content's letters, so canvas text measures right ================= */
  (async () => {
    try {
      /* טקסט בשפת התוכן, כדי שהדפדפן יטען את הגופן של האותיות שהקנבס יצייר */
      await document.fonts.load('700 18px Rubik', FN);
      await document.fonts.load('800 15px Rubik', FN);
      await document.fonts.load('800 22px Nunito', '+2');
    } catch {
      /* אם הגופן לא נטען, הדפדפן מצייר בגופן חלופי */
    }
    readColours();
    requestAnimationFrame(loop);
  })();
})();
