/* QueenB's drawings as pictures for the canvas of stage 4, as svgToCanvas() in stage-4.js made them */
import { DEFAULT_LOOK, type FullLook } from '../../../queenb/items.ts';
import { pictureOf } from '../../../queenb/picture.ts';
import type { Sprites } from './swarm-draw.ts';

/** The friend: every slot plain, so the player's items don't show on her, and another body colour */
export const friendLook = (look: FullLook): FullLook => ({
  ...DEFAULT_LOOK,
  color: look.color === 'lav' ? 'teal' : 'lav',
});

/* The sad brows slope down to the middle and read as angry; the friend's slope up, worried */
const SAD_BROWS = 'M72 98l12 4M128 98l-12 4';
const WORRIED_BROWS = 'M72 101l12-5M128 101l-12-5';

const worried = (copy: SVGSVGElement) => {
  copy.querySelector(`path[d="${SAD_BROWS}"]`)?.setAttribute('d', WORRIED_BROWS);
};

/** The six drawings in `sheet` (QueenB, the sad friend, the happy friend; two wings each) as pictures */
export async function makeSprites(sheet: HTMLElement, width: number): Promise<Sprites> {
  const drawings = [...sheet.querySelectorAll<SVGSVGElement>(':scope > svg')];
  const [queen0, queen1, sad0, sad1, joy0, joy1] = await Promise.all(
    drawings.map((drawing) => pictureOf(drawing, width, worried)),
  );
  return { queen: [queen0, queen1], friendSad: [sad0, sad1], friendJoy: [joy0, joy1] };
}
