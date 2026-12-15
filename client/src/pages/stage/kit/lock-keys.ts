/** A lock screen's keys, in their places on the keypad; '' is an empty place */
export const LOCK_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'] as const;
export type LockKey = Exclude<(typeof LOCK_KEYS)[number], ''>;
