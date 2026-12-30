import { COMMANDER_TARGET_ID, getEquippedItemsForTarget, RARITY_ORDER } from './equipment';
import { addEffects, NO_GEAR_EFFECTS } from './gear';
import type { EquipmentSlot, GearEffects, ItemInstance, ItemTemplate, LootConfig, LuckState, PityRarity, Rarity, RarityConfigEntry } from './types';

export type { LuckState } from './types';

export interface LootRules {
  templates: readonly ItemTemplate[];
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>;
  pity: LootConfig['pity'];
}

export const NO_LUCK: LuckState = { legendary: 0, ancient: 0 };
/** The best first: what it takes leaves less for the rest. */
const PITIED: readonly PityRarity[] = ['ancient', 'legendary'];

const rank = (rarity: Rarity): number => RARITY_ORDER.indexOf(rarity);

function weightOf({ dropWeightBase, dropWeightStageScale, dropMinStage = 1 }: RarityConfigEntry, stage: number): number {
  if (stage < dropMinStage) return 0;
  // Common pieces get rarer but never vanish; what starts rarer than that may stay so.
  return Math.max(Math.min(1, dropWeightBase), dropWeightBase + dropWeightStageScale * Math.max(0, stage - 1));
}

/** How likely each rarity is for the next item, bad luck so far included. */
export function rarityChances(luck: LuckState, stage: number, { rarities, pity }: LootRules, min: Rarity = 'common'): Record<Rarity, number> {
  const weights = RARITY_ORDER.map((rarity) => (rank(rarity) < rank(min) ? 0 : weightOf(rarities[rarity], stage)));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const chances = Object.fromEntries(RARITY_ORDER.map((rarity, i) => [rarity, weights[i]! / total])) as Record<Rarity, number>;

  let left = 1;
  for (const rarity of PITIED) {
    const base = chances[rarity];
    if (base <= 0) continue;
    const { softFrom, sureAt } = pity[rarity];
    const help = Math.min(1, Math.max(0, (luck[rarity] - softFrom) / (sureAt - 1 - softFrom)));
    const raised = Math.min(left, base + (1 - base) * help ** 2);
    const rest = left - base;
    const lower = RARITY_ORDER.slice(0, rank(rarity));
    for (const other of lower) chances[other] *= rest > 0 ? (left - raised) / rest : 0;
    chances[rarity] = raised;
    left -= raised;
  }
  return chances;
}

function countLuck(luck: LuckState, got: Rarity, stage: number, rarities: LootRules['rarities']): LuckState {
  const next = { ...luck };
  for (const rarity of PITIED) {
    if (rank(got) >= rank(rarity)) next[rarity] = 0;
    else if (weightOf(rarities[rarity], stage) > 0) next[rarity] += 1;
  }
  return next;
}

/** One item, and the luck that is left after it. */
export function rollLoot(
  luck: LuckState,
  stage: number,
  rules: LootRules,
  idGenerator: () => string,
  rng: () => number = Math.random,
  min: Rarity = 'common',
  slot?: EquipmentSlot,
): { item: ItemInstance; luck: LuckState } {
  const pool = rules.templates.filter((template) => !template.secret && (!slot || template.slot === slot));
  const template = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  if (!template) throw new Error('Cannot roll loot drop with empty item templates');

  const chances = rarityChances(luck, stage, rules, min);
  const possible = RARITY_ORDER.filter((rarity) => chances[rarity] > 0);
  let cursor = rng();
  const rarity = possible.find((one) => (cursor -= chances[one]) < 0) ?? possible.at(-1)!;
  return {
    item: { instanceId: idGenerator(), templateId: template.id, rarity, enhanceLevel: 0, equippedBy: null },
    luck: countLuck(luck, rarity, stage, rules.rarities),
  };
}

/** The next this many items hold at least one. */
export function itemsUntilSure(luck: LuckState, rarity: PityRarity, pity: LootConfig['pity']): number {
  return Math.max(1, pity[rarity].sureAt - luck[rarity]);
}

/** What ancient pieces do for one unit: its own in full, and a share of those the Commander wears. */
export function ancientEffects(
  inventory: readonly ItemInstance[],
  unitId: string,
  templates: Readonly<Record<string, ItemTemplate>>,
  { commanderSharePct }: Pick<LootConfig, 'commanderSharePct'>,
): GearEffects {
  const wornBy = (wearer: string) => getEquippedItemsForTarget(inventory, wearer).flatMap(({ rarity, templateId }) => (rarity === 'ancient' ? (templates[templateId]?.ancient ?? {}) : {}));
  const own = wornBy(unitId).reduce<GearEffects>((total, effects) => addEffects(total, effects), NO_GEAR_EFFECTS);
  return wornBy(COMMANDER_TARGET_ID).reduce<GearEffects>((total, effects) => addEffects(total, effects, commanderSharePct / 100), own);
}
