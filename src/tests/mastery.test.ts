import { describe, expect, it } from 'vitest';
import { masteryOf, pullToward, ultimateFor } from '../core/mastery';
import { UNITS, UNIT_MAP, vi } from '../data';

describe('3-star ultimates', () => {
  it('exist for every unit, with a name and an explanation', () => {
    for (const unit of UNITS) {
      const { mastery } = unit.ultimate;
      expect(mastery, unit.id).toBeDefined();
      expect(vi).toHaveProperty([mastery!.nameKey]);
      expect(vi).toHaveProperty([mastery!.descriptionKey]);
    }
  });

  it('change how the ultimate works, each in its own way', () => {
    const ways = UNITS.map(({ ultimate: { mastery } }) => {
      const { nameKey: _name, descriptionKey: _text, ...way } = mastery!;
      expect(Object.keys(way).length).toBeGreaterThan(0);
      return JSON.stringify(way);
    });
    expect(new Set(ways).size).toBe(UNITS.length);
  });

  it('are only for 3 stars', () => {
    const ranger = UNIT_MAP['forest_ranger']!;
    expect(masteryOf(ranger, 1)).toBeNull();
    expect(masteryOf(ranger, 2)).toBeNull();
    expect(masteryOf(ranger, 3)).toBe(ranger.ultimate.mastery);
    expect(ultimateFor(ranger, 2)).toBe(ranger.ultimate);
  });

  it('replace the numbers they name and keep the others', () => {
    const oracle = UNIT_MAP['frost_oracle']!;
    const best = ultimateFor(oracle, 3);
    expect(best.radius).toBeGreaterThan(oracle.ultimate.radius);
    expect(best.powerMultiplier).toBe(oracle.ultimate.powerMultiplier);
    expect(best.nameKey).toBe(oracle.ultimate.mastery!.nameKey);
  });

  it('pull towards a point without passing it', () => {
    const center = { x: 100, y: 0 };
    expect(pullToward({ x: 0, y: 0 }, center, 0.5, 20)).toEqual({ x: 50, y: 0 });
    expect(pullToward({ x: 70, y: 0 }, center, 0.9, 20)).toEqual({ x: 80, y: 0 });
    expect(pullToward({ x: 90, y: 0 }, center, 0.9, 20)).toEqual({ x: 90, y: 0 });
  });
});
