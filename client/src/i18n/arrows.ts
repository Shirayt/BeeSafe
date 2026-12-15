import { useTranslation } from 'react-i18next';

export interface Arrows {
  /** Points to the end of the line */
  next: string;
  /** Points to its start */
  back: string;
  nextTriangle: string;
  backTriangle: string;
  /** The arrow key that goes the same way */
  nextKey: 'ArrowLeft' | 'ArrowRight';
  backKey: 'ArrowLeft' | 'ArrowRight';
}

/* ‹ › « » turn around with the direction of the text by themselves, but ← → ◀ ▶ do not, so they are chosen here */
const RTL: Arrows = {
  next: '←',
  back: '→',
  nextTriangle: '◀',
  backTriangle: '▶',
  nextKey: 'ArrowLeft',
  backKey: 'ArrowRight',
};
const LTR: Arrows = {
  next: '→',
  back: '←',
  nextTriangle: '▶',
  backTriangle: '◀',
  nextKey: 'ArrowRight',
  backKey: 'ArrowLeft',
};

/** The arrows in the direction of the page's language, as I18n.arrows on the old site */
export function useArrows(): Arrows {
  const { i18n } = useTranslation();
  return i18n.dir() === 'rtl' ? RTL : LTR;
}
