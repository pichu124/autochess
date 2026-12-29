import { describe, expect, it } from 'vitest';
import { catchFire, tickBurn, type Burn } from '../core/burn';
import { collectRunEffects } from '../core/runEffects';
import { SYNERGIES, SYNERGY_MAP, UNITS, UNITS_CONFIG } from '../data';

const { sec, tickSec } = UNITS_CONFIG.burn;

describe('burning', () => {
  it('deals all of its damage over its time', () => {
    let burn: Burn<string> | null = catchFire(null, 300, 'a', sec);
    let dealt = 0;
    for (let t = 0; t < sec + 1 && burn; t += 0.1) {
      const step: ReturnType<typeof tickBurn<string>> = tickBurn(burn, 0.1, tickSec);
      dealt += step.damage;
      burn = step.burn;
    }
    expect(burn).toBeNull();
    expect(dealt).toBeCloseTo(300, 0);
  });

  it('does not pile up: the hotter fire stays and burns anew', () => {
    const hot = catchFire(null, 300, 'a', sec);
    const later = tickBurn(hot, 1, tickSec).burn!;
    const again = catchFire(later, 100, 'b', sec);
    expect(again.by).toBe('a');
    expect(again.leftSec).toBe(sec);
    expect(again.perSec).toBe(hot.perSec);
    expect(catchFire(later, 900, 'b', sec).by).toBe('b');
  });

  it('comes in beats rather than in every frame', () => {
    const burn = catchFire(null, 300, 'a', sec);
    expect(tickBurn(burn, tickSec / 2, tickSec).damage).toBe(0);
  });

  it('is what the fire origin is about', () => {
    const { thresholds } = SYNERGY_MAP.liet_hoa;
    const effects = (count: number) =>
      collectRunEffects({}, [], [{ id: 'liet_hoa', activeThreshold: count } as never], SYNERGIES);
    expect(effects(thresholds[0]!.count).burnPct).toBeGreaterThan(0);
    expect(effects(thresholds[1]!.count).burnPct).toBeGreaterThan(effects(thresholds[0]!.count).burnPct);
    expect(effects(thresholds[1]!.count).burnSpread).toBe(1);
    const fiery = UNITS.filter(({ origins }) => origins.includes('liet_hoa'));
    expect(fiery).toHaveLength(4);
    expect(fiery.map(({ cost }) => cost).sort()).toEqual([1, 2, 3, 4]);
    for (const { ultimate } of fiery) expect(ultimate.element).toBe('fire');
  });
});
