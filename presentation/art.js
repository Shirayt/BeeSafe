/* הציורים. QueenB, הכוורת, העננים והמשושה הועתקו מהאפליקציה (frontend/src/queenb, frontend/src/pages/map). */
window.DECK_ART = (() => {
  let count = 0;

  const HEX =
    'M78.9 15.5Q100 4 121.1 15.5L174.9 45.0Q196 56.5 196.0 80.5L196.0 145.5Q196 169.5 174.9 181.0L121.1 210.5Q100 222 78.9 210.5L25.1 181.0Q4 169.5 4.0 145.5L4.0 80.5Q4 56.5 25.1 45.0Z';
  const BODY =
    'M100 46C146 46 162 86 162 124C162 166 138 190 100 190C62 190 38 166 38 124C38 86 54 46 100 46Z';

  const queenb = (className = '') => {
    count += 1;
    const id = `bee${count}`;
    return `<svg class="qb ${className}" viewBox="0 0 200 215" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${BODY}"/></clipPath></defs>
      <ellipse class="qb-sh" cx="100" cy="204" rx="46" ry="7" fill="#2D2545" opacity=".12"/>
      <g class="qb-all">
        <g class="qb-wl"><ellipse cx="54" cy="84" rx="26" ry="18" transform="rotate(-28 54 84)" fill="#EAF4FF" stroke="#C9DEF5" stroke-width="2.5"/></g>
        <g class="qb-wr"><ellipse cx="146" cy="84" rx="26" ry="18" transform="rotate(28 146 84)" fill="#EAF4FF" stroke="#C9DEF5" stroke-width="2.5"/></g>
        <path d="M86 50Q80 30 70 24M114 50Q120 30 130 24" stroke-width="4" stroke="#2D2545" fill="none" stroke-linecap="round"/>
        <circle cx="69" cy="23" r="7" fill="#c7a431"/><circle cx="131" cy="23" r="7" fill="#c7a431"/>
        <path d="${BODY}" fill="var(--bee, #FFD23F)"/>
        <g clip-path="url(#${id})">
          <rect x="30" y="152" width="140" height="13" fill="#2B2D6E"/><rect x="30" y="174" width="140" height="30" fill="#2B2D6E"/>
          <ellipse cx="78" cy="78" rx="30" ry="20" fill="#ffe695" opacity=".55"/>
        </g>
        <ellipse cx="78" cy="192" rx="13" ry="8" fill="#2D2545"/><ellipse cx="122" cy="192" rx="13" ry="8" fill="#2D2545"/>
        <ellipse cx="40" cy="130" rx="8" ry="11" fill="#c7a431"/><ellipse cx="160" cy="130" rx="8" ry="11" fill="#c7a431"/>
        <g class="qb-eyes">
          <ellipse cx="82" cy="112" rx="7.5" ry="9.5" fill="#2D2545"/><circle cx="84.5" cy="108" r="2.8" fill="#fff"/>
          <ellipse cx="118" cy="112" rx="7.5" ry="9.5" fill="#2D2545"/><circle cx="120.5" cy="108" r="2.8" fill="#fff"/>
        </g>
        <ellipse cx="68" cy="126" rx="9" ry="5.5" fill="#FF8FB1" opacity=".75"/><ellipse cx="132" cy="126" rx="9" ry="5.5" fill="#FF8FB1" opacity=".75"/>
        <path d="M92 128q8 8 16 0" stroke-width="4" stroke="#2D2545" fill="none" stroke-linecap="round"/>
      </g></svg>`;
  };

  const hive = () => `<svg class="hive" viewBox="0 0 160 152" aria-hidden="true">
      <ellipse class="hive-ground" cx="80" cy="145" rx="74" ry="6"/>
      <g class="hive-rings"><rect x="56" y="5" width="48" height="24" rx="12"/><rect x="38" y="23" width="84" height="26" rx="13"/><rect x="25" y="43" width="110" height="28" rx="14"/><rect x="15" y="65" width="130" height="29" rx="14.5"/><rect x="9" y="88" width="142" height="30" rx="15"/><rect x="13" y="112" width="134" height="32" rx="15"/></g>
      <path class="hive-honey" d="M55 16C55 3 105 3 105 16 113 18 121 24 121 34 121 44 112 44 111 36 110 31 104 32 104 38 104 58 93 58 92 42 91 34 84 35 84 41 84 48 76 48 75 41 74 34 67 35 67 45 66 64 54 62 54 46 54 36 49 34 48 38 46 46 39 43 39 34 39 24 47 18 55 16Z"/>
      <path class="hive-shine" d="M66 13C72 9 82 8 88 9M28 76C27 79 27 82 28 85M22 99C21 102 21 105 22 108"/>
      <path class="hive-frame" d="M56 144V114a24 24 0 0 1 48 0V144Z"/><path class="hive-inside" d="M61 144V114a19 19 0 0 1 38 0V144Z"/><path class="hive-lamp" d="M66 144V126a14 14 0 0 1 28 0V144Z"/>
      <g class="hive-door"><path class="hive-wood" d="M61 144V114a19 19 0 0 1 38 0V144Z"/><path class="hive-grain" d="M73.5 98V144M86.5 98V144"/><circle class="hive-knob" cx="93" cy="124" r="2.6"/></g>
    </svg>`;

  const hex = (className = '') =>
    `<svg class="hex ${className}" viewBox="0 0 200 226" preserveAspectRatio="none" aria-hidden="true"><path d="${HEX}"/></svg>`;

  const drop = () =>
    '<svg class="drop" viewBox="0 0 40 52" aria-hidden="true"><path class="drop-body" d="M20 2C24 14 37 21 37 34A17 17 0 0 1 3 34C3 21 16 14 20 2Z"/><path class="drop-shine" d="M11 33a9 9 0 0 0 6 9"/><circle cx="15" cy="31" r="1.900"/><circle cx="25" cy="31" r="1.900"/><path class="drop-smile" d="M17 36q3 3 6 0"/></svg>';

  const drip = () =>
    '<svg class="drip" viewBox="0 0 210 104" aria-hidden="true"><path class="drip-honey" d="M0 0H210C207 13 197 17 186 17 172 17 171 38 159 38 147 38 149 22 137 22 123 22 127 60 113 60 99 60 103 28 89 28 75 28 80 92 64 92 48 92 53 42 39 42 28 42 31 68 18 68 8 68 5 60 0 56Z"/><path class="drip-shine" d="M12 12H92M108 12h12M64 48v26M113 36v10M18 48v6"/></svg>';

  const cloud = (className) =>
    `<svg class="cloud ${className}" viewBox="0 0 120 56" aria-hidden="true"><path d="M22 54a18 18 0 0 1-2-36A24 24 0 0 1 64 12a18 18 0 0 1 30 12 15 15 0 0 1 4 30z"/></svg>`;

  const line = (body, box = 32) =>
    `<svg class="icon" viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;
  /* סמלי המשחקים, לפי הסדר */
  const games = [
    line(
      '<rect x="5" y="2.5" width="15" height="26" rx="3.5"/><path d="M10.5 6h4"/><circle cx="20" cy="17" r="6"/><path d="M24.5 21.5 29 26"/>',
    ),
    line(
      '<path d="M5 24 3 10l7.5 5.5L16 6l5.5 9.5L29 10l-2 14z"/><path d="M6 28.5h20"/><circle cx="16" cy="19.5" r="1.2"/>',
    ),
    line(
      '<circle cx="17" cy="16.5" r="11.5"/><path d="M17 9.5v7l4.5 3"/><path fill="none" d="M2.5 9.5 5.7 14l4.3-3.6"/>',
    ),
    line(
      '<path d="M8 9h16c3 2.5 4 5 4 9 0 7-3 11-6 11H10c-3 0-6-4-6-11 0-4 1-6.5 4-9z"/><rect x="7" y="3" width="18" height="6" rx="2.5"/><path d="M16 13.5l4.3 2.5v5L16 23.5 11.700 21v-5z"/>',
    ),
  ];
  /* הלוגו של האתר, כמו ב-BeeSafeLogo.tsx */
  const logo = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="bslogo"><path d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z" /></clipPath></defs><g fill="#FFF8DC" fill-opacity=".9" stroke="#9CC9E8" stroke-width="1.6"><ellipse cx="24" cy="36" rx="19" ry="12" transform="rotate(-32 24 36)" /><ellipse cx="21" cy="54" rx="12" ry="7.5" transform="rotate(-12 21 54)" /><ellipse cx="96" cy="36" rx="19" ry="12" transform="rotate(32 96 36)" /><ellipse cx="99" cy="54" rx="12" ry="7.5" transform="rotate(12 99 54)" /></g><path d="M50 23Q45 12 38 8M70 23Q75 12 82 8" stroke="#2D2545" stroke-width="2.8" stroke-linecap="round" fill="none" /><g fill="#C98F00" stroke="#2D2545" stroke-width="1.6"><circle cx="38" cy="8" r="5" /><circle cx="82" cy="8" r="5" /></g><g fill="#FFD23F"><ellipse cx="20" cy="76" rx="7" ry="11" transform="rotate(20 20 76)" /><ellipse cx="100" cy="76" rx="7" ry="11" transform="rotate(-20 100 76)" /></g><g fill="#2D2545" opacity=".7"><ellipse cx="46" cy="106" rx="9" ry="5" /><ellipse cx="74" cy="106" rx="9" ry="5" /></g><path d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z" fill="#FFD23F" /><g clip-path="url(#bslogo)" fill="#2D2545" opacity=".88"><rect y="84" width="120" height="8" rx="2" /><rect y="98" width="120" height="8" rx="2" /></g><path d="M60 18C89 18 103 42 103 68C103 94 85 107 60 107C35 107 17 94 17 68C17 42 31 18 60 18Z" fill="none" stroke="#C98F00" stroke-width="1.5" opacity=".5" /><path d="M38 30C44 24 52 22 58 22" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5" fill="none" /><g fill="#FF8FAB" opacity=".55"><ellipse cx="35" cy="67" rx="6" ry="3.6" /><ellipse cx="85" cy="67" rx="6" ry="3.6" /></g><g fill="#2D2545"><ellipse cx="46" cy="55" rx="5.2" ry="6.5" /><ellipse cx="74" cy="55" rx="5.2" ry="6.5" /></g><g fill="#fff"><circle cx="47.6" cy="52.8" r="1.8" /><circle cx="75.6" cy="52.8" r="1.8" /></g><path d="M54 70Q60 75.5 66 70" stroke="#2D2545" stroke-width="3" stroke-linecap="round" fill="none" /></svg>`;

  const icons = {
    wrench: line(
      '<path d="M27 8.500a7 7 0 0 1-9.500 8L9 25a3 3 0 0 1-4.300-4.200l8.700-8.500a7 7 0 0 1 8.500-9.200L18 7l1 5 5 1z"/>',
    ),
    clock: line('<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/>'),
    pin: line(
      '<path d="M16 29C10 22 6 18 6 13a10 10 0 0 1 20 0c0 5-4 9-10 16z"/><circle cx="16" cy="13" r="3.500"/>',
    ),
    people: line(
      '<circle cx="11" cy="10" r="5"/><path d="M2.500 27c0-6 3-9 8.500-9s8.500 3 8.500 9z"/><circle cx="23" cy="12" r="3.800"/><path d="M23 19c4 0 6.500 2.500 6.500 7h-6"/>',
    ),
    spark: line(
      '<path d="M15 4l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M26 4v5M23.500 6.500h5M26 23v5M23.500 25.500h5"/>',
    ),
    target: line(
      '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="7"/><circle cx="16" cy="16" r="2"/>',
    ),
    arrow: line('<path fill="none" d="M27 16H6M14 7l-9 9 9 9"/>'),
    table: line('<rect x="4" y="6" width="24" height="20" rx="3"/><path d="M4 13h24M12 13v13"/>'),
    print: line(
      '<path d="M8 24c2-3 2-6 2-8a6 6 0 0 1 12 0c0 4-.5 8-2 11M14 27c2-4 2-7 2-11M5 18v-2a11 11 0 0 1 22 0c0 2 0 4-.5 6"/>',
    ),
    chart: line('<path d="M5 27h22M9 27V17M16 27V8M23 27V13"/>'),
    shield: line(
      '<path d="M16 3l11 4v8c0 7-5 11.500-11 14C10 26.500 5 22 5 15V7z"/><path d="M11 16l3.500 3.500L21 13"/>',
    ),
    lock: line(
      '<rect x="6" y="14" width="20" height="14" rx="4"/><path d="M10 14v-4a6 6 0 0 1 12 0v4M16 20v3"/>',
    ),
    globe: line(
      '<circle cx="16" cy="16" r="12"/><path fill="none" d="M4 16h24M16 4c8 8 8 16 0 24M16 4c-8 8-8 16 0 24"/>',
    ),
    speech: line(
      '<path d="M7 5h18a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H15l-7 6v-6H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z"/><path d="M9 11h14M9 16h9"/>',
    ),
    tag: line('<path d="M4 5h11l13 13-10 10L4 15z"/><circle cx="10" cy="11" r="2"/>'),
    hanger: line(
      '<path fill="none" d="M12.500 8.500a3.500 3.500 0 1 1 3.500 3.500v3"/><path d="M16 15 3.500 24a1.500 1.500 0 0 0 1 2.500h23a1.500 1.500 0 0 0 1-2.500z"/>',
    ),
    flame: line(
      '<path d="M16 3c1 6 8 8 8 16a8 8 0 0 1-16 0c0-4 2-6 4-8 0 2 1 4 2 4 2-3 1-8 2-12z"/><path d="M16 27c-3 0-4-4 0-7 4 3 3 7 0 7z"/>',
    ),
    cup: line(
      '<path d="M9 4h14v8a7 7 0 0 1-14 0z"/><path fill="none" d="M9 6H4c0 5 2 7 5 7M23 6h5c0 5-2 7-5 7M16 19v5"/><path d="M10 28c0-3 2-4 6-4s6 1 6 4z"/>',
    ),
    mic: line(
      '<rect x="11" y="3" width="10" height="16" rx="5"/><path fill="none" d="M6 15a10 10 0 0 0 20 0M16 25v4M11 29h10"/>',
    ),
    bulb: line(
      '<path d="M12 23c0-4-5-5-5-11a9 9 0 0 1 18 0c0 6-5 7-5 11z"/><path d="M12.500 27h7M16 23v-7M13 13l3 3 3-3"/>',
    ),
    moon: line('<path d="M20 4a12.500 12.500 0 1 0 8 17A11 11 0 0 1 20 4z"/>'),
    sound: line(
      '<path d="M4 12h6l8-7v22l-8-7H4z"/><path fill="none" d="M22 11a7 7 0 0 1 0 10M25.500 7.500a12 12 0 0 1 0 17"/>',
    ),
    feather: line(
      '<path d="M27 5C15 4 8 11 8 22c11 1 18-5 19-17z"/><path fill="none" d="M4 28 20 12M13 19h7"/>',
    ),
    devices: line(
      '<rect x="3" y="6" width="20" height="14" rx="2.500"/><path d="M9 25h7M13 20v5"/><rect x="20" y="13" width="9" height="15" rx="2.500"/>',
    ),
  };

  return { queenb, hive, hex, drop, drip, cloud, games, icons, logo };
})();
