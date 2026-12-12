/* QueenB המלווה: דבורה צפה, צ'אט, רמזים ומצבי רוח. דורש queenb.js */
(function () {
  if (window.Buddy || !window.QB) return;
  const { $, esc, connectClaude } = Utils;
  const LINES = Content.queenb;
  const { safety } = LINES;
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  /* מספר השלב, כמו ש־stage-progress.js מקבל אותו (data-stage). 0 מחוץ לשלבים */
  const stage = +(document.querySelector('script[data-stage]')?.dataset.stage ?? 0);
  const where = stage
    ? `שלב ${stage} · ${SQU.STAGES[stage - 1].name}`
    : page === 'closet'
      ? 'הארון של QueenB'
      : 'המסלול שלי';
  const ss = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null');
      sessionStorage.setItem(k, JSON.stringify(v));
    } catch {
      return null;
    }
  };
  const unitTitle = () => window.SQU?.cur?.title || '';
  /* ===== סגנון ===== */
  const css = `.bd{position:fixed;z-index:45;bottom:16px;inset-inline-end:16px;width:78px;height:84px;border:0;background:none;padding:0;cursor:pointer;filter:drop-shadow(3px 4px 0 rgba(20,20,20,.25));transition:transform .15s}
.bd:hover{transform:translateY(-3px) rotate(-3deg)}.bd:focus-visible{outline:3px solid #26A396;outline-offset:4px;border-radius:50%}
.bd .dot{position:absolute;top:2px;inset-inline-start:0;width:18px;height:18px;border-radius:50%;background:#8A6EE8;border:1.5px solid var(--line);display:none}
.bd.ping .dot{display:block;animation:bdPing 1s infinite}
@keyframes bdPing{50%{transform:scale(1.25)}}
.bd-say{position:fixed;z-index:46;bottom:102px;inset-inline-end:16px;max-width:min(290px,76vw);background:#fff;color:#2D2545;border:1.5px solid var(--line);border-radius:16px;box-shadow:0 4px 0 var(--pop);padding:9px 13px;font:700 15px/1.4 Rubik,Nunito,system-ui,sans-serif;cursor:pointer;animation:bdIn .35s cubic-bezier(.2,1.5,.4,1)}
.bd-say::after{content:"";position:absolute;bottom:-11px;inset-inline-end:30px;width:16px;height:16px;background:#fff;border-bottom:1.5px solid var(--line);border-inline-end:1.5px solid var(--line);transform:rotate(45deg)}
.bd-say.hint{background:#FFFBEA}.bd-say.hint::after{background:#FFFBEA}
.bd-say b{display:block;font-size:12px;color:#C0124C}
.bd-say small{display:block;margin-top:4px;font-size:12px;color:#5F5A78}
@keyframes bdIn{from{transform:translateY(10px) scale(.9);opacity:0}}
.bdp{position:fixed;z-index:47;bottom:16px;inset-inline-end:16px;width:min(380px,calc(100vw - 24px));height:min(580px,calc(100vh - 110px));background:#fff;color:#2D2545;border:1.5px solid var(--line);border-radius:22px;box-shadow:var(--lift);display:none;flex-direction:column;overflow:hidden;font:16px/1.45 Rubik,Nunito,system-ui,sans-serif}
.bdp.on{display:flex;animation:bdUp .35s cubic-bezier(.2,1.3,.4,1)}
@keyframes bdUp{from{transform:translateY(24px);opacity:0}}
.bdp-h{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#FFD95A;border-bottom:1.5px solid var(--line)}
.bdp-h .av{width:46px;flex:none}
.bdp-h b{font-family:Fredoka,Rubik,Nunito,sans-serif;font-weight:600;font-size:21px;display:block;line-height:1.1}
.bdp-h small{font-size:12px;font-weight:700}
.bdp-x{margin-inline-start:auto;width:40px;height:40px;border:1.5px solid var(--line);border-radius:12px;background:#fff;font-size:20px;font-weight:800;cursor:pointer;color:#2D2545}
.bdp-m{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#FFFBEA}
.bm{max-width:86%;padding:8px 12px;border:1.5px solid var(--line);border-radius:16px;font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere}
.bm.q{align-self:flex-start;background:#fff;border-end-start-radius:4px}
.bm.me{align-self:flex-end;background:#A2EADF;border-end-end-radius:4px}
.bm.safe{background:#FFE3EC;border-color:#C0124C}
.bm .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.bm .acts a,.bm .acts button{border:1.5px solid var(--line);border-radius:10px;background:#fff;padding:4px 10px;font:700 14px Rubik,Nunito,sans-serif;text-decoration:none;color:#2D2545;cursor:pointer;min-height:36px;display:inline-flex;align-items:center}
.bm .acts .hot{background:var(--pink-strong);color:#fff}
.typing{align-self:flex-start;display:flex;gap:4px;padding:10px 12px;border:1.5px solid var(--line);border-radius:16px;background:#fff}
.typing i{width:7px;height:7px;border-radius:50%;background:var(--deep);animation:bdT 1s infinite}.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
@keyframes bdT{50%{transform:translateY(-4px);opacity:.4}}
.bdp-c{display:flex;gap:6px;overflow-x:auto;padding:8px 10px 2px;border-top:2px solid #eee;scrollbar-width:none}
.bdp-c button{flex:none;border:1.5px solid var(--line);border-radius:99px;background:#FFFBEA;padding:4px 12px;font:700 14px Rubik,Nunito,sans-serif;cursor:pointer;color:#2D2545;min-height:34px}
.bdp-f{display:flex;gap:8px;padding:8px 10px}
.bdp-f input{flex:1;min-width:0;border:1.5px solid var(--line);border-radius:14px;padding:8px 12px;font:16px Rubik,Nunito,sans-serif;color:#2D2545;background:#fff}
.bdp-f button{width:48px;border:1.5px solid var(--line);border-radius:14px;background:var(--pink-strong);color:#fff;cursor:pointer;box-shadow:0 2px 0 var(--pop);display:grid;place-items:center}
.bdp-f button svg{width:22px;height:22px;transform:scaleX(-1)}
.bdp-n{font-size:11px;color:#5F5A78;padding:0 12px 8px;text-align:center}
@media(max-width:700px){.bd{width:62px;height:68px}.bd-say{bottom:84px}.bdp{inset-inline:8px;width:auto;bottom:8px;height:min(78vh,600px)}}
@media(max-width:900px){html:not(.bd-docked) body{padding-bottom:104px}}
.bd-docked .bd{position:relative;inset:auto;flex:none;width:46px;height:50px}
.bd-docked .top>div:has(h1){flex:1 1 calc(100% - 134px)}
.bd-docked .bd-say{top:10px;bottom:auto;inset-inline-end:74px;max-width:calc(100vw - 156px)}.bd-docked .bd-say::after{display:none}
@media(prefers-reduced-motion:reduce){.bd,.bd-say,.bdp{animation:none!important;transition:none!important}}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.append(st);
  /* ===== הדבורה הצפה ===== */
  const bd = document.createElement('button');
  bd.type = 'button';
  bd.className = 'bd';
  bd.setAttribute('aria-label', 'לדבר עם QueenB');
  bd.innerHTML = '<span class="av"></span><span class="dot"></span>';
  /* בטלפון, בשלבים 2–4 המשחק ממלא את המסך: שם הדבורה יושבת בכותרת ולא צפה, כדי שלא תסתיר כפתורים.
   בשאר הדפים היא צפה, ויש רווח בתחתית הדף כדי שאפשר יהיה לגלול את התוכן מתחתיה החוצה. */
  const phone = matchMedia('(max-width: 700px)');
  const title = [2, 3, 4].includes(stage) && $('.top h1')?.parentElement;
  function place() {
    const docked = !!title && phone.matches;
    document.documentElement.classList.toggle('bd-docked', docked);
    if (docked) title.after(bd);
    else document.body.append(bd);
  }
  place();
  phone.addEventListener('change', place);
  const mood = 'happy';
  let moodT;
  function face(e) {
    bd.querySelector('.av').innerHTML = QB.svg({}, { expr: e || mood });
  }
  function setMood(e, ms) {
    clearTimeout(moodT);
    face(e);
    if (ms) moodT = setTimeout(() => face(mood), ms);
  }
  face();
  document.addEventListener('queenb', () => {
    face();
    const a = $('.bdp-h .av');
    if (a) a.innerHTML = QB.svg({}, { still: 1 });
  });
  bd.addEventListener('mouseenter', () => setMood('wink', 1200));
  let sayT;
  function say(text, o = {}) {
    document.querySelector('.bd-say')?.remove();
    clearTimeout(sayT);
    const b = document.createElement('div');
    b.className = 'bd-say' + (o.hint ? ' hint' : '');
    b.setAttribute('role', 'status');
    b.innerHTML =
      (o.title ? `<b>${esc(o.title)}</b>` : '') + esc(text) + (o.more ? `<small>${esc(o.more)}</small>` : '');
    b.onclick = () => {
      b.remove();
      open(o.ask);
    };
    document.body.append(b);
    setMood(o.expr || 'happy', o.ms || 5000);
    sayT = setTimeout(() => b.remove(), o.ms || 5000);
  }
  /* ===== ברכה לפי שעה ורצף, פעם בביקור ===== */
  function greet() {
    if (ss('bdGreet') === page) return;
    ss('bdGreet', page);
    const h = new Date().getHours(),
      s = QB.stats();
    const { morning, afternoon, evening, night, inStage, onStreak, other } = LINES.greetings;
    const greeting = h < 12 ? morning : h < 17 ? afternoon : h < 21 ? evening : night;
    const lines = stage ? inStage : s.streak >= 3 ? onStreak : other;
    const text = pickOne(lines).replace('{greeting}', greeting).replace('{days}', s.streak);
    setTimeout(() => say(text, { expr: h >= 21 ? 'sad' : 'joy', ms: 4800 }), 900);
  }
  /* ===== רמזים ===== */
  /* יחידה בתבנית (units.js): הרמזים מ־hints של השלב ביחידה, ובלעדיהם הרמזים הכלליים */
  const HL = window.UNIT
    ? (UNIT[SQU.STAGES[stage - 1]?.key]?.hints ?? LINES.otherUnits.hints[stage])
    : LINES.hints[page] || LINES.hints[stage];
  let miss = 0,
    hi = 0,
    idleT,
    lastHint = 0;
  function hint(force) {
    const L = HL;
    if (!L) return;
    if (!force && Date.now() - lastHint < 20000) return;
    lastHint = Date.now();
    say(L[hi++ % L.length], {
      hint: 1,
      title: 'רמז מ־QueenB',
      more: 'לחצי עליי לעוד עזרה',
      expr: 'think',
      ms: 7000,
      ask: 'רמז לשלב הזה',
    });
    miss = 0;
  }
  function idle() {
    clearTimeout(idleT);
    if (!stage) return;
    idleT = setTimeout(() => {
      const g = document.querySelector('.game.on,#game.on,.stage .on');
      if (g && !$('.bdp.on')) hint();
    }, 45000);
  }
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, idle, { passive: true }));
  idle();
  new MutationObserver((ms) => {
    for (const m of ms)
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1 || n.closest('.bd,.bd-say,.bdp')) continue;
        const c = n.className || '';
        if (typeof c !== 'string') continue;
        if (/\b(bad)\b/.test(c) && /\b(msg|cap)\b/.test(c)) {
          miss++;
          setMood('think', 2500);
          if (miss >= 2) hint();
        } else if (/\bgood\b/.test(c) && /\b(msg|cap)\b/.test(c)) {
          setMood('joy', 1800);
          if (Math.random() < 0.25)
            say(pickOne(LINES.praise), {
              expr: 'joy',
              ms: 1600,
            });
        }
      }
  }).observe(document.body, { childList: true, subtree: true });
  new MutationObserver((ms) => {
    for (const m of ms) {
      const c = m.target;
      if (
        !c.classList ||
        !c.classList.contains('cap') ||
        !c.classList.contains('on') ||
        c.classList.contains('bd')
      )
        continue;
      if (c.classList.contains('bad')) {
        miss++;
        setMood('think', 2500);
        if (miss >= 2) hint();
      } else if (c.classList.contains('good')) setMood('joy', 2000);
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });
  document.addEventListener('qb-end', () => {
    setMood('joy', 6000);
    say(LINES.stageFinished, { expr: 'joy', ms: 3500 });
  });
  /* ===== צ'אט ===== */
  const panel = document.createElement('section');
  panel.className = 'bdp';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', "צ'אט עם QueenB");
  panel.innerHTML = `<div class="bdp-h"><span class="av">${QB.svg({}, { still: 1 })}</span><span><b>QueenB</b><small>${esc(where)}</small></span><button type="button" class="bdp-x" aria-label="סגירה">×</button></div>
<div class="bdp-m" aria-live="polite"></div><div class="bdp-c"></div>
<form class="bdp-f"><input type="text" maxlength="300" placeholder="מה תרצי לשאול?" aria-label="הודעה ל־QueenB"><button type="submit" aria-label="שליחה"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></form>
<div class="bdp-n">QueenB היא דמות AI. השיחה לא נשמרת אצל אף אחד. אם משהו מטריד אותך, ספרי למבוגר שאת סומכת עליו.</div>`;
  document.body.append(panel);
  const M = panel.querySelector('.bdp-m'),
    IN = panel.querySelector('input');
  const hist = ss('bdHist') || [];
  function bubble(who, text, o = {}) {
    const d = document.createElement('div');
    d.className = 'bm ' + (who === 'me' ? 'me' : 'q') + (o.safe ? ' safe' : '');
    d.textContent = text;
    if (o.acts) {
      const a = document.createElement('div');
      a.className = 'acts';
      a.innerHTML = o.acts;
      d.append(a);
    }
    M.append(d);
    M.scrollTop = M.scrollHeight;
    return d;
  }
  function chips(L) {
    panel.querySelector('.bdp-c').innerHTML = (L || [])
      .slice(0, 4)
      .map((c) => `<button type="button">${esc(c)}</button>`)
      .join('');
  }
  const questions = LINES.suggestedQuestions;
  const BASECH = stage ? questions.inStage : page === 'closet' ? questions.closet : questions.other;
  function render() {
    M.innerHTML = '';
    if (!hist.length) {
      bubble('q', stage ? LINES.welcome.inStage : LINES.welcome.other);
      chips(BASECH);
    } else hist.forEach((h) => bubble(h.r === 'u' ? 'me' : 'q', h.t, { safe: h.s, acts: h.a }));
  }
  function open(ask) {
    panel.classList.add('on');
    bd.style.visibility = 'hidden';
    document.querySelector('.bd-say')?.remove();
    bd.classList.remove('ping');
    render();
    if (ask) send(ask);
    else setTimeout(() => IN.focus(), 60);
  }
  function close() {
    panel.classList.remove('on');
    bd.style.visibility = '';
    bd.focus();
  }
  bd.onclick = () => open();
  panel.querySelector('.bdp-x').onclick = close;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel.classList.contains('on')) close();
  });
  panel.querySelector('.bdp-c').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) send(b.textContent);
  });
  panel.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const t = IN.value.trim();
    if (!t) return;
    IN.value = '';
    send(t);
  });
  /* בטיחות: נבדק לפני כל קריאה ל־AI */
  const SAFE105 =
    '<a class="hot" href="tel:105">מוקד 105</a><button type="button" data-ask="איך מספרים למבוגר?">איך מספרים למבוגר?</button>';
  function guard(t) {
    const s = t.replace(/\s+/g, ' ');
    if (safety.selfHarm.words.some((w) => s.includes(w)))
      return {
        t: safety.selfHarm.reply,
        s: 1,
        a: '<a class="hot" href="tel:1201">ער"ן 1201</a><button type="button" data-ask="איך מספרים למבוגר?">איך מספרים למבוגר?</button>',
        e: 'sad',
      };
    if (safety.danger.words.some((w) => s.includes(w)))
      return {
        t: safety.danger.reply,
        s: 1,
        a: SAFE105,
        e: 'sad',
      };
    if (safety.personalInfo.patterns.some((r) => r.test(s)))
      return {
        t: safety.personalInfo.reply,
        e: 'think',
      };
    return null;
  }
  function canned(t) {
    const found = LINES.answers.find(({ pattern }) => pattern.test(t));
    if (!found) return LINES.noAnswer;
    if (!found.useStageHint) return found.answer;
    return HL ? HL[hi++ % HL.length] : LINES.noStageHint;
  }
  /* מתחברים פעם אחת, בשאלה הראשונה */
  let connection;
  const getAI = () => (connection ??= connectClaude('sample', 4000));
  function prompt(t) {
    const h = hist
      .slice(-8)
      .map((x) => (x.r === 'u' ? 'ילדה: ' : 'QueenB: ') + x.t)
      .join('\n');
    return `את QueenB, דבורה מצוירת חמודה שמלווה ילדות בגילאי 10 עד 14 באפליקציה ללימוד בטיחות ברשת. הילדה נמצאת עכשיו ב: ${where}${unitTitle() ? ' (יחידה: ' + unitTitle() + ')' : ''}.
כללים:
- עני בעברית פשוטה וחמה, בלשון נקבה, ב־1 עד 3 משפטים קצרים. בלי אימוג'י.
- דברי רק על בטיחות ברשת, על התנהגות טובה ברשת ועל המשחק. על נושא אחר, הסבירי בעדינות שזה לא התחום שלך והציעי לשאול מבוגר.
- לעולם אל תבקשי פרטים אישיים (שם מלא, כתובת, בית ספר, טלפון, תמונה). אם הילדה משתפת, עצרי והסבירי למה לא כדאי.
- בתוך שלב, תני רמז שמכוון לחשיבה, לעולם לא את התשובה עצמה.
- אם הילדה מתארת סכנה, פגיעה, איום או מצוקה: אל תנסי לפתור לבד. עודדי לספר עכשיו למבוגר שהיא סומכת עליו, והזכירי את מוקד 105.
- את לא תחליף לחברות או למבוגרים. כשמתאים, כווני לאנשים אמיתיים.
- שפה נקייה ומכבדת, מתאימה לקהל דתי. בלי תרבות פופ, סרטים או ידוענים. בלי תוכן רומנטי.
השיחה עד עכשיו:
${h}
ילדה: ${t}
החזירי JSON בלבד: {"reply":"התשובה שלך","mood":"happy|joy|wink|think|sad","chips":["עד 3 שאלות המשך קצרות שהילדה אולי תרצה לשאול"]}`;
  }
  async function send(t) {
    hist.push({ r: 'u', t });
    bubble('me', t);
    chips([]);
    const g = guard(t);
    if (g) {
      hist.push({ r: 'q', t: g.t, s: g.s, a: g.a });
      bubble('q', g.t, { safe: g.s, acts: g.a });
      face(g.e);
      setTimeout(() => face(), 4000);
      ss('bdHist', hist.slice(-20));
      chips(g.s ? questions.afterSafetyReply : BASECH);
      return;
    }
    const ty = document.createElement('div');
    ty.className = 'typing';
    ty.innerHTML = '<i></i><i></i><i></i>';
    M.append(ty);
    M.scrollTop = M.scrollHeight;
    let reply = null,
      ch = null,
      md = 'happy';
    const ai = await getAI();
    if (ai) {
      try {
        const r = await ai.json(prompt(t), { modelTier: 'default' });
        if (r && typeof r.reply === 'string' && r.reply.trim()) {
          reply = r.reply.trim().slice(0, 600);
          ch = Array.isArray(r.chips)
            ? r.chips.filter((x) => typeof x === 'string').map((x) => x.slice(0, 60))
            : null;
          md = ['happy', 'joy', 'wink', 'think', 'sad'].includes(r.mood) ? r.mood : 'happy';
        }
      } catch (error) {
        console.warn('Claude could not reply, using a prepared answer:', error);
      }
    }
    if (!reply) {
      await new Promise((r) => setTimeout(r, 700));
      reply = canned(t);
    }
    ty.remove();
    hist.push({ r: 'q', t: reply });
    bubble('q', reply);
    face(md);
    setTimeout(() => face(), 3500);
    chips(ch && ch.length ? ch : BASECH);
    ss('bdHist', hist.slice(-20));
  }
  M.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ask]');
    if (b) send(b.dataset.ask);
  });
  window.Buddy = { say, hint: () => hint(true), open, mood: setMood };
  greet();
})();
