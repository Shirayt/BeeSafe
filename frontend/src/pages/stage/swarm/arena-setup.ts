/* What a canvas of stage 4 needs before it draws: its sharpness, its colours and its fonts. For the arena and for the
   brief's demo */
import type { Palette, Sprites } from './swarm-draw.ts';

/** Before the pictures are ready: QueenB and the friend are drawn as circles */
export const NO_SPRITES: Sprites = { queen: [], friendSad: [], friendJoy: [] };

/** The sharpest the canvas is drawn */
export const MAX_PIXEL_RATIO = 2.5;

/** The theme's colours, as the page's CSS computes them now */
export function readPalette(dark: boolean): Palette {
  const probe = document.createElement('span');
  document.body.append(probe);
  const colour = (value: string) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const palette = {
    card: colour('var(--card)'),
    ink: colour('var(--ink)'),
    line: colour('var(--line)'),
    soft: colour('var(--soft)'),
    honey: colour('light-dark(#8A5700,#FFD95A)'),
    honeyFluid: {
      light: colour('var(--honey-fluid-light)'),
      body: colour('var(--honey-fluid-body)'),
      amber: colour('var(--honey-fluid-amber)'),
      rim: colour('var(--honey-fluid-rim)'),
      shine: colour('var(--honey-fluid-shine)'),
      glow: colour('var(--honey-fluid-glow)'),
      shadow: colour('var(--honey-fluid-shadow)'),
      spark: colour('var(--honey-fluid-spark)'),
      clear: colour('var(--honey-fluid-clear)'),
    },
    dark,
  };
  probe.remove();
  return palette;
}

/** The fonts of `text` (the friend's name, the bubbles) and of the floating numbers, so the canvas measures its texts right */
export async function loadCanvasFonts(text: string) {
  try {
    await document.fonts.load('700 18px Rubik', text);
    await document.fonts.load('800 15px Rubik', text);
    await document.fonts.load('800 22px Nunito', '+2');
  } catch {
    /* The browser draws in another font */
  }
}
