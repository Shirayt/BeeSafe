/**
 * POST /api/units/generate: a teacher gives a topic, an age
 * group and a language, and gets a draft to review. Nothing is saved: the draft goes through the same save flow as one
 * a teacher writes (POST /api/units, then PUT /api/units/:id).
 */
import type { AdviceV5, ProblemV5 } from '../unit/problems-v5.ts';
import type { UnitV5 } from '../unit/unit-v5.ts';

/** The ages a unit is written for. The students are about 10 to 18 */
export const GENERATION_AGE_GROUPS = ['10-12', '13-15', '16-18'] as const;
export type GenerationAgeGroup = (typeof GENERATION_AGE_GROUPS)[number];

/** The languages a unit can be generated in, the three the product supports. Another language is a translation of one of these */
export const GENERATION_LANGS = ['he', 'ar', 'en'] as const;
export type GenerationLang = (typeof GENERATION_LANGS)[number];

/**
 * What the request may hold at most, in characters or items. The server checks them and the teacher's page takes its
 * field limits and counters from here, so the two never differ. A topic is one phrase; the instructions are a paragraph
 */
export const GENERATION_LIMITS = {
  topic: { min: 3, max: 100 },
  instructions: 600,
  objectives: { count: 5, length: 200 },
} as const;

export interface GenerateUnitRequest {
  /** What the unit is about, as the teacher says it. Any topic about being safe and kind online */
  topic: string;
  ageGroup: GenerationAgeGroup;
  /** The language of every text in the draft */
  lang: GenerationLang;
  /** What the teacher wants the story to do or avoid. Preferences, not a way to change the format */
  instructions?: string | undefined;
  /** What students should be able to do after the unit */
  objectives?: string[] | undefined;
}

export interface GenerateUnitResponse {
  /** A complete draft that `checkDraftV5` accepts, with no `id`, `n`, `demo` or `mine`. Never saved by this call */
  draft: UnitV5;
  /** What the draft can do better (`adviceV5`). Not problems: the draft plays as it is */
  advice: AdviceV5[];
  /** How many times the provider was asked (1 means the first answer was valid) */
  attempts: number;
  /** Attempts that hit the provider's output token cap, including retries that later succeeded. */
  truncatedAttempts?: number;
  /** The name of what wrote the draft, such as `mock` */
  provider: string;
  /** What all the attempts of this request used. `estimated` when the provider did not report it (about 2 characters a token) */
  usage: GenerationUsage;
}

export interface GenerationUsage {
  inputTokens: number;
  outputTokens: number;
  estimated: boolean;
}

/** A rule the server applies beyond the template, with a code and a place, like a problem: never the text itself */
export interface GenerationPolicyProblem {
  path: string;
  /**
   * `wrong-language` (the text is not in the language asked), `link` (an address of a web page), `long-number` (a number
   * that could be an ID or a phone), `email` (an address that is not a reserved example one) or `flagged` (the moderator
   * refused it), or `missing-field` (a field the template leaves optional but a generated draft must write, so that the
   * game never fills in a default that does not fit the story)
   */
  code: 'wrong-language' | 'link' | 'long-number' | 'email' | 'flagged' | 'missing-field';
}

/** The `details` of a 502 `generation_failed`: why the last answer was not used. Codes, never the teacher's text */
export interface GenerationFailureDetails {
  attempts: number;
  reason: 'malformed' | 'invalid' | 'policy' | 'provider' | 'budget' | 'truncated' | 'moderation_unavailable';
  truncatedAttempts?: number;
  /** Usage includes drafts that were generated but could not be returned. */
  usage?: GenerationUsage;
  /** HTTP status of a vendor rejection that should not be retried immediately. */
  providerStatus?: number;
  problems: ProblemV5[];
  policy: GenerationPolicyProblem[];
}
