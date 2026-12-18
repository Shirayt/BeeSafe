/* HTMLText draws inside an SVG image, which cannot see the page's fonts. Fonts loaded through Pixi's Assets are
   embedded in that image, so Hebrew is drawn (and measured) in Fredoka, as on the rest of the site */
import { Assets } from 'pixi.js';
import arabic500 from '../../../../assets/fonts/tajawal-arabic-500.woff2?url';
import arabic700 from '../../../../assets/fonts/tajawal-arabic-700.woff2?url';
import hebrew500 from '../../../../assets/fonts/fredoka-hebrew-500.woff2?url';
import hebrew600 from '../../../../assets/fonts/fredoka-hebrew-600.woff2?url';
import hebrew700 from '../../../../assets/fonts/fredoka-hebrew-700.woff2?url';

export const FONT_FAMILY = 'Fredoka';
/* Arabic in the site's Tajawal. Pixi embeds one file for each family and weight, with no unicode-range, so Tajawal
   cannot share Fredoka's name here as it does on the page. It has a name of its own, which the page does not use:
   Pixi measures the text in the page, where Fredoka's Arabic is another face, and a line measured in one face and
   drawn in another is cut at its edge. It comes first, and is loaded only in Arabic: elsewhere the browser skips it.
   It has no Hebrew letters, and 600 is drawn from the 700 file, as on the page */
export const ARABIC_FONT_FAMILY = 'BeeSafe Tajawal';

const FONTS = [
  { src: hebrew500, weight: '500' },
  { src: hebrew600, weight: '600' },
  { src: hebrew700, weight: '700' },
] as const;
const ARABIC_FONTS = [
  { src: arabic500, weight: '500' },
  { src: arabic700, weight: '700' },
] as const;

let loading: Promise<unknown> | null = null;
let loadingArabic: Promise<unknown> | null = null;

/** Loads the three weights once, however many screens ask; and Tajawal's only when the screen is in Arabic */
export const loadFonts = (arabic = false): Promise<unknown> => {
  loading ??= Promise.all(
    FONTS.map(({ src, weight }) =>
      Assets.load({ alias: `fredoka-he-${weight}`, src, data: { family: FONT_FAMILY, weights: [weight] } }),
    ),
  );
  if (!arabic) return loading;
  loadingArabic ??= Promise.all(
    ARABIC_FONTS.map(({ src, weight }) =>
      Assets.load({
        alias: `tajawal-ar-${weight}`,
        src,
        data: { family: ARABIC_FONT_FAMILY, weights: [weight] },
      }),
    ),
  );
  return Promise.all([loading, loadingArabic]);
};
