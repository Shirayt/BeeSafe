import { PHONE_DRAWINGS, PHONE_PHOTOS } from '@beesafe/shared';
import { expect, test } from 'vitest';
import type { CaseArtName } from '../../../content/types.ts';
import { phoneInvestigation as arabic } from '../../../content/ar/phone-investigation.ts';
import { phoneInvestigation as hebrew } from '../../../content/he/phone-investigation.ts';

/* A drawing of the catalogue that CaseArt cannot draw fails here, when the types are checked */
const drawable: readonly CaseArtName[] = PHONE_DRAWINGS;

test('each drawing of the catalogue is one CaseArt draws', () => {
  expect(drawable.length).toBeGreaterThan(0);
});

test('each photo of the catalogue has what a screen reader says about it, in every language', () => {
  for (const content of [hebrew, arabic]) {
    const images: Record<string, string | undefined> = content.images;
    const missing = PHONE_PHOTOS.filter((photo) => !images[photo]?.trim());
    expect(missing).toEqual([]);
  }
});
