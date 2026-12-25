import { RARITY_ORDER } from './equipment';
import type { CollectionState, ItemInstance, UnitInstance } from './types';

/** Remembers the highest star of every unit seen. Returns the same object when nothing is new. */
export function recordUnits(
  collection: CollectionState,
  roster: readonly UnitInstance[],
): CollectionState {
  let units = collection.units;
  for (const { definitionId, star } of roster) {
    if (star > (units[definitionId] ?? 0)) units = { ...units, [definitionId]: star };
  }
  return units === collection.units ? collection : { ...collection, units };
}

/** Remembers the best rarity of every item seen. Returns the same object when nothing is new. */
export function recordItems(
  collection: CollectionState,
  inventory: readonly ItemInstance[],
): CollectionState {
  let items = collection.items;
  for (const { templateId, rarity } of inventory) {
    const best = items[templateId];
    if (!best || RARITY_ORDER.indexOf(rarity) > RARITY_ORDER.indexOf(best)) {
      items = { ...items, [templateId]: rarity };
    }
  }
  return items === collection.items ? collection : { ...collection, items };
}
