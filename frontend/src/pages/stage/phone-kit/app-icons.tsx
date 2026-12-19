/* The apps' icons of the phone in stage 1: flat drawings on their own colours. Noa's phone (the unit "stranger") has
   its twelve apps; a unit in the template has a chat, its group and its alerts */
import type { ReactNode } from 'react';
import type { CaseAppId } from '../../../content/types.ts';

/** The apps a phone can have: Noa's, and the three of a unit in the template (SCREENS in the unit template) */
export type AppKind = CaseAppId | 'chat' | 'group' | 'alerts';

/* Flat icons, as on a real phone: one solid colour each, a white (or coloured) symbol, no gradient or shadow */
const W = '#fff';

/** Each app's icon colour, on the home screen, in the dock and on the board's cards: --phone-app-* in theme.css */
export const APP_COLORS: Record<AppKind, string> = {
  msgs: 'var(--phone-app-msgs)',
  pixo: 'var(--phone-app-pixo)',
  gallery: 'var(--phone-app-gallery)',
  search: 'var(--phone-app-search)',
  notes: 'var(--phone-app-notes)',
  web: 'var(--phone-app-web)',
  time: 'var(--phone-app-time)',
  settings: 'var(--phone-app-settings)',
  instagram: 'var(--phone-app-instagram)',
  mail: 'var(--phone-app-mail)',
  calls: 'var(--phone-app-calls)',
  calendar: 'var(--phone-app-calendar)',
  chat: 'var(--phone-app-chat)',
  group: 'var(--phone-app-group)',
  alerts: 'var(--phone-app-alerts)',
};

const CALENDAR_RED = '#E0675A';

/** The calendar's icon: a page with a soft red top, and the day on it when it is given (the home screen's, today) */
export function calendarIcon(day?: number) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="3.5" fill="#fff" stroke={CALENDAR_RED} strokeWidth="1.3" />
      <path d="M3 8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v1.5H3z" fill={CALENDAR_RED} />
      <path d="M8 2.5v3M16 2.5v3" stroke="#B9473D" strokeWidth="1.6" strokeLinecap="round" />
      {day === undefined ? (
        <path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" stroke="#5f5a78" strokeWidth="1.6" />
      ) : (
        <text x="12" y="18.6" textAnchor="middle" fontSize="9" fontWeight="700" fill="#2d2545">
          {day}
        </text>
      )}
    </svg>
  );
}

export const APP_ICONS: Record<AppKind, ReactNode> = {
  msgs: (
    <svg viewBox="0 0 24 24">
      <path
        d="M12 4c4.7 0 8.5 3 8.5 6.8s-3.8 6.8-8.5 6.8c-.9 0-1.8-.1-2.6-.3L5 19.5l1-3.4C4.5 14.8 3.5 12.9 3.5 10.8 3.5 7 7.3 4 12 4z"
        fill={W}
      />
    </svg>
  ),
  /* Pixo's own bubble with a face, so it does not look like Instagram */
  pixo: (
    <svg viewBox="0 0 24 24">
      <path
        d="M12 3.5c4.8 0 8.5 3.2 8.5 7.2s-3.7 7.2-8.5 7.2c-1 0-2-.1-2.9-.4L4.8 20l1.3-3.7C4.4 15 3.5 13 3.5 10.7c0-4 3.7-7.2 8.5-7.2z"
        fill={W}
      />
      <circle cx="9.2" cy="9.6" r="1.25" fill="#8863D9" />
      <circle cx="14.8" cy="9.6" r="1.25" fill="#8863D9" />
      <path
        d="M8.8 12.6q3.2 2.8 6.4 0"
        fill="none"
        stroke="#8863D9"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  ),
  gallery: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="6.6" r="3.6" fill="#EF796D" />
      <circle cx="17.4" cy="10.5" r="3.6" fill="#FFB547" />
      <circle cx="15.3" cy="16.8" r="3.6" fill="#36B976" />
      <circle cx="8.7" cy="16.8" r="3.6" fill="#498FDE" />
      <circle cx="6.6" cy="10.5" r="3.6" fill="#8660CE" />
      <circle cx="12" cy="12" r="2.8" fill="#FFDB65" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24">
      <rect x="3" y="4" width="14" height="12" rx="2.5" fill={W} />
      <path d="M4.5 14.5l3.6-4 2.6 2.7 1.7-1.7 3.1 3z" fill="#498FDE" />
      <circle cx="13.5" cy="7.6" r="1.3" fill="#498FDE" />
      <circle cx="15.5" cy="14.5" r="4" fill="#498FDE" stroke={W} strokeWidth="2.2" />
      <path d="M18.4 17.4l2.8 2.8" stroke={W} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  notes: (
    <svg viewBox="0 0 24 24">
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" fill={W} />
      <path d="M8 8.5h8M8 12h8M8 15.5h5" stroke="#E5B92F" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  web: (
    <svg viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8.6" fill="#3A86D8" />
      <circle cx="12" cy="12" r="6.6" fill={W} />
      <path d="M10.4 11.1l5.2-4.3-4.3 5.2z" fill="#E5484D" />
      <path d="M13.6 12.9l-5.2 4.3 4.3-5.2z" fill="#3A86D8" />
      <circle cx="12" cy="12" r="1" fill={W} />
    </svg>
  ),
  time: (
    <svg viewBox="0 0 24 24">
      <path d="M6.5 3.5h11M6.5 20.5h11" stroke={W} strokeWidth="2" strokeLinecap="round" />
      <path d="M7.5 4.5h9c0 4-3 5.6-3 7.5s3 3.5 3 7.5h-9c0-4 3-5.6 3-7.5s-3-3.5-3-7.5z" fill={W} />
      <path d="M9.6 18.4c.6-1.6 1.6-2.3 2.4-2.3s1.8.7 2.4 2.3z" fill="#7972D3" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24">
      <path
        d="M10.3 2.8h3.4l.5 2.6 1.8.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.8 2.6.5v3.4l-2.6.5-.8 1.8 1.5 2.2-2.4 2.4-2.2-1.5-1.8.8-.5 2.6h-3.4l-.5-2.6-1.8-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.8-2.6-.5v-3.4l2.6-.5.8-1.8L4.1 7.1l2.4-2.4 2.2 1.5 1.8-.8z"
        fill={W}
      />
      <circle cx="12" cy="12" r="3.2" fill="#929BAA" />
    </svg>
  ),
  instagram: (
    <svg viewBox="0 0 24 24" fill="none" stroke={W} strokeWidth="2.2">
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17" cy="7" r="1.1" fill={W} stroke="none" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24">
      <rect x="3.5" y="6" width="17" height="12.5" rx="2.5" fill={W} />
      <path
        d="M5 8l7 5.2L19 8"
        fill="none"
        stroke="#459FE4"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  calls: (
    <svg viewBox="0 0 24 24">
      <path
        d="M7.2 3.6l2.5.4 1.3 4-2 1.7a11 11 0 0 0 5.4 5.4l1.7-2 4 1.3.4 2.5a2 2 0 0 1-2.1 2.4A15.6 15.6 0 0 1 4.8 5.7a2 2 0 0 1 2.4-2.1z"
        fill={W}
      />
    </svg>
  ),
  calendar: calendarIcon(),
  /* A unit in the template: the chat is a bubble like the messages' one, the group two friends, the alerts a bell */
  chat: (
    <svg viewBox="0 0 24 24">
      <path
        d="M12 4c4.7 0 8.5 3 8.5 6.8s-3.8 6.8-8.5 6.8c-.9 0-1.8-.1-2.6-.3L5 19.5l1-3.4C4.5 14.8 3.5 12.9 3.5 10.8 3.5 7 7.3 4 12 4z"
        fill={W}
      />
    </svg>
  ),
  group: (
    <svg viewBox="0 0 24 24">
      <circle cx="8.6" cy="8.8" r="3.1" fill={W} />
      <circle cx="15.8" cy="9.6" r="2.6" fill={W} />
      <path d="M2.8 19.5c.6-3.6 2.9-5.6 5.8-5.6s5.2 2 5.8 5.6z" fill={W} />
      <path d="M14.4 19.5c-.2-1.7-.8-3.1-1.7-4.2a5 5 0 0 1 3.1-1c2.5 0 4.4 1.8 4.9 5.2z" fill={W} />
    </svg>
  ),
  alerts: (
    <svg viewBox="0 0 24 24">
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" fill={W} />
      <path d="M10 20.5a2 2 0 0 0 4 0" fill={W} />
    </svg>
  ),
};
