/* The apps' icons on the phone's home screen, as `ic` in legacy/js/pages/stage-1-generic.js */
import type { App } from './phone-case.ts';

const NAVY = '#2D2545';

export const APP_ICONS: Record<App, React.JSX.Element> = {
  chat: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke={NAVY} strokeWidth="1.8">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  ),
  group: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke={NAVY} strokeWidth="1.8">
      <circle cx="8" cy="9" r="3" />
      <circle cx="16" cy="9" r="3" />
      <path d="M2 20c1-4 3-6 6-6s5 2 6 6zM12 20c.6-3 2-5 4-5 3 0 5 2 6 5z" />
    </svg>
  ),
  alerts: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke={NAVY} strokeWidth="1.8">
      <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  ),
};
