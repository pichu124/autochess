import type {
  DraftUpgradeDefinition,
  RunEffects,
  SynergyDefinition,
  SynergyStatus,
} from './types';

export const NO_RUN_EFFECTS: Readonly<RunEffects> = {
  meteorBurnPct: 0,
  deathBlastPct: 0,
  corpseBlastPct: 0,
  critBouncePct: 0,
  holyFirePct: 0,
  orderManaPct: 0,
  secondWindPct: 0,
  burnPct: 0,
  burnSpread: 0,
  freezeChancePct: 0,
  summonPowerPct: 0,
  extraSummons: 0,
  guardPct: 0,
  guardReflectPct: 0,
  tramplePct: 0,
  helperBlastPct: 0,
  shatterPct: 0,
  bloodPowerPct: 0,
};

/** Sums the play-changing effects of every picked card, every active synergy threshold and the Commander's own trait. */
export function collectRunEffects(
  draftPickCounts: Readonly<Record<string, number>>,
  upgrades: readonly DraftUpgradeDefinition[],
  synergyStatuses: readonly SynergyStatus[],
  synergyDefs: readonly SynergyDefinition[],
  ...own: ReadonlyArray<Partial<RunEffects> | undefined>
): RunEffects {
  const total: RunEffects = { ...NO_RUN_EFFECTS };
  const add = (effects: Partial<RunEffects> | undefined, times: number) => {
    for (const [key, value] of Object.entries(effects ?? {})) {
      total[key as keyof RunEffects] += value * times;
    }
  };

  for (const effects of own) add(effects, 1);
  for (const upgrade of upgrades) add(upgrade.effects, draftPickCounts[upgrade.id] ?? 0);
  for (const status of synergyStatuses) {
    const threshold = synergyDefs
      .find((def) => def.id === status.id)
      ?.thresholds.find((entry) => entry.count === status.activeThreshold);
    add(threshold?.effects, 1);
  }
  return total;
}
