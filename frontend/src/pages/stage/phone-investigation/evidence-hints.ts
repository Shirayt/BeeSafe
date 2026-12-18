import type { CaseAppId, CasePair } from '../../../content/types.ts';
import { placeOf, type CaseItem, type ItemPlace } from './case-items.ts';

/**
 * The hint of a card on the board: where in the phone the items it links to are (their app, and the part of the app),
 * or that it links to nothing. Only the places, never the items or the explanation
 */
export type EvidenceHint = { linked: true; places: readonly ItemPlace[] } | { linked: false };

/**
 * The hint of `item`, from the case: the pairs with its key, the items with the other key of each, and their places,
 * each place once. An item with no key (a distractor), or whose pairs have no item in the case, links to nothing.
 * Nothing in it is about this case: it works the same for any case the story gives
 */
export function evidenceHint(
  item: CaseItem,
  items: ReadonlyMap<string, CaseItem>,
  pairs: readonly CasePair[],
  apps: readonly { id: CaseAppId }[],
): EvidenceHint {
  if (!item.key) return { linked: false };
  const otherKeys = new Set(pairs.flatMap(({ a, b }) => (a === item.key ? [b] : b === item.key ? [a] : [])));
  const places = new Map<string, ItemPlace>();
  for (const other of items.values()) {
    if (other.id === item.id || !otherKeys.has(other.key)) continue;
    const place = placeOf(other.id, apps);
    if (place) places.set(`${place.app}/${place.section ?? ''}`, place);
  }
  return places.size ? { linked: true, places: [...places.values()] } : { linked: false };
}
