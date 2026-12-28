import { addCommanderExp } from './progression';
import type { ProgressionConfig, SaveState, TowerConfig, TowerFloor } from './types';

export function isBossFloor(floor: number, config: TowerConfig): boolean {
  return floor % config.bossEvery === 0;
}

/** Who waits on a floor. Bosses take turns; elsewhere a budget is spent on the monsters met so far. */
export function buildTowerFloor(floor: number, config: TowerConfig, rng: () => number): TowerFloor {
  const statScale = config.statBase * (1 + config.statGrowthPct / 100) ** (floor - 1);
  if (isBossFloor(floor, config)) {
    const turn = (floor / config.bossEvery - 1) % config.bosses.length;
    return { floor, bossId: config.bosses[turn]!, enemies: [], statScale: statScale * config.bossStatMult };
  }

  const counts = new Map<string, number>();
  let budget = config.baseBudget + config.budgetPerFloor * floor;
  for (let i = 0; i < config.maxEnemies; i += 1) {
    const open = config.pool.filter(
      ({ archetypeId, cost, minFloor, limit }) =>
        minFloor <= floor && cost <= budget && (counts.get(archetypeId) ?? 0) < (limit ?? Infinity),
    );
    const pick = open[Math.floor(rng() * open.length)];
    if (!pick) break;
    counts.set(pick.archetypeId, (counts.get(pick.archetypeId) ?? 0) + 1);
    budget -= pick.cost;
  }
  const enemies = [...counts].map(([archetypeId, count]) => ({ archetypeId, count }));
  return { floor, bossId: null, enemies, statScale };
}

/** What a cleared floor puts into the save, at once and for good. */
export function towerFloorReward(floor: number, config: TowerConfig): { gold: number; exp: number } {
  const { goldBase, goldPerFloor, expBase, expPerFloor, bossMult } = config.reward;
  const mult = isBossFloor(floor, config) ? bossMult : 1;
  return { gold: (goldBase + goldPerFloor * floor) * mult, exp: (expBase + expPerFloor * floor) * mult };
}

/** Places in the squad once a floor is cleared. */
export function slotsAfterFloor(
  floor: number,
  slots: number,
  config: TowerConfig,
  { maxSquadSlotsCap }: Pick<ProgressionConfig, 'maxSquadSlotsCap'>,
): number {
  return floor % config.slotEvery === 0 ? Math.min(maxSquadSlotsCap, slots + 1) : slots;
}

export function applyTowerFloor(
  saveState: SaveState,
  floor: number,
  config: TowerConfig,
  progression: ProgressionConfig,
): SaveState {
  const { commander } = saveState;
  const reward = towerFloorReward(floor, config);
  const { level, exp, levelsGained } = addCommanderExp(commander.level, commander.exp, reward.exp, progression);
  return {
    ...saveState,
    towerBest: Math.max(saveState.towerBest, floor),
    commander: {
      ...commander,
      level,
      exp,
      gold: commander.gold + reward.gold,
      talentPoints: commander.talentPoints + levelsGained,
    },
  };
}
