import { m, type Variants } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useFormat } from '../../i18n/format.ts';
import { beeNameOf } from '../../queenb/bee-name.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { closetProgress } from '../../queenb/unlock.ts';
import type { Bee } from '../../queenb/use-bee.ts';

const HouseLink = m.create(Link);

/* The door turns on its hinge: narrower, and a little slanted, as a door seen from the front */
const DOOR: Variants = {
  closed: { scaleX: 1, skewY: 0 },
  open: { scaleX: 0.3, skewY: 9 },
};
const SWING = { type: 'spring', stiffness: 170, damping: 19 } as const;

/* The sign's room for a name; a longer one is pressed into it */
const SIGN_TEXT = 54;
const SIGN_FITS = 7;

/** The hive: rings of straw and honey, with a round wooden door and the bee's name on a sign over it. Its link says what it is */
function Hive({ name }: { name: string }) {
  return (
    <svg className="hive" viewBox="0 0 160 152" aria-hidden="true">
      <ellipse className="hive-ground" cx="80" cy="145" rx="74" ry="6" />
      <g className="hive-rings">
        <rect x="56" y="5" width="48" height="24" rx="12" />
        <rect x="38" y="23" width="84" height="26" rx="13" />
        <rect x="25" y="43" width="110" height="28" rx="14" />
        <rect x="15" y="65" width="130" height="29" rx="14.5" />
        <rect x="9" y="88" width="142" height="30" rx="15" />
        <rect x="13" y="112" width="134" height="32" rx="15" />
      </g>
      <path
        className="hive-honey"
        d="M55 16C55 3 105 3 105 16 113 18 121 24 121 34 121 44 112 44 111 36 110 31 104 32 104 38 104 58 93 58 92 42 91 34 84 35 84 41 84 48 76 48 75 41 74 34 67 35 67 45 66 64 54 62 54 46 54 36 49 34 48 38 46 46 39 43 39 34 39 24 47 18 55 16Z"
      />
      <path
        className="hive-shine"
        d="M66 13C72 9 82 8 88 9M28 76C27 79 27 82 28 85M22 99C21 102 21 105 22 108"
      />
      <path className="hive-frame" d="M56 144V114a24 24 0 0 1 48 0V144Z" />
      <path className="hive-inside" d="M61 144V114a19 19 0 0 1 38 0V144Z" />
      <path className="hive-lamp" d="M66 144V126a14 14 0 0 1 28 0V144Z" />
      <m.g className="hive-door" variants={DOOR} transition={SWING}>
        <path className="hive-wood" d="M61 144V114a19 19 0 0 1 38 0V144Z" />
        <path className="hive-grain" d="M73.5 98V144M86.5 98V144" />
        <circle className="hive-knob" cx="93" cy="124" r="2.6" />
      </m.g>
      <path className="hive-string" d="M58 74 80 64 102 74" />
      <rect className="hive-sign" x="50" y="72" width="60" height="17" rx="8.5" />
      <text
        className="hive-name"
        x="80"
        y="84.8"
        textAnchor="middle"
        direction={/\p{Script=Hebrew}|\p{Script=Arabic}/u.test(name) ? 'rtl' : 'ltr'}
        {...(name.length > SIGN_FITS && { textLength: SIGN_TEXT, lengthAdjust: 'spacingAndGlyphs' })}
      >
        {name}
      </text>
    </svg>
  );
}

/**
 * QueenB's house on its own small cloud, the way to the closet: how many special items are open, which comes next, and
 * "new!" when more opened since the last look. Its door opens for a pointer or the keyboard's focus. On a phone it is
 * between the units and the path; on a wide screen it floats beside the units (map.css). The header has a way to the
 * closet too, on every page
 */
export function QueenHouse({ bee }: { bee: Bee }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { open, total, next } = closetProgress(bee.stats, bee.allOpen);
  return (
    <HouseLink
      className="house"
      to="/closet"
      id="closetc"
      initial="closed"
      animate="closed"
      whileHover="open"
      whileFocus="open"
      whileTap="open"
    >
      <svg className="house-cloud" viewBox="0 0 380 150" preserveAspectRatio="none" aria-hidden="true">
        <path d="M58 146C26 146 8 128 14 104 0 90 4 62 30 56 28 30 60 14 90 26 106 6 150 0 176 18 198 2 244 2 262 22 290 8 330 16 338 44 366 46 382 72 370 98 380 124 354 146 322 146Z" />
      </svg>
      <span className="house-home">
        <Hive name={beeNameOf(bee.player)} />
        <span className="house-bee">
          <QueenB look={bee.look} expression="wink" decorative />
        </span>
      </span>
      <span className="house-text">
        <b>{t('common.closet')}</b>
        {open > bee.player.closetSeen && <span className="newb">{t('common.closetNew')}</span>}
        <small>
          {next
            ? t('map.closet.openedNext', { open, total, xp: next.xp })
            : t('map.closet.opened', { open, total })}
        </small>
        <span className="house-row">
          <span className="xpb" dir="ltr">
            {format.number(bee.stats.xp)} XP
          </span>
          <span className="go2">{t('map.closet.dress')}</span>
        </span>
      </span>
    </HouseLink>
  );
}
