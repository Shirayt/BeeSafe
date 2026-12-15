import { useTranslation } from 'react-i18next';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { kindLabelKey, type MemoryCard } from './memory-game.ts';

export interface MemoryCardButtonProps {
  card: MemoryCard;
  /** Its place on the board, from 0 */
  place: number;
  up: boolean;
  matched: boolean;
  /** Not a pair with the other card turned: it shakes */
  wrong: boolean;
  /** lang and dir of the cards' texts, when they are in another language than the page */
  textLang: LangAttributes;
  onTurn: (place: number) => void;
}

/**
 * A card of the memory game (.mc). A screen reader cannot see it turn, so its name says what is showing: its
 * place, then its text while it is open, and that its pair was found once it is
 */
export function MemoryCardButton({
  card,
  place,
  up,
  matched,
  wrong,
  textLang,
  onTurn,
}: MemoryCardButtonProps) {
  const { t } = useTranslation();
  const kindLabel = t(kindLabelKey(card.kind));
  const label = t('stage5.card.label', { n: place + 1 });
  const text = `${kindLabel}: ${card.text}`;
  const extra = matched ? t('stage5.card.matched', { text }) : up ? text : null;
  const classes = ['mc', (up || matched) && 'up', matched && 'got', wrong && 'no'].filter(Boolean).join(' ');
  return (
    <button
      type="button"
      className={classes}
      data-id={card.pair}
      data-n={place}
      aria-label={extra === null ? label : t('stage5.card.labelWith', { label, extra })}
      onClick={() => {
        onTurn(place);
      }}
    >
      <span className="in">
        <span className="face back">
          <b>?</b>
        </span>
        <span className={`face front ${card.kind}`}>
          <small>{kindLabel}</small>
          <q {...textLang}>{card.text}</q>
        </span>
      </span>
    </button>
  );
}
