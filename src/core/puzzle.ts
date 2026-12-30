import { decodeArmy } from './army';
import { dayNumber } from './challenge';
import type { ArmyLists, ArmyUnit, GridCell, PuzzleConfig, SaveState } from './types';

/** Mondays are day 4 of the week that 1970 began with. */
const MONDAY_SHIFT = 3;

export interface Puzzle {
  foe: string;
  answer: string;
  /** Who has to find a place, in an order that gives nothing away. */
  pieces: Array<Pick<ArmyUnit, 'id' | 'star' | 'gear'>>;
}

/** Where every piece stands; null while it waits in the hand. */
export type PuzzleBoard = ReadonlyArray<GridCell | null>;

export function puzzleFor(dayKey: string, { puzzles }: Pick<PuzzleConfig, 'puzzles'>, lists: ArmyLists): Puzzle {
  const { foe, answer } = puzzles[(dayNumber(dayKey) + MONDAY_SHIFT) % puzzles.length]!;
  const pieces = decodeArmy(answer, lists)!.map(({ id, star, gear }) => ({ id, star, gear }));
  return { foe, answer, pieces: pieces.sort((a, b) => a.id.localeCompare(b.id) || a.star - b.star) };
}

/** Moves a piece; whoever stood there takes its old place. */
export function movePiece(board: PuzzleBoard, index: number, cell: GridCell | null): Array<GridCell | null> {
  const from = board[index] ?? null;
  return board.map((at, i) => {
    if (i === index) return cell;
    return cell && at && at.col === cell.col && at.row === cell.row ? from : at;
  });
}

export const isBoardFull = (board: PuzzleBoard): boolean => board.length > 0 && board.every((cell) => cell !== null);

export function boardArmy({ pieces }: Pick<Puzzle, 'pieces'>, board: PuzzleBoard): ArmyUnit[] {
  return pieces.flatMap(({ id, star, gear }, i) => {
    const cell = board[i];
    return cell ? [{ id, star, gear: [...gear], col: cell.col, row: cell.row }] : [];
  });
}

/** The tries of this day; those of another day are gone. */
export function puzzleOfDay({ puzzle }: Pick<SaveState, 'puzzle'>, dayKey: string): SaveState['puzzle'] {
  return puzzle.dayKey === dayKey ? puzzle : { ...puzzle, dayKey, marks: [] };
}

export function triesLeftFor(save: Pick<SaveState, 'puzzle'>, dayKey: string, { tries }: PuzzleConfig): number {
  const { marks } = puzzleOfDay(save, dayKey);
  return marks.includes(true) ? 0 : Math.max(0, tries - marks.length);
}

export function recordPuzzle(save: SaveState, dayKey: string, won: boolean, config: PuzzleConfig): { saveState: SaveState; gems: number } {
  if (triesLeftFor(save, dayKey, config) === 0) return { saveState: save, gems: 0 };
  const today = puzzleOfDay(save, dayKey);
  const marks = [...today.marks, won];
  const gems = won ? config.gems[marks.length - 1]! : 0;
  const goesOn = today.solvedOn !== '' && dayNumber(dayKey) - dayNumber(today.solvedOn) === 1;
  const streak = won ? (goesOn ? today.streak + 1 : 1) : marks.length >= config.tries ? 0 : today.streak;
  return {
    saveState: { ...save, puzzle: { dayKey, marks, streak, solvedOn: won ? dayKey : today.solvedOn }, commander: { ...save.commander, gold: save.commander.gold + gems } },
    gems,
  };
}
