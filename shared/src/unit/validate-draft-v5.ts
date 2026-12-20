/**
 * Validating a draft: a version 5 unit written by a teacher or the AI, before the site has saved it. One call that the
 * validation endpoint and the editor can share, so both say the same thing.
 *
 * A draft is only content. The fields the site sets (`id`, `n`, `demo`, `mine`) are not the author's to write, and
 * `rich` is not in version 5 at all, so a draft that has any of them is not valid. The rest goes through the same validator
 * the server uses for every unit (`parseUnitV5`).
 */
import { isRecord } from '../records.ts';
import type { AdviceV5, ProblemV5 } from './problems-v5.ts';
import { adviceV5, parseUnitV5, type ParseResultV5 } from './validate-v5.ts';

/** What the site fills in. A draft that carries one is refused, whatever the value */
export const SERVER_FIELDS_V5 = ['id', 'n', 'demo', 'mine'] as const;

export interface DraftCheckV5 {
  /** `true` when there is no problem */
  ok: boolean;
  problems: ProblemV5[];
  /** Only for a draft with no problem: things that play as they are and could be better */
  advice: AdviceV5[];
}

/** Validate once and retain the typed content for creation and editing. */
export function parseDraftV5(draft: unknown, originalLang?: string): ParseResultV5 {
  const own: ProblemV5[] = [];
  let content = draft;
  if (isRecord(draft)) {
    /* The rest is what the validator reads, so it does not also accept the server's fields */
    content = Object.fromEntries(
      Object.entries(draft).filter(([name]) => !(SERVER_FIELDS_V5 as readonly string[]).includes(name)),
    );
    for (const field of SERVER_FIELDS_V5)
      if (field in draft) own.push({ path: field, code: 'unknown-field', params: {} });
  }
  const parsed = parseUnitV5(content);
  // An edit keeps the original language. Translations are separate documents.
  if (originalLang !== undefined && parsed.ok && parsed.unit.lang !== originalLang)
    own.push({ path: 'lang', code: 'not-allowed', params: { allowed: [originalLang] } });
  if (!own.length) return parsed;
  return { ok: false, problems: parsed.ok ? own : [...own, ...parsed.problems] };
}

export function checkDraftV5(draft: unknown): DraftCheckV5 {
  const parsed = parseDraftV5(draft);
  return parsed.ok
    ? { ok: true, problems: [], advice: adviceV5(parsed.unit) }
    : { ok: false, problems: parsed.problems, advice: [] };
}
