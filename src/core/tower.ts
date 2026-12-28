import { addCommanderExp } from './progression';
import type { ProgressionConfig, SaveState, TowerConfig, TowerDoor, TowerFloor, TowerPrize } from './types';

export function isBossFloor(floor: number, config: TowerConfig): boolean {
  return floor % config.bossEvery === 0;
}

/** Who waits on a floor. Bosses take turns; elsewhere a budget is spent on the monsters met so far. */
export function buildTowerFloor(floor: number, config: TowerConfig, rng: () => number, riskId: string | null = null): TowerFloor {
  const risk = config.doors.risks.find((entry) => entry.id === riskId);
  const attackSpeedPct = risk?.attackSpeedPct ?? 0;
  const statScale = config.statBase * (1 + config.statGrowthPct / 100) ** (floor - 1) * (1 + (risk?.statPct ?? 0) / 100);
  if (isBossFloor(floor, config)) {
    const turn = (floor / config.bossEvery - 1) % config.bosses.length;
    return { floor, bossId: config.bosses[turn]!, enemies: [], statScale: statScale * config.bossStatMult, attackSpeedPct };
  }

  const counts = new Map<string, number>();
  let budget = config.baseBudget + config.budgetPerFloor * floor;
  budget *= 1 + (risk?.budgetPct ?? 0) / 100;
  const room = config.maxEnemies + (risk?.extraEnemies ?? 0);
  for (let i = 0; i < room; i += 1) {
    const open = config.pool.filter(
      ({ archetypeId, cost, minFloor, limit }) =>
        minFloor <= floor && cost <= budget && (counts.get(archetypeId) ?? 0) < (limit ?? Infinity),
    );
    const pick = open[Math.floor(rng() * open.length)];
    if (!pick) break;
    counts.set(pick.archetypeId, (counts.get(pick.archetypeId) ?? 0) + 1);
    budget -= pick.cost;
  }
  if (risk?.extra) counts.set(risk.extra.archetypeId, (counts.get(risk.extra.archetypeId) ?? 0) + risk.extra.count);
  const enemies = [...counts].map(([archetypeId, count]) => ({ archetypeId, count }));
  return { floor, bossId: null, enemies, statScale, attackSpeedPct };
}

/** The hard way into a floor, or null before a boss. */
export function rollDoor(floor: number, config: TowerConfig, rng: () => number): TowerDoor | null {
  if (isBossFloor(floor, config)) return null;
  const { risks, prizes } = config.doors;
  return {
    riskId: risks[Math.floor(rng() * risks.length)]!.id,
    prizeId: prizes[Math.floor(rng() * prizes.length)]!.id,
  };
}

export function prizeGold({ gold = 0, goldPerFloor = 0 }: Omit<TowerPrize, 'id'> & { id: string }, floor: number): number {
  return Math.round(gold + goldPerFloor * floor);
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
