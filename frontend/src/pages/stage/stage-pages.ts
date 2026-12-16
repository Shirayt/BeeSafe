import {
  isRichUnit,
  STAGE_COUNT,
  type StageNumber,
  type StageStateKey,
  type StoredUnit,
} from '@beesafe/shared';

/** The stage pages. A unit in the template can play a stage on a page of its own (stage 1) */
export type StagePageId =
  | 'phone-investigation'
  | 'phone-feed'
  | 'phone-generic'
  | 'bee-kingdom'
  | 'time-machine'
  | 'swarm'
  | 'memory';

interface StagePages {
  page: StagePageId;
  /** Other pages for units in the template (not rich), in order: the first that fits. `unit`: that unit only */
  templatePages?: readonly { unit?: string; page: StagePageId }[];
}

/* The page of each stage for a rich unit, and for a unit in the template */
const STAGE_PAGES: Record<StageNumber, StagePages> = {
  1: {
    page: 'phone-investigation',
    templatePages: [{ unit: 'feed', page: 'phone-feed' }, { page: 'phone-generic' }],
  },
  2: { page: 'bee-kingdom' },
  3: { page: 'time-machine' },
  4: { page: 'swarm' },
  5: { page: 'memory' },
};

/** What a stage page saves beyond XP, under its key (/me/units/:unitId/state/:key); the stage route loads it with
    the unit, so the page does not wait for it after its code */
const PAGE_STATE: Partial<Record<StagePageId, StageStateKey>> = {
  'phone-investigation': 'case',
  'bee-kingdom': 'worlds',
};

export const stageStateKeyOf = (page: StagePageId): StageStateKey | undefined => PAGE_STATE[page];

/** The page that plays stage `stage` of `unit` */
export function stagePageFor(stage: StageNumber, unit: StoredUnit): StagePageId {
  const { page, templatePages = [] } = STAGE_PAGES[stage];
  if (isRichUnit(unit)) return page;
  return templatePages.find((option) => !option.unit || option.unit === unit.id)?.page ?? page;
}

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
