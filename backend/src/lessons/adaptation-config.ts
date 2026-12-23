/** The version of the adaptation prompt. Raise it with every change to the prompt, so no older answer is reused */
export const LESSON_PROMPT_VERSION = 1;

export interface AdaptationLimits {
  /** How many times the model may be asked for one lesson, the first answer included */
  maxAttempts: number;
  attemptTimeoutMs: number;
  /** All the attempts together, with their moderation */
  totalTimeoutMs: number;
  maxOutputTokens: number;
  /** How long a new text may be, as a share of its source */
  minLengthRatio: number;
  maxLengthRatio: number;
  /** The least share of a text's letters in the script of its language */
  minScriptRatio: number;
  cacheEntries: number;
}

export const ADAPTATION_LIMITS: AdaptationLimits = {
  maxAttempts: 2,
  attemptTimeoutMs: 30_000,
  totalTimeoutMs: 45_000,
  maxOutputTokens: 8_000,
  minLengthRatio: 0.5,
  maxLengthRatio: 1.5,
  minScriptRatio: 0.8,
  cacheEntries: 200,
};
