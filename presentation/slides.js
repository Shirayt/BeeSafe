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
        <p class="event rise" ${rise(1)}>${t.event}</p>
        <h1 class="rise" ${rise(2)} dir="ltr">${t.name}</h1>
        <p class="tagline rise" ${rise(3)}>${t.tagline}</p>
        <ul class="team">${each(t.team, (name, i) => `<li class="pop" ${rise(6 + i)}>${art.hex()}<span>${name}</span></li>`)}</ul>
      </div>`,
  };

  const problem = {
    id: 'problem',
    html: (t) => `
      <div class="col-main">
        <h2>${t.title}</h2>
        <ol class="turns">${each(t.points, (p, i) => `<li class="rise turn-${i}" ${rise(4 + i * 7)}>${p}</li>`)}</ol>
        <p class="punch rise" ${rise(28)}>${t.punch}</p>
      </div>
      <figure class="phone">
        <div class="phone-top"><i>S</i><b dir="ltr">${t.chatName}</b></div>
        <div class="phone-chat">${each(t.chat, (m, i) => `<p class="msg ${m.flag ? 'flag' : ''}" ${rise(3 + i * 7)}>${m.text}</p>`)}</div>
        <figcaption>${t.chatNote}</figcaption>
      </figure>`,
  };

  const why = {
    id: 'why',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="sides">${each(
        t.sides,
        (side, i) => `
        <section class="side side-${i} rise" ${rise(2 + i * 9)}>
          <div class="side-icon">${art.hex()}${i ? art.games[1] : art.icons.shield}</div>
          <h3>${side.name}</h3>
          <ul class="ticks">${each(side.points, (p, n) => `<li class="rise" ${rise(4 + i * 9 + n * 2)}>${p}</li>`)}</ul>
        </section>`,
      )}</div>
      <div class="side-bee">${art.queenb('live')}</div>
      <p class="punch rise" ${rise(20)}>${t.punch}</p>`,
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

  const generic = {
    id: 'generic',
    html: (t) => `
      <h2>${t.title}</h2>
      <ol class="topics">${each(t.units, (unit, i) => `<li class="rise" ${rise(1 + i)}>${unit.name}</li>`)}</ol>
      <div class="engines">${each(
        t.engines,
        (engine, i) => `
        <article class="engine rise" ${rise(4 + i * 2)}>
          <div class="engine-icon">${art.hex()}${art.games[i]}</div>
          <h3>${engine.game}</h3>
          <div class="fixed"><small>${t.fixedLabel}</small><b>${engine.rule}</b></div>
          <div class="story"><small>${t.storyLabel}</small><p>${t.units[0].stories[i]}</p></div>
        </article>`,
      )}</div>`,
    async enter(root, ctx) {
      const topics = [...root.querySelectorAll('.topics li')];
      const stories = [...root.querySelectorAll('.story')];
      const show = (unit) => {
        for (const [i, topic] of topics.entries()) topic.classList.toggle('on', i === unit);
      };
      const tell = (unit, i) => {
        stories[i].querySelector('p').textContent = ctx.t.units[unit].stories[i];
      };
      show(0);
      for (const i of stories.keys()) tell(0, i);
      await ctx.wait(4200);
      for (let unit = 1; ; unit = (unit + 1) % topics.length) {
        show(unit);
        flash(topics[unit], 'fed');
        for (const i of stories.keys()) {
          await ctx.wait(180);
          tell(unit, i);
          flash(stories[i], 'fed', 500);
        }
        await ctx.wait(2600);
      }
    },
    /* מי שביקשה פחות תנועה רואה את היחידה הראשונה מסומנת */
    ready(root) {
      root.querySelector('.topics li').classList.add('on');
    },
  };

  const stack = {
    id: 'stack',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="stack">${each(t.items, (item, i) => `<article class="rise" ${rise(2 + i * 4)}><b class="tech" dir="ltr">${item.tech}</b><p>${item.why}</p></article>`)}</div>`,
  };

  const added = {
    id: 'added',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="versus">
        <p class="versus-head rise" ${rise(1)}><span>${t.beforeLabel}</span><b>${t.afterLabel}</b></p>
        ${each(t.rows, (row, i) => `<p class="versus-row rise" ${rise(3 + i * 4)}><span>${row.before}</span><b>${art.hex()}${art.icons.arrow}</b><strong class="pop" ${rise(5 + i * 4)}>${row.after}</strong></p>`)}
      </div>
      <p class="punch rise" ${rise(21)}>${t.punch}</p>`,
  };

  const features = {
    id: 'features',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="perks">${each(t.items, (item, i) => `<div class="cell pop" ${rise(1 + i)}>${art.hex()}${art.icons[item.icon]}<b>${item.name}</b></div>`)}</div>`,
    async enter(root, ctx) {
      const cells = [...root.querySelectorAll('.cell')];
      await ctx.wait(2600);
      for (;;) {
        for (const cell of cells) {
          flash(cell, 'fed', 600);
          await ctx.wait(330);
        }
        await ctx.wait(1500);
      }
    },
  };

  const solution = {
    id: 'solution',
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

  const games = {
    id: 'games',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="games">${each(
        t.games,
        (g, i) => `
        <article class="game rise" ${rise(2 + i * 3)}>
          <img src="assets/game-${i + 1}.webp" alt="${g.name}" />
          <div class="game-icon">${art.hex()}${art.games[i]}</div>
          <h3>${g.name}</h3><p>${g.skill}</p><span class="tech" dir="ltr">${g.tech}</span>
        </article>`,
      )}</div>`,
  };

  const template = {
    id: 'template',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="doc rise" ${rise(1)} dir="ltr">
        ${art.drip()}
        <div class="doc-file">${t.file}</div>
        <code>{<br />&nbsp; <em>"${t.titleKey}"</em>: <span class="doc-title" dir="rtl">${t.units[0]}</span>,<br />
        ${each(t.parts, (p, i) => `<span class="doc-part" data-part="${i}">&nbsp; <em>"${p.key}"</em>: { … }${i < 3 ? ',' : ''}</span>`)}}</code>
      </div>
      <div class="combs">${each(t.parts, (p, i) => `<div class="cell pop" ${rise(3 + i)}>${art.hex()}${art.games[i]}<b>${p.game}</b></div>`)}</div>
      ${each(t.parts, () => `<div class="mover">${art.drop()}</div>`)}
      <p class="punch rise" ${rise(9)}>${t.punch}</p>`,
    async enter(root, ctx) {
      const { units } = ctx.t;
      const title = root.querySelector('.doc-title');
      const parts = [...root.querySelectorAll('.doc-part')];
      const cells = [...root.querySelectorAll('.combs .cell')];
      const drops = [...root.querySelectorAll('.mover')];
      title.textContent = units[0];
      await ctx.wait(1700);
      for (let unit = 0; ; unit = (unit + 1) % units.length) {
        if (title.textContent !== units[unit]) {
          flash(title, 'swap', 500);
          title.textContent = units[unit];
          await ctx.wait(500);
        }
        for (const [i, part] of parts.entries()) {
          flash(part, 'lit', 900);
          ctx
            .fly(drops[i], part, cells[i], 1000)
            .then(() => {
              ctx.vanish(drops[i]);
              flash(cells[i], 'fed');
            })
            .catch(() => {});
          await ctx.wait(260);
        }
        await ctx.wait(3000);
      }
    },
  };

  const generator = {
    id: 'generator',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="gen">
        <div class="gen-card teacher-in rise" ${rise(1)}><b>${t.teacherIn.title}</b><span>${t.teacherIn.text}</span></div>
        <div class="gen-card model rise" ${rise(2)}><b>${t.model.title}</b><span>${t.model.text}</span></div>
        ${each(t.gates, (g, i) => `<div class="gate gate-${i} pop" ${rise(3 + i)}>${art.hex()}<b>${g.title}</b><i class="mark"></i><span>${g.text}</span></div>`)}
        <ol class="teacher-out">${each(t.teacherOut, (s, i) => `<li class="rise" ${rise(6 + i)}>${s}</li>`)}</ol>
        <svg class="gen-back" viewBox="0 0 1740 330" aria-hidden="true"><path d="M900 10C900 210 1290 210 1290 30"/><path class="tip" d="M1274 54 1290 28 1308 52"/></svg>
        <p class="retry rise" ${rise(7)}><span class="tries"><i></i><i></i><i></i></span>${t.retry}</p>
      </div>
      <div class="mover">${art.drop()}</div>`,
    async enter(root, ctx) {
      const $ = (selector) => root.querySelector(selector);
      const drop = $('.mover');
      const gates = [...root.querySelectorAll('.gate')];
      const tries = [...root.querySelectorAll('.tries i')];
      const steps = [...root.querySelectorAll('.teacher-out li')];
      const clear = () => {
        for (const el of [...gates, ...tries, ...steps, drop]) el.classList.remove('ok', 'no', 'on', 'bad');
      };
      clear();
      await ctx.wait(2200);
      for (;;) {
        clear();
        await ctx.fly(drop, $('.teacher-in'), $('.model'), 900);
        /* ניסיון ראשון: נעצר בשער השני וחוזר לתיקון. ניסיון שני: עובר */
        for (const stopAt of [1, -1]) {
          flash($('.model'), 'fed');
          tries[stopAt === 1 ? 0 : 1].classList.add('on');
          await ctx.wait(700);
          drop.classList.remove('bad');
          for (const gate of gates) gate.classList.remove('ok', 'no');
          let from = $('.model');
          for (const [i, gate] of gates.entries()) {
            await ctx.fly(drop, from, gate, 800, 0, 88);
            const failed = i === stopAt;
            gate.classList.add(failed ? 'no' : 'ok');
            if (failed) gate.animate(MOVES.no, { duration: 500 });
            await ctx.wait(failed ? 700 : 350);
            from = gate;
            if (failed) {
              drop.classList.add('bad');
              await ctx.fly(drop, gate, $('.model'), 1500, 260);
              break;
            }
          }
        }
        await ctx.fly(drop, gates[2], $('.teacher-out'), 900);
        ctx.vanish(drop);
        for (const step of steps) {
          step.classList.add('on');
          await ctx.wait(650);
        }
        await ctx.wait(3500);
      }
    },
  };

  const architecture = {
    id: 'architecture',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="arch">
        <div class="layer client rise" ${rise(1)} data-stop><b>${t.client.name}</b><div class="techs" dir="ltr">${each(t.client.tech, (x) => `<span>${x}</span>`)}</div></div>
        <div class="server"><span class="server-label rise" ${rise(2)}>${t.serverLabel}</span>
          ${each(t.layers, (l, i) => `<div class="layer ring ring-${i} rise" ${rise(3 + i)} data-stop><b dir="ltr">${l.name}</b><span>${l.role}</span></div>`)}
        </div>
        <div class="layer db rise" ${rise(8)} data-stop><b dir="ltr">${t.database.name}</b><span dir="ltr">${t.database.tech}</span></div>
      </div>
      <div class="shared rise" ${rise(9)}><b dir="ltr">${t.shared.name}</b><span>${t.shared.role}</span></div>
      <div class="arch-bee">${art.queenb('live')}</div>
      <div class="mover">${art.drop()}</div>`,
    async enter(root, ctx) {
      const stops = [...root.querySelectorAll('[data-stop]')];
      const drop = root.querySelector('.mover');
      await ctx.wait(1900);
      for (;;) {
        for (const way of [stops, [...stops].reverse()]) {
          for (let i = 0; i < way.length; i += 1) {
            if (i > 0) await ctx.fly(drop, way[i - 1], way[i], 560);
            flash(way[i], 'lit', 800);
            await ctx.wait(way === stops ? 420 : 120);
          }
          await ctx.wait(500);
        }
        await ctx.wait(900);
      }
    },
  };

  const security = {
    id: 'security',
    html: (t) => {
      const icons = [art.icons.table, art.icons.print, art.icons.chart, art.icons.shield];
      return `
      <h2>${t.title}</h2>
      <div class="vault">
        <div class="vault-core pop" ${rise(1)}>${art.hex()}${art.icons.lock}<b>${t.core}</b></div>
        ${each(t.items, (item, i) => `<div class="guard guard-${i} rise" ${rise(4 + i * 3)}><div class="guard-icon">${art.hex()}${icons[i]}</div><div><b>${item.title}</b><span>${item.text}</span></div></div>`)}
      </div>
      <p class="sleep rise" ${rise(17)}><span class="sleep-bee">${art.queenb('asleep')}</span>${t.chat}</p>`;
    },
  };

  const value = {
    id: 'value',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="who">${each(t.cards, (c, i) => `<article class="rise" ${rise(2 + i * 3)}><h3>${c.who}</h3><p>${c.text}</p></article>`)}</div>
      <figure class="shot teacher-shot rise" ${rise(1)}><img src="assets/teacher.webp" alt="${t.shotAlt}" /><figcaption>${t.shotNote}</figcaption></figure>`,
  };

  const next = {
    id: 'next',
    html: (t) => `
      <h2>${t.title}</h2>
      <div class="ahead">
        <svg viewBox="0 0 1740 560" aria-hidden="true"><path d="M1740 500C1650 540 1600 420 1500 400S1250 330 1180 260 960 420 870 400 620 220 520 220 300 330 200 210 80 60 0 40"/></svg>
        ${each(t.steps, (s, i) => `<div class="cell ahead-${i} pop" ${rise(2 + i * 3)}>${art.hex()}<b>${s.name}</b><span>${s.text}</span></div>`)}
        <div class="ahead-bee">${art.queenb('live')}</div>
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

  const closing = {
    id: 'closing',
    html: (t) => `
      <div class="bye-bee pop" ${rise(1)}>${art.queenb('live')}</div>
      <h1 class="rise" ${rise(3)}>${t.title}</h1>
      <p class="tagline rise" ${rise(5)}>${t.line}</p>
      <p class="punch rise" ${rise(7)}>${t.questions}</p>`,
  };

  const appendix = (t) => [
    {
      id: 'questions',
      extra: true,
      name: t.title,
      speech: t.speech,
      html: () => `
        <h2>${t.title}</h2><p class="hint">${t.hint}</p>
        <ol class="asks">${each(t.items, (item, i) => `<li><button type="button" data-ask="${i}"><i>${i + 1}</i>${item.q}</button></li>`)}</ol>`,
    },
    ...t.items.map((item, i) => ({
      id: `answer-${i + 1}`,
      className: 'answer',
      extra: true,
      name: item.q,
      speech: `${item.a.join('. ')}.`,
      html: () => `
        <button type="button" class="back" data-back>${t.back}</button>
        <h2><i class="number">${i + 1}</i>${item.q}</h2>
        <ul class="ticks">${each(item.a, (line, n) => `<li class="rise" ${rise(1 + n * 2)}>${line}</li>`)}</ul>
        <div class="answer-bee">${art.queenb('live')}</div>`,
    })),
  ];

  return {
    main: [
      opening,
      problem,
      why,
      solution,
      games,
      template,
      generic,
      generator,
      architecture,
      stack,
      security,
      added,
      value,
      features,
      next,
      video,
      closing,
    ],
    appendix,
  };
})();
