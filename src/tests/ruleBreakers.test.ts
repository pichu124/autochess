import { describe, expect, it } from 'vitest';
import { ultimateFor } from '../core/mastery';
import { borrowUltimate, goldPowerMult, interestOf } from '../core/ruleBreakers';
import { rollShopSlots } from '../core/shop';
import { calculateSynergies } from '../core/synergy';
import type { UnitInstance } from '../core/types';
import { SHOP_CONFIG, SYNERGIES, UNIT_MAP, UNITS } from '../data';

const unit = (definitionId: string, deployed = true, star: 1 | 2 | 3 = 1): UnitInstance => ({ instanceId: `${definitionId}_${star}`, definitionId, star, deployed });
const countOf = (roster: UnitInstance[], id: string) => calculateSynergies(roster, UNIT_MAP, SYNERGIES).find((status) => status.id === id)!.count;

describe('units of five gold', () => {
  it('are four, and each has its own rule', () => {
    const rare = UNITS.filter(({ cost }) => cost === 5);
    expect(rare.map(({ id }) => id)).toEqual(['time_maiden', 'fortune_god', 'dragon_king', 'echo_thief']);
  });

  it('stay out of the shop for beginners and stay rare later', () => {
    const shareAt = (level: number) => {
      let seed = 7;
      const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const rolls = Array.from({ length: 4000 }, () => rollShopSlots(level, UNITS, SHOP_CONFIG, rng)).flat();
      return rolls.filter(({ cost }) => cost === 5).length / rolls.length;
    };
    expect(shareAt(1)).toBe(0);
    expect(shareAt(4)).toBe(0);
    expect(shareAt(5)).toBeGreaterThan(0);
    expect(shareAt(9)).toBeLessThan(0.1);
  });
});

describe('Dragon King', () => {
  it('counts for one more in every trait the squad has', () => {
    const squad = [unit('iron_vanguard'), unit('dragon_king')];
    expect(countOf(squad, 'thiet_giap')).toBe(2);
    expect(countOf(squad, 'do_don')).toBe(3);
    expect(countOf(squad, 'rung_sau')).toBe(2);
    expect(countOf(squad, 'liet_hoa')).toBe(0);
  });

  it('does nothing from the bench, and two of them do no more than one', () => {
    expect(countOf([unit('iron_vanguard'), unit('dragon_king', false)], 'thiet_giap')).toBe(1);
    expect(countOf([unit('iron_vanguard'), unit('dragon_king'), unit('dragon_king', true, 2)], 'thiet_giap')).toBe(2);
  });
});

describe('Fortune God', () => {
  const { per, max } = UNIT_MAP.fortune_god!.passive!.interest!;

  it('pays interest on the gold in hand, up to a limit', () => {
    const roster = [unit('fortune_god')];
    expect(interestOf(per - 1, roster, UNIT_MAP)).toBe(0);
    expect(interestOf(per * 3 + 1, roster, UNIT_MAP)).toBe(3);
    expect(interestOf(per * 500, roster, UNIT_MAP)).toBe(max);
  });

  it('pays nothing from the bench', () => {
    expect(interestOf(per * 3, [unit('fortune_god', false)], UNIT_MAP)).toBe(0);
  });

  it('throws harder with more gold, up to a limit', () => {
    const { ultimate } = UNIT_MAP.fortune_god!;
    const { pctPerGold, maxPct } = ultimate.goldPower!;
    expect(goldPowerMult(ultimate, 0)).toBe(1);
    expect(goldPowerMult(ultimate, 10)).toBeCloseTo(1 + (10 * pctPerGold) / 100);
    expect(goldPowerMult(ultimate, 99999)).toBeCloseTo(1 + maxPct / 100);
    expect(goldPowerMult(UNIT_MAP.phoenix!.ultimate, 500)).toBe(1);
  });
});

describe('Echo Thief', () => {
  const thief = UNIT_MAP.echo_thief!;

  it('uses its own move until a friend has cast', () => {
    expect(borrowUltimate(thief, 1, null, null)).toMatchObject({ from: thief, ult: thief.ultimate, mastery: null });
  });

  it('repeats the last one with its own power', () => {
    const { from, ult } = borrowUltimate(thief, 1, null, UNIT_MAP.phoenix!);
    expect(from.id).toBe('phoenix');
    expect(ult).toEqual({ ...UNIT_MAP.phoenix!.ultimate, powerMultiplier: UNIT_MAP.phoenix!.ultimate.powerMultiplier * thief.ultimate.copy!.powerMult });
  });

  it('repeats the mastered form at three stars', () => {
    const { ult, mastery } = borrowUltimate(thief, 3, null, UNIT_MAP.phoenix!);
    expect(ult.radius).toBe(ultimateFor(UNIT_MAP.phoenix!, 3).radius);
    expect(mastery).toEqual(UNIT_MAP.phoenix!.ultimate.mastery);
  });

  it('leaves everyone else with their own', () => {
    expect(borrowUltimate(UNIT_MAP.phoenix!, 1, null, UNIT_MAP.night_queen!).from.id).toBe('phoenix');
  });
});
