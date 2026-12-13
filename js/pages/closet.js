(() => {
  'use strict';

  const { $, esc, save, showToast } = Utils;
  const { closet: LINES } = Content.queenb;
  const TABS = QB.SLOTS;
  const LOCK =
    '<svg viewBox="0 0 24 24" fill="none" stroke="#FFD95A" stroke-width="2.6"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  let tab = 'color',
    b = QB.get();
  const st = QB.stats();
  function bee(pop, expr) {
    $('#mir').innerHTML = QB.svg(b, { expr: expr || 'happy' });
    if (pop) {
      const s = $('#mir .qb');
      s.classList.add('pop');
    }
  }
  const allSpecial = () =>
    Object.values(QB.ITEMS)
      .flat()
      .filter((i) => i.req);
  function head() {
    const all = allSpecial(),
      op = all.filter((i) => QB.unlocked(i, st)).length;
    $('#xpl').innerHTML =
      `<span dir="ltr">${esc(I18n.t('common.xp', { xp: st.xp }))}</span><span>${esc(I18n.t('closet.stats.certificates', { count: st.cert }))}</span><span>${esc(I18n.t('closet.stats.streak', { count: st.streak }))}</span><span style="background:var(--yel)">${esc(I18n.t('closet.stats.special', { open: op, total: all.length }))}</span>`;
    const nx = all
      .filter((i) => !QB.unlocked(i, st) && i.req.xp != null)
      .sort((a, c) => a.req.xp - c.req.xp)[0];
    $('#nextu').innerHTML = nx
      ? `${I18n.tHtml('closet.nextHtml', { xp: nx.req.xp - st.xp, item: nx.n })}<div class="bar"><i style="width:${Math.min(100, (st.xp / nx.req.xp) * 100)}%"></i></div>`
      : esc(I18n.t('closet.allOpen'));
    $('#demoAll').setAttribute('aria-pressed', QB.demoAll());
    save('sqSeen', op);
  }
  function tabs() {
    $('#tabs').innerHTML = TABS.map(([k, n]) => {
      const L = QB.ITEMS[k],
        u = L.filter((i) => QB.unlocked(i, st)).length;
      return `<button type="button" class="tab" role="tab" data-t="${k}" aria-selected="${k === tab}">${esc(n)}<small>${u}/${L.length}</small></button>`;
    }).join('');
  }
  function panel() {
    const L = QB.ITEMS[tab],
      crop = QB.CROP[tab] ? tab : null;
    $('#panel').innerHTML = `<div class="grid">${L.map((i) => {
      const u = QB.unlocked(i, st),
        on = b[tab] === i.id;
      return `<button type="button" class="cell ${u ? '' : 'lock'}" data-s="${tab}" data-i="${i.id}" aria-pressed="${on}">${u && i.req ? `<span class="nw">${esc(I18n.t('closet.item.special'))}</span>` : ''}<span class="pv ${crop ? 'crop' : ''}">${QB.svg(Object.assign({}, b, { [tab]: i.id }), { still: 1, crop })}</span>${u ? '' : `<span class="lk">${LOCK}</span>`}${esc(i.n)}${u ? '' : `<small>${esc(QB.reqText(i))}</small><span class="visually-hidden">${esc(I18n.t('closet.item.locked'))}</span>`}</button>`;
    }).join('')}</div>`;
  }
  function say(k) {
    const L = LINES[k] || LINES.head;
    $('#say').textContent = L[Math.floor(Math.random() * L.length)];
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t) {
      tab = t.dataset.t;
      tabs();
      panel();
      t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      return;
    }
    const it = e.target.closest('[data-i]');
    if (it) {
      const i = QB.ITEMS[it.dataset.s].find((x) => x.id === it.dataset.i);
      if (!QB.unlocked(i, st)) {
        bee(false, 'think');
        $('#say').textContent = I18n.t('closet.item.lockedSay', { unlock: QB.reqText(i) });
        it.animate(
          [{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }],
          { duration: 260 },
        );
        return;
      }
      b = QB.set({ [it.dataset.s]: i.id });
      panel();
      bee(true, ['eyes', 'lashes'].includes(it.dataset.s) ? 'happy' : i.id === 'none' ? 'happy' : 'wink');
      say(it.dataset.s);
    }
  });
  $('#rnd').onclick = () => {
    const r = (a) => a[Math.floor(Math.random() * a.length)],
      o = {};
    TABS.forEach(([k]) => (o[k] = r(QB.ITEMS[k].filter((i) => QB.unlocked(i, st))).id));
    b = QB.set(o);
    panel();
    bee(true, 'joy');
    $('#say').textContent = I18n.t('closet.surpriseSay');
  };
  $('#demoAll').onclick = () => {
    QB.demoAll(!QB.demoAll());
    tabs();
    panel();
    head();
    showToast(QB.demoAll() ? I18n.t('closet.demo.allOpen') : I18n.t('closet.demo.byXp'));
  };
  $('#hbee').innerHTML = QB.svg({}, { still: 1 });
  document.addEventListener('queenb', () => ($('#hbee').innerHTML = QB.svg({}, { still: 1 })));
  $('#streak').textContent = st.streak;
  $('#streakDays').textContent = I18n.t('common.stats.days', { count: st.streak });
  $('#total').textContent = I18n.formatNumber(st.xp);
  $('#certs').textContent = st.cert;
  tabs();
  panel();
  bee(false);
  head();
})();
