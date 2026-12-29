import { autoDeployUpToLimit } from './shop';
import type { FirstRunConfig, SaveState, StageDefinition, UnitInstance } from './types';

/** Has never fought, and has not said to know the game. */
export function isNewcomer({ tutorialDone, totalRunsCompleted, highestStageCleared, fightsWon }: SaveState): boolean {
  return !tutorialDone && totalRunsCompleted === 0 && highestStageCleared === 0 && fightsWon === 0;
}

/** A short straight road through the first stage: two camps and its boss, not yet at full strength. */
export function firstStage(base: StageDefinition, { mapWidth, mapHeight, spawn, camps, boss, bossStatMult }: FirstRunConfig): StageDefinition {
  const { secret: _secret, ...rest } = base;
  return {
    ...rest,
    nameKey: 'first.name',
    mapWidth,
    mapHeight,
    spawnPoint: spawn,
    camps: camps.map((camp, i) => ({ ...camp, id: base.camps[i]!.id, lootChance: 0 })),
    chests: [],
    shrines: [],
    boss: { ...base.boss, ...boss },
    bossStatMult,
  };
}

/** The squad a newcomer finds waiting: two of a kind, a purchase away from three stars. */
export function firstRoster({ roster }: FirstRunConfig, slots: number): UnitInstance[] {
  const squad = roster.map(({ unitId, star }, i): UnitInstance => ({ instanceId: `starter_${i + 1}`, definitionId: unitId, star, deployed: false }));
  return autoDeployUpToLimit(squad, slots);
}
