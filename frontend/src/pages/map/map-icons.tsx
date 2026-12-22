/* The icons of the map. Decorative: each stage's button says its state */

export const DoneIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 12l5 5L20 6" />
  </svg>
);

export const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2.2">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
  </svg>
);

export const PlayIcon = () => (
  <svg
    className="icon-forward"
    viewBox="0 0 24 24"
    fill="currentColor"
    fillOpacity="0.15"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinejoin="round"
  >
    <path d="M18 5v14L6 12z" />
  </svg>
);

export const CupIcon = () => (
  <svg className="stage-icon" viewBox="0 0 24 24">
    <path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8l-1-4H9z" />
  </svg>
);

export const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
    <rect x="3" y="4" width="18" height="17" rx="3" />
    <path d="M3 9h18M8 2v4M16 2v4" />
  </svg>
);

/* The arrows of the row of units. Drawn as in Hebrew, where forward is to the left; they turn over from left to right */
const chevron = (d: string) => (
  <svg
    className="icon-forward"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

export const ForwardIcon = () => chevron('M15 5l-7 7 7 7');

export const BackIcon = () => chevron('M9 5l7 7-7 7');
