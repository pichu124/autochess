import { describe, expect, it } from 'vitest';
import { canTrade, rollPick, savingsOf, streakAfter, streakGold, tradeUnit } from '../core/economy';
import { buyShopUnit, createInitialShop, priceOf, rerollPrice, rerollShop } from '../core/shop';
import type { UnitInstance } from '../core/types';
import { ECONOMY_CONFIG as C, GEAR_CONFIG, SHOP_CONFIG, UNITS, UNIT_MAP } from '../data';

const unit = (definitionId: string, extra: Partial<UnitInstance> = {}): UnitInstance => ({
  instanceId: `x_${definitionId}`,
  definitionId,
  star: 1,
  deployed: true,
  ...extra,
});

describe('gold that is saved', () => {
  it('earns a little, up to a point', () => {
    const { per, gold, max } = C.interest;
    expect(savingsOf(per - 1, C)).toBe(0);
    expect(savingsOf(per * 3 + 1, C)).toBe(gold * 3);
    expect(savingsOf(per * 500, C)).toBe(max);
  });
});

describe('fresh offers in the shop', () => {
  const shop = { slots: [], rerollCost: 2 };

  it('cost more the more often they are asked for', () => {
    const { every, most } = SHOP_CONFIG.rerollRise;
    expect(rerollPrice(shop, SHOP_CONFIG)).toBe(2);
    expect(rerollPrice({ ...shop, rerolls: every - 1 }, SHOP_CONFIG)).toBe(2);
    expect(rerollPrice({ ...shop, rerolls: every }, SHOP_CONFIG)).toBe(3);
    expect(rerollPrice({ ...shop, rerolls: 999 }, SHOP_CONFIG)).toBe(2 + most);
  });

  it('are paid at that price, and counted', () => {
    const { every } = SHOP_CONFIG.rerollRise;
    const first = createInitialShop(1, UNITS, SHOP_CONFIG);
    const res = rerollShop({ ...first, rerolls: every }, 10, 1, UNITS, SHOP_CONFIG);
    expect(res).toMatchObject({ ok: true, gold: 10 - first.rerollCost - 1, shop: { rerolls: every + 1 } });
    expect(rerollShop({ ...first, rerolls: every }, first.rerollCost, 1, UNITS, SHOP_CONFIG).ok).toBe(false);
  });
});

describe('the price of a hero', () => {
  const { copies, gold } = SHOP_CONFIG.priceRise;

  it('goes up with the copies the player already has', () => {
    expect(priceOf('frost_fox', [], UNIT_MAP, SHOP_CONFIG)).toBe(1);
    const many = Array.from({ length: copies }, (_, i) => unit('frost_fox', { instanceId: `${i}` }));
    expect(priceOf('frost_fox', many.slice(1), UNIT_MAP, SHOP_CONFIG)).toBe(1);
    expect(priceOf('frost_fox', many, UNIT_MAP, SHOP_CONFIG)).toBe(1 + gold);
    expect(priceOf('iron_vanguard', many, UNIT_MAP, SHOP_CONFIG)).toBe(1);
  });

  it('goes up faster once the hero has three stars', () => {
    const at = (fed: number) => priceOf('frost_fox', [unit('frost_fox', { star: 3, fed })], UNIT_MAP, SHOP_CONFIG);
    const { fullStarGold } = SHOP_CONFIG.priceRise;
    expect(at(0)).toBe(1 + Math.floor(9 / copies) * gold + fullStarGold);
    expect(at(3)).toBe(1 + Math.floor(12 / copies) * gold + 2 * fullStarGold);
  });

  it('is what buying takes', () => {
    const roster = [unit('frost_fox', { star: 3 })];
    const shop = { slots: [{ slotIndex: 0, unitId: 'frost_fox', cost: 1, sold: false }], rerollCost: 2 };
    const price = priceOf('frost_fox', roster, UNIT_MAP, SHOP_CONFIG);
    const buy = (gold: number) => buyShopUnit({ shop, slotIndex: 0, gold, roster, unitDefs: UNIT_MAP, shopConfig: SHOP_CONFIG, idGenerator: () => 'n' });
    expect(buy(price - 1).ok).toBe(false);
    expect(buy(price)).toMatchObject({ ok: true, gold: 0 });
  });
});

describe('streaks', () => {
  it('grow while everyone stands, and turn when somebody falls', () => {
    const one = streakAfter(undefined, 0);
    expect(one).toEqual({ kind: 'clean', count: 1 });
    expect(streakAfter(one, 0)).toEqual({ kind: 'clean', count: 2 });
    expect(streakAfter(one, 1)).toEqual({ kind: 'rough', count: 1 });
  });

  it('pay more the longer they are, up to the last step', () => {
    const { clean, rough } = C.streak;
    expect(streakGold({ kind: 'clean', count: 1 }, C)).toBe(clean[0]);
    expect(streakGold({ kind: 'clean', count: 99 }, C)).toBe(clean.at(-1));
    expect(streakGold({ kind: 'rough', count: 2 }, C)).toBe(rough[1]);
  });
});

describe('the free pick', () => {
  it('offers different heroes, each with a part of gear', () => {
    const offers = rollPick(3, UNITS, SHOP_CONFIG, GEAR_CONFIG, C, Math.random);
    expect(offers).toHaveLength(C.pick.offers);
    expect(new Set(offers.map(({ unitId }) => unitId)).size).toBe(offers.length);
    for (const { gearId } of offers) expect(GEAR_CONFIG.fragments.map(({ id }) => id)).toContain(gearId);
  });

  it('manages with a small pool', () => {
    expect(rollPick(1, UNITS.slice(0, 2), SHOP_CONFIG, GEAR_CONFIG, C, Math.random)).toHaveLength(2);
  });
});

describe('trading a hero in', () => {
  it('brings another of the same price and stars, with the same gear', () => {
    const mine = unit('frost_fox', { star: 2, gear: ['a'] });
    const res = tradeUnit([mine], mine.instanceId, UNITS, SHOP_CONFIG, Math.random)!;
    const [now] = res.roster;
    expect(now!.definitionId).not.toBe('frost_fox');
    expect(UNIT_MAP[now!.definitionId]!.cost).toBe(UNIT_MAP['frost_fox']!.cost);
    expect(now).toMatchObject({ star: 2, gear: ['a'], instanceId: mine.instanceId });
  });

  it('merges when it makes three', () => {
    const cost = UNIT_MAP['frost_fox']!.cost;
    const pool = UNITS.filter((def) => def.cost === cost).filter(({ id }) => ['frost_fox', 'iron_vanguard'].includes(id));
    const roster = [unit('frost_fox'), unit('iron_vanguard', { instanceId: 'a' }), unit('iron_vanguard', { instanceId: 'b' })];
    const res = tradeUnit(roster, 'x_frost_fox', pool, SHOP_CONFIG, () => 0)!;
    expect(res.roster).toHaveLength(1);
    expect(res.roster[0]!.star).toBe(2);
    expect(res.merges).toHaveLength(1);
  });

  it('is not for three-star heroes, nor for those without an equal', () => {
    expect(canTrade(unit('frost_fox', { star: 3 }), UNITS)).toBe(false);
    expect(canTrade(unit('frost_fox'), [UNIT_MAP['frost_fox']!])).toBe(false);
    expect(tradeUnit([unit('frost_fox', { star: 3 })], 'x_frost_fox', UNITS, SHOP_CONFIG, Math.random)).toBeNull();
  });
});
