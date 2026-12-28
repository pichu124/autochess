import type { RunState, SaveState, StarLevel } from './types';

/** What the end of a run tells about it. */
export interface RunResult {
  victory: boolean;
  stageId: string;
  tier: number;
  campsCleared: number;
  totalCamps: number;
  challenge?: { score: number; isRecord?: boolean };
}

export type Feat =
  | { kind: 'victory'; stageId: string; tier: number }
  | { kind: 'defeat'; stageId: string; cleared: number; total: number }
  | { kind: 'challenge'; score: number; isRecord: boolean }
  | { kind: 'tower'; floor: number; isRecord: boolean };

export interface ShareCard {
  feat: Feat;
  commanderId: string;
  level: number;
  /** Who fought, the strongest first. */
  units: Array<{ id: string; star: StarLevel }>;
  relics: string[];
  towerBest: number;
}

function featOf({ victory, stageId, tier, campsCleared, totalCamps, challenge }: RunResult, { tower }: RunState): Feat {
  if (tower) return { kind: 'tower', floor: tower.floor - 1, isRecord: tower.floor - 1 > tower.bestBefore };
  if (challenge) return { kind: 'challenge', score: challenge.score, isRecord: challenge.isRecord === true };
  if (victory) return { kind: 'victory', stageId, tier };
  return { kind: 'defeat', stageId, cleared: campsCleared, total: totalCamps };
}

/** Everything a picture of a finished run shows. */
export function shareCard(result: RunResult, run: RunState, save: SaveState): ShareCard {
  return {
    feat: featOf(result, run),
    commanderId: run.commanderId,
    level: run.runLevel,
    units: run.roster
      .filter((unit) => unit.deployed)
      .sort((a, b) => b.star - a.star)
      .map(({ definitionId, star }) => ({ id: definitionId, star })),
    relics: run.relics,
    towerBest: save.towerBest,
  };
}
