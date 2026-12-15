import { STAGES, type StageKey } from '../stages.ts';
import { problems, type UnitProblem } from './problems.ts';
import type { Unit } from './unit.generated.ts';
import { upgrade } from './upgrade.ts';

/**
 * A ready-made unit whose stage content is written in the client's stage files, not in the template (`rich`).
 * It has the unit's own fields, and only the stage parts the template holds for it
 */
export type RichUnit = Omit<Unit, StageKey | 'rich'> & Partial<Pick<Unit, StageKey>> & { rich: true };

export type ParseResult<T> = { ok: true; unit: T } | { ok: false; problems: UnitProblem[] };
export type ParseUnitResult = ParseResult<Unit>;

/**
 * Reads a unit from outside the code (a file, a request, the database): upgrades it to the current template, then
 * checks it. Either the unit, typed, or what is wrong with it. Never throws
 */
export function parseUnit(value: unknown): ParseUnitResult {
  const unit = upgrade(value);
  const found = problems(unit);
  /* problems() found nothing, so the unit fits the schema, which the Unit type is generated from */
  return found.length ? { ok: false, problems: found } : { ok: true, unit: unit as Unit };
}

const STAGE_KEYS = new Set<string>(STAGES.map(({ key }) => key));
const isMissingStage = ({ path, code }: UnitProblem): boolean =>
  code === 'missing-part' && STAGE_KEYS.has(path);

/** Like parseUnit, for a rich unit: a stage part may be missing, since its content is in the stage files */
export function parseRichUnit(value: unknown): ParseResult<RichUnit> {
  const unit = upgrade(value);
  const found = problems(unit).filter((problem) => !isMissingStage(problem));
  if (!found.length && !(typeof unit === 'object' && unit !== null && 'rich' in unit && unit.rich === true))
    found.push({ path: 'rich', code: 'not-allowed', params: { allowed: [true] } });
  /* The same as parseUnit, without the stage parts that are not there */
  return found.length ? { ok: false, problems: found } : { ok: true, unit: unit as RichUnit };
}
