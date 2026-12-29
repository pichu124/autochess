import { weekKeyOf } from './journey';
import type { BoardEntry, BoardId, SaveState } from './types';

/** The tower has one board that never starts anew. */
export const TOWER_PERIOD = '2026-01-01';

/** Where a player stands on a board; a score of 0 means there is nothing to hand in yet. */
export function boardEntry(board: BoardId, { challenge, towerBest, hunt }: Pick<SaveState, 'challenge' | 'towerBest' | 'hunt'>, dayKey: string): BoardEntry {
  if (board === 'tower') return { board, period: TOWER_PERIOD, score: towerBest };
  if (board === 'hunt') {
    const period = weekKeyOf(dayKey);
    return { board, period, score: hunt.weekKey === period ? Math.round(hunt.dealt) : 0 };
  }
  return { board, period: dayKey, score: challenge.dayKey === dayKey ? challenge.best : 0 };
}
