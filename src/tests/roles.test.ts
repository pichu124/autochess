import { describe, expect, it } from 'vitest';
import { buildSummon, freezeSeconds, landBehind, jumpTargets, pickLeapTarget, strongestTargets, weakestTargets } from '../core/roles';
import { rollShopSlots } from '../core/shop';
import { NO_RUN_EFFECTS } from '../core/runEffects';
import { CONTROL_CONFIG, SHOP_CONFIG, SUMMON_MAP, UNITS } from '../data';

const enemy = (x: number, y: number, range = 60, hp = 100) => ({ x, y, range, hp });

describe('assassins', () => {
  it('leap to the shooter furthest back, before anyone in front of it', () => {
    const front = enemy(0, 100);
    const backMelee = enemy(0, 10);
    const shooter = enemy(50, 40, 200);
    expect(pickLeapTarget({ x: 0, y: 300 }, [front, backMelee, shooter])).toBe(shooter);
  });

  it('leap to the back row when nobody shoots, taking the nearest one there', () => {
    const near = enemy(20, 10);
    const far = enemy(200, 10);
    expect(pickLeapTarget({ x: 0, y: 300 }, [enemy(0, 100), far, near])).toBe(near);
    expect(pickLeapTarget({ x: 0, y: 300 }, [])).toBeNull();
  });

  it('land behind the target but inside the map', () => {
    expect(landBehind({ x: 100, y: 200 }, 40, { width: 500, height: 900 })).toEqual({ x: 100, y: 160 });
    expect(landBehind({ x: 5, y: 30 }, 40, { width: 500, height: 900 })).toEqual({ x: 24, y: 24 });
  });

  it('strike the ones with the least health left first', () => {
    const [a, b, c] = [enemy(0, 0, 60, 90), enemy(0, 0, 60, 10), enemy(0, 0, 60, 50)];
    expect(weakestTargets([a, b, c], 2)).toEqual([b, c]);
    expect(weakestTargets([a], 3)).toEqual([a]);
  });
});

describe('summoned helpers', () => {
  const caster = { hp: 1000, atk: 100 };
  const sprout = SUMMON_MAP['sprout']!;

  it('get their strength from whoever calls them', () => {
    const { stats, definition } = buildSummon(sprout, caster, 0);
    expect(stats.hp).toBe(Math.round(10 * sprout.hpPct));
    expect(stats.atk).toBe(sprout.atkPct);
    expect(stats.range).toBe(sprout.range);
    expect(definition.visual.textureKey).toBe(sprout.visual.textureKey);
  });

  it('grow with the Summoner bonus', () => {
    const plain = buildSummon(sprout, caster, 0).stats;
    const strong = buildSummon(sprout, caster, 50).stats;
    expect(strong.hp).toBe(Math.round(plain.hp * 1.5));
    expect(strong.atk).toBe(Math.round(plain.atk * 1.5));
  });
});

describe('freezing', () => {
  it('lasts less on bosses and cannot be chained', () => {
    expect(freezeSeconds(2, false, 0, CONTROL_CONFIG)).toBe(2);
    expect(freezeSeconds(2, true, 0, CONTROL_CONFIG)).toBeCloseTo((2 * CONTROL_CONFIG.bossFreezePct) / 100);
    expect(CONTROL_CONFIG.bossFreezePct).toBeLessThan(100);
    expect(freezeSeconds(2, false, 0.5, CONTROL_CONFIG)).toBe(0);
  });

  it('is off unless a synergy or card turns it on', () => {
    expect(NO_RUN_EFFECTS.freezeChancePct).toBe(0);
    expect(NO_RUN_EFFECTS.summonPowerPct).toBe(0);
    expect(NO_RUN_EFFECTS.extraSummons).toBe(0);
  });
});

describe('shop with many kinds of unit', () => {
  it('offers units the player already owns more often, so they can still be merged', () => {
    const cheap = UNITS.filter((unit) => unit.cost === 1);
    let seed = 1;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const count = (owned: string[]) => {
      let hits = 0;
      for (let i = 0; i < 2000; i += 1) {
        hits += rollShopSlots(1, cheap, SHOP_CONFIG, rng, owned).filter((slot) => slot.unitId === cheap[0]!.id).length;
      }
      return hits;
    };
    const ratio = count([cheap[0]!.id]) / count([]);
    expect(ratio).toBeGreaterThan(1.3);
    expect(ratio).toBeLessThan(SHOP_CONFIG.ownedWeight + 0.2);
  });
});

describe('legend targets', () => {
  it('a duel goes for whoever has the most health left', () => {
    const [a, b, c] = [{ hp: 50 }, { hp: 90 }, { hp: 70 }];
    expect(strongestTargets([a, b, c], 2)).toEqual([b, c]);
  });

  it('a storm jumps to the nearest enemy not struck yet, as long as one is in reach', () => {
    const first = { x: 0, y: 0 };
    const near = { x: 60, y: 0 };
    const next = { x: 140, y: 0 };
    const far = { x: 900, y: 0 };
    expect(jumpTargets(first, [far, next, first, near], 5, 120)).toEqual([first, near, next]);
    expect(jumpTargets(first, [far, next, first, near], 2, 120)).toEqual([first, near]);
  });
});
