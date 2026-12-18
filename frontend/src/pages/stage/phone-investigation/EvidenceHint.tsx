import { AnimatePresence, m } from 'motion/react';
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PhoneInvestigationText } from '../../../content/types.ts';
import { APP_COLORS, APP_ICONS } from './app-icons.tsx';
import type { AppSection, EvidenceKind, ItemPlace } from './case-items.ts';
import type { EvidenceHint } from './evidence-hints.ts';

/** An app's icon, on its colour as on the home screen */
export function AppIcon({ app }: { app: EvidenceKind | undefined }) {
  return (
    <span className="ev-icon" style={{ background: app && APP_COLORS[app] }} aria-hidden="true">
      {app && APP_ICONS[app]}
    </span>
  );
}

/* The name of each part of an app (ItemPlace.section) */
const SECTION_NAME = {
  notifications: 'phoneInvestigation.phone.pixoNotifications',
} as const satisfies Record<AppSection, string>;

/** A small bell by the app's icon, for a place behind a bell (Pixo's notifications) */
const SECTION_BADGE: Record<AppSection, ReactNode> = {
  notifications: (
    <span className="ev-hint-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0" />
      </svg>
    </span>
  ),
};

function Place({ place, story }: { place: ItemPlace; story: Pick<PhoneInvestigationText, 'apps'> }) {
  const { t } = useTranslation();
  const appName = story.apps.find(({ id }) => id === place.app)?.name ?? '';
  return (
    <li className="ev-hint-place">
      <span className="ev-hint-icons">
        <AppIcon app={place.app} />
        {place.section && SECTION_BADGE[place.section]}
      </span>
      {place.section ? `${appName} · ${t(SECTION_NAME[place.section])}` : appName}
    </li>
  );
}

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

/**
 * The light bulb of a card on the board: it shows where in the phone the items the card links to are (each app, and
 * the part of the app), or that it links to nothing. A mouse over it shows it; a click, a tap, Enter or Space keeps it
 * open until pressed again, Escape or a press outside it. Pressing it never picks the card. Every card has one, so it
 * tells nothing before it is opened; it can be opened again and again, with no cost
 */
export function EvidenceHintButton({
  hint,
  story,
}: {
  hint: EvidenceHint;
  story: Pick<PhoneInvestigationText, 'apps'>;
}) {
  const { t } = useTranslation();
  const tipId = useId();
  /* Shown while the mouse is over it, or kept open by a press */
  const [open, setOpen] = useState<'hover' | 'pressed' | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  /* A press anywhere else closes it */
  useEffect(() => {
    if (open !== 'pressed') return;
    const close = (event: Event) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return;
      setOpen(null);
    };
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
    };
  }, [open]);

  return (
    /* The card under it is picked with a click; a click here is the hint's, not the card's. Escape from its button
       closes it. The button is the control: the keyboard and screen readers use it */
    // eslint-disable-next-line jsx-a11y-x/no-static-element-interactions
    <div
      ref={rootRef}
      className="ev-hint"
      onClick={(event) => {
        event.stopPropagation();
      }}
      onPointerEnter={(event) => {
        if (isMouse(event)) setOpen((now) => now ?? 'hover');
      }}
      onPointerLeave={(event) => {
        if (isMouse(event)) setOpen((now) => (now === 'hover' ? null : now));
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.stopPropagation();
        setOpen(null);
        buttonRef.current?.focus();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="ev-hint-btn"
        aria-label={t('phoneInvestigation.board.hint')}
        aria-expanded={open !== null}
        aria-controls={open ? tipId : undefined}
        onClick={() => {
          setOpen((now) => (now === 'pressed' ? null : 'pressed'));
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 17.5h6M10 20.5h4" />
          <path d="M8.6 14.6A6 6 0 1 1 15.4 14.6c-.6.5-.9 1.2-.9 1.9v.5h-5v-.5c0-.7-.3-1.4-.9-1.9z" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <m.div
            key="tip"
            id={tipId}
            role="tooltip"
            className="ev-hint-tip"
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
          >
            {hint.linked ? (
              <>
                <span className="visually-hidden">{t('phoneInvestigation.board.hintPlaces')}</span>
                <ul>
                  {hint.places.map((place) => (
                    <Place key={`${place.app}/${place.section ?? ''}`} place={place} story={story} />
                  ))}
                </ul>
              </>
            ) : (
              <span className="ev-hint-none">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9.5 6.5 11 5a4.2 4.2 0 0 1 6 6l-1.5 1.5M14.5 17.5 13 19a4.2 4.2 0 0 1-6-6l1.5-1.5" />
                  <path d="M4 4l3 3M20 20l-3-3M15 4v2.5M4 15h2.5" />
                </svg>
                {t('phoneInvestigation.board.hintNone')}
              </span>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
