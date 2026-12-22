// Data in the shapes the API sends, for the app's tests
import type { Player, UnitViewV5 } from '@beesafe/shared';
import { unitDocument } from './unit-documents.ts';

export const PLAYER_ID = '7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10';

type UnitFields = { id: string } & Record<string, unknown>;
const defaultUnit = unitDocument('stranger', 'he');

/** A full unit document with fields overridden for a test. */
export const unit = (fields: UnitFields): UnitViewV5['unit'] => ({
  ...defaultUnit,
  title: 'יחידה לדוגמה',
  ...fields,
});

export const unitView = (fields: UnitFields, mine = false): UnitViewV5 => ({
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
  beeName: null,
  welcomeStep: null,
  allBeeItemsOpen: false,
  allStagesOpen: false,
  closetSeen: 0,
  createdAt: '2026-12-14T10:00:00.000Z',
  ...fields,
});
