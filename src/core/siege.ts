import type { CampDefinition, CampEnemySpawn, SiegeConfig, SiegeProgress } from './types';

export function startSiege(config: SiegeConfig): SiegeProgress {
  return { gatePct: 100, restSec: config.firstRestSec };
}

export function waveWon({ gatePct }: SiegeProgress, config: SiegeConfig): SiegeProgress {
  return { gatePct: Math.min(100, gatePct + config.mendPct), restSec: config.restSec };
}

/** The gate and the purse after one repair, or null when there is nothing to mend or to pay with. */
export function repairGate(
  siege: SiegeProgress,
  gold: number,
  { repair }: SiegeConfig,
): { siege: SiegeProgress; gold: number } | null {
  if (siege.gatePct >= 100 || gold < repair.gold) return null;
  return { siege: { ...siege, gatePct: Math.min(100, siege.gatePct + repair.pct) }, gold: gold - repair.gold };
}

/** Reward for not waiting until the next wave comes by itself. */
export function earlyGold({ restSec }: SiegeProgress, { secPerEarlyGold }: SiegeConfig): number {
  return Math.floor(restSec / secPerEarlyGold);
}

/** Whether an enemy turns to the gate. `toUnit` is null once nobody is left to fight. */
export function goesForGate({ breaker, toUnit, toGate }: { breaker: boolean; toUnit: number | null; toGate: number }): boolean {
  return breaker || toUnit === null || toGate < toUnit;
}

/** Who comes in a wave, group by group. `joining` arrive with the last one. */
export function waveGroups({ enemies, later = [] }: CampDefinition, joining: readonly CampEnemySpawn[]): CampEnemySpawn[][] {
  const groups = [enemies, ...later];
  return groups.map((group, i) => (i === groups.length - 1 ? [...group, ...joining] : group));
}
