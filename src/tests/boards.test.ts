import { describe, expect, it } from 'vitest';
import { TOWER_PERIOD, boardEntry } from '../core/boards';
import { createDefaultSaveState } from '../core/saveManager';
import { CLOUD_CONFIG } from '../data';

const wednesday = '2026-12-30';
const monday = '2026-12-28';
const save = createDefaultSaveState();

describe('boardEntry', () => {
  it('hands in the best score of today, and nothing from yesterday', () => {
    const played = { ...save, challenge: { ...save.challenge, dayKey: wednesday, best: 700 } };
    expect(boardEntry('daily', played, wednesday)).toEqual({ board: 'daily', period: wednesday, score: 700 });
    expect(boardEntry('daily', played, '2026-12-31').score).toBe(0);
  });

  it('keeps one tower board for all time', () => {
    expect(boardEntry('tower', { ...save, towerBest: 23 }, wednesday)).toEqual({ board: 'tower', period: TOWER_PERIOD, score: 23 });
  });

  it('starts the hunt board anew every Monday', () => {
    const hunt = { ...save.hunt, weekKey: monday, dealt: 51234.6 };
    expect(boardEntry('hunt', { ...save, hunt }, wednesday)).toEqual({ board: 'hunt', period: monday, score: 51235 });
    expect(boardEntry('hunt', { ...save, hunt }, '2027-01-05')).toEqual({ board: 'hunt', period: '2027-01-04', score: 0 });
  });
});

it('always shows the board of the day', () => {
  expect(CLOUD_CONFIG.boards[0]).toBe('daily');
});
