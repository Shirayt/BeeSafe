(() => {
  'use strict';

  const { $, esc, imageUrl } = Utils;
  /* צלילי השלב, בעוצמה שלו. ההשתקה משותפת לכל הצלילים, גם של QueenB */
  const tone = (f, d, type = 'triangle', v = 0.1) => Sound.play(f, d, { type, volume: v });
  const sweep = (x, y, d, v = 0.05) => Sound.play(x, d, { type: 'sawtooth', volume: v, slideTo: y });
  /* AudioContext לגלי המיקרופון בלבד. הוא לא מנגן, ולכן לא תלוי בהשתקה */
  let micAudio;
  const ac = () => (micAudio ??= new AudioContext());
  const chime = () => [784, 988, 1175].forEach((f, j) => setTimeout(() => tone(f, 0.12), j * 70));
  const click = () => tone(1500, 0.03, 'square', 0.03);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ===================== תוכן ===================== */
  /* כל הטקסטים של השלב נמצאים ב־js/content/he/stage-3.js */
  const STORY = Content.stage3;
  /* תמונה מהבאקט לפי הנתיב שלה ב־STORY.images. נתיב שלא מופיע שם מחזיר מחרוזת ריקה */
  const imageHtml = (path) =>
    path && Object.hasOwn(STORY.images, path)
      ? `<img src="${esc(imageUrl(path))}" alt="${esc(STORY.images[path])}">`
      : '';
  /* טקסטים שה־CSS מציג (content:attr) */
  $('#phIn').dataset.ph = I18n.t('stage3.phone.placeholder');
  $('#dialName').dataset.active = I18n.t('stage3.controls.dialActive');
  const STOPW = STORY.stopWords;
  /* יחידה בתבנית (units.js): s3 שלה, ומה שחסר בה מ־otherUnits. ביחידה stranger כל התוכן מ־js/content/he/stage-3.js */
  const U3 = window.UNIT ? UNIT.s3 : null;
  const TALE = U3
    ? { plea: STORY.plea, thanks: STORY.thanks, ...STORY.otherUnits.story, ...U3.story }
    : {
        alerts: STORY.openingAlerts,
        plea: STORY.plea,
        thanks: STORY.thanks,
        afterReplay: STORY.afterReplay,
        captions: STORY.photoCaptions,
      };
  if (U3) $('#end .key').textContent = U3.lesson ?? STORY.otherUnits.lesson;

  /* ===================== החדר המאויר ===================== */
  const room = $('#room'),
    scr = $('#scr');
  function buildRoom() {
    const hexes = [
      [15, 13],
      [45, 39],
    ]
      .map(
        ([x, y]) =>
          `<path d="M${x} ${y - 9}l8 4.5v9l-8 4.5-8-4.5v-9z" fill="none" stroke="#A5C2F6" stroke-width="1.6"/>`,
      )
      .join('');
    const bulbs = [...Array(11)]
      .map((_, i) => {
        const t = i / 10,
          x = 150 + t * 320,
          y = 34 + Math.sin(t * Math.PI) * 42;
        const c = ['#FFD93D', '#FF7EA8', '#7FF6FF', '#11D69B'][i % 4];
        return `<g class="bulb" style="animation-delay:${(i * 0.37) % 2}s"><circle cx="${x}" cy="${y + 8}" r="16" fill="${c}" class="halo"/><ellipse cx="${x}" cy="${y + 8}" rx="5" ry="7" fill="${c}" stroke="#141414" stroke-width="2"/></g>`;
      })
      .join('');
    const books = [
      [188, '#FF3D7F', 44],
      [200, '#3A6BFF', 50],
      [212, '#FFD93D', 40],
      [222, '#11D69B', 52],
      [236, '#9B6BFF', 46],
    ]
      .map(
        ([x, c, h]) =>
          `<rect x="${x}" y="${160 - h}" width="${x === 222 ? 13 : 11}" height="${h}" fill="${c}" stroke="#141414" stroke-width="2"/>`,
      )
      .join('');
    const ticks = [...Array(12)]
      .map((_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return `<line x1="${728 + Math.sin(a) * 30}" y1="${92 - Math.cos(a) * 30}" x2="${728 + Math.sin(a) * (k % 3 ? 26 : 22)}" y2="${92 - Math.cos(a) * (k % 3 ? 26 : 22)}" stroke="#141414" stroke-width="${k % 3 ? 2 : 3.5}"/>`;
      })
      .join('');
    const stars = [...Array(14)]
      .map(
        () =>
          `<circle cx="${480 + Math.random() * 170}" cy="${55 + Math.random() * 110}" r="${Math.random() * 1.6 + 0.6}" fill="#fff" class="tw" style="animation-delay:${Math.random() * 3}s"/>`,
      )
      .join('');
    const rainW = [...Array(16)]
      .map(
        () =>
          `<line x1="${480 + Math.random() * 170}" y1="0" x2="${476 + Math.random() * 170}" y2="16" stroke="#CFE3FF" stroke-width="2" class="rn" style="animation-delay:${Math.random()}s"/>`,
      )
      .join('');
    const dust = [...Array(12)]
      .map(
        () =>
          `<circle cx="${420 + Math.random() * 320}" cy="${120 + Math.random() * 260}" r="${Math.random() * 2 + 1}" fill="#FFF6D6" style="animation-delay:-${Math.random() * 9}s;animation-duration:${7 + Math.random() * 6}s"/>`,
      )
      .join('');
    const spark = [
      [300, 230],
      [470, 250],
      [330, 170],
      [450, 180],
      [380, 140],
    ]
      .map(
        ([x, y], i) =>
          `<path d="M${x} ${y - 10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD93D" stroke="#141414" stroke-width="1.5" class="sp" style="animation-delay:${i * 0.3}s"/>`,
      )
      .join('');
    room.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    room.innerHTML = `<defs>
  <pattern id="wp" width="60" height="52" patternUnits="userSpaceOnUse"><rect width="60" height="52" fill="#BCD6FF"/>${hexes}<circle cx="45" cy="13" r="2" fill="#A5C2F6"/><circle cx="15" cy="39" r="2" fill="#A5C2F6"/></pattern>
  <pattern id="wood" width="140" height="32" patternUnits="userSpaceOnUse"><rect width="140" height="32" fill="#E6B678"/><path d="M0 31.5h140M70 0v32" stroke="#C48D52" stroke-width="2"/><ellipse cx="30" cy="16" rx="7" ry="3" fill="none" stroke="#D3A064" stroke-width="1.5"/><ellipse cx="112" cy="10" rx="5" ry="2" fill="none" stroke="#D3A064" stroke-width="1.5"/></pattern>
  <pattern id="rugp" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#FF9EC0"/><circle cx="13" cy="13" r="3.5" fill="#FFC4D9"/></pattern>
  <radialGradient id="gY"><stop offset="0" stop-color="#FFE7A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFE7A0" stop-opacity="0"/></radialGradient>
  <radialGradient id="gB"><stop offset="0" stop-color="#9FE8FF" stop-opacity=".9"/><stop offset="1" stop-color="#9FE8FF" stop-opacity="0"/></radialGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A6" stop-opacity=".7"/><stop offset="1" stop-color="#FFE9A6" stop-opacity="0"/></linearGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7D6" stop-opacity=".45"/><stop offset="1" stop-color="#FFF7D6" stop-opacity="0"/></linearGradient>
  <linearGradient id="skyD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6EC3FF"/><stop offset="1" stop-color="#DFF6FF"/></linearGradient>
  <linearGradient id="skyE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A6BD6"/><stop offset=".6" stop-color="#FF8F6B"/><stop offset="1" stop-color="#FFD38A"/></linearGradient>
  <linearGradient id="skyN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070B30"/><stop offset="1" stop-color="#26306E"/></linearGradient>
  <linearGradient id="doorL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF6D0"/><stop offset="1" stop-color="#FFC96B"/></linearGradient>
  <clipPath id="win"><rect x="480" y="56" width="170" height="150" rx="4"/></clipPath></defs>
 <rect width="800" height="346" fill="url(#wp)"/>
 <rect y="334" width="800" height="14" fill="#FFFFFF" stroke="#141414" stroke-width="2.5"/>
 <rect y="347" width="800" height="153" fill="url(#wood)"/>
 <path d="M0 347h800" stroke="#141414" stroke-width="3"/>
 <path d="M150 34Q310 118 470 34" fill="none" stroke="#141414" stroke-width="2"/>${bulbs}
 <!-- door -->
 <rect x="34" y="114" width="122" height="234" rx="4" fill="#FFFFFF" stroke="#141414" stroke-width="3"/>
 <rect id="doorLight" class="f" x="44" y="124" width="102" height="222" fill="url(#doorL)" opacity="0"/>
 <polygon id="doorSpill" class="f" points="44,346 146,346 210,500 0,500" fill="#FFE9A6" opacity="0"/>
 <rect id="doorLine" class="f" x="46" y="343" width="98" height="4" fill="#FFD27A" opacity="0"/>
 <g id="doorP"><rect x="44" y="124" width="102" height="222" fill="#C98A55" stroke="#141414" stroke-width="3"/><rect x="56" y="138" width="78" height="80" rx="4" fill="none" stroke="#9C6634" stroke-width="3"/><rect x="56" y="232" width="78" height="96" rx="4" fill="none" stroke="#9C6634" stroke-width="3"/><circle cx="133" cy="234" r="6" fill="#FFD93D" stroke="#141414" stroke-width="2"/>
  <g transform="translate(95 176)"><rect x="-24" y="-13" width="48" height="26" rx="13" fill="#FFF3D6" stroke="#141414" stroke-width="2"/><text y="6" text-anchor="middle" font-family="Secular One,Rubik" font-size="15" fill="#141414">QB</text></g></g>
 <!-- shelf -->
 <rect x="196" y="62" width="74" height="58" rx="3" fill="#FFF6E0" stroke="#141414" stroke-width="3"/><path d="M203 112l20-30 14 18 9-11 18 23z" fill="#22C58A" stroke="#141414" stroke-width="2"/><circle cx="252" cy="78" r="6" fill="#FFD93D"/>
 <rect x="178" y="160" width="160" height="10" fill="#C98A55" stroke="#141414" stroke-width="2.5"/><path d="M190 170v14M326 170v14" stroke="#141414" stroke-width="3"/>${books}
 <g transform="translate(268 128)"><path d="M0 0h26l-4 20h-18z" fill="#FFD93D" stroke="#141414" stroke-width="2"/><rect x="6" y="20" width="14" height="6" fill="#FFD93D" stroke="#141414" stroke-width="2"/><rect x="2" y="26" width="22" height="6" rx="2" fill="#5E6390" stroke="#141414" stroke-width="2"/></g>
 <g transform="translate(306 132)"><rect x="0" y="12" width="22" height="16" rx="3" fill="#FF7A45" stroke="#141414" stroke-width="2"/><circle cx="6" cy="8" r="7" fill="#22C58A" stroke="#141414" stroke-width="2"/><circle cx="16" cy="5" r="8" fill="#22C58A" stroke="#141414" stroke-width="2"/></g>
 <!-- calendar -->
 <g transform="translate(368 64)"><rect width="72" height="86" rx="6" fill="#fff" stroke="#141414" stroke-width="3"/><rect width="72" height="22" rx="6" fill="#FF3D7F" stroke="#141414" stroke-width="3"/><text x="36" y="16" text-anchor="middle" font-family="Rubik" font-weight="800" font-size="12" fill="#fff">${esc(I18n.t('stage3.room.calendarDay'))}</text><text id="calT" x="36" y="70" text-anchor="middle" font-family="Secular One,Rubik" font-size="40" fill="#141414">1</text><circle cx="18" cy="0" r="4" fill="#5E6390" stroke="#141414" stroke-width="2"/><circle cx="54" cy="0" r="4" fill="#5E6390" stroke="#141414" stroke-width="2"/></g>
 <!-- window -->
 <g clip-path="url(#win)"><rect x="480" y="56" width="170" height="150" fill="url(#skyN)"/><g id="starsW" class="f">${stars}<path d="M620 80a16 16 0 1 0 12 26a13 13 0 1 1-12-26z" fill="#FFF3C4"/></g>
  <rect id="skyE" class="f" x="480" y="56" width="170" height="150" fill="url(#skyE)" opacity="0"/><rect id="skyD" class="f" x="480" y="56" width="170" height="150" fill="url(#skyD)" opacity="0"/>
  <circle id="sun" class="f" cx="610" cy="96" r="18" fill="#FFD93D" stroke="#141414" stroke-width="2" opacity="0"/>
  <g id="clouds" class="f" opacity="0"><g class="cld"><ellipse cx="500" cy="150" rx="30" ry="11" fill="#fff"/><ellipse cx="516" cy="142" rx="16" ry="10" fill="#fff"/></g></g>
  <path d="M480 206l40-36 30 20 40-40 60 56z" fill="#3E4A8C" opacity=".55"/>
  <g id="rainW" class="f" opacity="0">${rainW}</g></g>
 <rect x="472" y="48" width="186" height="166" rx="8" fill="none" stroke="#FFFFFF" stroke-width="12"/><rect x="472" y="48" width="186" height="166" rx="8" fill="none" stroke="#141414" stroke-width="3"/><path d="M565 54v156M478 131h174" stroke="#FFFFFF" stroke-width="7"/><path d="M565 54v156M478 131h174" stroke="#141414" stroke-width="1.5" opacity=".4"/>
 <rect x="462" y="212" width="206" height="12" rx="3" fill="#FFFFFF" stroke="#141414" stroke-width="2.5"/><g transform="translate(626 190)"><rect x="0" y="10" width="18" height="13" rx="2" fill="#FF7A45" stroke="#141414" stroke-width="2"/><rect x="5" y="-6" width="8" height="18" rx="4" fill="#22C58A" stroke="#141414" stroke-width="2"/></g>
 <path class="curt" d="M452 40h34q-6 90 6 186h-46q-10-96 6-186z" fill="#FF7EA8" stroke="#141414" stroke-width="2.5"/><path class="curt" d="M644 40h34q16 90 6 186h-46q12-96 6-186z" fill="#FF7EA8" stroke="#141414" stroke-width="2.5" style="animation-delay:-2s"/>
 <path d="M440 38h250" stroke="#141414" stroke-width="5" stroke-linecap="round"/>
 <polygon id="beam" class="f" points="480,210 650,210 760,470 420,470" fill="url(#beam)" opacity="0"/>
 <!-- wall clock -->
 <circle cx="728" cy="92" r="40" fill="#FFF6E0" stroke="#FF3D7F" stroke-width="8"/><circle cx="728" cy="92" r="44" fill="none" stroke="#141414" stroke-width="2.5"/>${ticks}
 <line id="wcH" x1="728" y1="92" x2="728" y2="72" stroke="#141414" stroke-width="5" stroke-linecap="round"/><line id="wcM" x1="728" y1="92" x2="728" y2="62" stroke="#3A6BFF" stroke-width="3.5" stroke-linecap="round"/><circle cx="728" cy="92" r="5" fill="#FFD93D" stroke="#141414" stroke-width="2"/>
 <!-- desk -->
 <rect x="590" y="290" width="200" height="14" rx="3" fill="#C98A55" stroke="#141414" stroke-width="3"/><rect x="690" y="304" width="86" height="60" fill="#B47A47" stroke="#141414" stroke-width="3"/><rect x="700" y="316" width="66" height="16" rx="3" fill="#C98A55" stroke="#141414" stroke-width="2"/><circle cx="733" cy="324" r="3" fill="#141414"/><path d="M602 304v92M778 364v32" stroke="#141414" stroke-width="7" stroke-linecap="round"/>
 <g transform="translate(616 246)"><path d="M6 0h70l-4 40h-62z" fill="#3A3F6E" stroke="#141414" stroke-width="3"/><rect id="lapS" x="12" y="6" width="56" height="28" fill="#7FB8FF"/><path d="M18 14h30M18 22h40M18 28h22" stroke="#1A1D3A" stroke-width="3" opacity=".5"/><path d="M-6 40h92l-6 8h-80z" fill="#5E6390" stroke="#141414" stroke-width="3"/></g>
 <g transform="translate(752 200)"><ellipse cx="0" cy="88" rx="18" ry="6" fill="#5E6390" stroke="#141414" stroke-width="2.5"/><path d="M0 86L-14 40L6 10" fill="none" stroke="#141414" stroke-width="5" stroke-linecap="round"/><path d="M-12 -6l36 8-8 24-36-10z" fill="#FFD93D" stroke="#141414" stroke-width="2.5"/></g>
 <!-- plant & rug -->
 <g transform="translate(530 330)"><path d="M10 40h44l-6 46h-32z" fill="#FF7A45" stroke="#141414" stroke-width="3"/><path d="M32 42c-4-30-28-40-32-60 20 6 30 30 32 60zM32 42c2-34 18-56 34-62-2 24-20 40-34 62zM32 42c-14-18-14-44-4-64 10 22 10 42 4 64z" fill="#22C58A" stroke="#141414" stroke-width="2.5"/></g>
 <ellipse cx="370" cy="446" rx="220" ry="44" fill="url(#rugp)" stroke="#141414" stroke-width="3"/><ellipse cx="370" cy="446" rx="196" ry="34" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="7 7"/>
 <g transform="translate(560 452) rotate(-14)"><rect x="-26" y="-12" width="52" height="24" rx="12" fill="#5E6390" stroke="#141414" stroke-width="2.5"/><circle cx="-12" cy="0" r="4" fill="#FFD93D"/><circle cx="12" cy="-3" r="3" fill="#FF3D7F"/><circle cx="18" cy="3" r="3" fill="#11D69B"/></g>
 <g transform="translate(176 438) rotate(8)"><rect x="-30" y="-8" width="60" height="16" rx="3" fill="#3A6BFF" stroke="#141414" stroke-width="2.5"/><rect x="-30" y="-8" width="10" height="16" fill="#FFD93D" stroke="#141414" stroke-width="2.5"/></g>
 <path d="M282 430q-10-64 50-82 50-14 104 0 60 18 46 82z" fill="#9B6BFF" stroke="#141414" stroke-width="3"/><path d="M310 380q20-22 60-24" stroke="#C4A6FF" stroke-width="8" fill="none" stroke-linecap="round"/>
 <ellipse cx="238" cy="408" rx="34" ry="20" fill="#FFD93D" stroke="#141414" stroke-width="3"/><path d="M216 404q22 8 44 0" stroke="#141414" stroke-width="2" fill="none"/>
 <g id="storm" class="f" opacity="0" transform="translate(0 -40)"><g class="stormc"><ellipse cx="380" cy="150" rx="46" ry="20" fill="#8A90A8" stroke="#141414" stroke-width="2.5"/><circle cx="356" cy="140" r="18" fill="#8A90A8" stroke="#141414" stroke-width="2.5"/><circle cx="392" cy="132" r="22" fill="#8A90A8" stroke="#141414" stroke-width="2.5"/><ellipse cx="380" cy="152" rx="44" ry="16" fill="#8A90A8"/></g><g class="srain">${[352, 368, 384, 400, 412].map((x, i) => `<line x1="${x}" y1="172" x2="${x - 4}" y2="184" stroke="#7FB8FF" stroke-width="3" stroke-linecap="round" style="animation-delay:${i * 0.12}s"/>`).join('')}</g></g>
 <g id="qbg" transform="translate(262 128)"></g>
 <g id="qbPh" transform="translate(436 300) rotate(-14) scale(1.25)"><rect x="-13" y="-22" width="26" height="44" rx="6" fill="#1d1a24" stroke="#141414" stroke-width="2"/><rect id="phS" x="-9" y="-17" width="18" height="33" rx="2" fill="#7FB8FF"/></g>
 <g id="spark" class="f" opacity="0">${spark}</g>
 <rect id="shade" class="f" width="800" height="500" fill="#151A5C" opacity="0" style="mix-blend-mode:multiply"/>
 <g style="mix-blend-mode:screen">
  <polygon id="coneL" class="f" points="760,226 790,232 800,470 640,470" fill="url(#cone)" opacity="0"/>
  <circle id="lampG" class="f" cx="764" cy="222" r="90" fill="url(#gY)" opacity="0"/>
  <circle id="lapG" class="f" cx="656" cy="266" r="70" fill="url(#gB)" opacity="0"/>
  <circle id="phG" class="f" cx="430" cy="290" r="70" fill="url(#gB)" opacity="0"/>
  <circle id="doorG" class="f" cx="95" cy="300" r="140" fill="url(#gY)" opacity="0"/>
 </g>
 <g class="dust" id="dust">${dust}</g>`;
    drawQB('happy');
  }
  let qbExpr = '';
  function drawQB(expr) {
    if (expr === qbExpr) return;
    qbExpr = expr;
    const g = $('#qbg');
    if (!g) return;
    let s =
      window.QB && QB.svg
        ? QB.svg(QB.get(), { expr })
        : `<svg viewBox="0 0 200 215"><circle cx="100" cy="120" r="70" fill="#FFD93D" stroke="#141414" stroke-width="5"/></svg>`;
    s = s.replace(/<svg /, '<svg width="236" height="254" ').replace(/\srole="img"/, '');
    g.innerHTML = s;
  }
  window.addEventListener('queenb', () => {
    const e = qbExpr;
    qbExpr = '';
    drawQB(e);
  });
  /* מצב הסביבה. tod: 0 לילה, .5 ערב, 1 יום */
  const E = { tod: 0.2, storm: 0, good: 0, door: 0, phone: '#7FB8FF' };
  function op(id, v) {
    const el = document.getElementById(id);
    if (el) el.setAttribute('opacity', Math.max(0, Math.min(1, v)).toFixed(2));
  }
  function env(o) {
    Object.assign(E, o);
    const t = E.tod,
      day = Math.max(0, (t - 0.5) * 2),
      eve = 1 - Math.abs(t - 0.5) * 2,
      dark = 1 - t;
    op('skyD', day);
    op('skyE', eve);
    op('sun', day);
    op('clouds', day * 0.9 + eve * 0.4);
    op('starsW', Math.max(0, 1 - t * 1.8));
    op('beam', day * 0.9);
    op('shade', dark * 0.58 + E.storm * 0.12 - E.good * 0.08);
    op('lampG', (0.15 + dark * 0.85) * (E.lamp ?? 1));
    op('coneL', (0.1 + dark * 0.9) * (E.lamp ?? 1));
    op('lapG', dark * 0.6);
    op('phG', 0.25 + dark * 0.75);
    op('rainW', E.storm);
    op('storm', E.storm);
    op('spark', E.good);
    op('doorLight', E.door > 0 ? 1 : 0);
    op('doorSpill', E.door * 0.7);
    op('doorG', E.door * 0.9);
    op('doorLine', E.door > 0 ? 1 : E.doorHint || 0);
    room.style.setProperty('--bl', 0.25 + dark * 0.6);
    const dp = $('#doorP');
    if (dp) dp.style.transform = `perspective(400px) rotateY(${-E.door * 70}deg)`;
    const ph = $('#phS');
    if (ph) ph.setAttribute('fill', E.storm > 0.4 ? '#FF5C8D' : E.good > 0.4 ? '#6FE3B8' : '#7FB8FF');
  }

  /* תוספות לחדר: זמזום שינה ו־QueenB שזזה */
  function roomExtras() {
    const q = $('#qbg');
    q.insertAdjacentHTML(
      'beforebegin',
      `<g id="bed"><rect x="168" y="262" width="26" height="90" rx="8" fill="#9B6BFF" stroke="#141414" stroke-width="3"/><rect x="170" y="314" width="176" height="34" rx="6" fill="#fff" stroke="#141414" stroke-width="3"/><ellipse cx="206" cy="310" rx="26" ry="11" fill="#FFF6E0" stroke="#141414" stroke-width="2.5"/><path d="M182 348v8M334 348v8" stroke="#141414" stroke-width="5"/></g>
  <g id="chair"><rect x="612" y="250" width="54" height="70" rx="10" fill="#11D69B" stroke="#141414" stroke-width="3"/><rect x="604" y="316" width="70" height="14" rx="5" fill="#0EB383" stroke="#141414" stroke-width="3"/><path d="M639 330v50M618 384h42" stroke="#141414" stroke-width="5" stroke-linecap="round"/></g>
  <g id="bag" class="f"><path d="M150 348v-40q0-14 16-14h22q16 0 16 14v40z" fill="#FF7A45" stroke="#141414" stroke-width="3"/><rect x="158" y="318" width="38" height="16" rx="4" fill="#FFD93D" stroke="#141414" stroke-width="2"/><path d="M166 294q11-14 22 0" fill="none" stroke="#141414" stroke-width="3"/></g>`,
    );
    q.insertAdjacentHTML(
      'afterend',
      `<g id="blanket" class="f" opacity="0"><rect x="196" y="300" width="150" height="50" rx="14" fill="#FF7EA8" stroke="#141414" stroke-width="3"/><path d="M210 312h120M210 326h120" stroke="#FFC4D9" stroke-width="5" stroke-dasharray="10 8"/></g>
  <g id="cat" style="transform:translate(640px,0)"><g transform="translate(0 452)"><ellipse cx="0" cy="0" rx="26" ry="14" fill="#FF9E5C" stroke="#141414" stroke-width="2.5"/><circle cx="24" cy="-12" r="12" fill="#FF9E5C" stroke="#141414" stroke-width="2.5"/><path d="M16-20l2-12 8 8M28-22l6-10 2 12" fill="#FF9E5C" stroke="#141414" stroke-width="2"/><circle cx="28" cy="-13" r="2" fill="#141414"/><path d="M-26-2q-18-6-14-22" fill="none" stroke="#141414" stroke-width="6" stroke-linecap="round"/><path d="M-26-2q-18-6-14-22" fill="none" stroke="#FF9E5C" stroke-width="3" stroke-linecap="round"/><path d="M-12 12v6M14 12v6" stroke="#141414" stroke-width="4" stroke-linecap="round"/></g></g>
  <g id="zz" class="f" opacity="0"><text class="zz" x="250" y="230">Z</text><text class="zz" x="266" y="210" style="animation-delay:.7s">z</text><text class="zz" x="278" y="188" style="animation-delay:1.4s">Z</text></g>`,
    );
    const lap = $('#lapS');
    lap.insertAdjacentHTML(
      'afterend',
      '<rect id="lapS2" class="f" x="12" y="6" width="56" height="28" fill="#CFF6FF" opacity="0"/>',
    );
    room
      .querySelector('#rainW')
      .insertAdjacentHTML(
        'beforebegin',
        `<g id="birds" class="f" opacity="0"><g class="brd"><path d="M500 90q6-6 12 0q6-6 12 0M530 110q5-5 10 0q5-5 10 0" fill="none" stroke="#141414" stroke-width="2"/></g></g>`,
      );
    room.insertAdjacentHTML(
      'beforeend',
      `<polygon id="carL" class="f carl" opacity="0" points="0,0 120,0 60,120 -40,120" fill="#FFF3C4" style="mix-blend-mode:screen"/>`,
    );
    q.removeAttribute('transform');
    q.style.transition = 'transform 1.6s cubic-bezier(.5,0,.3,1),opacity .6s';
    qbPos(262, 128, 1);
  }
  function qbPos(x, y, s) {
    $('#qbg').style.transform = `translate(${x}px,${y}px) scale(${s})`;
  }
  const qbSvg = (expr, w, look) => {
    const s =
      window.QB && QB.svg
        ? QB.svg(look || QB.get(), { expr, still: !!look })
        : '<svg viewBox="0 0 200 215"><circle cx="100" cy="120" r="70" fill="#FFD93D" stroke="#141414" stroke-width="5"/></svg>';
    return s
      .replace(/<svg /, `<svg width="${w}" height="${Math.round(w * 1.075)}" `)
      .replace(/\srole="img"/, '');
  };
  const todOf = (m) => {
    const h = (((m / 60) % 24) + 24) % 24;
    return Math.max(0, Math.min(1, 0.5 + 0.62 * Math.cos(((h - 13) / 12) * Math.PI)));
  };

  /* ===================== לוח הבקרה ===================== */
  const dial = $('#dial'),
    cass = $('#cass');
  function buildDeck() {
    const dt = [...Array(48)]
      .map((_, i) => {
        const a = (i / 48) * Math.PI * 2;
        return `<line x1="${100 + Math.sin(a) * 86}" y1="${100 - Math.cos(a) * 86}" x2="${100 + Math.sin(a) * (i % 4 ? 80 : 74)}" y2="${100 - Math.cos(a) * (i % 4 ? 80 : 74)}" stroke="#141414" stroke-width="${i % 4 ? 1.5 : 3}"/>`;
      })
      .join('');
    const grip = [...Array(16)]
      .map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return `<circle cx="${100 + Math.sin(a) * 52}" cy="${100 - Math.cos(a) * 52}" r="5" fill="#E8B800" stroke="#141414" stroke-width="1.5"/>`;
      })
      .join('');
    dial.innerHTML = `<circle cx="100" cy="100" r="96" fill="#FFF6E0" stroke="#141414" stroke-width="3"/>${dt}<path id="dArc" d="" stroke="#3AE0FF" stroke-width="8" fill="none" stroke-linecap="round"/>
  <g id="dK"><circle cx="100" cy="100" r="66" fill="#FFD93D" stroke="#141414" stroke-width="3"/>${grip}<circle cx="100" cy="100" r="36" fill="#FFE98A" stroke="#141414" stroke-width="2.5"/><path d="M100 26l9 18h-18z" fill="#FF3D7F" stroke="#141414" stroke-width="2"/><circle cx="100" cy="100" r="8" fill="#141414"/></g>`;
    const reel = (id) =>
      `<g id="${id}"><circle r="26" fill="#FFF" stroke="#141414" stroke-width="2.5"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="-3" y="-22" width="6" height="11" rx="2" fill="#141414" transform="rotate(${k * 60})"/>`).join('')}<circle r="7" fill="#FFD93D" stroke="#141414" stroke-width="2"/></g>`;
    cass.innerHTML = `<rect x="6" y="6" width="208" height="108" rx="12" fill="#1A1530" stroke="#141414" stroke-width="3"/><rect x="18" y="14" width="184" height="26" rx="5" fill="#FFF3D6" stroke="#141414" stroke-width="2"/><text x="110" y="32" text-anchor="middle" font-family="VT323,monospace" font-size="18" fill="#141414">TIME TAPE · QB</text>
  <rect x="40" y="50" width="140" height="52" rx="26" fill="#3b315f" stroke="#141414" stroke-width="2"/><path d="M70 100h80" stroke="#6b4a2a" stroke-width="5"/><g transform="translate(70 76)">${reel('rA')}</g><g transform="translate(150 76)">${reel('rB')}</g>`;
  }
  let dA = 0,
    reel = 0,
    reelSpd = 0.6,
    armed = false,
    armBase = 0,
    drag = null;
  function deckFrame() {
    reel += reelSpd;
    ['rA', 'rB'].forEach((id) => {
      const r = document.getElementById(id);
      if (r) r.setAttribute('transform', `rotate(${reel})`);
    });
    if (!drag && !armed) dA += reelSpd * 0.25;
    const k = $('#dK');
    if (k) k.setAttribute('transform', `rotate(${dA} 100 100)`);
    const p = armed ? Math.max(0, Math.min(1, (armBase - dA) / 300)) : 0,
      ar = $('#dArc');
    if (ar) {
      if (p > 0) {
        const a0 = -Math.PI / 2,
          a1 = a0 - p * Math.PI * 2 * 0.999;
        ar.setAttribute(
          'd',
          `M${100 + Math.cos(a0) * 90} ${100 + Math.sin(a0) * 90}A90 90 0 ${p > 0.5 ? 1 : 0} 0 ${100 + Math.cos(a1) * 90} ${100 + Math.sin(a1) * 90}`,
        );
      } else ar.setAttribute('d', '');
    }
    if (armed && drag) scr.classList.toggle('rw', p > 0.08);
    if (armed && p >= 1) {
      armed = false;
      scr.classList.remove('rw');
      fire();
    }
    requestAnimationFrame(deckFrame);
  }
  const ang = (e) => {
    const r = dial.getBoundingClientRect();
    return (
      (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
    );
  };
  dial.addEventListener('pointerdown', (e) => {
    drag = { a: ang(e) };
    dial.setPointerCapture(e.pointerId);
  });
  dial.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const a = ang(e);
    let d = a - drag.a;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    drag.a = a;
    if (armed) d = Math.min(d, 4);
    dA += d;
    if (Math.abs(d) > 3) click();
  });
  ['pointerup', 'pointercancel'].forEach((ev) =>
    dial.addEventListener(ev, () => {
      drag = null;
      if (armed) {
        scr.classList.remove('rw');
        const s = dA,
          t0 = performance.now();
        (function sp() {
          const u = Math.min(1, (performance.now() - t0) / 400);
          dA = s + (armBase - s) * (1 - Math.pow(1 - u, 3));
          if (u < 1 && armed) requestAnimationFrame(sp);
        })();
      }
    }),
  );
  dial.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowDown'].includes(e.key)) {
      dA -= 30;
      click();
      e.preventDefault();
    }
    if (['ArrowRight', 'ArrowUp'].includes(e.key)) {
      if (!armed) dA += 30;
      click();
      e.preventDefault();
    }
    if (e.key === 'Enter' && armed) {
      fire();
    }
  });
  function setLeds(n, c) {
    document.querySelectorAll('#leds i').forEach((l, i) => (l.className = i < n ? c || 'on' : ''));
  }

  /* ===================== תמונה מהעתיד ===================== */
  const CAP = TALE.captions;
  const FL = [
    {
      color: 'sky',
      eyes: 'round',
      lashes: 'none',
      cheeks: 'pink',
      head: 'cap',
      face: 'none',
      ear: 'none',
      neck: 'scarf',
      wings: 'classic',
      tips: 'balls',
      stripes: 'navy',
      shoes: 'sneakers',
    },
    {
      color: 'mint',
      eyes: 'sparkle',
      lashes: 'short',
      cheeks: 'peach',
      head: 'flower',
      face: 'glasses',
      ear: 'none',
      neck: 'bow',
      wings: 'pink',
      tips: 'hearts',
      stripes: 'purple',
      shoes: 'feet',
    },
  ];
  function drawPhoto(l) {
    const sky = ['#2E3364', '#4E5A9A', '#7FA9E0', '#8FD3FF', '#8FD3FF'][l];
    const ex = ['sad', 'think', 'happy', 'happy', 'joy'][l];
    const nest = (svg, x, y, w) =>
      svg
        .replace(/<svg /, `<svg x="${x}" y="${y}" `)
        .replace(/width="\d+" height="\d+"/, `width="${w}" height="${Math.round(w * 1.075)}"`);
    $('#photo').innerHTML =
      `<rect width="200" height="150" fill="${sky}"/>${l >= 3 ? '<circle cx="160" cy="34" r="16" fill="#FFD93D" stroke="#141414" stroke-width="2"/>' : ''}${l < 1 ? [...Array(9)].map((_, i) => `<line x1="${20 + i * 20}" y1="40" x2="${16 + i * 20}" y2="54" stroke="#9FB8FF" stroke-width="2"/>`).join('') : ''}
  <rect y="112" width="200" height="38" fill="${l >= 2 ? '#7ED67A' : '#5E6A70'}"/>${l >= 4 ? '<path d="M30 30l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#FF7EA8"/><path d="M178 70l3 6 7 1-5 4 1 7-6-4-6 4 1-7-5-4 7-1z" fill="#FF7EA8"/>' : ''}
  ${l < 2 ? `<g opacity="${l ? '.55' : '1'}"><ellipse cx="100" cy="30" rx="34" ry="13" fill="#8A90A8" stroke="#141414" stroke-width="2"/><circle cx="86" cy="24" r="12" fill="#8A90A8"/><circle cx="108" cy="20" r="14" fill="#8A90A8"/></g>` : ''}
  ${nest(qbSvg(ex, 60), 70, 52, 60)}${l >= 3 ? nest(qbSvg('happy', 44, FL[0]), 24, 72, 44) : ''}${l >= 4 ? nest(qbSvg('joy', 44, FL[1]), 132, 72, 44) : ''}
  <g transform="translate(150 96)"><rect x="-8" y="-14" width="16" height="26" rx="3" fill="#1d1a24" stroke="#141414" stroke-width="1.5"/><rect x="-5" y="-10" width="10" height="17" fill="${l < 2 ? '#FF5C8D' : '#6FE3B8'}"/></g>`;
    $('#polC').textContent = CAP[l];
  }
  async function develop(l) {
    const p = $('#pol');
    p.classList.add('dev');
    [300, 360, 420, 380].forEach((f, i) => setTimeout(() => tone(f, 0.08, 'square', 0.02), i * 120));
    await wait(800);
    drawPhoto(l);
    p.classList.remove('dev');
    await wait(500);
    if (l) chime();
  }

  /* ===================== מסך ===================== */
  const subOff = () => ($('#sub').className = 'sub');
  function stamp(t, g) {
    const s = $('#stamp');
    s.textContent = t;
    s.className = 'stamp' + (g ? ' g' : '');
    void s.offsetWidth;
    s.classList.add('on');
    tone(g ? 660 : 220, 0.2, 'square', 0.05);
  }
  let simMin = 0,
    simDay = 1;
  /* שם היום: 1 הוא ראשון (1.1.2023 היה יום ראשון). יום אחרי השבוע מוצג במספר */
  const dayName = (d) =>
    d >= 1 && d <= 7
      ? I18n.formatDate(new Date(Date.UTC(2023, 0, d)), { weekday: 'long', timeZone: 'UTC' })
      : I18n.t('stage3.room.dayNumber', { day: d });
  function setTime(min, day, envToo = true) {
    simMin = min;
    if (day != null) simDay = day;
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    $('#clk').textContent = I18n.t('stage3.room.clock', {
      day: simDay,
      time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
    });
    const h = document.getElementById('wcH'),
      mm = document.getElementById('wcM');
    if (h) {
      h.setAttribute('transform', `rotate(${(m / 720) * 360} 728 92)`);
      mm.setAttribute('transform', `rotate(${(m % 60) * 6} 728 92)`);
    }
    const c = document.getElementById('calT');
    if (c) c.textContent = simDay;
    if (envToo) env({ tod: todOf(m) });
    const td = todOf(m);
    op('birds', td > 0.65 ? 1 : 0);
    op('carL', td < 0.22 ? 1 : 0);
  }
  const absM = (d, m) => d * 1440 + m;
  function animTime(d0, m0, d1, m1, ms, onT) {
    return new Promise((res) => {
      room.classList.add('fast');
      const a = absM(d0, m0),
        b = absM(d1, m1),
        t0 = performance.now();
      (function f() {
        const u = Math.min(1, (performance.now() - t0) / ms);
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2,
          v = a + (b - a) * e;
        setTime(v % 1440, Math.floor(v / 1440));
        onT && onT(u, v);
        if (u < 1) requestAnimationFrame(f);
        else {
          room.classList.remove('fast');
          res();
        }
      })();
    });
  }
  async function notes(list) {
    for (const n of list) {
      const el = document.createElement('div');
      el.className = 'note';
      el.innerHTML = `<b>!</b><span>${esc(LEVELS[0].name)}: ${esc(n)}</span>`;
      $('#notes').append(el);
      tone(900, 0.06, 'square', 0.03);
      await wait(380);
    }
  }
  async function clearNotes() {
    for (const n of [...document.querySelectorAll('.note')].reverse()) {
      n.classList.add('out');
      await wait(110);
    }
    $('#notes').innerHTML = '';
  }
  /* הטלפון */
  function phone(on) {
    scr.classList.toggle('zoom', on);
    $('#phone').classList.toggle('on', on);
    if (on) sweep(400, 800, 0.3, 0.02);
  }
  function phClear() {
    $('#phList').innerHTML = '';
    $('#phIn').textContent = '';
    $('#phSt').textContent = I18n.t('stage3.phone.online');
    $('.ph-in').className = 'ph-in';
  }
  function pm(cls, text) {
    const el = document.createElement('div');
    el.className = 'pm ' + cls;
    el.textContent = text;
    $('#phList').append(el);
    const l = $('#phList');
    while (l.children.length > 7) l.firstChild.remove();
    tone(cls.includes('them') ? 520 : 760, 0.07);
    return el;
  }
  /* QueenB מהעתיד */
  let gExpr = '';
  function guide(text, brief, expr) {
    $('#vq').textContent = text;
    $('#brief').innerHTML = brief
      ? `<div><b>${esc(I18n.t('stage3.guide.whatWentWrong'))}</b>${esc(brief.what)}</div><div><b>${esc(I18n.t('stage3.guide.whatIsNeeded'))}</b>${esc(brief.need)}</div><div class="ex"><b>${esc(I18n.t('stage3.guide.startWith'))}</b>${esc(brief.ex)}</div>`
      : '';
    if (expr && expr !== gExpr) {
      gExpr = expr;
      $('#gav').innerHTML = qbSvg(expr, 66);
    }
    tone(1046, 0.05, 'sine', 0.04);
  }
  /* הודעה מ־QueenB מהעתיד: הטקסט מוקלד אות אחר אות, ונגמר כשלוחצים על הכפתור */
  async function tx(text, btn, expr) {
    const t = $('#tx');
    $('#txAv').innerHTML = qbSvg(expr || 'sad', 190);
    $('#txP').textContent = '';
    $('#txGo').textContent = btn;
    $('#txGo').style.visibility = 'hidden';
    t.classList.add('on');
    for (const ch of text) {
      $('#txP').textContent += ch;
      if (ch !== ' ') tone(1200 + Math.random() * 300, 0.02, 'sine', 0.015);
      await wait(26);
    }
    $('#txGo').style.visibility = '';
    $('#txGo').focus();
    await new Promise((resolve) => {
      $('#txGo').onclick = () => {
        t.classList.remove('on');
        resolve();
      };
    });
  }

  /* ===================== קול ===================== */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const norm = (s) =>
    ' ' +
    String(s)
      .toLowerCase()
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[\u05F3"'`.,!?;:()\-–\u05F4]/g, ' ')
      .replace(/\s+/g, ' ') +
    ' ';
  const found = (text, ideas) => {
    const t = norm(text);
    return ideas.filter((d) => d.w.some((w) => t.includes(w.toLowerCase())));
  };
  /* סימונים זמניים לתחילת מילה מודגשת ולסופה, עד שהם הופכים ל־<mark>. תווים לשימוש פרטי (Private Use Area),
     שלא מופיעים בטקסט רגיל */
  const MARK_START = '\uE000',
    MARK_END = '\uE001';
  function hiText(text, ideas) {
    let h = esc(text);
    ideas
      .flatMap((d) => d.w)
      .filter((w) => w.length > 2)
      .sort((a, b) => b.length - a.length)
      .forEach((w) => {
        const e = esc(w);
        if (h.includes(e)) h = h.split(e).join(MARK_START + e + MARK_END);
      });
    return h
      .replaceAll(MARK_START, '<mark>')
      .replaceAll(MARK_END, '</mark>')
      .replace(/(<mark>)+/g, '<mark>')
      .replace(/(<\/mark>)+/g, '</mark>');
  }
  let stopCount = 0,
    rec = null,
    recOn = false,
    text = '',
    gotNow = new Set(),
    hintT = 0,
    stream = null,
    an = null,
    data = null,
    V = null;
  let micWanted = false; /* הבחירה של השחקנית. כבוי עד שהיא מדליקה */
  let micAsking = false; /* הדפדפן מחכה לתשובה על ההרשאה, והמשחק מחכה איתו */
  /* V = מפגש קולי: {ideas, phone:bool, armLabel, onSend} או {stop:fn} למצב "עצור" */
  function lamps(ideas) {
    $('#lamps').innerHTML = (ideas || [])
      .map((d) => `<span class="lamp" data-c="${d.id}"><i></i><span>?</span></span>`)
      .join('');
  }
  function openVoice(cfg) {
    V = cfg;
    gotNow = new Set();
    text = '';
    armed = false;
    dial.classList.remove('ready');
    $('#live').innerHTML = '';
    $('#vmsg').textContent = '';
    $('#tin').value = '';
    $('#live').dataset.ph = SR ? I18n.t('stage3.mic.speak') : I18n.t('stage3.mic.noSpeech');
    lamps(cfg.ideas);
    $('#mic').disabled = !SR;
    $('#kSend').hidden = true;
    $('#kClear').hidden = true;
    setTimeout(() => {
      $('#lcd').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      $('#kStop').focus();
    }, 200);
    clearInterval(hintT);
    if (cfg.ideas)
      hintT = setInterval(() => {
        showHint();
      }, 8000);
  }
  function closeVoice() {
    stopMic();
    clearInterval(hintT);
    V = null;
    armed = false;
    dial.classList.remove('ready');
    $('#mic').disabled = true;
    $('#kSend').hidden = true;
    $('#kClear').hidden = true;
    $('#typ').classList.remove('on');
    $('#vmsg').textContent = '';
    showMic();
  }
  function showHint() {
    if (!V || !V.ideas) return;
    const d = V.ideas.find(
      (x) =>
        !gotNow.has(x.id) && !document.querySelector(`.lamp[data-c="${x.id}"]`)?.classList.contains('hint'),
    );
    if (!d) return;
    const el = document.querySelector(`.lamp[data-c="${d.id}"]`);
    el.classList.add('hint');
    el.querySelector('span').textContent = d.hint;
    tone(1100, 0.08, 'sine', 0.05);
  }
  function update(t) {
    if (!V) return;
    text = t;
    if (V.stop) {
      const n = norm(t);
      const c = STOPW.reduce((s, w) => s + (n.split(' ' + w).length - 1), 0);
      if (c > stopCount) {
        stopCount = c;
        V.stop();
      }
      $('#live').textContent = t.split(' ').slice(-6).join(' ');
      return;
    }
    $('#live').innerHTML = hiText(t, V.ideas);
    if (V.phone) {
      $('#phIn').textContent = t.length > 140 ? '...' + t.slice(-138) : t;
    }
    found(t, V.ideas).forEach((d) => {
      if (gotNow.has(d.id)) return;
      gotNow.add(d.id);
      const el = document.querySelector(`.lamp[data-c="${d.id}"]`);
      el.className = 'lamp got';
      el.querySelector('span').textContent = d.label;
      chime();
      drawQB('joy');
      setTimeout(() => drawQB('think'), 900);
      guide(
        [
          I18n.t('stage3.guide.heardFirst'),
          I18n.t('stage3.guide.heardMore'),
          I18n.t('stage3.guide.heardAll'),
        ][Math.min(2, gotNow.size - 1)],
        null,
        'happy',
      );
    });
    if (gotNow.size) arm();
    if (gotNow.size === V.ideas.length && recOn) setTimeout(stopMic, 700);
  }
  function arm() {
    $('#kClear').hidden = false;
    if (!armed)
      armDial(
        () => {
          const ids = [...gotNow],
            t = text,
            f = V.onSend;
          closeVoice();
          f(ids, t);
        },
        V.phone ? I18n.t('stage3.guide.readyPhone') : I18n.t('stage3.guide.readyVoice'),
      );
  }
  /* הגלים על המסך. נקרא רק אחרי שיש הרשאה, כדי שהדפדפן ישאל פעם אחת */
  async function startWave() {
    if (stream) return;
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!recOn || stream) {
        opened.getTracks().forEach((t) => t.stop());
        return;
      } /* המיקרופון נכבה בינתיים */
      stream = opened;
      an = ac().createAnalyser();
      an.fftSize = 128;
      data = new Uint8Array(an.frequencyBinCount);
      ac().createMediaStreamSource(stream).connect(an);
    } catch {
      /* אין גלים, אבל הזיהוי עובד */
    }
  }
  function stopWave() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    an = null;
  }
  (function drawWave() {
    const cv = $('#wave'),
      x = cv.getContext('2d');
    x.clearRect(0, 0, 240, 68);
    if (an && recOn) an.getByteFrequencyData(data);
    for (let i = 0; i < 24; i++) {
      let v = 0.06;
      if (recOn)
        v = an
          ? data[(i * 2) % data.length] / 255
          : 0.25 + 0.25 * Math.sin(performance.now() / 120 + i * 0.8);
      const h = Math.max(3, v * 62);
      x.fillStyle = recOn ? '#B8FFCF' : '#3d6b50';
      x.fillRect(i * 10, 34 - h / 2, 6, h);
    }
    requestAnimationFrame(drawWave);
  })();
  /* תקלות שאין טעם לנסות אחריהן שוב. בכל סיום אחר, כמו שקט ארוך, ההקשבה נפתחת מחדש */
  const MIC_ERRORS = {
    'not-allowed': I18n.t('stage3.mic.notAllowed'),
    'service-not-allowed': I18n.t('stage3.mic.notAllowed'),
    'audio-capture': I18n.t('stage3.mic.noMicrophone'),
    'language-not-supported': I18n.t('stage3.mic.languageNotSupported'),
    network: I18n.t('stage3.mic.network'),
  };
  const MIC_RESTART_MS = 300;
  function showMic() {
    const isOn = micWanted && !!V;
    $('#mic').classList.toggle('on', isOn);
    $('#mic').setAttribute('aria-pressed', isOn);
    $('#pttl').textContent = !isOn
      ? I18n.t('stage3.mic.off')
      : micAsking
        ? I18n.t('stage3.mic.waiting')
        : I18n.t('stage3.mic.listening');
    $('#live').dataset.ph = isOn ? I18n.t('stage3.mic.hintOn') : I18n.t('stage3.mic.hintOff');
  }
  function startMic() {
    if (!SR || !V || recOn) return;
    micWanted = true;
    micAsking = true;
    $('#vmsg').textContent = '';
    showMic();
    listen();
  }
  /* סוגר את המיקרופון. הבחירה נשמרת למשחק הבא, אלא אם turnMicOff ביטל אותה */
  function stopMic() {
    const last = rec;
    rec = null;
    recOn = false;
    micAsking = false;
    last?.abort();
    stopWave();
  }
  function turnMicOff(message = '') {
    micWanted = false;
    stopMic();
    showMic();
    $('#live').textContent = '';
    $('#vmsg').textContent = message;
  }
  function listen() {
    const session = new SR();
    let error = '';
    rec = session;
    recOn = true;
    stopCount = 0;
    session.lang = STORY.speechLang;
    session.continuous = true;
    session.interimResults = true;
    session.onstart = () => {
      if (rec !== session) return;
      micAsking = false;
      showMic();
      startWave();
    };
    session.onresult = (e) => {
      if (rec === session)
        update(
          [...e.results]
            .map((r) => r[0].transcript)
            .join(' ')
            .trim(),
        );
    };
    session.onerror = (e) => {
      error = e.error;
    };
    session.onend = () => {
      if (rec !== session) return;
      if (MIC_ERRORS[error]) return turnMicOff(MIC_ERRORS[error]);
      setTimeout(() => {
        if (rec === session) listen();
      }, MIC_RESTART_MS);
    };
    try {
      session.start();
    } catch {
      turnMicOff(I18n.t('stage3.mic.failed'));
    }
  }

  /* ===================== ההודעות ===================== */
  /* ההסבר של סימן מתחיל ב"נכון!" כשתופסים אותו. plainWhy = ההסבר בלי זה, לסימן שלא נתפס */
  const praise = (why) => I18n.t('stage3.guide.praise', { why });
  const withPraise = (m) => (m.f ? { ...m, why: praise(m.why), plainWhy: m.why } : { ...m });
  const LEVELS = STORY.levels.map((L) => ({ ...L, msgs: L.msgs.map(withPraise) }));
  /* יחידה בתבנית: סימני האזהרה (warnings) וההודעות המטעות (tricky) של היחידה, בין ההודעות הרגילות מ־otherUnits.
   מסך 0 צ'אט, 1 קבוצה, 2 התראות. בלי screen: סימן ראשון בצ'אט, שני בקבוצה, השאר בהתראות; הודעה מטעה לפי הסדר */
  if (U3) {
    const O = STORY.otherUnits,
      D = O.defaults,
      SCR = SQU.SCREENS,
      ws = U3.warnings.slice(0, SQU.LIMITS.warnings[1]).map((w, i) => ({
        at: SCR.indexOf(w.screen ?? SCR[Math.min(i, 2)]),
        m: {
          from: w.from ?? D.from,
          app: w.app ?? D.app,
          t: w.text,
          f: 'f' + i,
          label: w.sign,
          why: praise(w.why),
          plainWhy: w.why,
          me: w.reply,
        },
      })),
      ts = (U3.tricky ?? []).slice(0, SQU.LIMITS.tricky[1]).map((x, i) => ({
        at: SCR.indexOf(x.screen ?? SCR[i % 3]),
        m: { from: x.from ?? D.from, app: x.app ?? D.app, t: x.text, d: 1, dwhy: x.why },
      })),
      on = (k) => {
        const w = ws.filter((x) => x.at === k).map((x) => x.m),
          t = ts.filter((x) => x.at === k).map((x) => x.m);
        return Array.from({ length: Math.max(w.length, t.length) }, (_, j) => [t[j], w[j]])
          .flat()
          .filter(Boolean);
      };
    LEVELS[0] = {
      ...LEVELS[0],
      name: U3.chatName ?? O.chatName,
      msgs: [...O.chat.before.map((t) => ({ t })), ...on(0), ...O.chat.after.map((t) => ({ t }))],
    };
    LEVELS[1] = {
      ...LEVELS[1],
      name: U3.groupName ?? O.groupName,
      msgs: [...O.group.before, ...on(1), ...O.group.after],
    };
    LEVELS[2] = { ...LEVELS[2], msgs: [...O.alerts.before, ...on(2), ...O.alerts.after] };
  }
  /* השם בראש הטלפון, עד שהשיחה הראשונה מתחילה */
  $('.ph-top b').textContent = LEVELS[0].name;
  const FLAGS = LEVELS.flatMap((l) => l.msgs.filter((m) => m.f));
  const COLORS = ['#9B6BFF', '#FF7A45', '#11A37F', '#3A6BFF', '#E0447A'];
  const colOf = (n) => COLORS[[...String(n)].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];

  /* ===================== חיי החדר ===================== */
  const POS = {
    bean: [262, 128, 1],
    desk: [540, 150, 0.8],
    bed: [178, 214, 0.56],
    door: [120, 180, 0.72],
    away: [262, 128, 1],
  };
  let lifeAuto = true,
    where = 'bean',
    lastWhere = '';
  function lifeAt(min) {
    const h = (((min / 60) % 24) + 24) % 24;
    return h < 6.8
      ? 'bed'
      : h < 7.8
        ? 'desk'
        : h < 14.5
          ? 'away'
          : h < 17
            ? 'desk'
            : h < 22.3
              ? 'bean'
              : 'bed';
  }
  function setWhere(w, quiet) {
    where = w;
    const [x, y, s] = POS[w];
    qbPos(x, y, s);
    $('#qbg').style.opacity = w === 'away' ? 0 : 1;
    op('qbPh', w === 'bean' ? 1 : 0);
    op('blanket', w === 'bed' ? 1 : 0);
    op('bag', w === 'away' ? 0 : 1);
    op('zz', w === 'bed' ? 1 : 0);
    op('lapS2', w === 'desk' ? 1 : 0);
    E.lamp = w === 'away' ? 0 : w === 'bed' ? 0.15 : 1;
    env({});
    if (!quiet && w !== lastWhere && w !== 'away')
      setTimeout(() => motion('#qbg', 'QueenB'), room.classList.contains('fast') ? 380 : 1500);
    lastWhere = w;
  }
  function life() {
    if (lifeAuto) {
      const w = lifeAt(simMin);
      if (w !== where) setWhere(w);
    }
  }
  const mLast = {};
  function motion(sel, label) {
    const el = document.querySelector(sel);
    if (!el || room.classList.contains('fast') || Date.now() - (mLast[label] || 0) < 2500) return;
    mLast[label] = Date.now();
    const r = el.getBoundingClientRect(),
      s = scr.getBoundingClientRect();
    if (!r.width) return;
    const b = document.createElement('div');
    b.className = 'mbox';
    b.innerHTML = `<i>${esc(I18n.t('stage3.room.motion', { name: label }))}</i>`;
    Object.assign(b.style, {
      left: r.left - s.left - 4 + 'px',
      top: r.top - s.top - 4 + 'px',
      width: r.width + 8 + 'px',
      height: r.height + 8 + 'px',
    });
    scr.append(b);
    setTimeout(() => b.remove(), 1300);
  }
  let catX = 640,
    catT = 0;
  function catTick() {
    if (scr.classList.contains('frozen')) return;
    const c = $('#cat');
    if (!c) return;
    if (--catT > 0) return;
    const night = todOf(simMin) < 0.2;
    const nx = night ? 330 : 120 + Math.random() * 560;
    catT = night ? 60 : 20 + Math.random() * 30;
    const dir = nx < catX ? -1 : 1;
    c.style.transition = `transform ${Math.abs(nx - catX) / 90 + 0.3}s linear`;
    c.style.transform = `translate(${nx}px,0) scale(${dir},1)`;
    catX = nx;
    if (Math.random() < 0.4) setTimeout(() => motion('#cat', I18n.t('stage3.room.cat')), 400);
  }
  setInterval(catTick, 250);
  setInterval(() => {
    if (
      !room.classList.contains('fast') &&
      !scr.classList.contains('frozen') &&
      $('#power').classList.contains('off')
    )
      setTime(simMin + 1 / 6, simDay);
  }, 1000);
  setInterval(() => {
    $('#sec').textContent = ':' + String(Math.floor(performance.now() / 1000) % 60).padStart(2, '0');
  }, 250);

  /* ===================== מה אפשר לגעת בו ===================== */
  function ctl() {
    $('#kType').hidden = !V || !!SR;
    const micOn = !!V && !!SR && !$('#mic').disabled;
    $('#micw').classList.toggle('idle', !micOn && $('#kStop').hidden);
    $('#dialw').classList.toggle('idle', !armed);
    dial.setAttribute('tabindex', armed ? '0' : '-1');
    dial.setAttribute('aria-disabled', armed ? 'false' : 'true');
  }
  setInterval(ctl, 200);

  /* ===================== הסבר ממוקד על התהליך ===================== */
  const HOW = STORY.tour.map(({ target, title, text }) => [target, title, text]);
  function how() {
    return new Promise((res) => {
      let i = 0;
      const hi = $('#tourHi'),
        tip = $('#tourTip');
      hi.classList.add('on');
      tip.classList.add('on');
      const show = () => {
        const [sel, t, d] = HOW[i],
          el = document.querySelector(sel);
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        Object.assign(hi.style, {
          left: r.left - 8 + 'px',
          top: r.top - 8 + 'px',
          width: r.width + 16 + 'px',
          height: r.height + 16 + 'px',
        });
        tip.innerHTML = `<small>${esc(I18n.t('stage3.tour.label'))}</small><b>${esc(t)}</b><p>${esc(d)}</p><div class="dots">${HOW.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div><button class="btn" id="tNext">${esc(i < HOW.length - 1 ? I18n.t('stage3.tour.next') : I18n.t('stage3.tour.done'))}</button></div>`;
        const tw = Math.min(330, innerWidth - 24);
        let tx = r.left + r.width / 2 - tw / 2;
        tx = Math.max(12, Math.min(innerWidth - tw - 12, tx));
        let ty = r.bottom + 18;
        if (ty + 220 > innerHeight) ty = Math.max(12, r.top - 230);
        Object.assign(tip.style, { left: tx + 'px', top: ty + 'px', width: tw + 'px' });
        tone(880 + i * 60, 0.06, 'sine', 0.05);
        $('#tNext').focus();
        $('#tNext').onclick = () => {
          i++;
          i < HOW.length ? show() : end();
        };
      };
      const end = () => {
        hi.classList.remove('on');
        tip.classList.remove('on');
        removeEventListener('resize', show);
        res();
      };
      addEventListener('resize', show);
      show();
    });
  }

  /* ===================== כלים ===================== */
  let xp = 0,
    caught = new Set(),
    wrongs = 0,
    sCur = null,
    sPause = false;
  function addXp(d) {
    xp += d;
    const e = $('#xp');
    if (e) {
      e.textContent = I18n.t('common.xp', { xp });
      e.dataset.xp = xp;
      e.classList.add('bump');
      setTimeout(() => e.classList.remove('bump'), 220);
    }
  }
  const cam = (n, t) => {
    $('#md').textContent = `CAM 0${n} · ${t}`;
  };
  function freezeT() {
    scr.classList.add('frozen');
    room.classList.add('frozen');
    reelSpd = 0;
    $('#rec').textContent = '⏸ PAUSE';
    sweep(900, 120, 0.7, 0.04);
  }
  function unfreeze() {
    scr.classList.remove('frozen');
    room.classList.remove('frozen');
    $('#rec').textContent = 'REC';
  }
  async function fastTo(d1, m1, ms) {
    lifeAuto = true;
    $('#rec').textContent = '▶▶ ×240';
    scr.classList.add('ff');
    reelSpd = 12;
    sweep(300, 900, ms / 1000, 0.025);
    await animTime(simDay, simMin, d1, m1, ms, () => life());
    scr.classList.remove('ff');
    reelSpd = 0.6;
    $('#rec').textContent = 'REC';
  }
  async function rewindTo(d, m, label) {
    phone(false);
    ntfOff();
    unfreeze();
    scr.classList.add('rw');
    $('#rec').textContent = '◀◀ ' + (label || I18n.t('stage3.machine.rewinding'));
    reelSpd = -16;
    sweep(1400, 160, 1.8);
    $('#dev').classList.remove('bad');
    const cn = clearNotes();
    lifeAuto = true;
    await animTime(simDay, simMin, d, m, 1800, () => life());
    await cn;
    scr.classList.add('noise');
    await wait(300);
    scr.classList.remove('rw', 'noise');
    reelSpd = 0.6;
    $('#rec').textContent = 'REC';
  }
  let fireFn = null;
  function armDial(fn, msg) {
    fireFn = fn;
    armed = true;
    armBase = dA;
    dial.classList.add('ready');
    $('#kSend').hidden = false;
    $('#kSend').textContent = I18n.t('stage3.controls.sendToPast');
    $('#vmsg').textContent = msg;
    ctl();
    setTimeout(() => $('#dialw').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 150);
  }
  function fire() {
    if (!fireFn) return;
    const f = fireFn;
    fireFn = null;
    armed = false;
    dial.classList.remove('ready');
    $('#kSend').hidden = true;
    ctl();
    f();
  }
  function dayCard(L) {
    const n = $('#nxt'),
      m = ((L.min % 1440) + 1440) % 1440;
    n.innerHTML = `<div><small>${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}</small><b>${esc(dayName(L.day))}</b></div>`;
    n.classList.remove('on');
    void n.offsetWidth;
    n.classList.add('on');
    setTimeout(() => n.classList.remove('on'), 1600);
  }
  /* שלושה סוגי מסך: צ'אט אישי, צ'אט קבוצתי, התראות */
  function openView(L) {
    if (L.type === 'notify') {
      phone(false);
      $('#ntfs').innerHTML = '';
      $('#ntfs').classList.add('on');
      cam(1, I18n.t('stage3.machine.camRoom'));
      return;
    }
    phClear();
    $('.ph-top b').textContent = L.name;
    $('#phSt').textContent = L.sub;
    $('#phone').classList.toggle('grp', L.type === 'group');
    $('.ph-top i').style.background = L.type === 'group' ? '#11D69B' : '#FFD93D';
    $('.ph-top i').innerHTML = imageHtml(L.avatar);
    phone(true);
    cam(2, I18n.t('stage3.machine.camPhone'));
  }
  function ntfOff() {
    $('#ntfs').classList.remove('on');
  }
  async function msgIn(L, m) {
    if (L.type === 'notify') {
      const n = document.createElement('div');
      n.className = 'nt';
      n.innerHTML = `<i style="background:${colOf(m.app)}">${esc((m.app || '?')[0])}</i><div><small>${esc(m.app || '')} · ${esc(m.from || '')}</small><span>${esc(m.t)}</span></div>`;
      const box = $('#ntfs');
      box.prepend(n);
      while (box.children.length > 4) box.lastChild.remove();
      tone(1180, 0.05, 'square', 0.03);
      tone(1480, 0.05, 'square', 0.03);
      return n;
    }
    const d = document.createElement('div');
    d.className = 'pm them dots';
    d.innerHTML = '<i></i><i></i><i></i>';
    $('#phList').append(d);
    await wait(L.type === 'group' ? 450 : 750);
    d.remove();
    const el = pm('them', m.t);
    el.insertAdjacentHTML('beforeend', imageHtml(m.img));
    if (L.type === 'group' && m.from) {
      const w = document.createElement('b');
      w.className = 'who';
      w.style.color = colOf(m.from);
      w.textContent = m.from;
      el.prepend(w);
    }
    return el;
  }

  /* ===================== הסיפור ===================== */
  async function prologue() {
    setLeds(0);
    lifeAuto = false;
    env({ tod: 0, storm: 1, good: 0, door: 0 });
    setTime(23 * 60 + 50, 30);
    setWhere('bean', 1);
    drawQB('sad');
    cam(1, I18n.t('stage3.machine.camRoom'));
    await notes(TALE.alerts);
    drawPhoto(0);
    $('#pol').classList.add('dev');
    guide('...', '', 'sad');
    await tx(TALE.plea, I18n.t('stage3.story.willHelp'), 'sad');
    develop(0);
    guide(I18n.t('stage3.guide.thanks'), null, 'think');
    await wait(400);
    await how();
    await rewindTo(LEVELS[0].day, LEVELS[0].min - 20, I18n.t('stage3.machine.toWeekStart'));
    env({ storm: 0 });
    drawQB('happy');
    game();
  }
  async function game() {
    caught = new Set();
    wrongs = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      const L = LEVELS[i];
      setLeds(i + 1);
      if (i) {
        phone(false);
        ntfOff();
        await fastTo(L.day, L.min - 20, 2200);
      }
      dayCard(L);
      await wait(1500);
      lifeAuto = false;
      setWhere('bean');
      if (!V) {
        $('#kStop').hidden = false;
        openVoice({ stop: onStop, keep: 1 });
        lamps([]);
        showMic();
        if (micWanted) startMic();
      }
      openView(L);
      await wait(500);
      await runLevel(L);
    }
    closeVoice();
    $('#live').dataset.ph = '';
    $('#live').textContent = '';
    $('#kStop').hidden = true;
    phone(false);
    ntfOff();
    addXp(15 * caught.size);
    freezeT();
    lamps(FLAGS.map((m) => ({ id: m.f })));
    FLAGS.forEach((m) => litLamp(m.f));
    guide(
      caught.size === FLAGS.length
        ? I18n.t('stage3.guide.caughtAll')
        : I18n.t('stage3.guide.caughtSome', { caught: caught.size, total: FLAGS.length }),
      null,
      'happy',
    );
    await whyBack();
    armDial(replay, I18n.t('stage3.guide.allReady'));
  }
  function whyBack() {
    return new Promise((r) => {
      const m = $('#mission');
      if (matchMedia('(max-width:600px)').matches) {
        if (m.parentNode !== document.body) document.body.append(m);
      } else if (m.parentNode !== scr) scr.append(m);
      m.innerHTML = `<div class="mi"><small>${esc(I18n.t('stage3.story.whyBackLabel'))}</small><h3>${esc(STORY.whySendBack.title)}</h3><p>${esc(STORY.whySendBack.text)}</p><button class="btn" id="mGo">${esc(I18n.t('stage3.story.whyBackGo'))}</button></div>`;
      m.classList.add('on');
      tone(660, 0.1);
      tone(990, 0.12);
      setTimeout(() => $('#mGo').focus(), 60);
      $('#mGo').onclick = () => {
        m.classList.remove('on');
        r();
      };
    });
  }
  function litLamp(f) {
    const m = FLAGS.find((x) => x.f === f);
    if (!document.querySelector(`.lamp[data-c="${f}"]`))
      $('#lamps').insertAdjacentHTML(
        'beforeend',
        `<span class="lamp" data-c="${f}"><i></i><span></span></span>`,
      );
    const lp = document.querySelector(`.lamp[data-c="${f}"]`);
    if (lp && m) {
      lp.className = 'lamp got';
      lp.querySelector('span').textContent = m.label;
    }
  }
  let sLate = null;
  async function runLevel(L) {
    for (const m of L.msgs) {
      while (sPause || micAsking) await wait(100);
      const el = await msgIn(L, m);
      sCur = { m, el };
      el.classList.add('live');
      reelSpd = 6;
      const t0 = Date.now();
      while (Date.now() - t0 < L.dwell || sPause || micAsking) await wait(80);
      el.classList.remove('live');
      sCur = null;
      if (m.f && !caught.has(m.f)) {
        el.classList.add('flag');
        sLate = { m, el, t: Date.now() };
      }
    }
    await wait(1400);
    sLate = null;
    const missed = L.msgs.filter((m) => m.f && !caught.has(m.f));
    if (missed.length) {
      guide(I18n.t('stage3.guide.missed', { count: missed.length }), null, 'think');
      scr.classList.add('rw');
      reelSpd = -10;
      await wait(900);
      scr.classList.remove('rw');
      reelSpd = 0.6;
      for (const m of missed) {
        const el = await msgIn(L, m);
        sCur = { m, el };
        el.classList.add('live');
        const t0 = Date.now();
        while (Date.now() - t0 < 4200 || sPause || micAsking) await wait(80);
        el.classList.remove('live');
        sCur = null;
        if (!caught.has(m.f)) {
          el.classList.add('caught');
          guide(I18n.t('stage3.guide.theSignWas', { label: m.label, why: m.plainWhy }), null, 'think');
          await wait(2600);
        }
      }
    }
    await wait(400);
  }
  async function onStop() {
    if (sPause) return;
    const hit =
      sCur && sCur.m.f && !caught.has(sCur.m.f)
        ? sCur
        : sLate && Date.now() - sLate.t < 1600 && !caught.has(sLate.m.f)
          ? sLate
          : null;
    if (hit) {
      const { m, el } = hit;
      sPause = true;
      caught.add(m.f);
      if (hit === sLate) sLate = null;
      el.classList.remove('live', 'flag');
      el.classList.add('caught');
      stamp(I18n.t('stage3.story.stampCaught'));
      chime();
      litLamp(m.f);
      freezeT();
      guide(m.why, null, 'happy');
      await wait(2000);
      unfreeze();
      sPause = false;
      return;
    }
    if (sCur && !sCur.m.f) {
      const { m, el } = sCur;
      wrongs++;
      tone(200, 0.15, 'sawtooth', 0.05);
      el.classList.add('nope');
      setTimeout(() => el.classList.remove('nope'), 500);
      guide(m.dwhy || I18n.t('stage3.guide.normalMessage'), null, 'think');
    }
  }
  /* הרצה חוזרת: QueenB מזהה בעצמה */
  async function replay() {
    await rewindTo(LEVELS[0].day, LEVELS[0].min - 5, I18n.t('stage3.machine.signsToPast'));
    lifeAuto = false;
    setWhere('bean');
    for (const L of LEVELS) {
      setTime(L.min, L.day);
      openView(L);
      cam(L.type === 'notify' ? 1 : 2, I18n.t('stage3.machine.camNewPast'));
      dayCard(L);
      await wait(900);
      for (const f of L.msgs.filter((m) => m.f)) {
        if (L.type === 'notify') {
          const n = await msgIn(L, f);
          n.classList.add('caught');
          const r = document.createElement('div');
          r.className = 'nt me';
          r.innerHTML = `<i style="background:#FFD93D">Q</i><div><small>${esc(I18n.t('stage3.story.queenbReplies'))}</small><span>${esc(f.me)}</span></div>`;
          $('#ntfs').prepend(r);
        } else {
          const el = pm('them caught', f.t);
          if (L.type === 'group' && f.from) {
            const w = document.createElement('b');
            w.className = 'who';
            w.style.color = colOf(f.from);
            w.textContent = f.from;
            el.prepend(w);
          }
          await wait(350);
          pm('me', f.me);
        }
        stamp(I18n.t('stage3.story.stampSpotted'), 1);
        await wait(950);
      }
      phone(false);
      ntfOff();
      await wait(300);
    }
    cam(1, I18n.t('stage3.machine.camRoom'));
    const ratio = caught.size / FLAGS.length;
    develop(ratio >= 0.9 ? 4 : ratio >= 0.6 ? 3 : 2);
    drawQB('joy');
    chime();
    setLeds(LEVELS.length, 'g');
    guide(TALE.afterReplay, null, 'joy');
    await wait(2600);
    epilogue();
  }
  async function epilogue() {
    await fastTo(30, 17 * 60, 3000);
    lifeAuto = false;
    env({ tod: 0.9, door: 0, good: 1, storm: 0 });
    setWhere('bean');
    drawQB('joy');
    await tx(TALE.thanks, I18n.t('stage3.story.toSummary'), 'joy');
    finish();
  }
  function finish() {
    subOff();
    $('#dev').style.display = 'none';
    const e = $('#end');
    e.classList.add('on');
    const sc = caught.size / FLAGS.length - Math.min(0.25, wrongs * 0.03),
      stars = sc >= 0.85 ? 3 : sc >= 0.5 ? 2 : 1;
    $('#endTitle').textContent =
      stars === 3
        ? I18n.t('stage3.end.title3')
        : stars === 2
          ? I18n.t('stage3.end.title2')
          : I18n.t('stage3.end.title1');
    $('#stars').innerHTML = [0, 1, 2]
      .map((i) => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${i * 0.2}s">★</span>`)
      .join('');
    $('#check').innerHTML =
      LEVELS.map((L) => {
        const fs = L.msgs.filter((m) => m.f),
          c = fs.filter((m) => caught.has(m.f)).length;
        return `<li class="${c === fs.length ? 'ok' : ''}"><span>${c === fs.length ? '✓' : '•'}</span><div>${I18n.tHtml('stage3.end.dayHtml', { day: dayName(L.day), caught: c, total: fs.length, signs: I18n.formatList(fs.map((m) => m.label)) })}</div></li>`;
      }).join('') +
      (wrongs
        ? `<li><span>•</span><div>${esc(I18n.t('stage3.end.wrongStops', { count: wrongs }))}</div></li>`
        : '');
    addXp(stars * 10);
    $('#xpEnd').textContent = I18n.t('common.xp', { xp });
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.25), i * 130));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function start() {
    document.body.dataset.noHint = '1';
    xp = 0;
    $('#xp') && (($('#xp').textContent = I18n.t('common.xp', { xp: 0 })), ($('#xp').dataset.xp = 0));
    $('#end').classList.remove('on');
    $('#dev').style.display = '';
    phone(false);
    ntfOff();
    $('#power').classList.add('off');
    scr.classList.add('noise');
    sweep(80, 600, 0.5, 0.04);
    await wait(650);
    scr.classList.remove('noise');
    $('#dev').scrollIntoView({ behavior: 'smooth', block: 'start' });
    prologue();
  }
  /* ===================== חיבורים ===================== */
  buildRoom();
  roomExtras();
  buildDeck();
  drawPhoto(0);
  setTime(21 * 60 + 40, 1);
  setWhere('bean', 1);
  requestAnimationFrame(deckFrame);
  guide(I18n.t('stage3.guide.waiting'), null, 'think');
  cam(1, I18n.t('stage3.machine.camRoom'));
  $('#go').onclick = start;
  $('#again').onclick = start;
  $('#mic').onclick = () => {
    if (micWanted) turnMicOff();
    else startMic();
  };
  $('#useMic').onchange = (e) => {
    micWanted = e.target.checked;
    $('#micNote').hidden = !micWanted;
  };
  if (!SR) {
    $('#useMic').disabled = true;
    $('#useMicText').textContent = I18n.t('stage3.power.noMicSupport');
  }
  /* כשעוברים ללשונית אחרת, המיקרופון נכבה */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && recOn) turnMicOff(I18n.t('stage3.mic.tabHidden'));
  });
  $('#kSend').onclick = () => fire();
  $('#kStop').onclick = () => onStop();
  $('#kType').onclick = () => onStop();
  Sound.setUpMuteButton($('#snd'));
  /* כלי בדיקה: נפתח רק עם ?tune בכתובת, כדי ששחקנים לא יגיעו אליו */
  if (new URLSearchParams(location.search).has('tune'))
    window.__tm = {
      st: () => ({
        V: V ? 'stop' : null,
        armed,
        cur: sCur ? sCur.m.f || 'n' : null,
        caught: [...caught],
        wrongs,
      }),
      stop: () => onStop(),
      fire: () => fire(),
      why: () => whyBack(),
    };
})();
