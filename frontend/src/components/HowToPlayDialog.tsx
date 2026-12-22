import type { StageNumber } from '@beesafe/shared';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/* The texts of each stage's game, under stage.help */
const GAMES = { 1: 'phone', 2: 'kingdom', 3: 'timeMachine', 4: 'swarm' } as const satisfies Record<
  StageNumber,
  string
>;
const STEPS = ['step1', 'step2', 'step3'] as const;

export interface HowToPlayDialogProps {
  stage: StageNumber;
  onClose: () => void;
}

/**
 * How the stage's game is played: its goal, three steps, the controls on a computer and on a phone, and how it is
 * won. The same in every stage, from the header. A native modal <dialog>: the page behind it is inert, Escape
 * closes it, and the focus goes back to the button
 */
export function HowToPlayDialog({ stage, onClose }: HowToPlayDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const game = GAMES[stage];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    /* The texts are read from their top, also where the button under them is out of the screen */
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  const close = () => {
    dialogRef.current?.close();
  };

  return (
    // Clicked only outside the card: its backdrop. The keys pressed here are not the game's: it hears them on the page
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="how-to"
      aria-labelledby="howToTitle"
      tabIndex={-1}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
    >
      <div className="how-to-card">
        <h2 id="howToTitle">{t('stage.help.title')}</h2>
        <p className="how-to-goal">{t(`stage.help.${game}.goal`)}</p>
        <ol>
          {STEPS.map((step) => (
            <li key={step}>{t(`stage.help.${game}.${step}`)}</li>
          ))}
        </ol>
        <dl>
          <dt>{t('stage.help.computer')}</dt>
          <dd>{t(`stage.help.${game}.computer`)}</dd>
          <dt>{t('stage.help.touch')}</dt>
          <dd>{t(`stage.help.${game}.touch`)}</dd>
          <dt>{t('stage.help.win')}</dt>
          <dd>{t(`stage.help.${game}.win`)}</dd>
        </dl>
        <button ref={closeRef} type="button" className="btn" onClick={close}>
          {t('stage.help.close')}
        </button>
      </div>
    </dialog>
  );
}
