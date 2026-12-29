import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { elementMult, pctMult, rollWeather } from '../core/weather';
import { ACTIVE_SKILLS, UNITS, WEATHER_CONFIG, WEATHER_MAP } from '../data';
import { vi } from '../data/i18n';

const roll = (seed: number, isFirstRun = false) => rollWeather(WEATHER_CONFIG, createSeededRng(seed), isFirstRun);

describe('the weather of a run', () => {
  it('is clear the first time', () => {
    for (let seed = 1; seed < 60; seed += 1) expect(roll(seed * 911, true).id).toBe('clear');
  });

  it('can be of every kind, as often as its weight says', () => {
    const counts = new Map<string, number>();
    for (let seed = 0; seed < 3000; seed += 1) {
      const { id } = roll(seed * 7919 + 3);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const total = WEATHER_CONFIG.kinds.reduce((sum, { weight }) => sum + weight, 0);
    for (const { id, weight } of WEATHER_CONFIG.kinds) expect((counts.get(id) ?? 0) / 3000).toBeCloseTo(weight / total, 1);
  });

  it('is the same for the same map', () => {
    expect(roll(77)).toBe(roll(77));
  });

  it('weakens some elements, helps others and leaves the rest alone', () => {
    const rain = WEATHER_MAP.rain!;
    expect(elementMult(rain, 'fire')).toBeLessThan(1);
    expect(elementMult(rain, 'lightning')).toBeGreaterThan(1);
    expect(elementMult(rain, 'ice')).toBe(1);
    expect(elementMult(rain, undefined)).toBe(1);
    expect(elementMult(WEATHER_MAP.heat!, 'fire')).toBeGreaterThan(1);
  });

  it('turns a missing percentage into no change', () => {
    expect(pctMult(undefined)).toBe(1);
    expect(pctMult(-30)).toBeCloseTo(0.7);
  });

  it('meets units and skills that have an element', () => {
    const elements = new Set([...UNITS.map(({ ultimate }) => ultimate.element), ...ACTIVE_SKILLS.map(({ element }) => element)]);
    for (const { elementPct } of WEATHER_CONFIG.kinds) for (const element of Object.keys(elementPct ?? {})) expect(elements).toContain(element);
  });

  it('is explained in words', () => {
    for (const { id } of WEATHER_CONFIG.kinds) for (const key of ['name', 'desc']) expect(vi).toHaveProperty([`weather.${id}.${key}`]);
  });
});
