import type { EnhanceConfig, IdleConfig, SaveState, VillageConfig, VillageEffect, VillageResident } from './types';

type Freed = Pick<SaveState, 'highestStageCleared' | 'secretsBeaten'>;

/** Every boss that was freed lives here, the hidden ones too. */
export function residents({ highestStageCleared, secretsBeaten }: Freed, config: VillageConfig): VillageResident[] {
  return config.residents.filter(({ stage, secret }) => (secret === undefined ? highestStageCleared >= stage! : secretsBeaten.includes(`stage_${secret}`)));
}

/** The stage a boss was freed in. */
export function homeOf(bossId: string, { residents: all }: VillageConfig): string {
  const { stage, secret } = all.find(({ id }) => id === bossId) ?? {};
  return `stage_${stage ?? secret ?? 1}`;
}

export function houseLevel({ village }: Pick<SaveState, 'village'>, houseId: string): number {
  return village[houseId] ?? 0;
}

/** What stands in the way of the next size of a house: nothing (`ready`), gold, too few friends, or it cannot grow (`max`). */
export function canBuild(save: SaveState, houseId: string, config: VillageConfig): 'ready' | 'gold' | 'friends' | 'max' {
  const house = config.houses.find(({ id }) => id === houseId);
  const level = houseLevel(save, houseId);
  const cost = house?.costs[level];
  if (cost === undefined) return 'max';
  if (residents(save, config).length < house!.needs[level]!) return 'friends';
  return save.commander.gold < cost ? 'gold' : 'ready';
}

export function build(save: SaveState, houseId: string, config: VillageConfig): SaveState {
  if (canBuild(save, houseId, config) !== 'ready') return save;
  const level = houseLevel(save, houseId);
  const cost = config.houses.find(({ id }) => id === houseId)!.costs[level]!;
  return { ...save, village: { ...save.village, [houseId]: level + 1 }, commander: { ...save.commander, gold: save.commander.gold - cost } };
}

export function villageEffects(save: Pick<SaveState, 'village'>, config: VillageConfig): Record<VillageEffect, number> {
  const total = { enhanceDiscountPct: 0, commanderHpPct: 0, expPct: 0, idleHours: 0 };
  for (const { id, effect, values } of config.houses) total[effect] += values[houseLevel(save, id) - 1] ?? 0;
  return total;
}

/** Prices and rewards as the village makes them. */
export function withVillage(save: Pick<SaveState, 'village'>, config: VillageConfig, enhance: EnhanceConfig, idle: IdleConfig): { enhance: EnhanceConfig; idle: IdleConfig } {
  const { enhanceDiscountPct, expPct, idleHours } = villageEffects(save, config);
  return {
    enhance: { ...enhance, discountPct: enhanceDiscountPct },
    idle: { ...idle, maxHours: idle.maxHours + idleHours, baseExpPerMinute: idle.baseExpPerMinute * (1 + expPct / 100) },
  };
}
