/** A plain object read from JSON, before anything is known about its fields */
export type JsonRecord = Record<string, unknown>;

/** True for a plain object: not null and not an array */
export const isRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Freezes value and everything inside it, and returns it. For a constant that other modules import, such as the
 * unit schema: a change to it would be an error, not a change no one notices
 */
export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
