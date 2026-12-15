/* The apps' icons on Noa's phone in stage 1 for the unit "stranger" (ICONS in legacy/js/pages/stage-1.js): a drawing,
   or an emoji. A test compares them with the old page's (frontend/test/phone-investigation-art-parity.test.tsx) */
import type { ReactNode } from 'react';
import type { CaseAppId } from '../../../content/types.ts';

const CAMERA = (
  <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
    <rect x="4" y="4" width="16" height="16" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17" cy="7" r="1" fill="#fff" />
  </svg>
);

export const APP_ICONS: Record<CaseAppId, ReactNode> = {
  msgs: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  ),
  game: (
    <svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" strokeWidth="1.6">
      <path d="M12 2l2.6 6.3L21 9l-5 4.6L17.4 21 12 17.6 6.6 21 8 13.6 3 9l6.4-.7z" />
    </svg>
  ),
  pixo: CAMERA,
  gallery: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 16l5-5 4 4 3-3 6 6" fill="none" />
      <circle cx="16" cy="9" r="1.6" fill="#2D2545" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#2D2545" strokeWidth="2.4">
      <circle cx="10" cy="10" r="6" />
      <path d="M15 15l5 5" strokeLinecap="round" />
      <path d="M8 9h4M10 7v4" strokeWidth="1.8" />
    </svg>
  ),
  notes: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 8h8M8 12h8M8 16h5" fill="none" />
    </svg>
  ),
  web: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </svg>
  ),
  time: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <path d="M5 20V12M10 20V6M15 20v-9M20 20V9" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  notif: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
      <path d="M10 20a2 2 0 0 0 4 0" fill="none" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="#fff" stroke="#2D2545" strokeWidth="1.8">
      <circle cx="12" cy="12" r="3.2" />
      <path
        d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"
        strokeLinecap="round"
      />
    </svg>
  ),
  instagram: CAMERA,
  calendar: '📅',
  mail: '✉️',
  calls: '☎️',
};
