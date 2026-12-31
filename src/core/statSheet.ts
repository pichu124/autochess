import { COMMANDER_TARGET_ID, getEquipmentModifiers } from './equipment';
import { openSteps } from './paths';
import { aggregateTalentModifiers } from './progression';
import { computeUnitEffectiveStats } from './synergy';
import type { EnhanceConfig, ItemTemplate, PassiveTalentDefinition, PathConfig, Rarity, RarityConfigEntry, SaveState, StarLevel, StarScalingTable, StatKey, StatModifier, UnitDefinition, UnitEffectiveStats, VillageConfig } from './types';
import { villageEffects } from './village';

/** The order they are shown in. Those not shown `always` stay away while they are nothing. */
const SHOWN: ReadonlyArray<{ key: StatKey; always: boolean }> = [
  { key: 'hp', always: true },
  { key: 'atk', always: true },
  { key: 'def', always: true },
  { key: 'attackSpeed', always: true },
  { key: 'critChancePct', always: true },
  { key: 'critDamagePct', always: true },
  { key: 'range', always: true },
  { key: 'moveSpeed', always: true },
  { key: 'magnetRadius', always: true },
  { key: 'skillPowerPct', always: false },
  { key: 'manaRegenPct', always: false },
  { key: 'hpRegenPctPerSec', always: false },
  { key: 'damageReductionPct', always: false },
];

export interface StatRow {
  key: StatKey;
  value: number;
  /** How much of it comes from gear, families, talents and the like. */
  bonus: number;
}

type Numbers = Partial<Record<StatKey, number>>;

export function statRows(stats: Numbers, plain: Numbers): StatRow[] {
  return SHOWN.flatMap(({ key, always }) => {
    const value = stats[key];
    if (value === undefined || (!always && value === 0)) return [];
    return [{ key, value, bonus: Number((value - (plain[key] ?? 0)).toFixed(2)) }];
  });
}

/** A hero with nothing on: only the stars count. */
export function plainUnitStats(unitDef: UnitDefinition, star: StarLevel, starScaling: StarScalingTable): UnitEffectiveStats {
  return computeUnitEffectiveStats({ unit: { instanceId: '', definitionId: unitDef.id, star, deployed: false }, unitDef, starScaling });
}

export interface CommanderSources {
  templates: Readonly<Record<string, ItemTemplate>>;
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>;
  enhance: EnhanceConfig;
  talents: readonly PassiveTalentDefinition[];
  village: VillageConfig;
  path: PathConfig;
}

/** Everything outside a run that makes the Commander stronger. */
export function commanderModifiers(save: SaveState, commanderId: string, { templates, rarities, enhance, talents, village, path }: CommanderSources): StatModifier[] {
  return [
    ...getEquipmentModifiers(save.inventory, COMMANDER_TARGET_ID, templates, rarities, enhance),
    aggregateTalentModifiers(save.commander.talentRanks, talents),
    { hpPct: villageEffects(save, village).commanderHpPct },
    ...openSteps(save, commanderId, path).flatMap(({ commander }) => commander ?? []),
  ];
}
