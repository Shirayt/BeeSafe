/* The icons of the stage path, as IC in legacy/js/pages/map.js. Decorative: each stage's button says its state */

export const DoneIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="#2D2545"
    strokeWidth="3.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 12l5 5L20 6" />
  </svg>
);

export const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="2.2">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
  </svg>
);

export const PlayIcon = () => (
  <svg
    className="icon-forward"
    viewBox="0 0 24 24"
    fill="#fff"
    stroke="#2D2545"
    strokeWidth="2.2"
    strokeLinejoin="round"
  >
    <path d="M18 5v14L6 12z" />
  </svg>
);

export const CupIcon = () => (
  <svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" strokeWidth="1.8">
    <path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8l-1-4H9z" />
  </svg>
);

export const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" strokeWidth="2.2">
    <rect x="3" y="4" width="18" height="17" rx="3" />
    <path d="M3 9h18M8 2v4M16 2v4" />
  </svg>
);
