import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { dragItem, useCollect } from './collect-context.ts';

/**
 * Something in the phone that can be put on the board: dragged to it, or added with its ＋ button, which shows ✓
 * once it is there. The button is the way for the keyboard and for touch; dragging is for a mouse. What is not
 * evidence in the story (no item of that ID) is shown as it is, and cannot be collected
 */
export function Collectible({
  id,
  className,
  children,
}: {
  id?: string | undefined;
  className: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { items, onBoard, collect } = useCollect();
  const item = id === undefined ? undefined : items.get(id);
  if (!item) return <div className={className}>{children}</div>;
  const added = onBoard.has(item.id);
  const label = added ? t('phoneInvestigation.board.added') : t('phoneInvestigation.board.add');
  return (
    <div className={className} data-item={item.id} draggable onDragStart={dragItem(item.id)}>
      {children}
      <button
        type="button"
        className="add-btn"
        data-collect={item.id}
        disabled={added}
        title={label}
        aria-label={label}
        onClick={() => {
          collect(item.id);
        }}
      >
        {/* A new mark each time it changes, so the ✓ pops in as the item lands on the board; a screen opened
            later shows its marks as they are */}
        <AnimatePresence initial={false}>
          <m.span
            key={added ? 'added' : 'add'}
            className="add-mark"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
          >
            {added ? '✓' : '＋'}
          </m.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
