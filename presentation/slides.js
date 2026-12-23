/*
 * השקפים. לכל שקף: id (המפתח ב-texts.js), html(t) שבונה אותו, ו-enter(root, ctx) שמריץ את האנימציה שלו.
 * ctx.wait מפסיק לרוץ כשעוזבים את השקף, כך שאנימציה של שקף אחד לא ממשיכה באחר.
 */
window.DECK_SLIDES = (() => {
  const art = window.DECK_ART;
  const each = (list, render) => list.map(render).join('');
  const rise = (i) => `style="--i:${i}"`;
  /* התנועה עצמה ב-Web Animations ולא ב-CSS: מחלקה עם animation הייתה מפעילה מחדש את אנימציית הכניסה */
  const MOVES = {
    fed: [
      { transform: 'none' },
      { transform: 'scale(1.1)' },
      { transform: 'scale(0.97)' },
      { transform: 'none' },
    ],
    hop: [
      { transform: 'none' },
      { transform: 'translateY(14px) scale(1.04, 0.95)' },
      { transform: 'translateY(-8px)' },
      { transform: 'none' },
    ],
    swap: [{ transform: 'scale(0.6) rotate(-4deg)' }, { transform: 'scale(1.12)' }, { transform: 'none' }],
    no: [0, 9, -9, 9, -9, 0].map((x) => ({ transform: `translateX(${x}px)` })),
  };
  const flash = (el, name, ms = 700) => {
    if (MOVES[name]) el.animate(MOVES[name], { duration: ms, easing: 'ease-in-out' });
    el.classList.add(name);
    setTimeout(() => el.classList.remove(name), ms);
  };

  const opening = {
    id: 'opening',
    html: (t) => `
      <div class="open-hive">${art.hive()}<div class="open-cloud">${art.cloud('')}</div></div>
      <div class="open-bee">${art.queenb('live')}</div>
      <div class="open-text">
        <p class="event rise" ${rise(1)} dir="ltr">${t.event}</p>
        <h1 class="rise" ${rise(2)} dir="ltr">${t.name}</h1>
        <p class="tagline rise" ${rise(3)}>${t.tagline}</p>
        <ul class="team">${each(t.team, (name, i) => `<li class="pop" ${rise(6 + i)}>${art.hex()}<span>${name}</span></li>`)}</ul>
        <p class="mentor rise" ${rise(13)}><small>${t.mentorLabel}</small> <b>${t.mentor}</b></p>
      </div>`,
  };

  const video = {
    id: 'video',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="screen">
        <video src="demo.mp4" preload="auto" controls playsinline hidden></video>
        <div class="screen-empty"><div class="screen-bee">${art.queenb('live')}</div><b>${t.placeholder}</b><span dir="ltr">${t.placeholderNote}</span></div>
      </div>`,
    ready(root) {
      const film = root.querySelector('video');
      const show = () => {
        film.hidden = false;
        root.querySelector('.screen-empty').hidden = true;
      };
      if (film.readyState >= 1) show();
      else film.addEventListener('loadedmetadata', show, { once: true });
    },
    async enter(root) {
      const film = root.querySelector('video');
      if (film.hidden) return;
      film.currentTime = 0;
      await film.play().catch(() => {});
    },
    leave(root) {
      root.querySelector('video').pause();
    },
  };

  /* תג הקהל: תלמידים או מורים. התוויות עצמן ב-texts.js */
  const tag = (kind) => `<span class="aud aud-${kind}">${window.DECK_AUDIENCE[kind]}</span>`;

  const problem = {
    id: 'problem',
    html: (t) => `
      <div class="col-main">
        <h2>${t.title}</h2>
        <ol class="turns">${each(t.points, (p, i) => `<li class="rise turn-${i}" ${rise(5 + i * 6)}>${p}</li>`)}</ol>
        <p class="punch rise" ${rise(24)}>${t.punch}</p>
      </div>
      <div class="class">
        <div class="board rise" ${rise(1)}><b>${t.board[0]}</b><span>${t.board[1]}</span><i></i><i></i><i></i><i></i></div>
        <div class="desks">${each([0, 1, 2], (_, i) => `<div class="desk rise" ${rise(3 + i * 2)}>${art.queenb('asleep')}<em>z</em><em>z</em><em>z</em></div>`)}</div>
      </div>`,
  };

  const teacher = {
    id: 'teacher',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="hurdles">${each(t.cards, (c, i) => `<article class="rise" ${rise(2 + i * 6)}><div class="hurdle-icon">${art.hex()}${art.icons[c.icon]}</div><h3>${c.name}</h3><p>${c.text}</p></article>`)}</div>
      <p class="punch rise" ${rise(21)}>${t.punch}</p>`,
  };

  const product = {
    id: 'product',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="sides">${each(
        t.sides,
        (side, i) => `
        <section class="side side-${i} rise" ${rise(2 + i * 7)}>
          ${tag(side.audience)}
          <dl>${each(side.rows, ([ask, answer], n) => `<div class="rise" ${rise(4 + i * 7 + n * 2)}><dt>${ask}</dt><dd>${answer}</dd></div>`)}</dl>
        </section>`,
      )}</div>
      <div class="side-bee">${art.queenb('live')}</div>
      <p class="punch rise" ${rise(18)}>${t.punch}</p>`,
  };

  const why = {
    id: 'why',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="sides">${each(
        t.sides,
        (side, i) => `
        <section class="side side-${i} rise" ${rise(2 + i * 7)}>
          <div class="side-icon">${art.hex()}${i ? art.games[1] : art.icons.shield}</div>
          <h3>${side.name}</h3>
          <ul class="ticks">${each(side.points, (p, n) => `<li class="rise" ${rise(4 + i * 7 + n * 2)}>${p}</li>`)}</ul>
        </section>`,
      )}</div>
      <div class="side-bee">${art.queenb('live')}</div>
      <p class="punch rise" ${rise(18)}>${t.punch}</p>`,
    async enter(root, ctx) {
      const bee = root.querySelector('.side-bee');
      const sides = [...root.querySelectorAll('.side')];
      await ctx.wait(1500);
      for (;;)
        for (const side of sides) {
          bee.style.left = `${side.parentNode.offsetLeft + side.offsetLeft + side.offsetWidth / 2}px`;
          await ctx.wait(1000);
          flash(side.querySelector('.side-icon'), 'fed');
          await ctx.wait(3000);
        }
    },
  };

  const how = {
    id: 'how',
    html: (t) => `
      <div class="col-main">
        <h2>${t.title}</h2>
        <div class="trail">
          ${each(t.path, (word, i) => `<div class="cell pop" ${rise(2 + i * 2)}>${art.hex()}${art.games[i]}<b>${word}</b></div>`)}
          <div class="trail-bee">${art.queenb('live')}</div>
        </div>
        <ul class="ticks">${each(t.points, (p, i) => `<li class="rise" ${rise(11 + i * 2)}>${p}</li>`)}</ul>
      </div>
      <div class="shot map-shot rise" ${rise(1)}><img src="assets/map.webp" alt="${t.shotAlt}" /></div>`,
    async enter(root, ctx) {
      const bee = root.querySelector('.trail-bee');
      const cells = [...root.querySelectorAll('.trail .cell')];
      await ctx.wait(1500);
      for (;;)
        for (const cell of cells) {
          bee.style.left = `${cell.offsetLeft + cell.offsetWidth / 2}px`;
          bee.style.top = `${cell.offsetTop}px`;
          await ctx.wait(700);
          flash(cell, 'hop');
          await ctx.wait(900);
        }
    },
  };

  /** לחיצה על אחד מהרכיבים מסמנת אותו (on) ומכבה את האחרים. pick מקבל את המספר שלו */
  const choose = (buttons, pick) => {
    for (const [i, button] of buttons.entries())
      button.addEventListener('click', () => {
        for (const other of buttons) other.classList.toggle('on', other === button);
        pick?.(i);
      });
  };

  const games = {
    id: 'games',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="games">${each(
        t.games,
        (g, i) => `
        <button type="button" class="game rise" ${rise(2 + i * 2)}>
          <img src="assets/game-${i + 1}.webp" alt="" />
          <span class="game-icon">${art.hex()}${art.games[i]}</span>
          <strong>${g.name}</strong><em>${g.skill}</em>
        </button>`,
      )}</div>`,
    /* הכרטיסים נדלקים רק בלחיצה, בקצב של מי שמציגה */
    ready(root) {
      const cards = [...root.querySelectorAll('.game')];
      choose(cards, (i) => flash(cards[i], 'fed'));
    },
    leave(root) {
      for (const card of root.querySelectorAll('.game')) card.classList.remove('on');
    },
  };

  const buddy = {
    id: 'buddy',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="helper">
        ${each(t.cards, (c, i) => `<div class="guard guard-${i} rise" ${rise(4 + i * 3)}><div class="guard-icon">${art.hex()}${art.icons[c.icon]}</div><div><b>${c.name}</b><span>${c.text}</span></div></div>`)}
        <div class="helper-bee pop" ${rise(1)}>
          <div class="helper-body">${art.queenb('live')}</div>
          <button type="button" class="helper-name" title="${t.nameHint}">${t.names[0]}</button>
          <div class="skins">${each(t.skins, (skin, i) => `<button type="button" class="${i ? '' : 'on'}" style="--skin:${skin.color}" aria-label="${skin.xp ?? 0} XP">${skin.xp ? `<small dir="ltr">${skin.xp} XP</small>` : ''}</button>`)}</div>
          <p>${t.skinHint}</p>
        </div>
      </div>
      <div class="class-view rise" ${rise(17)}>${tag('teachers')}<div><b>${t.teacher.name}</b><span>${t.teacher.text}</span></div><mark>${t.teacher.badge}</mark></div>
      <p class="chat-status rise" ${rise(19)}>${t.status}</p>`,
    ready(root, t) {
      const body = root.querySelector('.helper-body');
      const name = root.querySelector('.helper-name');
      const hop = () => flash(body, 'hop');
      choose([...root.querySelectorAll('.skins button')], (i) => {
        body.style.setProperty('--bee', t.skins[i].color);
        hop();
      });
      name.addEventListener('click', () => {
        name.textContent = t.names[(t.names.indexOf(name.textContent) + 1) % t.names.length];
        flash(name, 'swap', 500);
      });
    },
  };

  const topicsHtml = (names) =>
    `<div class="topics">${each(names, (name, i) => `<button type="button" class="rise ${i ? '' : 'on'}" ${rise(2 + i)}>${name}</button>`)}</div>`;

  const generic = {
    id: 'generic',
    html: (t) => `
      <h2>${t.title}</h2>
      <ol class="ribbon">${each(t.steps, (step, i) => `<li class="rise" ${rise(1 + i * 2)}>${i ? art.icons.arrow : ''}<span>${step}</span></li>`)}</ol>
      ${topicsHtml(t.units.map((unit) => unit.name))}
      <div class="engines">${each(
        t.engines,
        (engine, i) => `
        <article class="engine rise" ${rise(5 + i * 2)}>
          <div class="engine-icon">${art.hex()}${art.games[i]}</div>
          <h3>${engine.game}</h3>
          <div class="fixed"><small>${t.fixedLabel}</small><b>${engine.rule}</b></div>
          <div class="story"><small>${t.storyLabel}</small><p>${t.units[0].stories[i]}</p></div>
        </article>`,
      )}</div>`,
    /* הלומדה מתחלפת רק בלחיצה על השם שלה */
    ready(root, t) {
      const topics = [...root.querySelectorAll('.topics button')];
      const stories = [...root.querySelectorAll('.story')];
      let round = 0;
      choose(topics, (unit) => {
        round += 1;
        const mine = round;
        flash(topics[unit], 'fed');
        for (const [i, story] of stories.entries())
          setTimeout(() => {
            if (mine !== round) return;
            story.querySelector('p').textContent = t.units[unit].stories[i];
            flash(story, 'fed', 500);
          }, i * 170);
      });
    },
  };

  const phone = {
    id: 'phone',
    html: (t) => `
      <h2>${t.title}</h2>
      ${topicsHtml(t.cases.map((c) => c.unit))}
      <div class="case">
        <div class="clue clue-a"><small></small><p></p></div>
        <div class="case-link">${art.hex()}<b>${t.linkLabel}</b></div>
        <div class="clue clue-b"><small></small><p></p></div>
        <p class="case-hint"><b>${art.icons.bulb}${t.hintLabel}</b><span></span></p>
        <p class="case-answer"></p>
      </div>
      <div class="views">${each([t.player, t.system], (view, v) => `<section class="view view-${v} rise" ${rise(4 + v * 4)}><h3>${view.name}</h3><ol>${each(view.steps, (step) => `<li>${step}</li>`)}</ol></section>`)}</div>
      <p class="punch rise" ${rise(14)}>${t.punch}</p>`,
    ready(root, t) {
      const box = root.querySelector('.case');
      const set = (selector, text) => {
        root.querySelector(selector).textContent = text;
      };
      const show = (i) => {
        const now = t.cases[i];
        set('.clue-a small', now.a.app);
        set('.clue-a p', now.a.text);
        set('.clue-b small', now.b.app);
        set('.clue-b p', now.b.text);
        set('.case-hint span', now.hint);
        set('.case-answer', now.answer);
        /* מתחיל את הסיפור מחדש: ראיה, רמז, ראיה, קשר, הסבר */
        box.classList.remove('play');
        void box.offsetWidth;
        box.classList.add('play');
      };
      choose([...root.querySelectorAll('.topics button')], show);
      show(0);
    },
  };

  const stack = {
    id: 'stack',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="flows">${each(
        t.flows,
        (flow, f) => `
        <section class="flow rise" ${rise(2 + f * 5)}>
          <h3>${flow.name}</h3>
          <ol>${each(flow.steps, (step, i) => `<li class="${i === flow.ai ? 'ai' : ''}">${step}</li>`)}</ol>
          <p>${flow.note}</p>
        </section>`,
      )}</div>
      <div class="tools">${each(t.items, (item, i) => `<p class="rise" ${rise(13 + i * 2)}><b class="tech" dir="ltr">${item.tech}</b>${item.why}</p>`)}</div>`,
    async enter(root, ctx) {
      const flows = [...root.querySelectorAll('.flow')].map((flow) => [...flow.querySelectorAll('li')]);
      await ctx.wait(1800);
      for (;;)
        for (const steps of flows) {
          for (const step of steps) {
            flash(step, 'lit', 900);
            await ctx.wait(480);
          }
          await ctx.wait(700);
        }
    },
  };

  const unique = {
    id: 'unique',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="trio">${each(t.cells, (c, i) => `<div class="cell pop" ${rise(2 + i * 4)}>${art.hex()}${art.icons[c.icon]}<b>${c.name}</b><span>${c.text}</span></div>`)}</div>
      <p class="gap rise" ${rise(15)}>${t.gap}</p>
      <p class="punch rise" ${rise(18)}>${t.punch}</p>`,
  };

  /* מקומות התאים בכוורת, בפיקסלים: [מהצד, מלמעלה] */
  const BIG = [
    [543, 128],
    [877, 128],
    [376, 420],
    [710, 420],
    [1044, 420],
  ];
  const SMALL = [
    [430, 45],
    [795, 25],
    [1160, 45],
    [378, 236],
    [1212, 236],
    [211, 534],
    [1379, 534],
  ];
  const features = {
    id: 'features',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="honeycomb">
        ${each(t.small, (item, i) => `<div class="cell small pop" style="--i:${1 + i};inset-inline-start:${SMALL[i][0]}px;top:${SMALL[i][1]}px" role="img" aria-label="${item.name}" title="${item.name}">${art.hex()}${art.icons[item.icon]}</div>`)}
        ${each(t.big, (item, i) => `<div class="cell big pop" style="--i:${4 + i * 2};inset-inline-start:${BIG[i][0]}px;top:${BIG[i][1]}px">${art.hex()}${art.icons[item.icon]}<b>${item.name}</b></div>`)}
      </div>`,
    async enter(root, ctx) {
      const cells = [...root.querySelectorAll('.cell')];
      await ctx.wait(2400);
      for (;;) {
        for (const cell of cells) {
          flash(cell, 'fed', 600);
          await ctx.wait(330);
        }
        await ctx.wait(1500);
      }
    },
  };

  const next = {
    id: 'next',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="ahead">
        <svg viewBox="0 0 1740 560" aria-hidden="true"><path d="M1740 470C1500 520 1500 330 1400 330S1080 380 870 300 560 200 340 190 120 80 0 60"/></svg>
        ${each(t.steps, (s, i) => `<div class="cell ahead-${i} pop" ${rise(2 + i * 3)}>${art.hex()}<b>${s.name}</b><span>${s.text}</span></div>`)}
        <div class="ahead-bee">${art.queenb('live')}</div>
      </div>`,
  };

  const closing = {
    id: 'closing',
    html: (t) => {
      /* פרטי הכניסה בקובץ access.js, שלא נשמר ב-git. בלעדיו מוצג רק הקוד */
      const access = window.DECK_ACCESS ?? {};
      return `
      <div class="bye">
        <div class="bye-bee pop" ${rise(1)}>${art.queenb('live')}</div>
        <h1 class="rise" ${rise(3)}>${t.title}</h1>
        <p class="tagline rise" ${rise(5)}>${t.line}</p>
        <p class="punch rise" ${rise(7)}>${t.questions}</p>
      </div>
      <div class="visit">
        <figure class="qr rise" ${rise(4)}><img src="assets/qr.png" alt="${t.qrAlt}" /><figcaption>${t.scan}</figcaption></figure>
        ${each(
          ['teacher', 'student'].filter((role) => access[role]),
          (role, i) => `
          <section class="login login-${role} rise" ${rise(8 + i * 2)}><h3>${t.login[role]}</h3>
            <dl><dt>${t.login.id}</dt><dd dir="ltr">${access[role].id}</dd><dt>${t.login.password}</dt><dd dir="ltr">${access[role].password}</dd></dl></section>`,
        )}
      </div>`;
    },
  };

  return [
    opening,
    problem,
    teacher,
    product,
    why,
    how,
    games,
    buddy,
    generic,
    phone,
    stack,
    unique,
    features,
    next,
    video,
    closing,
  ];
})();
