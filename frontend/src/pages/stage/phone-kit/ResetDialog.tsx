import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export interface ResetDialogProps {
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Asks before the investigation starts over: the board, its links and the XP of this game are emptied (the best score
 * stays). A native modal <dialog>: the page behind it is inert, Escape closes it, and focus goes back when it closes.
 * The focus starts on "cancel", so Enter by mistake erases nothing
 */
export function ResetDialog({ onConfirm, onClose }: ResetDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    cancelRef.current?.focus();
  }, []);
  const close = () => {
    dialogRef.current?.close();
  };
  return (
    <dialog
      ref={dialogRef}
      className="reset-dialog"
      aria-labelledby="resetTitle"
      aria-describedby="resetText"
      onClose={onClose}
    >
      <h2 id="resetTitle">{t('phoneInvestigation.reset.title')}</h2>
      <p id="resetText">{t('phoneInvestigation.reset.text')}</p>
      <div className="reset-actions">
        <button type="button" className="btn alt" ref={cancelRef} onClick={close}>
          {t('phoneInvestigation.reset.cancel')}
        </button>
        <button
          type="button"
          className="btn"
          id="resetConfirm"
          onClick={() => {
            onConfirm();
            close();
          }}
        >
          {t('phoneInvestigation.reset.confirm')}
        </button>
      </div>
    </dialog>
  );
}
