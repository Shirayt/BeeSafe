(() => {
  'use strict';

  const { $, esc, connectClaude, showXp, setUpModeButtons, shuffle, throwConfetti } = Utils;
  const { chirp: tone, melody } = Sound;
  /* ===== תוכן השלב: מתחלף בין נושאים. המנוע למטה קבוע. ===== */
  let { pairs: PAIRS, skills: SKILLS } = Content.stage5;
  const UNIT_TITLE = SQU.cur.title,
    APP = 'BeeSafe';
  const CFG = { easy: { secs: 90, peek: 1 }, hard: { secs: 75, peek: 0 } };
  /* יחידה בתבנית (units.js): הזוגות מ־s5 שלה. הזוגות 7–8 רק במצב אתגר */
  if (window.UNIT) {
    const U = window.UNIT;
    PAIRS = U.s5.pairs.slice(0, SQU.LIMITS.pairs[1]).map(({ situation, response, lesson, stage }, i) => ({
      situation,
      response,
      lesson: lesson ?? `${situation}: ${response}`,
      stage,
      hardOnly: i >= 6,
    }));
    SKILLS = U.s5.skills ?? Content.stage5.otherUnits.skills;
  }
  document.querySelector('#cert h2').textContent = I18n.t('stage5.cert.finished', { title: UNIT_TITLE });
  /* ===== מנוע השלב ===== */
  let mode = 'easy',
    S,
    raf;
  function xp(d) {
    S.xp = Math.max(0, S.xp + d);
    showXp(S.xp);
  }

  function deal() {
    const ps = PAIRS.filter((p) => mode === 'hard' || !p.hardOnly);
    S.total = ps.length;
    const cards = shuffle(
      ps.flatMap((p, i) => [
        { id: i, k: 's', t: p.situation },
        { id: i, k: 'r', t: p.response },
      ]),
    );
    S.ps = ps;
    $('#grid').innerHTML = cards
      .map(
        (c, n) =>
          `<button type="button" class="mc" data-id="${c.id}" data-n="${n}" aria-label="${esc(I18n.t('stage5.card.label', { n: n + 1 }))}"><span class="in"><span class="face back"><b>?</b></span><span class="face front ${c.k}"><small>${esc(c.k === 's' ? I18n.t('stage5.card.situation') : I18n.t('stage5.card.response'))}</small><q>${esc(c.t)}</q></span></span></button>`,
      )
      .join('');
    $('#learn').innerHTML = ps.map(() => '<li>?</li>').join('');
    pairsTxt();
  }
  function pairsTxt() {
    $('#pairs').textContent = I18n.t('stage5.hud.pairs', { found: S.found, total: S.total });
  }
  /* קורא מסך לא רואה שהקלף התהפך, אז שם הקלף מתעדכן לפי מה שגלוי */
  const cardText = (b) => `${b.querySelector('small').textContent}: ${b.querySelector('q').textContent}`;
  function nameCard(b, extra) {
    const label = I18n.t('stage5.card.label', { n: +b.dataset.n + 1 });
    b.setAttribute('aria-label', extra ? I18n.t('stage5.card.labelWith', { label, extra }) : label);
  }
  function announce(text) {
    $('#live').textContent = text;
  }
  function flip(b) {
    if (S.lock || b.classList.contains('up') || b.classList.contains('got')) return;
    b.classList.add('up');
    tone(500 + S.open.length * 120, 0.06);
    S.open.push(b);
    nameCard(b, cardText(b));
    if (S.open.length < 2) return announce(cardText(b));
    const [a, c] = S.open;
    S.lock = true;
    S.tries++;
    if (a.dataset.id === c.dataset.id && a !== c) {
      setTimeout(() => {
        a.classList.add('got');
        c.classList.add('got');
        [a, c].forEach((card) => nameCard(card, I18n.t('stage5.card.matched', { text: cardText(card) })));
        S.open = [];
        S.lock = false;
        S.found++;
        S.streak++;
        const p = S.ps[+a.dataset.id],
          li = $('#learn').children[S.found - 1];
        li.className = 'full';
        li.innerHTML = `${p.stage ? `<em>${esc(I18n.t('stage5.learn.stage', { n: p.stage }))}</em>` : ''}${esc(p.lesson)}`;
        announce(I18n.t('stage5.announce.match', { card: cardText(c), lesson: p.lesson }));
        const g = 15 * (S.streak > 1 ? 2 : 1);
        xp(g);
        melody([660, 880, 1100], 70, (f) => tone(f, 0.12));
        if (S.streak > 1) {
          const cb = $('#combo');
          cb.textContent = I18n.t('stage5.hud.streak', { count: S.streak });
          cb.classList.remove('on');
          void cb.offsetWidth;
          cb.classList.add('on');
        }
        pairsTxt();
        if (S.found === S.total) setTimeout(win, 900);
      }, 380);
    } else {
      S.streak = 0;
      $('#combo').classList.remove('on');
      setTimeout(() => {
        a.classList.add('no');
        c.classList.add('no');
        announce(I18n.t('stage5.announce.noMatch', { card: cardText(c) }));
        tone(220, 0.18, 'sawtooth');
      }, 420);
      setTimeout(() => {
        a.classList.remove('up', 'no');
        c.classList.remove('up', 'no');
        [a, c].forEach((card) => nameCard(card));
        S.open = [];
        S.lock = false;
      }, 1100);
    }
  }
  function tick(now) {
    if (!S.clockOn) return;
    const left = Math.max(0, S.tEnd - now),
      s = Math.ceil(left / 1000);
    $('#secs').textContent = s;
    $('#clock').setAttribute('aria-valuenow', s);
    $('#clockFill').style.transform = `scaleX(${left / (CFG[mode].secs * 1000)})`;
    $('#clock').classList.toggle('low', s <= 10);
    if (left <= 0) {
      S.clockOn = false;
      S.timeUp = true;
      $('#timeup').classList.add('on');
      S.focusBefore = document.activeElement;
      $('#cont').focus();
      tone(200, 0.5, 'sawtooth');
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function win() {
    S.clockOn = false;
    cancelAnimationFrame(raf);
    const left = S.timeUp ? 0 : Math.max(0, Math.ceil((S.tEnd - performance.now()) / 1000));
    if (left) xp(left);
    $('[data-stage-path] [data-current]').className = 'done';
    $('#game').classList.remove('on');
    $('#cert').classList.add('on');
    $('#certSub').textContent = left
      ? I18n.t('stage5.cert.resultWithTime', { pairs: S.total, tries: S.tries, count: left })
      : I18n.t('stage5.cert.result', { pairs: S.total, tries: S.tries });
    melody([523, 659, 784, 1046, 1318], 120, (f) => tone(f, 0.25));
    throwConfetti();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => $('#name').focus(), 400);
  }

  /* --- תעודה --- */
  function rr(x, y, w, h, r, ctx) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function boxp(x, y, w, h, r, fill, ctx, sh) {
    ctx.fillStyle = '#2D2545';
    if (sh !== 0) {
      rr(x + (sh || 12), y + (sh || 12), w, h, r, ctx);
      ctx.fill();
    }
    rr(x, y, w, h, r, ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2D2545';
    ctx.stroke();
  }
  async function drawCert(name) {
    try {
      await document.fonts.ready;
      /* טקסט מהתעודה, כדי שהדפדפן יטען את הגופן של האותיות שהקנבס יצייר */
      const sample = `${I18n.t('stage5.cert.title')} ${name}`;
      await document.fonts.load('600 80px Fredoka', sample);
      await document.fonts.load('700 30px Rubik', sample);
    } catch {
      /* אם הגופן לא נטען, הדפדפן מצייר בגופן חלופי */
    }
    const cv = $('#cv'),
      ctx = cv.getContext('2d'),
      W = 1600,
      H = 1130,
      T = 'Fredoka,Rubik,Nunito,sans-serif',
      R = 'Rubik,Nunito,sans-serif';
    /* מקום אופקי לפי כיוון הקריאה: x = המרחק מהצד שבו מתחילים לקרוא (start) או מהצד השני (end).
       בעברית start הוא הצד הימני */
    const rtl = I18n.dir === 'rtl',
      fromStart = (x) => (rtl ? W - x : x),
      fromEnd = (x) => (rtl ? x : W - x);
    ctx.direction = I18n.dir;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD95A';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(20,20,20,.12)';
    for (let x = 12; x < W; x += 30)
      for (let y = 12; y < H; y += 30) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, 7);
        ctx.fill();
      }
    boxp(70, 60, W - 160, H - 150, 34, '#fff', ctx, 16);
    ctx.save();
    ctx.translate(fromStart(250), 150);
    ctx.rotate(-0.06);
    boxp(-170, -42, 340, 84, 16, '#26A396', ctx, 6);
    ctx.fillStyle = '#fff';
    ctx.font = `600 40px ${T}`;
    ctx.fillText(APP, 0, 2);
    ctx.restore();
    ctx.fillStyle = '#2D2545';
    ctx.font = `600 104px ${T}`;
    ctx.fillText(I18n.t('stage5.cert.title'), W / 2, 250);
    ctx.font = `500 34px ${R}`;
    ctx.fillStyle = '#5F5A78';
    ctx.fillText(I18n.t('stage5.cert.certify'), W / 2, 350);
    ctx.fillStyle = '#8A6EE8';
    ctx.font = `600 120px ${T}`;
    ctx.fillText(name, W / 2, 455);
    const nw = Math.min(900, ctx.measureText(name).width + 120);
    ctx.fillStyle = '#2D2545';
    ctx.fillRect(W / 2 - nw / 2, 525, nw, 8);
    ctx.font = `500 36px ${R}`;
    ctx.fillStyle = '#2D2545';
    ctx.fillText(I18n.t('stage5.cert.completed', { count: SQU.STAGE_COUNT, unit: UNIT_TITLE }), W / 2, 600);
    const cols = ['#FFD95A', '#E4DBFF', '#CFF5EE', '#A2EADF'],
      cw = 330,
      gap = 22,
      tot = cw * 4 + gap * 3;
    SKILLS.forEach((s, i) => {
      /* הכישור הראשון בצד שבו מתחילים לקרוא. x = הצד השמאלי של הקופסה */
      const x = rtl ? W / 2 + tot / 2 - cw - i * (cw + gap) : W / 2 - tot / 2 + i * (cw + gap);
      boxp(x, 650, cw, 92, 20, cols[i], ctx, 8);
      ctx.fillStyle = '#2D2545';
      ctx.font = `700 27px ${R}`;
      ctx.fillText(s, x + cw / 2, 697);
    });
    const d = new Date(),
      ds = I18n.formatDate(d, { day: 'numeric', month: 'numeric', year: 'numeric' });
    ctx.font = `500 30px ${R}`;
    ctx.fillStyle = '#5F5A78';
    ctx.textAlign = 'start';
    ctx.fillText(I18n.t('stage5.cert.date', { date: ds }), fromStart(170), 885);
    ctx.fillText(I18n.t('stage5.cert.xp', { xp: S.xp }), fromStart(170), 935);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(fromEnd(300), 905);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#2D2545';
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2,
        r = i % 2 ? 118 : 132;
      ctx.lineTo(Math.cos(a) * r + 8, Math.sin(a) * r + 8);
    }
    ctx.fill();
    ctx.fillStyle = '#8A6EE8';
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2,
        r = i % 2 ? 118 : 132;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2D2545';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, 7);
    ctx.fillStyle = '#FFD95A';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2D2545';
    ctx.font = `600 58px ${T}`;
    ctx.fillText(`${SQU.STAGE_COUNT}/${SQU.STAGE_COUNT}`, 0, -14);
    ctx.font = `700 24px ${R}`;
    ctx.fillText(I18n.t('stage5.cert.stages'), 0, 36);
    ctx.restore();
    ctx.font = `700 22px ${R}`;
    ctx.fillStyle = '#7D7896';
    ctx.fillText(I18n.t('stage5.cert.demo'), W / 2, 1010);
  }
  function startCert(e) {
    e.preventDefault();
    const n = $('#name').value.trim();
    if (!n) {
      $('#err').textContent = I18n.t('stage5.cert.nameNeeded');
      $('#name').focus();
      tone(220, 0.15, 'sawtooth');
      return;
    }
    $('#err').textContent = '';
    drawCert(n).then(() => {
      $('#cwrap').classList.add('on');
      $('#certBtns').hidden = false;
      $('#nameform').querySelector('.btn').textContent = I18n.t('stage5.cert.updateName');
      tone(880, 0.15);
      setTimeout(() => tone(1320, 0.25), 120);
    });
  }
  let DL = null;
  connectClaude('downloads').then((downloads) => {
    DL = downloads;
  });
  function fallback() {
    const saved = $('#saved');
    let img = saved.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.alt = I18n.t('stage5.cert.imageAlt');
      saved.append(img);
    }
    img.src = $('#cv').toDataURL('image/png');
    saved.classList.add('on');
  }
  function download() {
    tone(700, 0.1);
    const fn = `${I18n.t('stage5.cert.fileName', { name: $('#name').value.trim() || 'BeeSafe' })}.png`;
    if (!DL) return fallback();
    $('#cv').toBlob(async (b) => {
      try {
        await DL.save({ filename: fn, data: b });
      } catch (error) {
        console.warn('Could not download the certificate, showing the image:', error);
        fallback();
      }
    }, 'image/png');
  }
  function start() {
    S = {
      open: [],
      lock: false,
      found: 0,
      total: 0,
      tries: 0,
      streak: 0,
      xp: 0,
      clockOn: false,
      timeUp: false,
    };
    xp(0);
    $('[data-stage-path] [data-current]').className = 'on';
    $('#brief').style.display = 'none';
    $('#cert').classList.remove('on');
    $('#cwrap').classList.remove('on');
    $('#saved').classList.remove('on');
    $('#certBtns').hidden = true;
    $('#timeup').classList.remove('on');
    $('#game').classList.add('on');
    $('#combo').classList.remove('on');
    const secs = CFG[mode].secs;
    $('#clock').removeAttribute('aria-valuetext');
    $('#clock').setAttribute('aria-valuemax', secs);
    $('#clock').setAttribute('aria-valuenow', secs);
    announce('');
    deal();
    const go = () => {
      S.tEnd = performance.now() + CFG[mode].secs * 1000;
      S.clockOn = true;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    if (CFG[mode].peek) {
      S.lock = true;
      const all = [...document.querySelectorAll('.mc')];
      const peek = (b) => {
        b.classList.add('up');
        nameCard(b, cardText(b));
      };
      setTimeout(() => all.forEach((b, i) => setTimeout(() => peek(b), i * 40)), 300);
      setTimeout(() => {
        all.forEach((b) => {
          b.classList.remove('up');
          nameCard(b);
        });
        S.lock = false;
        go();
      }, 2600);
    } else go();
    tone(440, 0.1);
  }
  setUpModeButtons((picked) => {
    mode = picked;
    tone(600, 0.06);
  });
  $('#go').onclick = start;
  $('#again').onclick = start;
  $('#grid').addEventListener('click', (e) => {
    const b = e.target.closest('.mc');
    if (b) flip(b);
  });
  $('#cont').onclick = () => {
    $('#timeup').classList.remove('on');
    $('#secs').textContent = '∞';
    $('#clock').removeAttribute('aria-valuenow');
    $('#clock').setAttribute('aria-valuetext', I18n.t('stage5.hud.noClock'));
    S.focusBefore?.focus();
    $('#clockFill').style.transform = 'scaleX(0)';
  };
  $('#nameform').addEventListener('submit', startCert);
  $('#dl').onclick = download;
  Sound.setUpMuteButton($('#snd'));
})();
