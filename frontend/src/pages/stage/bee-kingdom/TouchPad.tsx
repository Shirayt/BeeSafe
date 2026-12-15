import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { HeldKeys, KingdomGame } from './kingdom-game.ts';

type Key = keyof HeldKeys;

/** The buttons under the screen on a phone, as #pad in stage-2.html: held down, they hold the key */
export function TouchPad({ game }: { game: KingdomGame }) {
  const { t } = useTranslation();
  const [held, setHeld] = useState<ReadonlySet<Key>>(() => new Set());
  const hold = (key: Key, down: boolean) => {
    game.press(key, down);
    setHeld((before) => {
      const next = new Set(before);
      if (down) next.add(key);
      else next.delete(key);
      return next;
    });
  };
  /** The pointer's events that hold `key`; `className` is the button's own */
  const button = (key: Key, className?: string) => ({
    'data-k': key,
    className: [className, held.has(key) && 'on'].filter(Boolean).join(' ') || undefined,
    onPointerDown: (event: { preventDefault: () => void }) => {
      event.preventDefault();
      hold(key, true);
    },
    onPointerUp: () => {
      hold(key, false);
    },
    onPointerLeave: () => {
      hold(key, false);
    },
    onPointerCancel: () => {
      hold(key, false);
    },
  });
  return (
    <div className="pad" id="pad">
      <div className="lr">
        <button type="button" aria-label={t('beeKingdom.game.left')} {...button('L')}>
          ◀
        </button>
        <button type="button" aria-label={t('beeKingdom.game.right')} {...button('R')}>
          ▶
        </button>
      </div>
      <button type="button" {...button('J', 'jump')}>
        {t('beeKingdom.game.jump')}
      </button>
    </div>
  );
}
