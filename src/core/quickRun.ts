import { addCommanderExp } from './progression';
import type { ProgressionConfig, QuickConfig, SaveState, StageDefinition } from './types';

/** Where a quick run can take place: cleared stages without a gate, islands or a sea. */
export function quickStages(stages: readonly StageDefinition[], highestStageCleared: number): StageDefinition[] {
  return stages.filter(({ index, siege, islands, tide }) => index <= highestStageCleared && !siege && !islands && !tide);
}

/** `count` entries spread over the list, the last one always among them. */
function spread<T>(list: readonly T[], count: number): T[] {
  if (list.length <= count) return [...list];
  return Array.from({ length: count }, (_, i) => list[Math.round(((i + 1) * list.length) / count) - 1]!);
}

/** A small version of a stage. It keeps the look, the foes and the boss. */
export function quickStage(base: StageDefinition, config: QuickConfig): StageDefinition {
  const { mapWidth, mapHeight } = config;
  const { secret: _secret, ...rest } = base;
  const place = <T extends { x: number; y: number }>(entry: T): T => ({
    ...entry,
    x: Math.round((entry.x / base.mapWidth) * mapWidth),
    y: Math.round((entry.y / base.mapHeight) * mapHeight),
  });
  return {
    ...rest,
    mapWidth,
    mapHeight,
    enemyStatScale: base.enemyStatScale * (1 + ((base.index - 1) * config.foePctPerStage) / 100),
    spawnPoint: { x: Math.round(mapWidth / 2), y: mapHeight - 160 },
    boss: { ...place(base.boss), y: base.boss.y },
    camps: spread(base.camps, config.camps).map(place),
    chests: base.chests.slice(0, config.chests).map((chest) => ({ ...place(chest), locked: false })),
    shrines: base.shrines.slice(0, config.shrines).map(place),
  };
}

export function applyQuickRun(saveState: SaveState, gold: number, gainedExp: number, progression: ProgressionConfig): SaveState {
  const { commander } = saveState;
  const { level, exp, levelsGained } = addCommanderExp(commander.level, commander.exp, gainedExp, progression);
  return {
    ...saveState,
    totalRunsCompleted: saveState.totalRunsCompleted + 1,
    commander: { ...commander, level, exp, gold: commander.gold + gold, talentPoints: commander.talentPoints + levelsGained },
  };
}
