/* HTMLText draws inside an SVG image, which cannot see the page's fonts. Fonts loaded through Pixi's Assets
   are embedded in that image, so Hebrew is drawn (and measured) in Fredoka, as on the rest of the site. */
import { Assets } from 'pixi.js';
import he500 from '../../../../../assets/fonts/fredoka-hebrew-500.woff2?url';
import he600 from '../../../../../assets/fonts/fredoka-hebrew-600.woff2?url';
import he700 from '../../../../../assets/fonts/fredoka-hebrew-700.woff2?url';

export const FONT_FAMILY = 'Fredoka';

let loading: Promise<unknown> | null = null;

export const loadFonts = () =>
  (loading ??= Promise.all(
    [
      [he500, '500'],
      [he600, '600'],
      [he700, '700'],
    ].map(([src, weight]) =>
      Assets.load({ alias: `fredoka-he-${weight}`, src, data: { family: FONT_FAMILY, weights: [weight] } }),
    ),
  ));
