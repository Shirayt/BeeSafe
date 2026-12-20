import { STAGE_COUNT, type StageNumber, type StageStateKey } from '@beesafe/shared';

const STAGE_PAGES = {
  1: 'phone-investigation',
  2: 'bee-kingdom',
  3: 'time-machine',
  4: 'swarm',
} as const satisfies Record<StageNumber, string>;

export type StagePageId = (typeof STAGE_PAGES)[StageNumber];

export const stagePageFor = (stage: StageNumber): StagePageId => STAGE_PAGES[stage];

/** What a stage page saves beyond XP, under its key (/me/units/:unitId/state/:key); the stage route loads it with
    the unit, so the page does not wait for it after its code */
const PAGE_STATE: Partial<Record<StagePageId, StageStateKey>> = {
  'phone-investigation': 'case',
  'bee-kingdom': 'worlds',
};

export const stageStateKeyOf = (page: StagePageId): StageStateKey | undefined => PAGE_STATE[page];

/** The address of a stage's page */
export const stagePath = (unitId: string, stage: StageNumber): string =>
  `/units/${encodeURIComponent(unitId)}/stages/${String(stage)}`;

/** The address of the unit's certificate */
export const certificatePath = (unitId: string): string => `/units/${encodeURIComponent(unitId)}/certificate`;

/** The stage number in a path ('3'), or null when it is not one of the stages */
export function parseStageNumber(value: string | undefined): StageNumber | null {
  if (!value || !/^[1-9]$/.test(value)) return null;
  const n = Number(value);
  return n <= STAGE_COUNT ? (n as StageNumber) : null;
}
