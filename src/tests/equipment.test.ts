import { describe, expect, it } from 'vitest';
import {
  canFuseItems,
  computeItemStats,
  enhanceItem,
  equipItem,
  fuseItems,
  getEnhanceCost,
  getEquippedItemsForTarget,
  rollLootDrop,
  unequipItem,
} from '../core/equipment';
import type { ItemInstance } from '../core/types';
import { ENHANCE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, ITEM_TEMPLATES } from '../data';

function makeIdGen(prefix = 'item'): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `${prefix}_${n}`;
  };
}

describe('equipment enhance, fusion, and equip logic', () => {
  it('scales item stats by rarity multiplier and enhance level', () => {
    const template = ITEM_TEMPLATE_MAP['iron_blade']!;
    const common0: ItemInstance = {
      instanceId: 'i1',
      templateId: 'iron_blade',
      rarity: 'common',
      enhanceLevel: 0,
      equippedBy: null,
    };
    const rare2: ItemInstance = {
      instanceId: 'i2',
      templateId: 'iron_blade',
      rarity: 'rare',
      enhanceLevel: 2,
      equippedBy: null,
    };

    const stats0 = computeItemStats(common0, template, ITEM_RARITIES, ENHANCE_CONFIG);
    const statsRare2 = computeItemStats(rare2, template, ITEM_RARITIES, ENHANCE_CONFIG);

    expect(stats0.flatAtk).toBe(14);
    // rare 1.8 * enhance (1 + 0.24) = 2.232 * 14 = 31.248 -> 31.25
    expect(statsRare2.flatAtk).toBe(31.25);
  });

  it('enhances items with escalating cost and respects maxLevel', () => {
    let item: ItemInstance = {
      instanceId: 'i1',
      templateId: 'iron_blade',
      rarity: 'common',
      enhanceLevel: 0,
      equippedBy: null,
    };

    const cost0 = getEnhanceCost(item, ENHANCE_CONFIG);
    expect(cost0).toBe(ENHANCE_CONFIG.baseGoldCost);

    const fail = enhanceItem(item, cost0 - 1, ENHANCE_CONFIG);
    expect(fail.ok).toBe(false);
    expect(fail.reason).toBe('insufficient_gold');

    const ok = enhanceItem(item, 100, ENHANCE_CONFIG);
    expect(ok.ok).toBe(true);
    expect(ok.item.enhanceLevel).toBe(1);
    expect(ok.gold).toBe(100 - cost0);

    item = { ...ok.item, enhanceLevel: ENHANCE_CONFIG.maxLevel };
    const maxed = enhanceItem(item, 9999, ENHANCE_CONFIG);
    expect(maxed.ok).toBe(false);
    expect(maxed.reason).toBe('max_level');
  });

  it('fuses 3 unequipped identical items into the next rarity keeping highest enhance', () => {
    const inventory: ItemInstance[] = [
      { instanceId: 'a', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 1, equippedBy: null },
      { instanceId: 'b', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 4, equippedBy: null },
      { instanceId: 'c', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 2, equippedBy: null },
    ];

    expect(canFuseItems(inventory)).toBe(true);
    const res = fuseItems(inventory, ['a', 'b', 'c'], ENHANCE_CONFIG, makeIdGen('fused'));

    expect(res.ok).toBe(true);
    expect(res.inventory).toHaveLength(1);
    expect(res.fusedItem).toEqual({
      instanceId: 'fused_1',
      templateId: 'iron_blade',
      rarity: 'uncommon',
      enhanceLevel: 4,
      equippedBy: null,
    });
  });

  it('blocks fusion for equipped items, mismatched templates/rarities, or legendary items', () => {
    const equipped: ItemInstance[] = [
      { instanceId: 'a', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: 'commander' },
      { instanceId: 'b', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'c', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: null },
    ];
    expect(fuseItems(equipped, ['a', 'b', 'c'], ENHANCE_CONFIG, makeIdGen()).reason).toBe(
      'item_equipped',
    );

    const legendary: ItemInstance[] = [
      { instanceId: 'l1', templateId: 'iron_blade', rarity: 'legendary', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'l2', templateId: 'iron_blade', rarity: 'legendary', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'l3', templateId: 'iron_blade', rarity: 'legendary', enhanceLevel: 0, equippedBy: null },
    ];
    expect(canFuseItems(legendary)).toBe(false);
    expect(fuseItems(legendary, ['l1', 'l2', 'l3'], ENHANCE_CONFIG, makeIdGen()).reason).toBe(
      'mismatch_or_max_rarity',
    );

    const mismatch: ItemInstance[] = [
      { instanceId: 'm1', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'm2', templateId: 'hunter_bow', rarity: 'common', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'm3', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: null },
    ];
    expect(canFuseItems(mismatch)).toBe(false);
  });

  it('swaps existing item in the same slot when equipping on the same target', () => {
    const inventory: ItemInstance[] = [
      { instanceId: 'w1', templateId: 'iron_blade', rarity: 'common', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'w2', templateId: 'war_hammer', rarity: 'rare', enhanceLevel: 0, equippedBy: null },
      { instanceId: 'a1', templateId: 'steel_plate', rarity: 'common', enhanceLevel: 0, equippedBy: null },
    ];

    const step1 = equipItem(inventory, 'w1', 'commander', ITEM_TEMPLATE_MAP);
    const step2 = equipItem(step1.inventory, 'a1', 'commander', ITEM_TEMPLATE_MAP);
    const step3 = equipItem(step2.inventory, 'w2', 'commander', ITEM_TEMPLATE_MAP);

    const equipped = getEquippedItemsForTarget(step3.inventory, 'commander');
    expect(equipped.map((i) => i.instanceId).sort()).toEqual(['a1', 'w2']);

    const afterUnequip = unequipItem(step3.inventory, 'w2');
    expect(getEquippedItemsForTarget(afterUnequip, 'commander').map((i) => i.instanceId)).toEqual([
      'a1',
    ]);
  });

  it('rolls valid loot drops honoring minimum rarity', () => {
    const drop = rollLootDrop(2, ITEM_TEMPLATES, ITEM_RARITIES, makeIdGen('drop'), () => 0, 'rare');
    expect(drop.instanceId).toBe('drop_1');
    expect(drop.rarity).toBe('rare');
    expect(ITEM_TEMPLATE_MAP[drop.templateId]).toBeDefined();
  });
});
