import { useEffect, useEffectEvent, useRef } from 'react';
import { QueenB } from '../../../queenb/QueenB.tsx';
import { friendLook, makeSprites } from './sprites.ts';
import type { FullLook } from '../../../queenb/items.ts';
import type { Sprites } from './swarm-draw.ts';

/** The two wing angles of the pictures, as QB.sprite3D drew them */
const WINGS = [12, -16] as const;

export interface SpriteSheetProps {
  /** The player's QueenB */
  look: FullLook;
  /** The pictures' width in device pixels; 0 = not known yet */
  width: number;
  onChange: (sprites: Sprites) => void;
}

/**
 * The pictures the canvas of stage 4 draws: QueenB in the player's look, and the friend, sad and happy, each with
 * two wing positions. They are drawn here, hidden, by <QueenB>, and made into pictures again when the look or the
 * size changes
 */
export function SpriteSheet({ look, width, onChange }: SpriteSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const friend = friendLook(look);
  const report = useEffectEvent(onChange);
  /* The look as text: a new object with the same items is the same look */
  const lookKey = JSON.stringify(look);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || width <= 0) return;
    let current = true;
    makeSprites(sheet, width).then(
      (sprites) => {
        if (current) report(sprites);
      },
      () => {
        /* Without pictures the canvas draws QueenB and the friend as circles, as the old page did */
      },
    );
    return () => {
      current = false;
    };
  }, [lookKey, width]);

  return (
    /* In the order makeSprites() reads them: QueenB, the sad friend, the happy friend; each wing position */
    <div ref={sheetRef} hidden>
      {WINGS.map((wing) => (
        <QueenB key={`queen${String(wing)}`} look={look} still wing={wing} decorative />
      ))}
      {WINGS.map((wing) => (
        <QueenB key={`sad${String(wing)}`} look={friend} expression="sad" still wing={wing} decorative />
      ))}
      {WINGS.map((wing) => (
        <QueenB key={`joy${String(wing)}`} look={friend} expression="joy" still wing={wing} decorative />
      ))}
    </div>
  );
}
