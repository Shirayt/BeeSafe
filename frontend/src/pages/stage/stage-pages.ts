import {
  isRichUnit,
  STAGE_COUNT,
  type StageNumber,
  type StageStateKey,
  type StoredUnit,
} from '@beesafe/shared';

/** The stage pages. A unit in the template can play a stage on a page of its own (stage 1) */
export type StagePageId =
  'stage-1' | 'stage-1-feed' | 'stage-1-generic' | 'stage-2' | 'stage-3' | 'stage-4' | 'stage-5';

interface StagePages {
  page: StagePageId;
  /** Other pages for units in the template (not rich), in order: the first that fits. `unit`: that unit only */
  templatePages?: readonly { unit?: string; page: StagePageId }[];
}

/* As legacy/js/content/he/units.js: page and templatePages of each stage */
const STAGE_PAGES: Record<StageNumber, StagePages> = {
  1: {
    page: 'stage-1',
    templatePages: [{ unit: 'feed', page: 'stage-1-feed' }, { page: 'stage-1-generic' }],
  },
  2: { page: 'stage-2' },
  3: { page: 'stage-3' },
  4: { page: 'stage-4' },
  5: { page: 'stage-5' },
};

/** What a stage page saves beyond XP, under its key (/me/units/:unitId/state/:key); the stage route loads it with
    the unit, so the page does not wait for it after its code */
const PAGE_STATE: Partial<Record<StagePageId, StageStateKey>> = { 'stage-1': 'case', 'stage-2': 'worlds' };

export const stageStateKeyOf = (page: StagePageId): StageStateKey | undefined => PAGE_STATE[page];

/** The page that plays stage `stage` of `unit`, as SQU.stagePage chose it */
export function stagePageFor(stage: StageNumber, unit: StoredUnit): StagePageId {
  const { page, templatePages = [] } = STAGE_PAGES[stage];
  if (isRichUnit(unit)) return page;
  return templatePages.find((option) => !option.unit || option.unit === unit.id)?.page ?? page;
}

/** The address of a stage's page */
export const stagePath = (unitId: string, stage: StageNumber): string =>
  `/units/${encodeURIComponent(unitId)}/stages/${String(stage)}`;

/** The stage number in a path ('3'), or null when it is not one of the stages */
export function parseStageNumber(value: string | undefined): StageNumber | null {
  if (!value || !/^[1-9]$/.test(value)) return null;
  const n = Number(value);
  return n <= STAGE_COUNT ? (n as StageNumber) : null;
}
