import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * The time is up: the game goes on without the clock (#timeup on the old page). A native modal <dialog>: the page
 * behind it is inert, focus goes to "continue" and comes back where it was when it closes, and Escape continues too
 */
export function TimeUpDialog({ onContinue }: { onContinue: () => void }) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    continueRef.current?.focus();
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className="timeup on"
      id="timeup"
      aria-labelledby="timeupTitle"
      onClose={onContinue}
    >
      <div className="card box">
        <h2 id="timeupTitle">{t('memory.timeUp.title')}</h2>
        <p>{t('memory.timeUp.text')}</p>
        <button
          ref={continueRef}
          type="button"
          className="btn"
          id="cont"
          onClick={() => {
            dialogRef.current?.close();
          }}
        >
          {t('memory.timeUp.continue')}
        </button>
      </div>
    </dialog>
  );
}
