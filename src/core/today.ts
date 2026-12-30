import { huntOf, triesLeft } from './hunt';
import { journeyOf, weekKeyOf } from './journey';
import { puzzleOfDay, triesLeftFor } from './puzzle';
import type { ChallengeConfig, HuntConfig, JourneyConfig, PuzzleConfig, SaveState, VillageConfig } from './types';
import { canBuild } from './village';

export type TodayId = 'challenge' | 'puzzle' | 'hunt' | 'journey' | 'village';

export interface TodayRow {
  id: TodayId;
  /** Nothing more to gain from it for now. */
  isDone: boolean;
  /** Tries or places left, when they are counted. */
  left?: number;
  /** The next prize. */
  gold?: number;
}

interface TodayConfig {
  challenge: ChallengeConfig;
  hunt: HuntConfig;
  journey: JourneyConfig;
  village: VillageConfig;
  puzzle: PuzzleConfig;
}

/** Everything worth a visit today, apart from the quests. */
export function todayList(save: SaveState, dayKey: string, { challenge, hunt, journey, village, puzzle }: TodayConfig): TodayRow[] {
  const weekKey = weekKeyOf(dayKey);
  const rows: TodayRow[] = [];

  if (save.highestStageCleared >= challenge.unlockStage) {
    rows.push({ id: 'challenge', isDone: save.challenge.dayKey === dayKey && save.challenge.won, gold: challenge.firstWinGold });
  }
  if (save.highestStageCleared >= puzzle.unlockStage) {
    const left = triesLeftFor(save, dayKey, puzzle);
    rows.push({ id: 'puzzle', isDone: left === 0, left, gold: puzzle.gems[puzzleOfDay(save, dayKey).marks.length] });
  }
  if (save.highestStageCleared >= hunt.unlockStage) {
    const progress = huntOf(save, weekKey, hunt);
    const left = triesLeft(progress, dayKey, hunt);
    rows.push({ id: 'hunt', isDone: left === 0, left, gold: hunt.marks[progress.paid]?.gold });
  }
  if (save.highestStageCleared >= journey.unlockStage) {
    const { paid } = journeyOf(save, weekKey);
    const left = Math.max(0, journey.legs.length - paid);
    rows.push({ id: 'journey', isDone: left === 0, left, gold: journey.legs[paid]?.gold });
  }
  if (save.highestStageCleared > 0) {
    rows.push({ id: 'village', isDone: !village.houses.some(({ id }) => canBuild(save, id, village) === 'ready') });
  }
  return rows;
}
