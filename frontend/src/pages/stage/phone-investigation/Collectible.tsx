import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dragItem, useCollect } from './collect-context.ts';

/**
 * Something in the phone that can be put on the board: dragged to it, or added with its ＋ button, which shows ✓
 * once it is there. The button is the way for the keyboard and for touch; dragging is for a mouse
 */
export function Collectible({
  id,
  className,
  children,
}: {
  id: string;
  className: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { items, onBoard, collect } = useCollect();
  const item = items.get(id);
  if (!item) throw new Error(`No item ${id} in the story`);
  const added = onBoard.has(id);
  const label = added ? t('phoneInvestigation.board.added') : t('phoneInvestigation.board.add');
  return (
    <div className={className} data-item={item.key} draggable onDragStart={dragItem(id)}>
      {children}
      <button
        type="button"
        className="add-btn"
        data-collect={id}
        disabled={added}
        title={label}
        aria-label={label}
        onClick={() => {
          collect(id);
        }}
      >
        {added ? '✓' : '＋'}
      </button>
    </div>
  );
}
