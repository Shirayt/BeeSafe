import { useEffect, useEffectEvent, useRef } from 'react';
import { QueenB } from '../../../queenb/QueenB.tsx';
import type { FullLook } from '../../../queenb/items.ts';
import { pictureOf } from '../../../queenb/picture.ts';
import { PICTURE_WIDTH, type BeePictures } from './bee-model.ts';

/** The two wing angles of the pictures, as QB.sprite3D drew them */
const WINGS = [12, -16] as const;

export interface BeePictureSheetProps {
  /** The player's QueenB */
  look: FullLook;
  onChange: (pictures: BeePictures) => void;
}

/**
 * QueenB's pictures for the 3D of stage 2: happy and sad, each with two wing positions. They are drawn here,
 * hidden, by <QueenB>, and made into pictures again when the look changes
 */
export function BeePictureSheet({ look, onChange }: BeePictureSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const report = useEffectEvent(onChange);
  /* The look as text: a new object with the same items is the same look */
  const lookKey = JSON.stringify(look);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    let current = true;
    const drawings = [...sheet.querySelectorAll<SVGSVGElement>(':scope > svg')];
    Promise.all(drawings.map((drawing) => pictureOf(drawing, PICTURE_WIDTH))).then(
      ([happy0, happy1, sad0, sad1]) => {
        if (current && happy0 && happy1 && sad0 && sad1)
          report({ happy: [happy0, happy1], sad: [sad0, sad1] });
      },
      () => {
        /* Without pictures QueenB is not seen in the 3D; the game still plays */
      },
    );
    return () => {
      current = false;
    };
  }, [lookKey]);

  return (
    /* In the order the effect reads them: happy, then sad; each wing position */
    <div ref={sheetRef} hidden>
      {WINGS.map((wing) => (
        <QueenB key={`happy${String(wing)}`} look={look} still wing={wing} decorative />
      ))}
      {WINGS.map((wing) => (
        <QueenB key={`sad${String(wing)}`} look={look} expression="sad" still wing={wing} decorative />
      ))}
    </div>
  );
}
