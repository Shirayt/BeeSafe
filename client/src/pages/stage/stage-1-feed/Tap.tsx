import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedItem } from '../../../content/types.ts';
import { useTapContext } from './tap-context.ts';

export interface TapProps {
  /** A clue, or an ordinary item with its own explanation */
  item: FeedItem;
  /** The explanation of its kind, for an ordinary item without one of its own */
  general?: string | undefined;
  /** A real button, or an element that acts as one (a message, a row) */
  element?: 'div' | 'span' | 'button';
  className?: string;
  hidden?: boolean;
  children: ReactNode;
}

/**
 * Anything in the phone that can be tapped: a clue, stamped once found, or an ordinary item, which a tap explains.
 * An item that is neither is shown as it is. A tap works with the mouse, or with Enter or Space
 */
export function Tap({ item, general, element = 'div', className, hidden, children }: TapProps) {
  const { t } = useTranslation();
  const { found, tapClue, tapOrdinary } = useTapContext();
  const { clue } = item;
  const explanation = item.ordinary ?? general;
  if (clue === undefined && explanation === undefined) {
    if (element === 'button')
      return (
        <button type="button" className={className} hidden={hidden}>
          {children}
        </button>
      );
    const Plain = element;
    return (
      <Plain className={className} hidden={hidden}>
        {children}
      </Plain>
    );
  }
  const got = clue !== undefined && found.has(clue);
  const classes = [className, 'tap', got && 'got'].filter(Boolean).join(' ');
  const tap = (element: HTMLElement) => {
    if (clue !== undefined) tapClue(clue, element);
    else if (explanation !== undefined) tapOrdinary(explanation, element);
  };
  const content = (
    <>
      {children}
      {got && <span className="stamp">{t('stage1Generic.clue')}</span>}
    </>
  );
  const marks = clue === undefined ? {} : { 'data-clue': clue };
  if (element === 'button')
    return (
      <button
        type="button"
        className={classes}
        hidden={hidden}
        {...marks}
        onClick={(event) => {
          tap(event.currentTarget);
        }}
      >
        {content}
      </button>
    );
  const Element = element;
  return (
    <Element
      className={classes}
      hidden={hidden}
      role="button"
      tabIndex={0}
      {...marks}
      onClick={(event) => {
        tap(event.currentTarget);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        tap(event.currentTarget);
      }}
    >
      {content}
    </Element>
  );
}
