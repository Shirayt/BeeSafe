/* The drawings of stage 1 for the unit "feed", as art() and pic() in legacy/js/pages/stage-1-feed.js: the posts'
   pictures and Noa's gallery (the apps' icons are in feed-app-icons.tsx). Things and places, no people. A test draws each with both and
   compares the trees (frontend/test/feed-art-parity.test.tsx) */
import { useId, type ReactNode } from 'react';
import type { FeedArtName } from '../../../content/types.ts';

const DESK = (
  <>
    <rect x="10" y="62" width="80" height="6" fill="#2D2545" />
    <rect x="18" y="40" width="30" height="22" rx="3" fill="#fff" stroke="#2D2545" strokeWidth="2.5" />
    <rect x="21" y="43" width="24" height="15" fill="#A2EADF" />
    <rect x="60" y="48" width="12" height="14" rx="2" fill="#fff" stroke="#2D2545" strokeWidth="2.5" />
    <path d="M72 52h4v5h-4" fill="none" stroke="#2D2545" strokeWidth="2" />
    <path d="M64 44q2-4 0-7M68 44q2-4 0-7" stroke="#bbb" strokeWidth="1.5" fill="none" />
    <circle cx="82" cy="54" r="6" fill="#3FC0B2" stroke="#2D2545" strokeWidth="2" />
    <path d="M82 60v2" stroke="#2D2545" strokeWidth="2" />
  </>
);
const BEACH = (
  <>
    <circle cx="50" cy="56" r="14" fill="#FFF3C4" />
    <rect y="60" width="100" height="40" fill="#26A396" />
    <path d="M0 68q25-6 50 0t50 0v32H0z" fill="#2F5BE0" />
    <path d="M0 84q25-5 50 0t50 0v16H0z" fill="#F4D8A0" />
  </>
);

interface DrawingParts {
  /** The background's gradient, from top to bottom */
  from: string;
  to: string;
  body: ReactNode;
}

const ART: Record<FeedArtName, DrawingParts> = {
  desk: { from: '#FFF0F6', to: '#ECE6FF', body: DESK },
  deskRaw: {
    from: '#e8e4ef',
    to: '#cfc9da',
    body: (
      <>
        {DESK}
        <g stroke="#2D2545" strokeWidth="2" fill="#fff">
          <rect x="2" y="70" width="18" height="10" transform="rotate(-8 11 75)" />
          <rect x="80" y="72" width="16" height="9" transform="rotate(10 88 76)" />
          <circle cx="30" cy="80" r="5" />
          <circle cx="40" cy="83" r="5" />
          <path d="M50 74l12 10M62 74l-12 10" />
        </g>
      </>
    ),
  },
  beach: { from: '#FB8C69', to: '#FFD95A', body: BEACH },
  beachRaw: {
    from: '#9aa3b5',
    to: '#c3c8d3',
    body: (
      <>
        <rect y="60" width="100" height="40" fill="#6c7a99" />
        <path d="M0 84q25-5 50 0t50 0v16H0z" fill="#b9ae96" />
        <g fill="#7d8597">
          <ellipse cx="30" cy="25" rx="22" ry="10" />
          <ellipse cx="65" cy="20" rx="26" ry="12" />
        </g>
        <g stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8">
          <path d="M20 40l-3 8M40 42l-3 8M60 38l-3 8M80 42l-3 8" />
        </g>
      </>
    ),
  },
  bottle: {
    from: '#FFE6F0',
    to: '#E0CCFF',
    body: (
      <>
        <rect x="38" y="30" width="24" height="48" rx="8" fill="#8A6EE8" stroke="#2D2545" strokeWidth="3" />
        <rect x="44" y="20" width="12" height="12" rx="2" fill="#2D2545" />
        <path d="M44 50h12" stroke="#fff" strokeWidth="3" />
        <g fill="#FFD95A" stroke="#2D2545" strokeWidth="1.5">
          <path d="M20 30l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z" />
          <path d="M78 56l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" />
        </g>
      </>
    ),
  },
  cat: {
    from: '#CFF5EE',
    to: '#CFF5EE',
    body: (
      <>
        <ellipse cx="50" cy="66" rx="26" ry="16" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <circle cx="34" cy="54" r="13" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <path d="M24 46l2-10 7 6M44 46l-2-10-7 6" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <path d="M29 54q2 2 4 0M36 54q2 2 4 0" stroke="#2D2545" strokeWidth="2" fill="none" />
      </>
    ),
  },
  drawing: {
    from: '#fff',
    to: '#F6F3FF',
    body: (
      <>
        <rect x="16" y="14" width="68" height="72" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <circle cx="66" cy="32" r="8" fill="#FFD95A" />
        <path d="M22 76l18-24 12 14 10-10 16 20z" fill="#3FC0B2" stroke="#2D2545" strokeWidth="2" />
        <path d="M28 30q8-6 16 0" stroke="#26A396" strokeWidth="3" fill="none" />
      </>
    ),
  },
  cake: {
    from: '#FFE6F0',
    to: '#E4DBFF',
    body: (
      <>
        <rect x="26" y="48" width="48" height="30" rx="4" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M26 58q8 6 16 0t16 0 16 0" stroke="#8A6EE8" strokeWidth="4" fill="none" />
        <g stroke="#2D2545" strokeWidth="2">
          <path d="M38 48V38M50 48V36M62 48V38" />
        </g>
        <g fill="#FFD95A">
          <path d="M38 34q3 3 0 5q-3-2 0-5z" />
          <path d="M50 32q3 3 0 5q-3-2 0-5z" />
          <path d="M62 34q3 3 0 5q-3-2 0-5z" />
        </g>
        <g fill="#26A396">
          <circle cx="15" cy="20" r="3" />
          <circle cx="85" cy="25" r="3" />
          <circle cx="80" cy="85" r="3" />
        </g>
      </>
    ),
  },
  cakeRaw: {
    from: '#d9d4e2',
    to: '#bdb6cb',
    body: (
      <>
        <rect x="26" y="48" width="48" height="30" rx="4" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M26 58q8 6 16 0t16 0 16 0" stroke="#8A6EE8" strokeWidth="4" fill="none" />
        <g fill="#fff" stroke="#2D2545" strokeWidth="2">
          <rect x="6" y="80" width="14" height="10" />
          <rect x="80" y="78" width="14" height="10" />
        </g>
        <g stroke="#2D2545" strokeWidth="2">
          <path d="M38 48V38M50 48V36M62 48V38" />
        </g>
      </>
    ),
  },
  coffee: {
    from: '#FFF3C4',
    to: '#FFE680',
    body: (
      <>
        <ellipse cx="50" cy="72" rx="30" ry="8" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path
          d="M32 40h36v22a10 10 0 0 1-10 10H42a10 10 0 0 1-10-10z"
          fill="#fff"
          stroke="#2D2545"
          strokeWidth="3"
        />
        <ellipse cx="50" cy="40" rx="18" ry="5" fill="#8B5A3C" stroke="#2D2545" strokeWidth="2" />
        <path d="M45 39q5-3 10 0" stroke="#fff" strokeWidth="2" fill="none" />
      </>
    ),
  },
};

const GALLERY: readonly DrawingParts[] = [
  {
    from: '#FB8C69',
    to: '#FFD95A',
    body: (
      <>
        <circle cx="50" cy="58" r="16" fill="#FFF3C4" />
        <rect y="62" width="100" height="38" fill="#26A396" />
        <path d="M0 70q25-6 50 0t50 0v30H0z" fill="#2F5BE0" />
      </>
    ),
  },
  {
    from: '#FFE6F0',
    to: '#ECE6FF',
    body: (
      <>
        <ellipse cx="50" cy="66" rx="24" ry="18" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <circle cx="50" cy="42" r="15" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <path d="M38 32l3-10 7 7M62 32l-3-10-7 7" fill="#FB8C69" stroke="#2D2545" strokeWidth="3" />
        <circle cx="45" cy="42" r="2" fill="#2D2545" />
        <circle cx="55" cy="42" r="2" fill="#2D2545" />
      </>
    ),
  },
  {
    from: '#FFF3C4',
    to: '#FFD95A',
    body: (
      <>
        <circle cx="50" cy="52" r="30" fill="#FFB347" stroke="#2D2545" strokeWidth="3" />
        <circle cx="50" cy="52" r="24" fill="#FFD95A" />
        <circle cx="42" cy="44" r="4" fill="#E0413C" />
        <circle cx="58" cy="50" r="4" fill="#E0413C" />
        <circle cx="47" cy="62" r="4" fill="#E0413C" />
      </>
    ),
  },
  {
    from: '#fff',
    to: '#F6F3FF',
    body: (
      <>
        <path
          d="M20 70q15-40 30-10t30-20"
          fill="none"
          stroke="#8A6EE8"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="30" cy="30" r="10" fill="#26A396" />
        <rect x="58" y="58" width="22" height="22" fill="#3FC0B2" transform="rotate(12 69 69)" />
      </>
    ),
  },
  {
    from: '#A2EADF',
    to: '#6DD8CB',
    body: (
      <>
        <path d="M0 80l30-45 20 25 15-18 35 38z" fill="#5A4FCF" stroke="#2D2545" strokeWidth="3" />
        <path d="M30 35l8 12-8 3-7-4z" fill="#fff" />
      </>
    ),
  },
  {
    from: '#1E1450',
    to: '#3A2A8A',
    body: (
      <>
        <circle cx="20" cy="22" r="2" fill="#fff" />
        <circle cx="60" cy="15" r="2.5" fill="#fff" />
        <circle cx="80" cy="40" r="2" fill="#fff" />
        <circle cx="35" cy="50" r="1.5" fill="#fff" />
        <path d="M70 70a14 14 0 1 1-10-24 11 11 0 0 0 10 24z" fill="#FFD95A" />
      </>
    ),
  },
  {
    from: '#CFF5EE',
    to: '#CFF5EE',
    body: (
      <g stroke="#2D2545" strokeWidth="2.5">
        <path d="M30 90V55M50 90V45M70 90V58" stroke="#196962" />
        <circle cx="30" cy="50" r="9" fill="#8A6EE8" />
        <circle cx="50" cy="40" r="10" fill="#FFD95A" />
        <circle cx="70" cy="52" r="8" fill="#7354D1" />
      </g>
    ),
  },
  {
    from: '#FFF3C4',
    to: '#FFE680',
    body: (
      <g fill="none" stroke="#2D2545" strokeWidth="4">
        <circle cx="30" cy="62" r="14" />
        <circle cx="72" cy="62" r="14" />
        <path d="M30 62l15-22h20l7 22M45 40l-4-8h-6" />
      </g>
    ),
  },
  {
    from: '#ECE6FF',
    to: '#E4DBFF',
    body: (
      <>
        <rect x="26" y="46" width="48" height="32" rx="4" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M26 58h48" stroke="#8A6EE8" strokeWidth="5" />
        <path d="M50 46V34" stroke="#2D2545" strokeWidth="3" />
        <path d="M50 24q5 5 0 9q-5-4 0-9z" fill="#FB8C69" />
      </>
    ),
  },
  {
    from: '#fff',
    to: '#F6F3FF',
    body: (
      <>
        <rect x="26" y="18" width="48" height="64" rx="4" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M34 34h32M34 44h32M34 54h24M34 64h28" stroke="#26A396" strokeWidth="3" />
      </>
    ),
  },
  {
    from: '#6DD8CB',
    to: '#6E86D6',
    body: (
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path d="M20 20l-5 12M45 15l-5 12M70 22l-5 12M30 50l-5 12M58 48l-5 12M82 52l-5 12" />
      </g>
    ),
  },
  {
    from: '#CFF5EE',
    to: '#3FC0B2',
    body: (
      <>
        <rect y="70" width="100" height="30" fill="#0a9a6a" />
        <circle cx="50" cy="56" r="16" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M50 40l6 9-6 8-6-8z" fill="#2D2545" />
      </>
    ),
  },
];

/* A square drawing on a gradient. Its gradient's id is the component's own, so two drawings never share one */
function Drawing({ from, to, body }: DrawingParts) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
      {body}
    </svg>
  );
}

/** A post's picture, or what is behind it */
export const FeedArt = ({ name }: { name: FeedArtName }) => <Drawing {...ART[name]} />;

/** The gallery's picture at `index`; there are 12, and they repeat */
export function GalleryPicture({ index }: { index: number }) {
  const parts = GALLERY[index % GALLERY.length];
  return parts ? <Drawing {...parts} /> : null;
}
