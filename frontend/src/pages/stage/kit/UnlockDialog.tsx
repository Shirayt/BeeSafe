import { useEffect, useEffectEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUpdateMe } from '../../../api/me.ts';
import { CheckIcon, HiveIcon } from '../../../components/icons.tsx';
import { line } from '../../../components/line-icon.tsx';
import { itemNameKey, type SlotItem } from '../../../queenb/items.ts';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { useBee } from '../../../queenb/use-bee.ts';
import { useSound } from '../../../sound/sound-context.ts';

/* The first item is shown on her; the next ones are named, up to this many in all */
const NAMED = 6;
const MELODY = [523, 659, 784, 1046, 1318];

const GiftIcon = () =>
  line(
    <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C10.5 4 7 3.5 7 5.5S10 7 12 7zM12 7c1.5-3 5-3.5 5-1.5S14 7 12 7z" />,
  );

/** Around QueenB: a few cells of honeycomb and small golden sparkles. Decorative */
function Honeycombs() {
  const cell = (x: number, y: number, r: number) => {
    const h = r * 0.866;
    return `M${String(x)} ${String(y - r)}l${String(h)} ${String(r / 2)}v${String(r)}l-${String(h)} ${String(r / 2)}-${String(h)}-${String(r / 2)}v-${String(r)}z`;
  };
  const spark = (x: number, y: number, r: number) =>
    `M${String(x)} ${String(y - r)}q${String(r * 0.15)} ${String(r * 0.85)} ${String(r)} ${String(r)}q-${String(r * 0.85)} ${String(r * 0.15)}-${String(r)} ${String(r)}q-${String(r * 0.15)}-${String(r * 0.85)}-${String(r)}-${String(r)}q${String(r * 0.85)}-${String(r * 0.15)} ${String(r)}-${String(r)}z`;
  return (
    <svg className="qbu-deco" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path
        className="qbu-comb"
        d={[
          /* Two small clusters, cells side by side as in a comb, and two cells alone */
          cell(48, 64, 22),
          cell(86.1, 64, 22),
          cell(67.05, 97, 22),
          cell(352, 196, 22),
          cell(313.9, 196, 22),
          cell(332.95, 163, 22),
          cell(24, 168, 13),
          cell(374, 38, 13),
        ].join('')}
      />
      <path
        className="qbu-spark"
        d={[
          spark(118, 150, 9),
          spark(284, 104, 11),
          spark(104, 70, 6),
          spark(296, 186, 6),
          spark(140, 104, 4),
        ].join('')}
      />
    </svg>
  );
}

export interface UnlockDialogProps {
  /** The items the stage's score opened, at least one */
  items: readonly SlotItem[];
  onClose: () => void;
}

/**
 * The items a stage's score opened: the first on QueenB, with "wear now", the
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
        <Honeycombs />
        <span className="k">
          <GiftIcon />
          {t('progress.unlocked.title', { count: items.length })}
        </span>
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
            <CheckIcon />
            {t('progress.unlocked.wear')}
          </button>
          <Link className="b alt" to="/closet">
            <HiveIcon />
            {t('progress.unlocked.toCloset')}
          </Link>
          <button type="button" className="b quiet" onClick={close}>
            {t('progress.unlocked.later')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
