import { describe, expect, it } from 'vitest';
import { createDefaultSaveState } from '../core/saveManager';
import { shareCard } from '../core/shareCard';
import type { RunState, UnitInstance } from '../core/types';

const unit = (instanceId: string, star: 1 | 2 | 3, deployed = true): UnitInstance => ({ instanceId, definitionId: `d_${instanceId}`, star, deployed });
const run = (extra: Partial<RunState> = {}) =>
  ({
    stageId: 'stage_2',
    commanderId: 'frost',
    tier: 0,
    runLevel: 7,
    relics: ['r1', 'r2'],
    roster: [unit('a', 1), unit('b', 3), unit('bench', 3, false), unit('c', 2)],
    ...extra,
  }) as RunState;
const ended = { victory: true, stageId: 'stage_2', tier: 0, gold: 90, commanderExp: 10, campsCleared: 5, totalCamps: 5 };
const save = { ...createDefaultSaveState(0), towerBest: 14 };

describe('share card', () => {
  it('shows who fought, the strongest first, and leaves out the bench', () => {
    const card = shareCard(ended, run(), save);
    expect(card.units.map(({ id }) => id)).toEqual(['d_b', 'd_c', 'd_a']);
    expect(card).toMatchObject({ commanderId: 'frost', level: 7, relics: ['r1', 'r2'], towerBest: 14 });
  });

  it('names what was achieved', () => {
    expect(shareCard(ended, run(), save).feat).toEqual({ kind: 'victory', stageId: 'stage_2', tier: 0 });
    expect(shareCard({ ...ended, victory: false, campsCleared: 3 }, run(), save).feat).toEqual({
      kind: 'defeat',
      stageId: 'stage_2',
      cleared: 3,
      total: 5,
    });
    const challenge = { dayKey: '2026-12-28', score: 1500, isRecord: true };
    expect(shareCard({ ...ended, challenge }, run(), save).feat).toEqual({ kind: 'challenge', score: 1500, isRecord: true });
  });

  it('counts the tower floors that were cleared and tells a record', () => {
    const tower = { floor: 15, bossId: null, fighting: true, bestBefore: 10, gold: 0, exp: 0 };
    expect(shareCard({ ...ended, victory: false }, run({ tower }), save).feat).toEqual({ kind: 'tower', floor: 14, isRecord: true });
    expect(shareCard({ ...ended, victory: false }, run({ tower: { ...tower, floor: 9 } }), save).feat).toMatchObject({ floor: 8, isRecord: false });
  });
});
