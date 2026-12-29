import { scaleStatModifier } from './synergy';
import type {
  EnhanceConfig,
  ItemInstance,
  ItemTemplate,
  MergeEvent,
  Rarity,
  RarityConfigEntry,
  StatModifier,
} from './types';

export const RARITY_ORDER: readonly Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
];

/** `equippedBy` value for the Commander; every other value is a unit instanceId of the current run. */
export const COMMANDER_TARGET_ID = 'commander';

/**
 * Creates item ids that stay unique across page reloads, because items outlive the session
 * that dropped them.
 */
export function createUniqueIdGenerator(
  prefix: string,
  now: () => number = Date.now,
  rng: () => number = Math.random,
): () => string {
  const session = `${now().toString(36)}${Math.floor(rng() * 36 ** 4).toString(36)}`;
  let sequence = 0;
  return () => {
    sequence += 1;
    return `${prefix}_${session}_${sequence}`;
  };
}

export function getNextRarity(rarity: Rarity): Rarity | null {
  const idx = RARITY_ORDER.indexOf(rarity);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1] ?? null;
}

export function computeItemStats(
  item: ItemInstance,
  template: ItemTemplate,
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>,
  enhanceConfig: EnhanceConfig,
): StatModifier {
  const rarityMult = rarities[item.rarity].statMultiplier;
  const enhanceMult = 1 + (item.enhanceLevel * enhanceConfig.statBonusPerLevelPct) / 100;
  return scaleStatModifier(template.baseStats, rarityMult * enhanceMult);
}

export function getEnhanceCost(item: ItemInstance, enhanceConfig: EnhanceConfig): number {
  const { baseGoldCost, costPerLevel, discountPct = 0 } = enhanceConfig;
  return Math.round((baseGoldCost + item.enhanceLevel * costPerLevel) * (1 - discountPct / 100));
}

export interface EnhanceItemResult {
  ok: boolean;
  reason?: 'max_level' | 'insufficient_gold';
  item: ItemInstance;
  gold: number;
  cost: number;
}

export function enhanceItem(
  item: ItemInstance,
  gold: number,
  enhanceConfig: EnhanceConfig,
): EnhanceItemResult {
  if (item.enhanceLevel >= enhanceConfig.maxLevel) {
    return {
      ok: false,
      reason: 'max_level',
      item,
      gold,
      cost: 0,
    };
  }

  const cost = getEnhanceCost(item, enhanceConfig);
  if (gold < cost) {
    return {
      ok: false,
      reason: 'insufficient_gold',
      item,
      gold,
      cost,
    };
  }

  return {
    ok: true,
    item: {
      ...item,
      enhanceLevel: item.enhanceLevel + 1,
    },
    gold: gold - cost,
    cost,
  };
}

export function canFuseItems(items: readonly ItemInstance[]): boolean {
  if (items.length !== 3) return false;
  const first = items[0];
  if (!first) return false;
  if (getNextRarity(first.rarity) === null) return false;
  const ids = new Set(items.map((item) => item.instanceId));
  if (ids.size !== 3) return false;

  return items.every(
    (item) =>
      item.templateId === first.templateId &&
      item.rarity === first.rarity &&
      item.equippedBy === null,
  );
}

/**
 * Picks the three items to fuse for a chosen item: the item itself plus its two
 * highest-enhanced free copies, since fusion keeps the highest enhance level.
 */
export function findFusionTriplet(
  inventory: readonly ItemInstance[],
  itemId: string,
): string[] | null {
  const chosen = inventory.find((item) => item.instanceId === itemId);
  if (!chosen) return null;

  const copies = inventory
    .filter(
      (item) =>
        item.instanceId !== itemId &&
        item.templateId === chosen.templateId &&
        item.rarity === chosen.rarity &&
        item.equippedBy === null,
    )
    .sort((a, b) => b.enhanceLevel - a.enhanceLevel);

  const triplet = [chosen, ...copies.slice(0, 2)];
  return canFuseItems(triplet) ? triplet.map((item) => item.instanceId) : null;
}

export interface FuseItemsResult {
  ok: boolean;
  reason?: 'invalid_count' | 'items_not_found' | 'mismatch_or_max_rarity' | 'item_equipped';
  inventory: ItemInstance[];
  fusedItem?: ItemInstance;
}

export function fuseItems(
  inventory: readonly ItemInstance[],
  itemIds: readonly string[],
  enhanceConfig: EnhanceConfig,
  idGenerator: () => string,
  keepHighestEnhance = true,
): FuseItemsResult {
  if (itemIds.length !== 3 || new Set(itemIds).size !== 3) {
    return {
      ok: false,
      reason: 'invalid_count',
      inventory: [...inventory],
    };
  }

  const selected: ItemInstance[] = [];
  for (const id of itemIds) {
    const found = inventory.find((item) => item.instanceId === id);
    if (!found) {
      return {
        ok: false,
        reason: 'items_not_found',
        inventory: [...inventory],
      };
    }
    selected.push(found);
  }

  if (selected.some((item) => item.equippedBy !== null)) {
    return {
      ok: false,
      reason: 'item_equipped',
      inventory: [...inventory],
    };
  }

  if (!canFuseItems(selected)) {
    return {
      ok: false,
      reason: 'mismatch_or_max_rarity',
      inventory: [...inventory],
    };
  }

  const first = selected[0]!;
  const nextRarity = getNextRarity(first.rarity)!;
  const highestEnhance = keepHighestEnhance
    ? Math.min(enhanceConfig.maxLevel, Math.max(...selected.map((item) => item.enhanceLevel)))
    : 0;

  const fusedItem: ItemInstance = {
    instanceId: idGenerator(),
    templateId: first.templateId,
    rarity: nextRarity,
    enhanceLevel: highestEnhance,
    equippedBy: null,
  };

  const consumedIds = new Set(itemIds);
  const nextInventory = [...inventory.filter((item) => !consumedIds.has(item.instanceId)), fusedItem];

  return {
    ok: true,
    inventory: nextInventory,
    fusedItem,
  };
}

export interface EquipItemResult {
  ok: boolean;
  reason?: 'item_not_found' | 'template_not_found';
  inventory: ItemInstance[];
}

/**
 * Equips an item onto a target (commander or unit instanceId).
 * Enforces 1 item per equipment slot per target by unequipping any previous occupant.
 */
export function equipItem(
  inventory: readonly ItemInstance[],
  itemId: string,
  targetId: string,
  templateMap: Readonly<Record<string, ItemTemplate>>,
): EquipItemResult {
  const targetItem = inventory.find((item) => item.instanceId === itemId);
  if (!targetItem) {
    return {
      ok: false,
      reason: 'item_not_found',
      inventory: [...inventory],
    };
  }

  const template = templateMap[targetItem.templateId];
  if (!template) {
    return {
      ok: false,
      reason: 'template_not_found',
      inventory: [...inventory],
    };
  }

  const nextInventory = inventory.map((item) => {
    if (item.instanceId === itemId) {
      return { ...item, equippedBy: targetId };
    }
    if (item.equippedBy === targetId) {
      const otherTemplate = templateMap[item.templateId];
      if (otherTemplate && otherTemplate.slot === template.slot) {
        return { ...item, equippedBy: null };
      }
    }
    return item;
  });

  return {
    ok: true,
    inventory: nextInventory,
  };
}

export function unequipItem(
  inventory: readonly ItemInstance[],
  itemId: string,
): ItemInstance[] {
  return inventory.map((item) =>
    item.instanceId === itemId ? { ...item, equippedBy: null } : item,
  );
}

export function getEquippedItemsForTarget(
  inventory: readonly ItemInstance[],
  targetId: string,
): ItemInstance[] {
  return inventory.filter((item) => item.equippedBy === targetId);
}

export function getEquipmentModifiers(
  inventory: readonly ItemInstance[],
  targetId: string,
  templateMap: Readonly<Record<string, ItemTemplate>>,
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>,
  enhanceConfig: EnhanceConfig,
): StatModifier[] {
  const modifiers: StatModifier[] = [];
  for (const item of getEquippedItemsForTarget(inventory, targetId)) {
    const template = templateMap[item.templateId];
    if (template) modifiers.push(computeItemStats(item, template, rarities, enhanceConfig));
  }
  return modifiers;
}

/**
 * Moves gear worn by merged-away copies onto the surviving unit. The survivor keeps its own
 * gear; items competing for an already filled slot go back to the bag.
 */
export function transferEquipmentOnMerge(
  inventory: readonly ItemInstance[],
  merge: MergeEvent,
  templateMap: Readonly<Record<string, ItemTemplate>>,
): ItemInstance[] {
  const slotOf = (item: ItemInstance) => templateMap[item.templateId]?.slot;
  const filledSlots = new Set(
    getEquippedItemsForTarget(inventory, merge.resultInstanceId).map(slotOf),
  );
  const consumed = new Set(
    merge.consumedInstanceIds.filter((unitId) => unitId !== merge.resultInstanceId),
  );

  return inventory.map((item) => {
    if (item.equippedBy === null || !consumed.has(item.equippedBy)) return item;
    const slot = slotOf(item);
    if (filledSlots.has(slot)) return { ...item, equippedBy: null };
    filledSlots.add(slot);
    return { ...item, equippedBy: merge.resultInstanceId };
  });
}

/** Unequips items whose unit is gone. Returns the same array when nothing changes. */
export function releaseOrphanedEquipment(
  inventory: ItemInstance[],
  unitIds: readonly string[],
): ItemInstance[] {
  const valid = new Set([COMMANDER_TARGET_ID, ...unitIds]);
  const isOrphan = (item: ItemInstance) => item.equippedBy !== null && !valid.has(item.equippedBy);
  if (!inventory.some(isOrphan)) return inventory;
  return inventory.map((item) => (isOrphan(item) ? { ...item, equippedBy: null } : item));
}

export function rollRarity(
  stageIndex: number,
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>,
  rng: () => number = Math.random,
  minRarity: Rarity = 'common',
): Rarity {
  const minIndex = RARITY_ORDER.indexOf(minRarity);
  const effectiveStage = Math.max(0, stageIndex - 1);
  const candidates = RARITY_ORDER.slice(Math.max(0, minIndex)).map((rarity) => {
    const entry = rarities[rarity];
    const weight = Math.max(1, entry.dropWeightBase + entry.dropWeightStageScale * effectiveStage);
    return { rarity, weight };
  });

  const totalWeight = candidates.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = rng() * totalWeight;
  for (const entry of candidates) {
    cursor -= entry.weight;
    if (cursor < 0) return entry.rarity;
  }
  return candidates[candidates.length - 1]?.rarity ?? minRarity;
}

export function rollLootDrop(
  stageIndex: number,
  templates: readonly ItemTemplate[],
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>,
  idGenerator: () => string,
  rng: () => number = Math.random,
  minRarity: Rarity = 'common',
): ItemInstance {
  const pool = templates.filter(({ secret }) => !secret);
  const tplIndex = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  const chosenTemplate = pool[Math.max(0, tplIndex)];
  if (!chosenTemplate) {
    throw new Error('Cannot roll loot drop with empty item templates');
  }

  return {
    instanceId: idGenerator(),
    templateId: chosenTemplate.id,
    rarity: rollRarity(stageIndex, rarities, rng, minRarity),
    enhanceLevel: 0,
    equippedBy: null,
  };
}
