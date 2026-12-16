/* HTMLText draws inside an SVG image, which cannot see the page's fonts. Fonts loaded through Pixi's Assets are
   embedded in that image, so Hebrew is drawn (and measured) in Fredoka, as on the rest of the site */
import { Assets } from 'pixi.js';
import hebrew500 from '../../../../assets/fonts/fredoka-hebrew-500.woff2?url';
import hebrew600 from '../../../../assets/fonts/fredoka-hebrew-600.woff2?url';
import hebrew700 from '../../../../assets/fonts/fredoka-hebrew-700.woff2?url';

export const FONT_FAMILY = 'Fredoka';

const FONTS = [
  { src: hebrew500, weight: '500' },
  { src: hebrew600, weight: '600' },
  { src: hebrew700, weight: '700' },
] as const;

let loading: Promise<unknown> | null = null;

/** Loads the three weights once, however many screens ask */
export const loadFonts = (): Promise<unknown> =>
  (loading ??= Promise.all(
    FONTS.map(({ src, weight }) =>
      Assets.load({ alias: `fredoka-he-${weight}`, src, data: { family: FONT_FAMILY, weights: [weight] } }),
    ),
  ));
