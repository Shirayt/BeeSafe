/* The pictures of stage 1 for the unit "stranger", as ART, DANI_PHOTO and visualHtml() in
   legacy/js/pages/stage-1.js: the gallery's drawings, Dani's photo, and the story's photos. A test draws each
   with both and compares the trees (frontend/test/phone-investigation-art-parity.test.tsx) */
import { useId, type ReactNode } from 'react';
import type { CaseArtName, CaseVisual, PhoneInvestigationText } from '../../../content/types.ts';
import { phoneImageUrl } from './phone-images.ts';

interface DrawingParts {
  /** The background's gradient, from top to bottom */
  from: string;
  to: string;
  body: ReactNode;
}

const ART: Record<CaseArtName, DrawingParts> = {
  sunset: {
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
  pizza: {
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
  drawing: {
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
  mountains: {
    from: '#A2EADF',
    to: '#6DD8CB',
    body: (
      <>
        <path d="M0 80l30-45 20 25 15-18 35 38z" fill="#5A4FCF" stroke="#2D2545" strokeWidth="3" />
        <path d="M30 35l8 12-8 3-7-4z" fill="#fff" />
      </>
    ),
  },
  stars: {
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
  flowers: {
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
  bike: {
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
  cake: {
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
  notebook: {
    from: '#fff',
    to: '#F6F3FF',
    body: (
      <>
        <rect x="26" y="18" width="48" height="64" rx="4" fill="#fff" stroke="#2D2545" strokeWidth="3" />
        <path d="M34 34h32M34 44h32M34 54h24M34 64h28" stroke="#26A396" strokeWidth="3" />
      </>
    ),
  },
  rain: {
    from: '#6DD8CB',
    to: '#6E86D6',
    body: (
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path d="M20 20l-5 12M45 15l-5 12M70 22l-5 12M30 50l-5 12M58 48l-5 12M82 52l-5 12" />
      </g>
    ),
  },
  ball: {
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
};

/** What the story says about its photos: what a screen reader reads for each, and which one is Dani's */
export type StoryPictures = Pick<PhoneInvestigationText, 'images' | 'danisPhoto'>;

/** A drawing of the gallery. Its gradient's id is the component's own: the same drawing can be in the phone and
    on the board at once */
export function CaseArt({ name }: { name: CaseArtName }) {
  const id = useId();
  const { from, to, body } = ART[name];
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

/** Dani's profile photo, filling its frame */
export function DaniPhoto({ pictures: { images, danisPhoto } }: { pictures: StoryPictures }) {
  return <img className="photo-fill" src={phoneImageUrl(danisPhoto)} alt={images[danisPhoto]} />;
}

const isArt = (name: CaseVisual): name is CaseArtName => Object.hasOwn(ART, name);

export interface VisualProps {
  /** Nothing is drawn without one */
  name?: CaseVisual | undefined;
  pictures: StoryPictures;
  /** For a photo */
  className?: string;
}

/** A picture of the story by its name: a drawing, Dani's photo, or a photo the story describes */
export function Visual({ name, pictures, className }: VisualProps) {
  if (name === 'dani') return <DaniPhoto pictures={pictures} />;
  if (name === undefined) return null;
  if (isArt(name)) return <CaseArt name={name} />;
  if (!Object.hasOwn(pictures.images, name)) return null;
  return <img className={className} src={phoneImageUrl(name)} alt={pictures.images[name]} />;
}
