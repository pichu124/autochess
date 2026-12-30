import { describe, expect, it } from 'vitest';
import { decodeArmy } from '../core/army';
import { boardArmy, isBoardFull, movePiece, puzzleFor, recordPuzzle, puzzleOfDay, triesLeftFor } from '../core/puzzle';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ARMY_LISTS, PUZZLE_CONFIG as C, t } from '../data';

const MONDAY = '2027-01-04';
const puzzle = puzzleFor(MONDAY, C, ARMY_LISTS);

describe('the puzzle of the day', () => {
  it('is the same for everyone, and another one tomorrow', () => {
    expect(puzzleFor(MONDAY, C, ARMY_LISTS)).toEqual(puzzle);
    expect(puzzleFor('2027-01-05', C, ARMY_LISTS).foe).not.toBe(puzzle.foe);
  });

  it('gets harder through the week', () => {
    for (let week = 0; week < C.puzzles.length / 7; week += 1) {
      const pcts = C.puzzles.slice(week * 7, week * 7 + 7).map(({ winPct }) => winPct);
      expect(pcts).toEqual([...pcts].sort((a, b) => b - a));
    }
    expect(C.puzzles.length % 7).toBe(0);
    expect(puzzle.foe).toBe(C.puzzles.find((_, i) => i % 7 === 0 && C.puzzles[i]!.foe === puzzle.foe)?.foe);
  });

  it('is made of squads that can be read, with an answer for the same pieces', () => {
    for (const { foe, answer } of C.puzzles) {
      expect(decodeArmy(foe, ARMY_LISTS)).not.toBeNull();
      expect(decodeArmy(answer, ARMY_LISTS)).not.toBeNull();
    }
    expect(new Set(C.puzzles.map(({ foe }) => foe)).size).toBe(C.puzzles.length);
    expect(puzzle.pieces.map(({ id }) => id).sort()).toEqual(decodeArmy(puzzle.answer, ARMY_LISTS)!.map(({ id }) => id).sort());
  });
});

describe('setting up the board', () => {
  it('puts, moves, swaps and takes back pieces', () => {
    let board = puzzle.pieces.map(() => null) as Array<{ col: number; row: number } | null>;
    board = movePiece(board, 0, { col: 1, row: 0 });
    board = movePiece(board, 1, { col: 2, row: 0 });
    expect(board.slice(0, 2)).toEqual([{ col: 1, row: 0 }, { col: 2, row: 0 }]);
    board = movePiece(board, 0, { col: 2, row: 0 });
    expect(board.slice(0, 2)).toEqual([{ col: 2, row: 0 }, { col: 1, row: 0 }]);
    // A piece from the hand sends the one on the cell back.
    board = movePiece(board, 2, { col: 2, row: 0 });
    expect(board.slice(0, 3)).toEqual([null, { col: 1, row: 0 }, { col: 2, row: 0 }]);
    expect(movePiece(board, 2, null)[2]).toBeNull();
    expect(isBoardFull(board)).toBe(false);
  });

  it('becomes a squad once everybody stands somewhere', () => {
    const board = puzzle.pieces.map((_, i) => ({ col: i % 4, row: Math.floor(i / 4) }));
    expect(isBoardFull(board)).toBe(true);
    expect(boardArmy(puzzle, board).map(({ id, col, row }) => [id, col, row])).toEqual(puzzle.pieces.map(({ id }, i) => [id, i % 4, Math.floor(i / 4)]));
  });
});

describe('the three tries', () => {
  const save = createDefaultSaveState(0);
  const play = (days: Array<[string, boolean[]]>) => days.reduce((now, [day, tries]) => tries.reduce((s, won) => recordPuzzle(s, day, won, C).saveState, now), save);

  it('pay less the longer it took, and nothing after that', () => {
    expect(recordPuzzle(save, MONDAY, true, C).gems).toBe(C.gems[0]);
    const once = recordPuzzle(save, MONDAY, false, C);
    expect(once.gems).toBe(0);
    expect(triesLeftFor(once.saveState, MONDAY, C)).toBe(C.tries - 1);
    const solved = recordPuzzle(once.saveState, MONDAY, true, C);
    expect(solved.gems).toBe(C.gems[1]);
    expect(triesLeftFor(solved.saveState, MONDAY, C)).toBe(0);
    expect(recordPuzzle(solved.saveState, MONDAY, true, C)).toEqual({ saveState: solved.saveState, gems: 0 });
  });

  it('start again the next day', () => {
    const lost = play([[MONDAY, [false, false, false]]]);
    expect(triesLeftFor(lost, MONDAY, C)).toBe(0);
    expect(triesLeftFor(lost, '2027-01-05', C)).toBe(C.tries);
    expect(puzzleOfDay(lost, '2027-01-05').marks).toEqual([]);
  });

  it('count the days solved in a row', () => {
    expect(play([[MONDAY, [true]], ['2027-01-05', [false, true]]]).puzzle.streak).toBe(2);
    expect(play([[MONDAY, [true]], ['2027-01-06', [true]]]).puzzle.streak).toBe(1);
    expect(play([[MONDAY, [true]], ['2027-01-05', [false, false, false]]]).puzzle.streak).toBe(0);
  });

  it('survive the storage', () => {
    const state = play([[MONDAY, [false, true]]]);
    expect(migrateSaveState(JSON.parse(JSON.stringify(state))).puzzle).toEqual(state.puzzle);
    expect(migrateSaveState({ ...save, puzzle: { marks: 'x' } }).puzzle).toEqual(save.puzzle);
  });

  it('have a name', () => expect(t('puzzle.title')).toBe('Thế cờ hôm nay'));
});
