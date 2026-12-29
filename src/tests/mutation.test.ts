import { describe, expect, it } from 'vitest';
import { isVeiled, reflected, rollMutation } from '../core/mutation';
import { createSeededRng } from '../core/rng';
import { MUTATION_CONFIG, MUTATION_MAP, STAGE_MAP } from '../data';
import { vi } from '../data/i18n';

const rolls = (stageId: string, elite: string | null = null) =>
  Array.from({ length: 300 }, (_, seed) => rollMutation(STAGE_MAP[stageId]!, elite, MUTATION_CONFIG, createSeededRng(seed * 7919 + 1)));

describe('mutated camps', () => {
  it('leave the first stage alone', () => {
    expect(rolls('stage_1').every((roll) => roll === null)).toBe(true);
  });

  it('touch at most one camp, never the first or the one of the elite', () => {
    const elite = STAGE_MAP.stage_3!.camps[2]!.id;
    const found = rolls('stage_3', elite).flatMap((roll) => roll ?? []);
    expect(found.length).toBeGreaterThan(180);
    expect(found.length).toBeLessThan(270);
    const camps = new Set(found.map(({ campId }) => campId));
    expect(camps.has(STAGE_MAP.stage_3!.camps[0]!.id)).toBe(false);
    expect(camps.has(elite)).toBe(false);
    expect(camps.size).toBeGreaterThan(2);
    expect(new Set(found.map(({ mutationId }) => mutationId)).size).toBe(MUTATION_CONFIG.kinds.length);
  });

  it('come out the same for the same map', () => {
    const roll = () => rollMutation(STAGE_MAP.stage_4!, null, MUTATION_CONFIG, createSeededRng(42));
    expect(roll()).toEqual(roll());
  });

  it('hide and show themselves in turn', () => {
    const veil = MUTATION_MAP.veil!;
    const { hiddenSec, shownSec } = veil.veil!;
    expect(isVeiled(veil, 0.1)).toBe(true);
    expect(isVeiled(veil, hiddenSec + 0.1)).toBe(false);
    expect(isVeiled(veil, hiddenSec + shownSec + 0.1)).toBe(true);
    expect(isVeiled(MUTATION_MAP.split!, 0.1)).toBe(false);
  });

  it('never throw back more than a share of the attacker', () => {
    const { reflectPct = 0, reflectCapPct = 0 } = MUTATION_MAP.thorns!;
    expect(reflected(MUTATION_MAP.thorns!, 100, 5000)).toBeCloseTo(reflectPct);
    expect(reflected(MUTATION_MAP.thorns!, 99999, 1000)).toBeCloseTo(reflectCapPct * 10);
    expect(reflected(MUTATION_MAP.split!, 100, 1000)).toBe(0);
    expect(reflected(null, 100, 1000)).toBe(0);
  });

  it('are explained in words', () => {
    for (const { id } of MUTATION_CONFIG.kinds) for (const key of ['name', 'desc']) expect(vi).toHaveProperty([`mutation.${id}.${key}`]);
  });
});
