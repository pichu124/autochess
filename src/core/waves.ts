import type { CampEnemySpawn, WardConfig, WavesConfig } from './types';

/** Who still comes after the first group of a camp has shown itself. */
export function laterWaves(stageId: string, camp: number, tier: number, { stages, maxTier }: WavesConfig): CampEnemySpawn[][] {
  return tier > maxTier ? [] : (stages[stageId]?.camps[camp] ?? []);
}

export const foesIn = (group: readonly CampEnemySpawn[]): number => group.reduce((sum, { count }) => sum + count, 0);

/** How much of a blow a guarded boss is spared, in percent. Below zero it hurts more: its guards just fell. */
export function wardPct({ guards, sec, brokenSec }: { guards: number; sec: number; brokenSec: number | null }, ward: WardConfig): number {
  if (brokenSec !== null) return brokenSec <= ward.openSec ? -ward.openPct : 0;
  return guards > 0 && sec <= ward.maxSec ? ward.cutPct : 0;
}
