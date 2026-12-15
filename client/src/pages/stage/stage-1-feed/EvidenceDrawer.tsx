import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Stage1FeedText } from '../../../content/types.ts';

export interface EvidenceDrawerProps {
  story: Stage1FeedText;
  open: boolean;
  onClose: () => void;
  /** The clues on the board, in the order they were found */
  found: readonly string[];
  total: number;
  /** How many are needed to fix the feed */
  need: number;
}

/**
 * The evidence board, a drawer from the side of the page. It closes with ×, a click beside it, or Escape. Focus
 * goes into it when it opens and back to what opened it when it closes. Closed, it is hidden (visibility), so
 * nothing in it can be reached
 */
export function EvidenceDrawer({ story, open, onClose, found, total, need }: EvidenceDrawerProps) {
  const { t } = useTranslation();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open, onClose]);

  const appName = (key: string) => story.apps.find((app) => app.id === story.clues[key]?.app)?.name;
  return (
    <>
      {/* A click beside the drawer closes it; the keyboard has × and Escape */}
      {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions */}
      <div className={open ? 'scrim on' : 'scrim'} id="scrim" onClick={onClose} />
      <aside
        className={open ? 'drawer on' : 'drawer'}
        id="drawer"
        aria-label={t('stage1Generic.board.title')}
        aria-hidden={!open}
      >
        <button
          ref={closeRef}
          type="button"
          className="x"
          id="dx"
          aria-label={t('common.close')}
          onClick={onClose}
        >
          ×
        </button>
        <h2>{t('stage1Generic.board.title')}</h2>
        <div className="dsub" id="dsub">
          {t('stage1Feed.board.count', { found: found.length, total, need })}
        </div>
        <div className="ev" id="ev">
          {found.length ? (
            found.map((key) => {
              const clue = story.clues[key];
              return (
                clue && (
                  <div key={key} className="evc">
                    <small>{appName(key)}</small>
                    <b>{clue.title}</b>
                    {clue.why}
                  </div>
                )
              );
            })
          ) : (
            <div className="evempty">{t('stage1Feed.board.empty')}</div>
          )}
        </div>
      </aside>
    </>
  );
}
