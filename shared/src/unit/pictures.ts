/**
 * The pictures a phone investigation may show (`picture` of a clue or a decoy in s1): a closed list, so content (and later, content
 * Claude writes) can only point at assets that exist and were approved. Two kinds:
 *
 * - a drawing, by its name: drawn by the client (CaseArt in phone-investigation/art.tsx)
 * - a photo, by its path: bundled with the client (`bundled/…`) or in the public phone images bucket
 *
 * The client keeps, for each one, how to draw it and what a screen reader says about it, in every language; a test
 * there checks that it has them all.
 */
export const PHONE_DRAWINGS = [
  'sunset',
  'pizza',
  'drawing',
  'mountains',
  'stars',
  'flowers',
  'bike',
  'cake',
  'notebook',
  'ball',
] as const;

export const PHONE_PHOTOS = [
  'bundled/gallery/basketball.webp',
  'bundled/gallery/birthday.webp',
  'bundled/gallery/drawing.webp',
  'bundled/gallery/homework.webp',
  'bundled/gallery/moon.webp',
  'bundled/gallery/mountains.webp',
  'bundled/gallery/pizza.webp',
  'bundled/gallery/sunset-beach.webp',
  'bundled/gallery/sunset-window.webp',
  'family/grandpa.jpg',
  'family/itai-bike.jpg',
  'family/dad.jpg',
  'family/dad-itai-beach.jpg',
  'home/cat.jpg',
  'home/school-gate.jpg',
  'places/village-aerial.jpg',
  'places/village-street.jpg',
  'places/mountain-town.jpg',
  'places/alley-scooter.jpg',
  'stage-3/gaming-desk.jpg',
  'stage-3/coins-card.jpg',
  'stage-3/free-skins.jpg',
] as const;

export const PHONE_PICTURES = [...PHONE_DRAWINGS, ...PHONE_PHOTOS] as const;
export type PhonePicture = (typeof PHONE_PICTURES)[number];
