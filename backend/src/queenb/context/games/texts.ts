/** Helpers for what the adapters give: texts cut to a length, and lists that tell nothing by their order */

/** The longest text the context holds. A teacher's unit has no limit of its own on most texts */
export const MAX_TEXT = 500;

/** The text without spaces around it, cut by code points so an emoji is not cut in half; '' for no text */
export function clip(text: string | undefined, max = MAX_TEXT): string {
  const chars = Array.from(text?.trim() ?? '');
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : chars.join('');
}

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Texts from several lists as one: without empty or repeated ones, in the order of the texts themselves. So
 * neither the order nor the number of times a text is there says which list it came from
 */
export function mixed(...lists: readonly (readonly string[])[]): string[] {
  return [...new Set(lists.flat().map((text) => clip(text)))].filter(Boolean).sort(byCodeUnits);
}

/** Items in the order of their texts, by `keyOf`, without repeats: their order in the unit may follow the answer */
export function inOwnOrder<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return [...items]
    .sort((a, b) => byCodeUnits(keyOf(a), keyOf(b)))
    .filter((item) => {
      const key = keyOf(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** The text the unit wrote, if it is not empty */
export const present = (text: string | undefined): string | undefined => clip(text) || undefined;
