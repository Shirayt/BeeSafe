import type { CasePair } from '../../../content/types.ts';
import type { CaseItem, ItemPlace } from './case-items.ts';

/**
 * The hint of a card on the board: where in the phone the items it links to are (their app, and the part of the app),
 * or that it links to nothing. Only the places, never the items or the explanation
 */
export type EvidenceHint = { linked: true; places: readonly ItemPlace[] } | { linked: false };

/**
 * The hint of `item`, from the case: the pairs with its id, the items with the other id of each, and their places,
 * each place once. An item in no pair (a distractor), or whose pairs have no item in the case, links to nothing.
 * Nothing in it is about this case: it works the same for any case the story gives
 */
export function evidenceHint(
  item: CaseItem,
  items: ReadonlyMap<string, CaseItem>,
  pairs: readonly CasePair[],
): EvidenceHint {
  const otherIds = new Set(pairs.flatMap(({ a, b }) => (a === item.id ? [b] : b === item.id ? [a] : [])));
  if (!otherIds.size) return { linked: false };
  const places = new Map<string, ItemPlace>();
  for (const other of items.values()) {
    if (otherIds.has(other.id)) places.set(`${other.place.app}/${other.place.section ?? ''}`, other.place);
  }
  return places.size ? { linked: true, places: [...places.values()] } : { linked: false };
}
