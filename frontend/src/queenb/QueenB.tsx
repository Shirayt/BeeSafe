/**
 * QueenB's drawing: the same SVG as QB.svg() in legacy/js/shared/queenb.js, as JSX. A test draws every item with
 * both and compares the trees (frontend/test/queenb-parity.test.tsx), so a change here that the old drawing does
 * not have fails until phase 8.
 */
import type { BeeSlot } from '@beesafe/shared';
import { Fragment, useId, type ReactNode, type SVGProps } from 'react';
import { CROPS, type CropSlot, type Expression } from './drawing.ts';
import { findItem, fullLook, type FullLook } from './items.ts';
import './queenb.css';

const NAVY = '#2D2545';

export interface QueenBProps {
  /** The items she wears; a slot not given wears the default */
  look: Partial<Record<BeeSlot, string | undefined>>;
  expression?: Expression;
  /** No animation: for small pictures and lists */
  still?: boolean;
  /** Only the part of her that shows this slot's item */
  crop?: CropSlot | null;
  /** Adds the `pop` class, which plays the little jump once when the drawing appears */
  pop?: boolean;
  /** The wing angle in degrees, for a drawing that does not flap (the 3D sprite of stage 4) */
  wing?: number;
  /**
   * Hidden from screen readers, for a drawing inside a button or a link that says in words what it is (an item
   * of the closet, the way to the closet), so it does not add "QueenB" to their name
   */
  decorative?: boolean;
}

/* ---- Small shapes, as star() and heart() in queenb.js ---- */

function starPath(x: number, y: number, r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1);
  }
  return `${d}Z`;
}

const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path d={starPath(x, y, r)} fill={fill} />
);

const HEART_PATH = 'M0 4C-6-3-12 0-10 5C-8 9-3 11 0 14C3 11 8 9 10 5C12 0 6-3 0 4Z';
const Heart = ({
  x,
  y,
  s,
  fill,
  ...rest
}: { x: number; y: number; s: number; fill: string } & SVGProps<SVGPathElement>) => (
  <path
    transform={`translate(${String(x)} ${String(y)}) scale(${String(s)})`}
    d={HEART_PATH}
    fill={fill}
    {...rest}
  />
);

/** A colour made lighter (k > 0) or darker (k < 0) */
function shade(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}

const fixed1 = (value: number) => value.toFixed(1);

/* ---- The parts. Each takes the item's id and draws it, or nothing ---- */

type Draw = (x: number, y: number) => ReactNode;

const EYES: Record<FullLook['eyes'], Draw> = {
  round: (x, y) => (
    <>
      <ellipse cx={x} cy={y} rx="7.5" ry="9.5" fill={NAVY} />
      <circle cx={x + 2.5} cy={y - 4} r="2.8" fill="#fff" />
    </>
  ),
  sparkle: (x, y) => (
    <>
      <ellipse cx={x} cy={y} rx="9" ry="11" fill={NAVY} />
      <circle cx={x + 3} cy={y - 4.5} r="3.6" fill="#fff" />
      <circle cx={x - 3} cy={y + 4} r="1.8" fill="#fff" />
      <Star x={x + 5.5} y={y + 4} r={2.2} fill="#fff" />
    </>
  ),
  sleepy: (x, y) => (
    <>
      <path d={`M${String(x - 8)} ${String(y - 1)}a8 8 0 0 0 16 0z`} fill={NAVY} />
      <path
        d={`M${String(x - 9)} ${String(y - 1.5)}h18`}
        stroke={NAVY}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={x + 2.5} cy={y + 2.5} r="1.8" fill="#fff" />
    </>
  ),
  anime: (x, y) => (
    <>
      <ellipse cx={x} cy={y} rx="10" ry="13" fill={NAVY} />
      <ellipse cx={x} cy={y + 4} rx="7" ry="7" fill="#5A6BD8" />
      <ellipse cx={x + 3} cy={y - 5} rx="4" ry="5" fill="#fff" />
      <circle cx={x - 3.5} cy={y + 6} r="2" fill="#fff" />
    </>
  ),
  star: (x, y) => (
    <>
      <Star x={x} y={y} r={10} fill={NAVY} />
      <circle cx={x + 2} cy={y - 2} r="1.8" fill="#fff" />
    </>
  ),
  heart: (x, y) => (
    <>
      <Heart x={x} y={y - 6} s={1.05} fill="#E0457B" />
      <circle cx={x - 4} cy={y - 2} r="2" fill="#fff" />
    </>
  ),
  gem: (x, y) => (
    <>
      <path
        d={`M${String(x)} ${String(y - 11)}L${String(x + 9)} ${String(y - 2)}L${String(x)} ${String(y + 11)}L${String(x - 9)} ${String(y - 2)}Z`}
        fill="#26A396"
      />
      <path
        d={`M${String(x)} ${String(y - 11)}L${String(x + 9)} ${String(y - 2)}H${String(x - 9)}Z`}
        fill="#7FB8FF"
      />
      <circle cx={x + 2} cy={y - 5} r="1.8" fill="#fff" />
    </>
  ),
};

type LashId = Exclude<FullLook['lashes'], 'none'>;
const LASH_COLOR: Record<LashId, string> = {
  short: NAVY,
  long: NAVY,
  curly: NAVY,
  pink: '#E0457B',
  blue: '#3A6BFF',
  sparkle: NAVY,
};
const LASH_LENGTH: Record<LashId, number> = { short: 5, long: 8, curly: 8, pink: 8, blue: 8, sparkle: 8 };
const LASH_ANGLES = [
  [-0.2, 1],
  [0.35, 1],
  [0.85, 0.85],
] as const;

/** The lashes over one open eye; `side` is -1 for the left eye and 1 for the right */
function lashes(look: FullLook, x: number, y: number, side: -1 | 1): ReactNode {
  if (look.lashes === 'none') return null;
  const color = LASH_COLOR[look.lashes];
  const len = LASH_LENGTH[look.lashes];
  const top = y - (look.eyes === 'anime' ? 13 : look.eyes === 'sparkle' ? 11 : 9.5);
  const lines = LASH_ANGLES.slice(look.lashes === 'short' ? 1 : 0).map(([a, k]) => {
    const x0 = x + side * 7 * a;
    const y0 = top + Math.abs(a) * 2.5;
    const x1 = x0 + side * len * 0.55 * k;
    const y1 = y0 - len * k;
    return look.lashes === 'curly' ? (
      <path
        key={a}
        d={`M${String(x0)} ${String(y0)}Q${String(x1)} ${String(y0 - len * 0.3)} ${String(x1)} ${String(y1)}q${String(side * 3)} -1 ${String(side * 2)} 3`}
        stroke={color}
        strokeWidth="2.6"
        fill="none"
        strokeLinecap="round"
      />
    ) : (
      <path
        key={a}
        d={`M${String(x0)} ${String(y0)}L${String(x1)} ${String(y1)}`}
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    );
  });
  return (
    <>
      {lines}
      {look.lashes === 'sparkle' && <Star x={x + side * 12} y={top - 6} r={3.4} fill="#FFD95A" />}
    </>
  );
}

const STROKE = { stroke: NAVY, fill: 'none', strokeLinecap: 'round' } as const;

const MOUTHS: Record<Expression, ReactNode> = {
  happy: <path d="M92 128q8 8 16 0" strokeWidth="4" {...STROKE} />,
  wink: <path d="M91 127q9 10 18 0" strokeWidth="4" {...STROKE} />,
  joy: (
    <>
      <path d="M89 125h22q-2 14-11 14t-11-14z" fill={NAVY} />
      <path d="M94 133q6 4 12 0" fill="#FF7EA8" />
    </>
  ),
  think: <ellipse cx="104" cy="130" rx="4.5" ry="5" fill={NAVY} />,
  sad: <path d="M92 133q8-7 16 0" strokeWidth="4" {...STROKE} />,
};

function cheeks(look: FullLook, body: string): ReactNode {
  const pair = (fill: string, opacity: string) => (
    <>
      <ellipse cx="68" cy="126" rx="9" ry="5.5" fill={fill} opacity={opacity} />
      <ellipse cx="132" cy="126" rx="9" ry="5.5" fill={fill} opacity={opacity} />
    </>
  );
  const swirl = (x: number) => (
    <path
      d={`M${String(x)} 126m-6 0a6 6 0 1 0 6-6a3.5 3.5 0 1 0 3.5 3.5`}
      stroke="#FF6F9C"
      strokeWidth="2.4"
      fill="none"
      strokeLinecap="round"
    />
  );
  switch (look.cheeks) {
    case 'pink':
      return pair('#FF8FB1', '.75');
    case 'peach':
      return pair('#FF9F6E', '.7');
    case 'none':
      return null;
    case 'hearts':
      return (
        <>
          <Heart x={68} y={121} s={0.62} fill="#FF6F9C" />
          <Heart x={132} y={121} s={0.62} fill="#FF6F9C" />
        </>
      );
    case 'freckles':
      return (
        <>
          {(
            [
              [63, 124],
              [69, 128],
              [72, 122],
              [128, 122],
              [131, 128],
              [137, 124],
            ] as const
          ).map(([x, y]) => (
            <circle key={`${String(x)},${String(y)}`} cx={x} cy={y} r="1.8" fill={shade(body, -0.45)} />
          ))}
        </>
      );
    case 'stars':
      return (
        <>
          <Star x={68} y={126} r={6} fill="#FFB800" />
          <Star x={132} y={126} r={6} fill="#FFB800" />
        </>
      );
    case 'swirl':
      return (
        <>
          {swirl(68)}
          {swirl(132)}
        </>
      );
  }
}

/** One wing; `x` is its centre and `r` its angle, negative for the left wing */
function wing(look: FullLook, x: number, r: number, rainbowId: string): ReactNode {
  const oval = (fill: string, stroke: string, extra?: SVGProps<SVGEllipseElement>) => (
    <ellipse
      cx={x}
      cy="84"
      rx="26"
      ry="18"
      transform={`rotate(${String(r)} ${String(x)} 84)`}
      fill={fill}
      stroke={stroke}
      strokeWidth="2.5"
      {...extra}
    />
  );
  switch (look.wings) {
    case 'classic':
      return oval('#EAF4FF', '#C9DEF5');
    case 'pink':
      return oval('#FFE1EE', '#FFB3CE');
    case 'sparkle':
      return (
        <>
          {oval('#F1E9FF', '#CDB8FF')}
          <Star x={x - 6} y={80} r={3.4} fill="#FFD95A" />
          <Star x={x + 7} y={90} r={2.6} fill="#fff" />
          <Star x={x + 2} y={74} r={2.2} fill="#FF9EC0" />
        </>
      );
    case 'rainbow':
      return oval(`url(#${rainbowId})`, '#fff', { opacity: '.95' });
    case 'heart':
      return (
        <g transform={`translate(${String(x)} 72) rotate(${String(r)}) scale(2.4)`}>
          <Heart x={0} y={0} s={1} fill="#FFC2DA" stroke="#FF8FB1" strokeWidth="1" />
        </g>
      );
    case 'crystal': {
      const s = r < 0 ? -1 : 1;
      return (
        <>
          <path
            d={`M${String(x)} 62L${String(x + s * 24)} 78L${String(x + s * 14)} 104L${String(x - s * 8)} 98Z`}
            fill="#D7F3FF"
            stroke="#7FC8F0"
            strokeWidth="2.5"
            strokeLinejoin="round"
            opacity=".92"
          />
          <path d={`M${String(x)} 62L${String(x + s * 14)} 104`} stroke="#7FC8F0" strokeWidth="1.6" />
        </>
      );
    }
  }
}

/** The tip of one antenna. `dark` is the body's colour, darker */
const TIPS: Record<FullLook['tips'], (x: number, y: number, dark: string) => ReactNode> = {
  balls: (x, y, dark) => <circle cx={x} cy={y} r="7" fill={dark} />,
  hearts: (x, y) => <Heart x={x} y={y - 6} s={0.75} fill="#FF5C8D" />,
  stars: (x, y) => <Star x={x} y={y} r={8.5} fill="#FFC93C" />,
  flowers: (x, y) => (
    <>
      {[0, 1, 2, 3, 4].map((k) => (
        <circle
          key={k}
          cx={fixed1(x + Math.cos(k * 1.256) * 5)}
          cy={fixed1(y + Math.sin(k * 1.256) * 5)}
          r="4"
          fill="#FF9EC0"
        />
      ))}
      <circle cx={x} cy={y} r="3" fill="#FFD95A" />
    </>
  ),
  bulbs: (x, y) => (
    <>
      <circle cx={x} cy={y - 1} r="9" fill="#FFF3A6" opacity=".55" />
      <circle cx={x} cy={y - 1} r="6.5" fill="#FFE14D" />
      <rect x={x - 3.5} y={y + 4} width="7" height="5" rx="1.5" fill="#9AA0B5" />
    </>
  ),
};

/** One shoe, at `x` */
const SHOES: Record<FullLook['shoes'], (x: number) => ReactNode> = {
  feet: (x) => <ellipse cx={x} cy="192" rx="13" ry="8" fill={NAVY} />,
  sneakers: (x) => (
    <>
      <path d={`M${String(x - 15)} 196q0-14 14-14q14 0 16 10v4z`} fill="#FF4D4D" />
      <rect x={x - 16} y="194" width="32" height="6" rx="3" fill="#fff" />
      <path d={`M${String(x - 5)} 186l6 4M${String(x - 1)} 184l6 4`} stroke="#fff" strokeWidth="2" />
    </>
  ),
  rain: (x) => (
    <>
      <path d={`M${String(x - 11)} 178h20v16q6 0 6 6h-28v-6z`} fill="#FFD43B" />
      <rect x={x - 13} y="197" width="28" height="4" rx="2" fill="#E0A800" />
    </>
  ),
  slippers: (x) => (
    <>
      <ellipse cx={x} cy="193" rx="15" ry="8.5" fill="#fff" />
      <ellipse cx={x} cy="190" rx="10" ry="5" fill="#FFC2DA" />
      <circle cx={x - 6} cy="185" r="3" fill="#fff" />
      <circle cx={x + 6} cy="185" r="3" fill="#fff" />
    </>
  ),
  sparkle: (x) => (
    <>
      <path d={`M${String(x - 15)} 196q0-13 14-13q14 0 16 9v4z`} fill="#C77DFF" />
      <Star x={x - 5} y={189} r={2.4} fill="#fff" />
      <Star x={x + 5} y={192} r={2} fill="#FFE14D" />
      <rect x={x - 16} y="195" width="32" height="5" rx="2.5" fill="#9B4DFF" />
    </>
  ),
  skates: (x) => (
    <>
      <path d={`M${String(x - 14)} 192q0-12 13-12q13 0 15 8v4z`} fill="#26A396" />
      <rect x={x - 15} y="191" width="30" height="5" rx="2" fill="#1C8379" />
      <circle cx={x - 9} cy="200" r="4" fill="#8A6EE8" />
      <circle cx={x + 9} cy="200" r="4" fill="#8A6EE8" />
    </>
  ),
  gold: (x) => (
    <>
      <path d={`M${String(x - 15)} 196q0-13 14-13q14 0 16 9v4z`} fill="#F5C542" />
      <rect x={x - 16} y="195" width="32" height="5" rx="2.5" fill="#D99A00" />
      <Star x={x + 2} y={188} r={2.6} fill="#fff" />
    </>
  ),
};

const EAR_HOOK = (x: number, length: number) => (
  <path d={`M${String(x)} 102v${String(length)}`} stroke="#D99A00" strokeWidth="1.6" />
);

/** One earring, at `x` */
const EARRINGS: Record<FullLook['ear'], (x: number) => ReactNode> = {
  none: () => null,
  studs: (x) => <circle cx={x} cy="104" r="3.6" fill="#FFC93C" stroke="#D99A00" strokeWidth="1.2" />,
  pearls: (x) => (
    <>
      <circle cx={x} cy="103" r="2" fill="#D99A00" />
      <circle cx={x} cy="111" r="5" fill="#FFFDF5" stroke="#E8DCC4" strokeWidth="1.2" />
      <circle cx={x - 1.5} cy="109.5" r="1.4" fill="#fff" />
    </>
  ),
  hoops: (x) => <circle cx={x} cy="111" r="7.5" fill="none" stroke="#F5B800" strokeWidth="2.6" />,
  stars: (x) => (
    <>
      {EAR_HOOK(x, 4)}
      <Star x={x} y={112} r={6} fill="#FFC93C" />
    </>
  ),
  cherries: (x) => (
    <>
      <path
        d={`M${String(x)} 101q2 6-4 11M${String(x)} 101q2 6 5 12`}
        stroke="#2E8B57"
        strokeWidth="1.8"
        fill="none"
      />
      <circle cx={x - 4} cy="114" r="4" fill="#E0213C" />
      <circle cx={x + 5} cy="115" r="4" fill="#E0213C" />
    </>
  ),
  hearts: (x) => (
    <>
      {EAR_HOOK(x, 4)}
      <Heart x={x} y={106} s={0.55} fill="#8A6EE8" />
    </>
  ),
  drops: (x) => (
    <>
      {EAR_HOOK(x, 3)}
      <path d={`M${String(x)} 105q6 8 0 12q-6-4 0-12z`} fill="#FFB000" stroke="#D98500" strokeWidth="1" />
    </>
  ),
};

/** What she wears on her back, drawn behind her */
function back(look: FullLook): ReactNode {
  switch (look.neck) {
    case 'cape':
      return (
        <>
          <path d="M62 112Q24 168 36 200Q100 212 164 200Q176 168 138 112Q100 128 62 112Z" fill="#8A6EE8" />
          <path
            d="M62 112Q100 128 138 112"
            stroke="#7354D1"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
        </>
      );
    case 'pack':
      return (
        <>
          <rect x="138" y="108" width="34" height="48" rx="12" fill="#26A396" />
          <rect x="144" y="128" width="22" height="14" rx="5" fill="#1C8379" />
        </>
      );
    default:
      return null;
  }
}

/** Points on a curve across her chest, for the necklaces */
const necklace = (count: number, x0: number, width: number, y0: number) =>
  Array.from({ length: count }, (_, k) => {
    const t = k / (count - 1);
    return { k, x: x0 + width * t, y: y0 + 26 * 4 * t * (1 - t) };
  });

const LEI_COLORS = ['#FF7EA8', '#FFD43B', '#FF9F6E', '#B9A6FF'] as const;

function neck(look: FullLook): ReactNode {
  switch (look.neck) {
    case 'none':
      return null;
    case 'bow':
      return (
        <g transform="translate(100 150)">
          <path d="M0 0L-16-9V9ZM0 0L16-9V9Z" fill="#8A6EE8" />
          <circle r="5" fill="#7354D1" />
        </g>
      );
    case 'scarf':
      return (
        <>
          <path d="M52 140Q100 158 148 140L150 152Q100 172 50 152Z" fill="#FF6B6B" />
          <path d="M126 152l6 30 12-3-4-30Z" fill="#FF6B6B" />
          <path
            d="M60 146v8M76 151v8M92 154v8M108 154v8M124 151v8M140 146v8"
            stroke="#fff"
            strokeWidth="3"
            opacity=".7"
          />
        </>
      );
    case 'tie':
      return (
        <>
          <path d="M93 141h14l-3 7h-8z" fill="#26A396" />
          <path d="M96 148h8l5 26-9 8-9-8z" fill="#26A396" />
          <path d="M98 156l6 4M97 165l7 4" stroke="#FFD95A" strokeWidth="2.4" />
        </>
      );
    case 'pack':
      return (
        <path
          d="M146 98Q158 126 150 156"
          stroke="#1C8379"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
        />
      );
    case 'pearls':
      return (
        <>
          <path d="M60 136Q100 162 140 136" fill="none" stroke="none" />
          {necklace(11, 60, 80, 136).map(({ k, x, y }) => (
            <circle
              key={k}
              cx={fixed1(x)}
              cy={fixed1(y)}
              r="4"
              fill="#FFFDF5"
              stroke="#E2D6BE"
              strokeWidth="1"
            />
          ))}
        </>
      );
    case 'cape':
      return (
        <>
          <circle cx="70" cy="128" r="6" fill="#FFD95A" />
          <circle cx="130" cy="128" r="6" fill="#FFD95A" />
        </>
      );
    case 'lei':
      return necklace(9, 58, 84, 138).map(({ k, x, y }) => (
        <Fragment key={k}>
          {[0, 1, 2, 3, 4].map((j) => (
            <circle
              key={j}
              cx={fixed1(x + Math.cos(j * 1.256) * 4)}
              cy={fixed1(y + Math.sin(j * 1.256) * 4)}
              r="3.4"
              fill={LEI_COLORS[k % LEI_COLORS.length]}
            />
          ))}
          <circle cx={fixed1(x)} cy={fixed1(y)} r="2.2" fill="#fff" />
        </Fragment>
      ));
    case 'medal':
      return (
        <>
          <path d="M88 132l12 22 12-22" stroke="#26A396" strokeWidth="7" fill="none" />
          <circle cx="100" cy="160" r="12" fill="#FFC93C" stroke="#E0A000" strokeWidth="3" />
          <Star x={100} y={160} r={6.5} fill="#fff" />
        </>
      );
  }
}

function face(look: FullLook): ReactNode {
  const bridge = <path d="M96 111h8" stroke="#7354D1" strokeWidth="3" />;
  switch (look.face) {
    case 'none':
      return null;
    case 'glasses':
      return (
        <>
          <g fill="none" stroke={NAVY} strokeWidth="4">
            <circle cx="82" cy="112" r="14" />
            <circle cx="118" cy="112" r="14" />
            <path d="M96 112h8" />
          </g>
          <circle cx="82" cy="112" r="12" fill="#fff" opacity=".18" />
          <circle cx="118" cy="112" r="12" fill="#fff" opacity=".18" />
        </>
      );
    case 'sun':
      return (
        <>
          <path d="M64 102h72v6q0 18-18 18-14 0-17-12h-2q-3 12-17 12-18 0-18-18z" fill="#1d1a2e" />
          <path d="M70 106h14M106 106h14" stroke="#fff" strokeWidth="3" opacity=".45" strokeLinecap="round" />
        </>
      );
    case 'hearts':
      return (
        <>
          <g transform="translate(82 104) scale(1.6)">
            <Heart x={0} y={0} s={1} fill="#8A6EE8" />
          </g>
          <g transform="translate(118 104) scale(1.6)">
            <Heart x={0} y={0} s={1} fill="#8A6EE8" />
          </g>
          <path d="M96 111h8" stroke="#7354D1" strokeWidth="3" />
        </>
      );
    case 'stars':
      return (
        <>
          <g stroke="#7354D1" strokeWidth="2">
            <Star x={82} y={112} r={15} fill="#8A6EE8" />
            <Star x={118} y={112} r={15} fill="#8A6EE8" />
          </g>
          {bridge}
        </>
      );
    case 'mono':
      return (
        <>
          <circle cx="118" cy="112" r="14" fill="#fff" fillOpacity=".2" stroke="#D99A00" strokeWidth="3.5" />
          <path d="M131 118q10 14 4 30" stroke="#D99A00" strokeWidth="2" fill="none" />
        </>
      );
    case 'mask':
      return (
        <>
          <path d="M62 104q38-14 76 0q4 12-6 18q-14 4-22-6h-20q-8 10-22 6q-10-6-6-18z" fill="#7354D1" />
          <path d="M62 106l-10-6M138 106l10-6" stroke="#7354D1" strokeWidth="5" strokeLinecap="round" />
        </>
      );
  }
}

/** The eyes that show through the mask */
const MASK_EYES = (
  <>
    <ellipse cx="82" cy="111" rx="7" ry="6" fill="#fff" />
    <ellipse cx="118" cy="111" rx="7" ry="6" fill="#fff" />
    <circle cx="83" cy="111" r="3.4" fill={NAVY} />
    <circle cx="119" cy="111" r="3.4" fill={NAVY} />
  </>
);

function head(look: FullLook): ReactNode {
  switch (look.head) {
    case 'none':
      return null;
    case 'crown':
      return (
        <>
          <path
            d="M80 52L84 30L94 42L100 26L106 42L116 30L120 52Z"
            fill="#8A6EE8"
            stroke="#7354D1"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="100" cy="44" r="3.5" fill="#FFD95A" />
        </>
      );
    case 'flower':
      return (
        <g transform="translate(130 58)">
          <circle cx="0" cy="-9" r="7" fill="#FF7EA8" />
          <circle cx="8.5" cy="-3" r="7" fill="#FF7EA8" />
          <circle cx="5.5" cy="7" r="7" fill="#FF7EA8" />
          <circle cx="-5.5" cy="7" r="7" fill="#FF7EA8" />
          <circle cx="-8.5" cy="-3" r="7" fill="#FF7EA8" />
          <circle r="5.5" fill="#FFD95A" />
        </g>
      );
    case 'cap':
      return (
        <>
          <path d="M62 70Q64 40 100 40Q136 40 138 70Z" fill="#26A396" />
          <path d="M62 70Q100 62 138 70Q150 72 168 78Q150 84 138 76Q100 70 62 76Z" fill="#1C8379" />
          <circle cx="100" cy="42" r="4" fill="#FFD95A" />
        </>
      );
    case 'beanie':
      return (
        <>
          <path d="M60 76Q60 38 100 38Q140 38 140 76Z" fill="#3FC0B2" />
          <rect x="56" y="68" width="88" height="14" rx="7" fill="#26A396" />
          <circle cx="100" cy="34" r="10" fill="#fff" />
          <path d="M78 48v18M92 42v22M108 42v22M122 48v18" stroke="#26A396" strokeWidth="3" opacity=".6" />
        </>
      );
    case 'party':
      return (
        <>
          <path d="M80 60L100 10L120 60Z" fill="#8A6EE8" />
          <path d="M86 46l28-8M92 32l16-5" stroke="#FFD95A" strokeWidth="4" />
          <circle cx="100" cy="10" r="7" fill="#8A6EE8" />
          <ellipse cx="100" cy="60" rx="21" ry="5" fill="#7354D1" />
        </>
      );
    case 'detective':
      return (
        <>
          <path d="M58 74Q58 36 100 36Q142 36 142 74Z" fill="#B07A4A" />
          <path d="M50 74Q100 64 150 74Q100 86 50 74Z" fill="#8A5A30" />
          <rect x="60" y="62" width="80" height="8" rx="4" fill="#5A3A1E" />
          <path d="M70 44l60 22M70 60l58-20" stroke="#8A5A30" strokeWidth="2" opacity=".5" />
        </>
      );
    case 'phones':
      return (
        <>
          <path
            d="M52 104Q50 46 100 46Q150 46 148 104"
            stroke="#8A6EE8"
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
          />
          <rect x="38" y="94" width="20" height="30" rx="9" fill="#8A6EE8" />
          <rect x="142" y="94" width="20" height="30" rx="9" fill="#8A6EE8" />
          <rect x="42" y="100" width="12" height="18" rx="5" fill="#7354D1" />
          <rect x="146" y="100" width="12" height="18" rx="5" fill="#7354D1" />
        </>
      );
    case 'chef':
      return (
        <>
          <rect x="72" y="46" width="56" height="20" rx="4" fill="#fff" stroke="#E2E2EE" strokeWidth="2" />
          <circle cx="78" cy="38" r="14" fill="#fff" />
          <circle cx="100" cy="28" r="17" fill="#fff" />
          <circle cx="122" cy="38" r="14" fill="#fff" />
          <path d="M84 52v10M100 52v10M116 52v10" stroke="#E2E2EE" strokeWidth="2" />
        </>
      );
    case 'beret':
      return (
        <>
          <ellipse cx="96" cy="56" rx="44" ry="15" fill="#E0213C" transform="rotate(-8 96 56)" />
          <circle cx="92" cy="40" r="4" fill="#B5121F" />
        </>
      );
    case 'tiara':
      return (
        <>
          <path d="M70 58Q100 40 130 58L126 62Q100 48 74 62Z" fill="#D9DEEA" />
          <path
            d="M84 52L88 38L94 48L100 30L106 48L112 38L116 52"
            fill="#E9EDF6"
            stroke="#B8C0D6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="100" cy="40" r="4.5" fill="#7FB8FF" />
          <circle cx="88" cy="46" r="2.5" fill="#FF9EC0" />
          <circle cx="112" cy="46" r="2.5" fill="#FF9EC0" />
        </>
      );
    case 'grad':
      return (
        <>
          <path d="M100 30L150 46L100 62L50 46Z" fill={NAVY} />
          <path d="M72 54v14Q100 80 128 68V54L100 62Z" fill="#1d1f55" />
          <path d="M146 47v26" stroke="#FFD95A" strokeWidth="3" />
          <circle cx="146" cy="76" r="5" fill="#FFD95A" />
        </>
      );
  }
}

/** Hats that cover the antennae */
const HIDES_ANTENNAE: ReadonlySet<FullLook['head']> = new Set([
  'cap',
  'beanie',
  'detective',
  'grad',
  'chef',
  'beret',
  'party',
]);

const BODY = 'M100 46C146 46 162 86 162 124C162 166 138 190 100 190C62 190 38 166 38 124C38 86 54 46 100 46Z';

/** QueenB, dressed in `look` */
export function QueenB({
  look: chosen,
  expression = 'happy',
  still = false,
  crop = null,
  pop = false,
  wing: wingAngle,
  decorative = false,
}: QueenBProps) {
  const id = useId();
  const look = fullLook(chosen);
  const bodyItem = findItem('color', look.color);
  const bodyColor = bodyItem?.color ?? '#FFD23F';
  const gradient = bodyItem && 'gradient' in bodyItem ? bodyItem.gradient : undefined;
  const dark = shade(bodyColor, -0.22);
  const light = shade(bodyColor, 0.45);
  const stripes = findItem('stripes', look.stripes)?.color ?? '#2B2D6E';
  const open = expression === 'happy' || expression === 'think' || expression === 'sad';
  const ty = expression === 'think' ? -4 : expression === 'sad' ? 2 : 0;
  const tx = expression === 'think' ? 2 : 0;
  const ids = { gradient: `${id}g`, rainbow: `${id}rw`, clip: `${id}c` };
  const eye = EYES[look.eyes];
  const tip = TIPS[look.tips];
  const shoe = SHOES[look.shoes];
  const earring = EARRINGS[look.ear];
  const masked = look.face === 'mask';

  const eyes = (() => {
    switch (expression) {
      case 'wink':
        return (
          <>
            <path d="M75 113q7-7 14 0" strokeWidth="4" {...STROKE} />
            {eye(118, 112)}
          </>
        );
      case 'joy':
        return <path d="M75 114q7-9 14 0M111 114q7-9 14 0" strokeWidth="4.5" {...STROKE} />;
      case 'sad':
        return (
          <>
            {eye(82, 112)}
            {eye(118, 112)}
            <path d="M72 98l12 4M128 98l-12 4" stroke={NAVY} strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            {eye(82, 112)}
            {eye(118, 112)}
          </>
        );
    }
  })();
  const lashesShown = open ? (
    <>
      {lashes(look, 82, 112, -1)}
      {lashes(look, 118, 112, 1)}
    </>
  ) : expression === 'wink' ? (
    lashes(look, 118, 112, 1)
  ) : null;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={['qb', !still && 'qb-live', pop && 'pop'].filter(Boolean).join(' ')}
      viewBox={crop ? CROPS[crop] : '0 0 200 215'}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'QueenB' })}
      style={crop ? { overflow: 'hidden' } : undefined}
    >
      <defs>
        {gradient && (
          <linearGradient id={ids.gradient} x1="0" y1="0" x2={gradient.length > 2 ? 1 : 0} y2="1">
            {gradient.map((color, i) => (
              <stop key={color} offset={i / (gradient.length - 1)} stopColor={color} />
            ))}
          </linearGradient>
        )}
        {look.wings === 'rainbow' && (
          <linearGradient id={ids.rainbow} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFB3CE" />
            <stop offset=".35" stopColor="#FFE680" />
            <stop offset=".65" stopColor="#B8F0C8" />
            <stop offset="1" stopColor="#B9D9FF" />
          </linearGradient>
        )}
        <clipPath id={ids.clip}>
          <path d={BODY} />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="204" rx="46" ry="7" fill={NAVY} opacity=".12" className="qb-sh" />
      <g className="qb-all">
        {back(look)}
        <g
          className="qb-wl"
          transform={wingAngle === undefined ? undefined : `rotate(${String(-wingAngle)} 72 96)`}
        >
          {wing(look, 54, -28, ids.rainbow)}
        </g>
        <g
          className="qb-wr"
          transform={wingAngle === undefined ? undefined : `rotate(${String(wingAngle)} 128 96)`}
        >
          {wing(look, 146, 28, ids.rainbow)}
        </g>
        {!HIDES_ANTENNAE.has(look.head) && (
          <>
            <path d="M86 50Q80 30 70 24M114 50Q120 30 130 24" strokeWidth="4" {...STROKE} />
            {tip(69, 23, dark)}
            {tip(131, 23, dark)}
          </>
        )}
        <path d={BODY} fill={gradient ? `url(#${ids.gradient})` : bodyColor} />
        <g clipPath={`url(#${ids.clip})`}>
          <rect x="30" y="152" width="140" height="13" fill={stripes} />
          <rect x="30" y="174" width="140" height="30" fill={stripes} />
          <ellipse cx="78" cy="78" rx="30" ry="20" fill={light} opacity=".55" />
        </g>
        {shoe(78)}
        {shoe(122)}
        <ellipse cx="40" cy="130" rx="8" ry="11" fill={dark} />
        <ellipse cx="160" cy="130" rx="8" ry="11" fill={dark} />
        {earring(46)}
        {earring(154)}
        <g className="qb-eyes">
          <g transform={`translate(${String(tx)} ${String(ty)})`}>
            {!masked && eyes}
            {!masked && lashesShown}
          </g>
        </g>
        {cheeks(look, bodyColor)}
        {MOUTHS[expression]}
        {neck(look)}
        {face(look)}
        {masked && MASK_EYES}
        {head(look)}
      </g>
    </svg>
  );
}
