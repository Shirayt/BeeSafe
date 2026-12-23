/* המנוע: גודל, ניווט, מקלדת, התקדמות ומסך הדוברת. עובד מקובץ מקומי, בלי שרת ובלי אינטרנט. */
(() => {
  const params = new URLSearchParams(location.search);
  /* השפה: מהכתובת (?lang=en), ואם אין, מהתגית html של הקובץ שנפתח */
  const lang =
    [params.get('lang'), document.documentElement.lang].find((key) => key in window.DECK_TEXTS) ?? 'he';
  const texts = window.DECK_TEXTS[lang];
  const art = window.DECK_ART;
  const WIDTH = 1920;
  const HEIGHT = 1080;

  document.documentElement.lang = lang;
  document.documentElement.dir = texts.dir;
  document.title = texts.title;

  const stage = document.getElementById('stage');
  const progress = document.getElementById('progress');
  const overlay = document.getElementById('speaker-overlay');
  const sky = document.querySelector('.sky');
  sky.innerHTML = [1, 2, 3, 4, 5, 6].map((n) => art.cloud(`c${n}`)).join('');

  const slides = [
    ...window.DECK_SLIDES.main.map((slide) => {
      const t = texts.slides[slide.id];
      return { ...slide, t, name: t.title ?? t.name, speech: t.speech, seconds: t.seconds };
    }),
    ...window.DECK_SLIDES.appendix(texts.appendix),
  ];
  const mainCount = window.DECK_SLIDES.main.length;

  for (const slide of slides) {
    slide.root = document.createElement('section');
    slide.root.className = `slide s-${slide.id} ${slide.className ?? ''}`;
    slide.root.inert = true;
    slide.root.innerHTML = slide.html(slide.t);
    stage.append(slide.root);
    slide.ready?.(slide.root);
  }
  progress.innerHTML = `${slides
    .slice(0, mainCount)
    .map(() => art.hex())
    .join('')}<div class="progress-bee">${art.queenb()}</div>`;

  let scale = 1;
  const fit = () => {
    scale = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
    progress.style.zoom = scale;
  };
  addEventListener('resize', fit);
  fit();

  /* ---- מה שאנימציה של שקף מקבלת ---- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const contextFor = (slide, signal) => {
    const wait = (ms) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('left', 'AbortError'));
        });
      });
    const centre = (el, down) => {
      const box = el.getBoundingClientRect();
      const home = slide.root.getBoundingClientRect();
      return [
        (box.left + box.width / 2 - home.left) / scale,
        (box.top + (down ?? box.height / scale / 2) * scale - home.top) / scale,
      ];
    };
    /** מעיפה טיפה מרכיב לרכיב. sag: כמה המסלול שוקע באמצע. down: כמה מתחת לראש היעד לנחות */
    const fly = async (el, from, to, ms, sag = -40, down = undefined) => {
      const [x1, y1] = centre(from, from.classList.contains('gate') ? (down ?? 88) : undefined);
      const [x2, y2] = centre(to, down);
      const at = (p) => {
        const x = x1 + (x2 - x1) * p;
        const y = y1 + (y2 - y1) * p + sag * 4 * p * (1 - p);
        return { transform: `translate(${x}px, ${y}px)`, opacity: 1 };
      };
      const frames = Array.from({ length: 13 }, (_, i) => at(i / 12));
      const move = el.animate(frames, { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
      signal.addEventListener('abort', () => move.cancel());
      await wait(ms);
    };
    const vanish = (el) => {
      for (const move of el.getAnimations()) move.cancel();
    };
    return { t: slide.t, wait, fly, vanish };
  };

  /* ---- ניווט ---- */
  let current = -1;
  let leaving;
  let slideStarted = 0;

  function go(index) {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    if (target === current) return;
    const before = slides[current];
    if (before) {
      leaving.abort();
      before.root.classList.remove('active');
      before.root.classList.toggle('gone', target > current);
      before.root.inert = true;
      before.leave?.(before.root);
    }
    current = target;
    const slide = slides[current];
    leaving = new AbortController();
    slide.root.classList.remove('gone');
    slide.root.classList.add('active');
    slide.root.inert = false;
    /* מי שביקשה פחות תנועה מקבלת את השקף הגמור */
    if (!calm.matches || slide.id === 'video')
      slide.enter?.(slide.root, contextFor(slide, leaving.signal)).catch((error) => {
        if (error.name !== 'AbortError') console.error(error);
      });

    const cells = [...progress.querySelectorAll('.hex')];
    cells.forEach((cell, i) => cell.classList.toggle('full', i <= current));
    const here = cells[Math.min(current, mainCount - 1)];
    progress.querySelector('.progress-bee').style.left =
      `${here.parentNode === progress ? cellLeft(here) : 0}px`;
    progress.classList.toggle('hidden', Boolean(slide.extra));
    sky.style.setProperty('--at', Math.min(current, mainCount));
    history.replaceState(null, '', `#${current + 1}`);
    slideStarted = elapsed();
    drawSpeaker();
  }
  const cellLeft = (cell) => {
    const zoom = scale;
    return (cell.getBoundingClientRect().left - progress.getBoundingClientRect().left) / zoom;
  };
  const move = (by) => {
    if (by > 0 && !running && banked === 0) startTimer();
    go(current + by);
  };

  /* ---- טיימר ---- */
  let running = false;
  let banked = 0;
  let since = 0;
  const elapsed = () => banked + (running ? performance.now() - since : 0);
  const startTimer = () => {
    running = true;
    since = performance.now();
  };
  const toggleTimer = () => {
    if (running) {
      banked = elapsed();
      running = false;
    } else startTimer();
    tick();
  };
  const resetTimer = () => {
    running = false;
    banked = 0;
    slideStarted = 0;
    tick();
  };
  const clock = (ms) => {
    const seconds = Math.floor(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  };

  /* ---- מסך דוברת: חלון נפרד למסך המחשב הנייד. אם הדפדפן חוסם אותו, שכבה מעל המצגת ---- */
  const words = texts.speaker;
  let speakerWindow = null;
  let speakerRoot = null;
  const speakerHtml = `
    <header><b data-el="count" dir="ltr"></b><span class="clock" data-el="total" dir="ltr"></span>
      <span class="slide-clock"><small>${words.slide}</small><b data-el="slide" dir="ltr"></b><small>${words.planned}</small><b data-el="planned" dir="ltr"></b></span>
      <button type="button" data-do="timer"></button><button type="button" data-do="reset">${words.reset}</button></header>
    <h1 data-el="name"></h1><p class="speech" data-el="speech"></p>
    <footer><span><small>${words.next}</small> <b data-el="next"></b></span><small>${words.keys}</small></footer>`;

  function mountSpeaker(root) {
    speakerRoot = root;
    root.className = 'speaker';
    root.innerHTML = speakerHtml;
    root.querySelector('[data-do="timer"]').addEventListener('click', toggleTimer);
    root.querySelector('[data-do="reset"]').addEventListener('click', resetTimer);
    drawSpeaker();
  }
  const closeSpeaker = () => {
    if (speakerWindow && !speakerWindow.closed) speakerWindow.close();
    speakerWindow = null;
    speakerRoot = null;
    overlay.hidden = true;
    overlay.innerHTML = '';
  };
  function toggleSpeaker() {
    if (speakerRoot && (!speakerWindow || !speakerWindow.closed)) {
      closeSpeaker();
      return;
    }
    speakerWindow = window.open('', 'beesafe-speaker', 'width=1100,height=760');
    if (!speakerWindow) {
      overlay.hidden = false;
      mountSpeaker(overlay);
      overlay.insertAdjacentHTML('beforeend', `<p class="blocked">${words.popupBlocked}</p>`);
      return;
    }
    const doc = speakerWindow.document;
    doc.documentElement.lang = lang;
    doc.documentElement.dir = texts.dir;
    doc.title = `${texts.title} – ${words.heading}`;
    const sheet = doc.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = new URL('deck.css', location.href).href;
    doc.head.replaceChildren(sheet);
    const root = doc.createElement('div');
    doc.body.className = 'speaker-page';
    doc.body.replaceChildren(root);
    doc.onkeydown = onKey;
    mountSpeaker(root);
  }
  addEventListener('pagehide', closeSpeaker);

  function drawSpeaker() {
    if (!speakerRoot) return;
    const set = (name, value) => {
      speakerRoot.querySelector(`[data-el="${name}"]`).textContent = value;
    };
    const slide = slides[current];
    set('count', slide.extra ? texts.appendix.label : `${current + 1} / ${mainCount}`);
    set('name', slide.name);
    set('speech', slide.speech);
    set('next', slides[current + 1]?.name ?? words.last);
    set('planned', slide.seconds ? clock(slide.seconds * 1000) : '–');
    tick();
  }
  function tick() {
    if (!speakerRoot) return;
    const slide = slides[current];
    const inSlide = elapsed() - slideStarted;
    speakerRoot.querySelector('[data-el="total"]').textContent = clock(elapsed());
    const mine = speakerRoot.querySelector('[data-el="slide"]');
    mine.textContent = clock(inSlide);
    mine.classList.toggle('late', Boolean(slide.seconds) && inSlide > slide.seconds * 1000);
    speakerRoot.querySelector('[data-do="timer"]').textContent = running ? words.pause : words.start;
  }
  setInterval(tick, 250);

  /* ---- מקלדת: לפי המקש הפיזי (code), כדי שזה יעבוד גם במקלדת בעברית ---- */
  function onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { code } = event;
    const onList = slides[current].id === 'questions';
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code);
    const actions = {
      ArrowLeft: () => move(texts.dir === 'rtl' ? 1 : -1),
      ArrowRight: () => move(texts.dir === 'rtl' ? -1 : 1),
      Space: () => move(1),
      PageDown: () => move(1),
      PageUp: () => move(-1),
      Home: () => go(0),
      End: () => go(mainCount - 1),
      KeyF: toggleFullscreen,
      KeyS: toggleSpeaker,
      KeyT: toggleTimer,
      KeyR: resetTimer,
      KeyQ: () => go(mainCount),
    };
    const action = digit && onList ? () => go(mainCount + (Number(digit[1]) || 10)) : actions[code];
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) action();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  }
  /* בשלב הלכידה, לפני שהסרטון או כפתור תופסים את המקש */
  addEventListener('keydown', onKey, true);

  stage.addEventListener('click', (event) => {
    const ask = event.target.closest('[data-ask]');
    if (ask) go(mainCount + 1 + Number(ask.dataset.ask));
    else if (event.target.closest('[data-back]')) go(mainCount);
    const bee = event.target.closest('.qb');
    if (bee) {
      bee.classList.remove('hop');
      void bee.getBoundingClientRect();
      bee.classList.add('hop');
    }
  });

  let idle;
  addEventListener('mousemove', () => {
    document.body.classList.remove('idle');
    clearTimeout(idle);
    idle = setTimeout(() => document.body.classList.add('idle'), 2500);
  });

  const asked = Number.parseInt(location.hash.slice(1), 10);
  document.fonts.ready.then(() => go(Number.isNaN(asked) ? 0 : asked - 1));
})();
