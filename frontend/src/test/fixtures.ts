// Data in the shapes the API sends, for the app's tests
import type { Player } from '@beesafe/shared';
import type { StoredUnit, UnitView } from '@beesafe/shared/legacy';

export const PLAYER_ID = '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10';

type UnitFields = { id: string } & Record<string, unknown>;

/** A unit as the API sends it. Only what the shell reads is filled; the cast says so */
export const unit = (fields: UnitFields): StoredUnit =>
  ({ title: 'יחידה לדוגמה', lang: 'he', ...fields }) as unknown as StoredUnit;

export const unitView = (fields: UnitFields, mine = false): UnitView => ({
  unit: unit(fields),
  mine,
});

export const player = (fields: Partial<Player> = {}): Player => ({
  id: PLAYER_ID,
  currentUnitId: null,
  streak: 0,
  lastVisit: null,
  beeLook: {},
  beeChosen: false,
  allBeeItemsOpen: false,
  allStagesOpen: false,
  closetSeen: 0,
  createdAt: '2026-12-14T10:00:00.000Z',
  ...fields,
});
