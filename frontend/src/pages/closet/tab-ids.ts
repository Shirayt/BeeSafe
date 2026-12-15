import type { BeeSlot } from '@beesafe/shared';

/** The ids that tie the closet's tabs to its panel (aria-controls, aria-labelledby) */
export const tabId = (slot: BeeSlot) => `tab-${slot}`;
export const PANEL_ID = 'panel';
