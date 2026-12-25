import { describe, expect, it } from 'vitest';
import { recordItems, recordUnits } from '../core/collection';
import type { CollectionState, ItemInstance, UnitInstance } from '../core/types';

const EMPTY: CollectionState = { units: {}, items: {} };
const unit = (definitionId: string, star: 1 | 2 | 3): UnitInstance => ({
  instanceId: `${definitionId}${star}`, definitionId, star, deployed: false,
});
const item = (templateId: string, rarity: ItemInstance['rarity']): ItemInstance => ({
  instanceId: templateId + rarity, templateId, rarity, enhanceLevel: 0, equippedBy: null,
});

describe('collection book', () => {
  it('keeps the highest star seen of each unit', () => {
    const seen = recordUnits(EMPTY, [unit('a', 2), unit('a', 1), unit('b', 1)]);
    expect(seen.units).toEqual({ a: 2, b: 1 });
    expect(recordUnits(seen, [unit('a', 1)])).toBe(seen);
    expect(recordUnits(seen, [unit('a', 3)]).units['a']).toBe(3);
  });

  it('keeps the best rarity seen of each item, even after it is gone', () => {
    const seen = recordItems(EMPTY, [item('ring', 'rare'), item('ring', 'common')]);
    expect(seen.items).toEqual({ ring: 'rare' });
    expect(recordItems(seen, [])).toBe(seen);
    expect(recordItems(seen, [item('ring', 'epic')]).items['ring']).toBe('epic');
  });
});
