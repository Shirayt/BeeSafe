import { useEffect, useEffectEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUpdateMe } from '../../../api/me.ts';
import { itemNameKey, type SlotItem } from '../../../queenb/items.ts';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';
import { useSound } from '../../../sound/sound-context.ts';

/* The first item is shown on her; the next ones are named, up to this many in all */
const NAMED = 6;
const MELODY = [523, 659, 784, 1046, 1318];

export interface UnlockDialogProps {
  /** The items the stage's score opened, at least one */
  items: readonly SlotItem[];
  onClose: () => void;
}

/**
 * The items a stage's score opened (qbUnlocks in stage-progress.js): the first on QueenB, with "wear now", the
 * way to the closet and "later". A native modal <dialog>: the browser makes the page behind it inert, closes it
 * with Escape and gives focus back when it closes. A click outside the card closes it too
 */
export function UnlockDialog({ items, onClose }: UnlockDialogProps) {
  const { t } = useTranslation();
  const { look } = useBee();
  const sound = useSound();
  const { mutate: updateMe } = useUpdateMe();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wearRef = useRef<HTMLButtonElement>(null);
  const playMelody = useEffectEvent(() => {
    sound.melody(MELODY, 90, (frequency) => {
      sound.tone(frequency, 0.2, 'triangle', 0.08);
    });
  });
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    wearRef.current?.focus();
    playMelody();
  }, []);

  const [first] = items;
  if (!first) return null;
  const close = () => {
    dialogRef.current?.close();
  };
  const name = ({ slot, item }: SlotItem) => t(itemNameKey(slot, item.id));
  const more = items.slice(1, NAMED);

  return (
    // The dialog itself is only clicked outside the card: its backdrop. Escape and the buttons close it too
    // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="qbu"
      aria-label={t('progress.unlocked.label')}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="card">
        <div className="rays" />
        <span className="k">{t('progress.unlocked.title', { count: items.length })}</span>
        <h3>{t('progress.unlocked.item', { item: name(first) })}</h3>
        <div className="pv">
          <QueenB look={{ ...look, [first.slot]: first.item.id }} expression="joy" />
        </div>
        {more.length > 0 && (
          <div className="more">
            {more.map((each) => (
              <span key={`${each.slot}.${each.item.id}`}>{name(each)}</span>
            ))}
            {items.length > NAMED && (
              <span>{t('progress.unlocked.more', { count: items.length - NAMED })}</span>
            )}
          </div>
        )}
        <div className="row">
          <button
            ref={wearRef}
            type="button"
            className="b p"
            onClick={() => {
              updateMe({ beeLook: { [first.slot]: first.item.id } });
              close();
            }}
          >
            {t('progress.unlocked.wear')}
          </button>
          <Link className="b" to="/closet">
            {t('progress.unlocked.toCloset')}
          </Link>
          <button type="button" className="b" onClick={close}>
            {t('progress.unlocked.later')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
