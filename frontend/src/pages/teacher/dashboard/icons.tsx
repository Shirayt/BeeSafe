/* The small drawings of the dashboard, as on the old page. Decorative: the texts next to them say what they mean */

export function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 3L3 10l7 3 3 7z" />
      <path d="M10 13l11-10" />
    </svg>
  );
}

/** The paper plane that flies off when a cheer is sent */
export function PlaneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M21 3L3 10l7 3 3 7z" />
      <path d="M10 13l11-10" fill="none" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
    </svg>
  );
}

export function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" strokeWidth="2.2" aria-hidden="true">
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}
