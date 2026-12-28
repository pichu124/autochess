import { describe, expect, it } from 'vitest';
import { splitStep } from '../core/pace';
import { migrateSaveState } from '../core/saveManager';
import { FEEL_CONFIG } from '../data';

describe('splitStep', () => {
  it('leaves short steps whole and cuts long ones evenly', () => {
    expect(splitStep(0.016, 0.05)).toEqual({ steps: 1, stepSec: 0.016 });
    expect(splitStep(0.1, 0.05)).toEqual({ steps: 2, stepSec: 0.05 });
    const { steps, stepSec } = splitStep(0.07, 0.05);
    expect(steps).toBe(2);
    expect(steps * stepSec).toBeCloseTo(0.07);
    expect(splitStep(0, 0.05)).toEqual({ steps: 1, stepSec: 0 });
  });
});

describe('fast fights', () => {
  it('are off until chosen, and stay chosen', () => {
    expect(FEEL_CONFIG.fightSpeed).toBeGreaterThan(1);
    expect(migrateSaveState({}).settings.fast).toBe(false);
    expect(migrateSaveState({ settings: { fast: true } }).settings.fast).toBe(true);
  });
});
