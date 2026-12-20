import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';

export interface WhyBackDialogProps {
  title: string;
  text: string;
  /** The language of the unit's content, for the title and the text */
  lang: LangAttributes;
  /** The dialog closed: by its button, by Escape or by a click outside the card. The game goes on to the dial */
  onClose: () => void;
}

/**
 * Why the signs go to the past, after the week: a popup over the machine, so the reason is read before the dial
 * wakes. A native modal <dialog>, as the unlock dialog: the page behind it is inert, Escape closes it, and the
 * focus comes back when it closes
 */
export function WhyBackDialog({ title, text, lang, onClose }: WhyBackDialogProps) {
  const { t } = useTranslation();
  const { look } = useBee();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const goRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    goRef.current?.focus();
  }, []);

  const close = () => {
    dialogRef.current?.close();
  };

  return (
    // The dialog itself is only clicked outside the card: its backdrop. Escape and the button close it too
    // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="why-back"
      aria-labelledby="whyBackTitle"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="why-card">
        <span className="why-label">{t('timeMachine.story.whyBackLabel')}</span>
        <div className="why-bee" aria-hidden="true">
          <QueenB look={look} expression="think" />
          <span className="why-rewind">◀◀</span>
        </div>
        <h3 id="whyBackTitle" {...lang}>
          {title}
        </h3>
        <p {...lang}>{text}</p>
        <button ref={goRef} type="button" className="btn" id="whyNext" onClick={close}>
          {t('timeMachine.story.whyBackGo')}
        </button>
      </div>
    </dialog>
  );
}
