import { line } from './line-icon.tsx';

/* The headers' icons. Decorative: the buttons carry the labels */

export function SoundIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path className="sound-waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

/** The language: a globe */
export function GlobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
    </svg>
  );
}

/** The light look, to move to it */
export function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </svg>
  );
}

/** The dark look, to move to it */
export function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>
  );
}

/** QueenB's closet: a small hive of straw rings with a round door */
export function HiveIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <g className="hive-icon-rings">
        <rect x="8.5" y="2.5" width="7" height="4.5" rx="2.25" />
        <rect x="5.5" y="6.5" width="13" height="5" rx="2.5" />
        <rect x="3.5" y="11" width="17" height="5.5" rx="2.75" />
        <rect x="4.5" y="16" width="15" height="5.5" rx="2.75" />
      </g>
      <path className="hive-icon-door" d="M9.6 21.5V18a2.4 2.4 0 0 1 4.8 0v3.5z" />
    </svg>
  );
}

/* ---- The login, QueenB's welcome and the settings ---- */

/** Forward, drawn as in Hebrew (to the left); it turns over from left to right */
export const ArrowForwardIcon = () => line(<path d="M19 12H5M11 6l-6 6 6 6" />, 'icon-forward');

/** Back, drawn as in Hebrew (to the right); it turns over from left to right */
export const ArrowBackIcon = () => line(<path d="M5 12h14M13 6l6 6-6 6" />, 'icon-forward');

export const CheckIcon = () => line(<path d="M5 12.5l4.5 4.5L19 7.5" />);

/** The way a student is spoken to: a speech bubble */
export const SpeechIcon = () => line(<path d="M4 5h16v11H10l-5 4v-4H4z M8 9.5h8M8 12.5h5" />);

export const PersonIcon = () =>
  line(
    <>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </>,
  );

export const HelpIcon = () =>
  line(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8M12 17.2v.1" />
    </>,
  );

/** Meeting QueenB again: an arrow that goes round */
export const ReplayIcon = () => line(<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />);

export const LogoutIcon = () =>
  line(<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h10" />, 'icon-forward');

/** A random choice: a die */
export const DiceIcon = () =>
  line(
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01" strokeWidth="3" />
    </>,
  );

/** The units and their games: a path of honeycomb cells */
export const CombsIcon = () =>
  line(
    <path d="M7 3.5l3.5 2v4L7 11.5l-3.5-2v-4zM17 3.5l3.5 2v4l-3.5 2-3.5-2v-4zM12 12.5l3.5 2v4l-3.5 2-3.5-2v-4z" />,
  );

export const BoltIcon = () => line(<path d="M13 2L4 14h7l-1 8 9-12h-7z" />);

/** The learning map, the home page: cells of honeycomb on a dotted path. The header's way back to it, and the closet's */
export const MapCombsIcon = () =>
  line(
    <>
      <path
        className="combs-fill"
        d="M7 2.5l3 1.75v3.5L7 9.5 4 7.75v-3.5zM17 8.5l3 1.75v3.5l-3 1.75-3-1.75v-3.5zM7 14.5l3 1.75v3.5l-3 1.75-3-1.75v-3.5z"
      />
      <path d="M10.3 7.6l3.4 2.1M13.7 14.3l-3.4 2.1" strokeDasharray="0.1 2.4" strokeWidth="2" />
    </>,
  );

/* ---- The certificate page ---- */

/** A finished unit: a cup */
export const TrophyIcon = () =>
  line(
    <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3.5M8.5 20.5h7l-.8-3h-5.4z" />,
  );

/** The certificate: a rosette with two ribbons */
export const AwardIcon = () =>
  line(
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M8.8 13.6 7.5 21l4.5-2.4 4.5 2.4-1.3-7.4" />
    </>,
  );

export const DownloadIcon = () => line(<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />);

/** A text that stays as it is */
export const LockIcon = () =>
  line(<path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />, 'tw:size-5 tw:flex-none');
