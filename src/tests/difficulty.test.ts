import { describe, expect, it } from 'vitest';
import { campStrength } from '../core/stageGen';
import { STAGES } from '../data';

describe('campStrength', () => {
  it('rises evenly from the first camp to the last', () => {
    expect(campStrength(0, 5, [0.8, 1.2])).toBeCloseTo(0.8);
    expect(campStrength(2, 5, [0.8, 1.2])).toBeCloseTo(1);
    expect(campStrength(4, 5, [0.8, 1.2])).toBeCloseTo(1.2);
  });

  it('uses the first value for a single camp', () => {
    expect(campStrength(0, 1, [0.8, 1.2])).toBeCloseTo(0.8);
  });

  it('never gets easier along any stage', () => {
    for (const { campRamp } of STAGES) expect(campRamp[1]).toBeGreaterThan(campRamp[0]);
  });
});
