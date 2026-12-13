(() => {
  const { esc } = Utils;
  const { stageOpenings, stageEndings, otherUnits } = Content.queenb;
  const me = document.currentScript,
    ROOT = new URL('../../', me.src).href,
    n = +me.dataset.stage,
    end = document.querySelector(me.dataset.end);
  const top = document.querySelector('.top');
  if (top) {
    const a = document.createElement('a');
    a.href = ROOT + 'index.html';
    a.className = 'icon-btn';
    a.setAttribute('aria-label', I18n.t('common.backToMap'));
    a.title = I18n.t('common.backToMap');
    a.style.color = 'inherit';
    a.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>';
    top.prepend(a);
  }
  /* הכפתור לשלב הבא (data-next-stage): הקישור והטקסט מרשימת השלבים. הקישור שכתוב ב־HTML נשאר אם אין שלב הבא */
  const next = SQU.nextStage(n);
  if (next)
    document.querySelectorAll('a[data-next-stage]').forEach((a) => {
      a.href = next.page;
      a.textContent = I18n.t('progress.toNextStage', { n: next.n, name: next.name });
    });
  function addMapLink() {
    const box = SQU.isLastStage(n) ? document.querySelector('#certBtns') : end.querySelector('.done');
    if (!box || box.querySelector('.tomap')) return;
    const a = document.createElement('a');
    a.className = 'btn alt tomap';
    a.href = ROOT + 'index.html';
    a.textContent = I18n.t('common.backToMap');
    box.append(a);
  }
  /* ===== QueenB בפתיחה ובסיום ===== */
  const whenQB = (cb) => {
    if (window.QB) return cb();
    let sc = document.querySelector('script[data-qb]');
    if (!sc) {
      sc = document.createElement('script');
      sc.src = ROOT + 'js/shared/queenb.js';
      sc.dataset.qb = 1;
      document.head.append(sc);
    }
    sc.addEventListener('load', cb);
  };
  const qbCss = `.qbb{display:flex;align-items:center;gap:12px;margin:0 0 14px}.qbb-bee{width:86px;flex:none}
.qbb-say{position:relative;background:#FFFBEA;color:#2D2545;border:1.5px solid var(--line);border-radius:16px;padding:8px 14px;font-weight:800;font-size:16px;box-shadow:0 3px 0 var(--pop);text-align:start;animation:qbSay .4s cubic-bezier(.2,1.5,.4,1) both}
.qbb-say::before{content:"";position:absolute;top:50%;inset-inline-start:-10px;width:14px;height:14px;background:#FFFBEA;border-bottom:1.5px solid var(--line);border-inline-start:1.5px solid var(--line);transform:translateY(-50%) rotate(45deg)}
.qbb.qbe{justify-content:center}.qbb.qbe .qbb-bee{width:104px}
@keyframes qbSay{from{transform:scale(.8);opacity:0}}
.qbu{position:fixed;inset:0;z-index:60;background:rgba(20,20,20,.55);display:grid;place-items:center;padding:16px;animation:qbF .25s}
@keyframes qbF{from{opacity:0}}
.qbu .card{position:relative;width:min(400px,100%);background:#fff;color:#2D2545;border:1.5px solid var(--line);border-radius:22px;box-shadow:var(--lift);padding:20px 18px 18px;text-align:center;animation:qbP .5s cubic-bezier(.2,1.5,.4,1);overflow:hidden}
@keyframes qbP{from{transform:scale(.7) rotate(-4deg);opacity:0}}
.qbu .rays{position:absolute;inset:-40%;background:repeating-conic-gradient(#FFD95A 0 10deg,#FFFBEA 10deg 20deg);opacity:.35;animation:qbR 12s linear infinite;z-index:0}
@keyframes qbR{to{transform:rotate(360deg)}}
.qbu .card>*:not(.rays){position:relative;z-index:1}
.qbu .k{display:inline-block;background:var(--pink-strong);color:#fff;border:1.5px solid var(--line);border-radius:99px;padding:1px 12px;font-weight:800;font-size:13px}
.qbu h3{font-family:Fredoka,Rubik,Nunito,sans-serif;font-weight:600;font-size:30px;margin:8px 0 2px}
.qbu .nm{font-weight:800;font-size:18px}
.qbu .pv{width:170px;margin:4px auto}
.qbu .more{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0 2px}
.qbu .more span{font-size:13px;font-weight:700;background:#FFFBEA;border:1.5px solid var(--line);border-radius:99px;padding:0 10px}
.qbu .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.qbu .b{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:8px 16px;border:1.5px solid var(--line);border-radius:14px;font:800 16px Rubik,Nunito,sans-serif;box-shadow:0 3px 0 var(--pop);text-decoration:none;cursor:pointer;background:#fff;color:#2D2545}
.qbu .b.p{background:var(--pink-strong);color:#fff}`;
  const sty = document.createElement('style');
  sty.textContent = qbCss;
  document.head.append(sty);
  function qbBrief() {
    const b = document.querySelector('#brief');
    if (!b || b.querySelector('.qbb')) return;
    const d = document.createElement('div');
    d.className = 'qbb';
    /* ביחידה בתבנית (units.js) יש לחלק מהשלבים פתיחה כללית יותר */
    const opening = (window.UNIT && otherUnits.stageOpenings[n]) || stageOpenings[n];
    d.innerHTML = `<span class="qbb-bee">${QB.svg({}, { expr: 'happy' })}</span><span class="qbb-say">${opening}</span>`;
    b.prepend(d);
  }
  function qbEnd() {
    if (!end) return;
    end.querySelector('.qbb')?.remove();
    const stars = end.querySelectorAll('#stars .on').length,
      tier = stars >= 3 ? 0 : stars === 1 ? 2 : 1,
      L = [stageEndings.threeStars, stageEndings.twoStars, stageEndings.oneStar][tier],
      d = document.createElement('div');
    d.className = 'qbb qbe';
    d.innerHTML = `<span class="qbb-bee">${QB.svg({}, { expr: tier === 0 ? 'joy' : tier === 1 ? 'wink' : 'happy' })}</span><span class="qbb-say">${L[Math.floor(Math.random() * L.length)]}</span>`;
    end.prepend(d);
  }
  function qbUnlocks(st0, st1) {
    const nw = [];
    Object.entries(QB.ITEMS).forEach(([slot, L]) =>
      L.forEach((it) => {
        if (it.req && !QB.earned(it, st0) && QB.earned(it, st1)) nw.push([slot, it]);
      }),
    );
    if (!nw.length) return;
    const [slot, it] = nw[0],
      o = document.createElement('div');
    o.className = 'qbu';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', I18n.t('progress.unlocked.label'));
    o.innerHTML = `<div class="card"><div class="rays"></div><span class="k">${esc(I18n.t('progress.unlocked.title', { count: nw.length }))}</span><h3>${esc(I18n.t('progress.unlocked.item', { item: it.n }))}</h3><div class="pv">${QB.svg({ [slot]: it.id }, { expr: 'joy' })}</div>${
      nw.length > 1
        ? `<div class="more">${nw
            .slice(1, 6)
            .map(([, item]) => `<span>${esc(item.n)}</span>`)
            .join(
              '',
            )}${nw.length > 6 ? `<span>${esc(I18n.t('progress.unlocked.more', { count: nw.length - 6 }))}</span>` : ''}</div>`
        : ''
    }<div class="row"><button type="button" class="b p" data-wear>${esc(I18n.t('progress.unlocked.wear'))}</button><a class="b" href="${ROOT}pages/student/closet.html">${esc(I18n.t('progress.unlocked.toCloset'))}</a><button type="button" class="b" data-x>${esc(I18n.t('progress.unlocked.later'))}</button></div></div>`;
    document.body.append(o);
    Sound.melody([523, 659, 784, 1046, 1318], 90, (f) => Sound.tone(f, 0.2, 'triangle', 0.08));
    const close = () => o.remove();
    o.querySelector('[data-x]').onclick = close;
    o.addEventListener('click', (e) => {
      if (e.target === o) close();
    });
    o.querySelector('[data-wear]').onclick = () => {
      QB.set({ [slot]: it.id });
      const pv = end && end.querySelector('.qbb-bee');
      if (pv) pv.innerHTML = QB.svg({}, { expr: 'joy' });
      close();
    };
    setTimeout(() => o.querySelector('[data-wear]').focus(), 60);
    document.addEventListener('keydown', function k(e) {
      if (e.key === 'Escape') {
        close();
        document.removeEventListener('keydown', k);
      }
    });
  }
  whenQB(() => {
    qbBrief();
    if (!window.Buddy && !document.querySelector('script[data-bd]')) {
      const b = document.createElement('script');
      b.src = ROOT + 'js/shared/buddy.js';
      b.dataset.bd = 1;
      document.head.append(b);
    }
  });
  /* שומר את הניקוד הטוב ביותר בשלב, ומציג פריטים של QueenB שנפתחו בזכותו.
   נקרא אוטומטית בסיום השלב. שלב שממשיך לתת ניקוד אחרי הסיום קורא ל-StageProgress.saveXp בעצמו. */
  function saveXp(xp) {
    const statsBefore = window.QB?.stats();
    const unitId = window.SQU?.curId() || 'stranger';
    const saved = Utils.readProgress();
    saved.prog ??= {};
    saved.prog[unitId] ??= {};
    saved.prog[unitId][n] = Math.max(saved.prog[unitId][n] || 0, xp);
    Utils.saveProgress(saved);
    if (!statsBefore) return;
    const statsAfter = window.QB.stats();
    setTimeout(() => qbUnlocks(statsBefore, statsAfter), 1600);
  }
  window.StageProgress = { saveXp };
  let fired = false;
  if (end)
    new MutationObserver(() => {
      const on = end.classList.contains('on');
      if (on && !fired) {
        fired = true;
        const badge = document.querySelector('#xp');
        /* data-xp = המספר עצמו (showXp). שלב 3 כותב רק טקסט, ולכן קוראים גם אותו */
        saveXp(Number(badge?.dataset.xp ?? parseInt(badge?.textContent, 10)) || 0);
        addMapLink();
        document.dispatchEvent(new Event('qb-end'));
        whenQB(() => setTimeout(qbEnd, 350));
      }
      if (!on) fired = false;
    }).observe(end, { attributes: true, attributeFilter: ['class'] });
})();
