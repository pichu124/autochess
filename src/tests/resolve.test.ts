import { describe, expect, it } from 'vitest';
import { recordRunResult, resolveModifiers, resolveStacks } from '../core/resolve';
import { migrateSaveState } from '../core/saveManager';
import { PROGRESSION_CONFIG } from '../data';

const { resolve } = PROGRESSION_CONFIG;

describe('resolve', () => {
  it('grows with each loss on the same stage and tier, up to a limit', () => {
    let losses = {};
    for (let i = 0; i < resolve.maxStacks + 2; i += 1) losses = recordRunResult(losses, 'stage_2', 1, false, resolve);
    expect(resolveStacks(losses, 'stage_2', 1)).toBe(resolve.maxStacks);
    expect(resolveStacks(losses, 'stage_2', 0)).toBe(0);
    expect(resolveStacks(losses, 'stage_3', 1)).toBe(0);
  });

  it('is gone after a win', () => {
    const losses = recordRunResult({}, 'stage_1', 0, false, resolve);
    expect(resolveStacks(recordRunResult(losses, 'stage_1', 0, true, resolve), 'stage_1', 0)).toBe(0);
  });

  it('strengthens the squad once per stack', () => {
    expect(resolveModifiers(0, resolve)).toEqual({});
    expect(resolveModifiers(2, resolve)).toEqual({ hpPct: resolve.hpPct * 2, atkPct: resolve.atkPct * 2 });
  });

  it('is kept in the save, and absent from older ones', () => {
    expect(migrateSaveState({ losses: { 'stage_1@0': 2, bad: 'x' } }).losses).toEqual({ 'stage_1@0': 2 });
    expect(migrateSaveState({}).losses).toEqual({});
  });
});
