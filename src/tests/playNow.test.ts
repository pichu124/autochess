import { describe, expect, it } from 'vitest';
import { playNow } from '../core/playNow';
import { recordRunResult } from '../core/resolve';
import { createDefaultSaveState } from '../core/saveManager';
import type { SaveState } from '../core/types';
import { CHALLENGE_CONFIG, FEATURES, HUNT_CONFIG, JOURNEY_CONFIG, PUZZLE_CONFIG, PROGRESSION_CONFIG, STAGES, TIER_CONFIG, VILLAGE_CONFIG, t } from '../data';

const DAY = '2026-06-01';
const config = { stages: STAGES, tiers: TIER_CONFIG, features: FEATURES, today: { challenge: CHALLENGE_CONFIG, hunt: HUNT_CONFIG, journey: JOURNEY_CONFIG, village: VILLAGE_CONFIG, puzzle: PUZZLE_CONFIG } };
const save = (extra: Partial<SaveState> = {}): SaveState => ({ ...createDefaultSaveState(), fightsWon: 99, highestStageCleared: 2, ...extra });
const pick = (state: SaveState, isPlaying = false) => playNow(state, DAY, isPlaying, config);
const last = STAGES.length;

describe('the one button that plays', () => {
  it('goes on with what is being played', () => {
    expect(pick(save(), true)).toMatchObject({ kind: 'resume' });
  });

  it('goes back to a cup that is not over', () => {
    expect(pick(save({ cup: { place: null } as never })).kind).toBe('cup');
    expect(pick(save({ cup: { place: 3 } as never })).kind).toBe('stage');
  });

  it('leads to the next stage, and names the foe that waits', () => {
    expect(pick(save())).toEqual({ kind: 'stage', stageId: 'stage_3', tier: 0, why: 'next' });
    expect(pick(save({ nemesis: { archetypeId: 'mist_slime', level: 1, wins: 1 } as never })).why).toBe('nemesis');
  });

  it('offers something else after losing the same stage again and again', () => {
    let losses: SaveState['losses'] = {};
    for (let i = 0; i < 3; i += 1) losses = recordRunResult(losses, 'stage_3', 0, false, PROGRESSION_CONFIG.resolve);
    expect(pick(save({ losses }))).toMatchObject({ kind: 'challenge', why: 'rest' });
    expect(pick(save({ losses, challenge: { dayKey: DAY, best: 1, bestEver: 1, tries: 1, won: true } })).kind).toBe('stage');
  });

  it('goes through the day once every stage is beaten, then to the hardest tier', () => {
    const all = save({ highestStageCleared: last });
    expect(pick(all).kind).toBe('challenge');
    const rested = { ...all, challenge: { dayKey: DAY, best: 1, bestEver: 1, tries: 1, won: true } };
    expect(pick(rested).kind).toBe('puzzle');
    const solved = { ...rested, puzzle: { dayKey: DAY, marks: [true], streak: 1, solvedOn: DAY } };
    expect(pick(solved).kind).toBe('hunt');
    const done = { ...solved, highestTierCleared: 2, hunt: { weekKey: '2026-06-01', maxHp: 1, dealt: 1, best: 1, paid: 5, dayKey: DAY, tries: 0 }, journey: { ...all.journey, weekKey: '2026-06-01', paid: 3 } };
    expect(pick(done)).toEqual({ kind: 'stage', stageId: STAGES.at(-1)!.id, tier: 3, why: 'tier' });
  });

  it('has words for every reason', () => {
    for (const why of ['resume', 'cup', 'next', 'nemesis', 'rest', 'today', 'tier']) expect(t(`play.why.${why}`)).not.toBe(`play.why.${why}`);
  });
});
