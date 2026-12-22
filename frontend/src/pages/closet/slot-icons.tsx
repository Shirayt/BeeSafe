import type { BeeSlot } from '@beesafe/shared';
import type { ReactNode } from 'react';
import { line } from '../../components/line-icon.tsx';

/* The closet's icons, in outline as the header's. Decorative: the tabs and the buttons carry the names */

const dots = (d: string) => <path d={d} strokeWidth="3" />;

/** An icon for each part of the bee, by the slots of the closet (BEE_SLOTS): a new slot does not build without one */
export const SLOT_ICONS: Record<BeeSlot, () => ReactNode> = {
  /* A painter's palette */
  color: () =>
    line(
      <>
        <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2s-.5-.7-.5-1.2c0-.9.8-1.7 1.7-1.7h2.1a4.4 4.4 0 0 0 4.4-4.4C21 6.5 17 3 12 3z" />
        {dots('M7.5 11.5h.01M9.5 7.5h.01M14.5 7.5h.01')}
      </>,
    ),
  eyes: () =>
    line(
      <>
        <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" />
        <circle cx="12" cy="12" r="3" />
      </>,
    ),
  /* Sparkles */
  lashes: () =>
    line(
      <>
        <path d="M11 3.5l1.6 4.4L17 9.5l-4.4 1.6L11 15.5l-1.6-4.4L5 9.5l4.4-1.6z" />
        <path d="M18 14.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" />
      </>,
    ),
  /* A smile */
  cheeks: () =>
    line(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 14.5a5 5 0 0 0 8 0" />
        {dots('M9 9.5h.01M15 9.5h.01')}
      </>,
    ),
  /* A crown */
  head: () => line(<path d="M4.5 16.5L3 7.5l5 4 4-6.5 4 6.5 5-4-1.5 9zM4.5 19.5h15" />),
  face: () =>
    line(
      <>
        <circle cx="6.5" cy="14" r="3.5" />
        <circle cx="17.5" cy="14" r="3.5" />
        <path d="M10 13.4c1.2-.8 2.8-.8 4 0M3 13l-.6-4M21 13l.6-4" />
      </>,
    ),
  /* An earring: its hook and its drop */
  ear: () =>
    line(
      <path d="M10 5.5a2.5 2.5 0 1 1 3.6 2.2c-1 .5-1.6 1.2-1.6 2.3v1.5M12 11.5c-2.2 2.6-3.3 4.4-3.3 5.8a3.3 3.3 0 0 0 6.6 0c0-1.4-1.1-3.2-3.3-5.8z" />,
    ),
  /* A bow */
  neck: () =>
    line(
      <>
        <path d="M10.2 12 4 8v8zM13.8 12 20 8v8z" />
        <circle cx="12" cy="12" r="1.8" />
      </>,
    ),
  wings: () =>
    line(
      <path d="M12 12.5C9.5 5.5 4 4.5 3 7s2 7.5 9 5.5zM12 12.5c2.5-7 8-8 9-5.5s-2 7.5-9 5.5zM12 12.5c-2 1-4.5 3-3.6 5.2s3.2.2 3.6-5.2zM12 12.5c2 1 4.5 3 3.6 5.2s-3.2.2-3.6-5.2z" />,
    ),
  /* Two antennae with their tips */
  tips: () =>
    line(
      <>
        <path d="M10 20c0-6.5-2.2-10.8-4.6-12.8M14 20c0-6.5 2.2-10.8 4.6-12.8" />
        <circle cx="4.5" cy="5.8" r="1.8" />
        <circle cx="19.5" cy="5.8" r="1.8" />
      </>,
    ),
  /* A striped body */
  stripes: () =>
    line(
      <>
        <rect x="3" y="6" width="18" height="12" rx="6" />
        <path d="M9 6.4v11.2M15 6.4v11.2" />
      </>,
    ),
  /* A shoe */
  shoes: () =>
    line(
      <path d="M3 7.5v9.5h18v-1.3a2.6 2.6 0 0 0-2-2.5l-5.3-1.2L10 8.6A2.8 2.8 0 0 1 7.7 9.7H6.2A3.2 3.2 0 0 1 3 7.5zM3 14h18M10.5 11.5l1.3-1.3M12.8 12.3l1.2-1.2" />,
    ),
};
