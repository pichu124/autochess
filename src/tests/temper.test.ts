import { describe, expect, it } from 'vitest';
import { giveTempers, moodOf } from '../core/temper';
import { resolveStarUpMerges } from '../core/shop';
import { createSeededRng } from '../core/rng';
import type { Situation, UnitInstance } from '../core/types';
import { TEMPER_CONFIG as C, UNITS, vi } from '../data';

const unit = (i: number, extra: Partial<UnitInstance> = {}): UnitInstance => ({ instanceId: `u${i}`, definitionId: UNITS[0]!.id, star: 1, deployed: true, ...extra });
const calm: Situation = { hpPct: 100, foesNear: 0, alliesNear: 1, isBest: false, sec: 60 };
const words = vi as Record<string, string>;
const mood = (id: string, extra: Partial<Situation>) => moodOf(id, { ...calm, ...extra }, C);

describe('the temper of a hero', () => {
  it('is given to everybody who has none, and stays', () => {
    const roster = [unit(1), unit(2, { temper: 'bold' }), unit(3)];
    const given = giveTempers(roster, C, createSeededRng(3));
    expect(given.every(({ temper }) => C.tempers.some(({ id }) => id === temper))).toBe(true);
    expect(given[1]!.temper).toBe('bold');
    expect(giveTempers(given, C, createSeededRng(9))).toBe(given);
  });

  it('makes two of the same hero differ sooner or later', () => {
    const rng = createSeededRng(1);
    const many = giveTempers(Array.from({ length: 200 }, (_, i) => unit(i)), C, rng);
    expect(new Set(many.map(({ temper }) => temper)).size).toBe(C.tempers.length);
  });

  it('survives a merge', () => {
    const { roster } = resolveStarUpMerges([unit(1, { temper: 'timid', deployed: false }), unit(2, { temper: 'bold' }), unit(3, { temper: 'loyal', deployed: false })]);
    expect(roster).toMatchObject([{ star: 2, temper: 'bold' }]);
  });

  it('shows only when its moment comes', () => {
    expect(mood('bold', { hpPct: 80 })).toBeNull();
    expect(mood('bold', { hpPct: 20 })!.dealtPct).toBeGreaterThan(0);
    expect(mood('timid', { foesNear: 1 })).toBeNull();
    expect(mood('timid', { foesNear: 3 })!.stepsBack).toBe(true);
    expect(mood('jealous', { isBest: true })).toBeNull();
    expect(mood('jealous', {})!.dealtPct).toBeGreaterThan(0);
    expect(mood('proud', {})).toBeNull();
    expect(mood('proud', { isBest: true })!.dealtPct).toBeGreaterThan(0);
    expect(mood('hasty', {})).toBeNull();
    expect(mood('hasty', { sec: 2 })!.hastePct).toBeGreaterThan(0);
    expect(mood('loner', {})).toBeNull();
    expect(mood('loner', { alliesNear: 0 })!.dealtPct).toBeGreaterThan(0);
    expect(mood('loyal', { alliesNear: 0 })).toBeNull();
    expect(mood('loyal', {})!.takenPct).toBeLessThan(0);
    expect(mood('glutton', {})!.killHealPct).toBeGreaterThan(0);
  });

  it('means nothing where nobody has one', () => {
    expect(moodOf(undefined, calm, C)).toBeNull();
    expect(moodOf('unknown', calm, C)).toBeNull();
  });

  it('has a name, a line and an explanation', () => {
    for (const { id } of C.tempers) for (const part of ['name', 'what', 'cry']) expect(words[`temper.${id}.${part}`], `${id}.${part}`).toBeTruthy();
  });
});
