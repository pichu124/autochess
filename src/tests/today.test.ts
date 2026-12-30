import { describe, expect, it } from 'vitest';
import { createDefaultSaveState } from '../core/saveManager';
import { todayList } from '../core/today';
import type { SaveState } from '../core/types';
import { CHALLENGE_CONFIG, HUNT_CONFIG, JOURNEY_CONFIG, PUZZLE_CONFIG, VILLAGE_CONFIG } from '../data';

const DAY = '2026-12-29';
const WEEK = '2026-12-28';
const CONFIG = { challenge: CHALLENGE_CONFIG, hunt: HUNT_CONFIG, journey: JOURNEY_CONFIG, village: VILLAGE_CONFIG, puzzle: PUZZLE_CONFIG };
const list = (changes: Partial<SaveState>) => {
  const rows = todayList({ ...createDefaultSaveState(0), highestStageCleared: 5, ...changes }, DAY, CONFIG);
  return Object.fromEntries(rows.map((row) => [row.id, row]));
};

describe('today', () => {
  it('lists only what is open', () => {
    expect(Object.keys(list({ highestStageCleared: 0 }))).toEqual([]);
    expect(Object.keys(list({}))).toEqual(['challenge', 'puzzle', 'hunt', 'journey', 'village']);
  });

  it('waits for the first win of the daily challenge', () => {
    expect(list({}).challenge).toMatchObject({ isDone: false, gold: CHALLENGE_CONFIG.firstWinGold });
    const challenge = { dayKey: DAY, best: 900, tries: 1, won: true, bestEver: 900 };
    expect(list({ challenge }).challenge!.isDone).toBe(true);
    expect(list({ challenge: { ...challenge, dayKey: '2026-12-28' } }).challenge!.isDone).toBe(false);
  });

  it('counts the tries left at the puzzle, and what the next one pays', () => {
    expect(list({}).puzzle).toMatchObject({ isDone: false, left: PUZZLE_CONFIG.tries, gold: PUZZLE_CONFIG.gems[0] });
    const puzzle = { dayKey: DAY, marks: [false], streak: 0, solvedOn: '' };
    expect(list({ puzzle }).puzzle).toMatchObject({ isDone: false, left: PUZZLE_CONFIG.tries - 1, gold: PUZZLE_CONFIG.gems[1] });
    expect(list({ puzzle: { ...puzzle, marks: [false, true] } }).puzzle!.isDone).toBe(true);
  });

  it('counts the tries left in the hunt, and the gold of the next mark', () => {
    const hunt = { weekKey: WEEK, maxHp: 1000, dealt: 120, best: 120, paid: 1, dayKey: DAY, tries: 1 };
    expect(list({ hunt }).hunt).toMatchObject({ isDone: false, left: HUNT_CONFIG.triesPerDay - 1, gold: HUNT_CONFIG.marks[1]!.gold });
    expect(list({ hunt: { ...hunt, tries: HUNT_CONFIG.triesPerDay } }).hunt).toMatchObject({ isDone: true, left: 0 });
  });

  it('counts the legs of the journey still to be paid', () => {
    expect(list({}).journey).toMatchObject({ left: 3, gold: JOURNEY_CONFIG.legs[0]!.gold });
    expect(list({ journey: { weekKey: WEEK, leg: 0, paid: 3, won: 1, carry: null } }).journey).toMatchObject({ isDone: true, left: 0 });
  });

  it('calls to the village when a house can be built', () => {
    expect(list({}).village!.isDone).toBe(true);
    const commander = { ...createDefaultSaveState(0).commander, gold: 99999 };
    expect(list({ commander }).village!.isDone).toBe(false);
  });
});
