import type { BossRage, IdleConfig, SaveState, TierConfig, TierModifiers } from './types';

export function getTierModifiers(tier: number, config: TierConfig): TierModifiers {
  const affixes = config.affixes.filter((affix) => tier >= affix.minTier);
  const total = (key: 'enemyAttackSpeedPct' | 'bossCooldownPct' | 'shrineHealPct') =>
    affixes.reduce((sum, affix) => sum + (affix[key] ?? 0), 0);

  const bossRage = affixes.find((affix) => affix.bossRage)?.bossRage;
  return {
    enemyStatMult: 1 + (tier * config.enemyStatPctPerTier) / 100,
    rewardMult: 1 + (tier * config.rewardPctPerTier) / 100,
    lootStageBonus: tier * config.lootStagePerTier,
    enemyAttackSpeedPct: total('enemyAttackSpeedPct'),
    bossCooldownPct: total('bossCooldownPct'),
    shrineHealPct: total('shrineHealPct'),
    ...(bossRage && { bossRage }),
    affixes,
  };
}

/** The part of a tier the camp at this place shows: the first ones hold back, since the squad has only just met. */
export function campTierMult(tier: number, index: number, camps: number, { enemyStatPctPerTier, firstCampPct }: TierConfig): number {
  const way = camps > 1 ? index / (camps - 1) : 1;
  const share = (firstCampPct + (100 - firstCampPct) * way) / 100;
  return 1 + (tier * enemyStatPctPerTier * share) / 100;
}

/** How often a boss has lost its patience after this many seconds. */
export function rageSteps(sec: number, rage: BossRage | undefined): number {
  return !rage || sec < rage.fromSec ? 0 : 1 + Math.floor((sec - rage.fromSec) / rage.everySec);
}

/** Tier 1 opens after the last stage is cleared, then each clear of it opens the next one. */
export function getHighestSelectableTier(
  saveState: SaveState,
  lastStageIndex: number,
  config: TierConfig,
): number {
  // Whoever beat a tier keeps it when a later stage is added.
  if (saveState.highestStageCleared < lastStageIndex && saveState.highestTierCleared === 0) return 0;
  return Math.min(config.maxTier, saveState.highestTierCleared + 1);
}

/** The stage number idle rewards are based on; cleared tiers count as part of a stage each. */
export function getIdleStageIndex(saveState: SaveState, config: IdleConfig): number {
  return (
    Math.max(1, saveState.highestStageCleared) + saveState.highestTierCleared * config.stagesPerTier
  );
}
