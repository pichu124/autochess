import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { canStep, isWhole, rollRoute, stopsOf } from '../core/route';
import { rerollPrice, rerollShop, createInitialShop } from '../core/shop';
import { ROUTE_CONFIG as C, SHOP_CONFIG, STAGES, UNITS } from '../data';

const seeds = Array.from({ length: 60 }, (_, i) => createSeededRng(i + 1));

describe('the map before a run', () => {
  it('has a choice on every rung', () => {
    for (const rng of seeds) {
      const map = rollRoute(C, rng);
      expect(map).toHaveLength(C.rungs);
      for (const rung of map) {
        expect(rung).toHaveLength(C.lanes);
        expect(new Set(rung).size).toBe(C.lanes);
      }
    }
  });

  it('is walked one rung at a time, to a place next to the last', () => {
    expect(canStep([], 0, C)).toBe(true);
    expect(canStep([], 2, C)).toBe(true);
    expect(canStep([0], 1, C)).toBe(true);
    expect(canStep([0], 2, C)).toBe(false);
    expect(canStep([1], C.lanes, C)).toBe(false);
    expect(canStep([1, 1, 1], 1, C)).toBe(false);
    expect(isWhole([1, 1, 1], C)).toBe(true);
    expect(isWhole([1, 1], C)).toBe(false);
  });
});

describe('what the way does to a run', () => {
  const map = [
    ['hard', 'shop', 'rest'],
    ['event', 'hard', 'rest'],
    ['rest', 'hard', 'shop'],
  ] as const;

  it('spreads the stops over the camps of every stage, each at its own', () => {
    for (const { id, camps } of STAGES) {
      const stops = stopsOf(map, [0, 1, 1], camps.length);
      expect(stops.map(({ kind }) => kind)).toEqual(['hard', 'hard', 'hard']);
      expect(new Set(stops.map(({ after }) => after)).size, id).toBe(3);
      for (const { after } of stops) {
        expect(after).toBeGreaterThan(0);
        expect(after).toBeLessThan(camps.length);
      }
    }
  });
});

describe('free offers from the travelling shop', () => {
  it('are used up before anything is paid', () => {
    const shop = { ...createInitialShop(1, UNITS, SHOP_CONFIG), freeRerolls: 1 };
    expect(rerollPrice(shop, SHOP_CONFIG)).toBe(0);
    const res = rerollShop(shop, 0, 1, UNITS, SHOP_CONFIG);
    expect(res).toMatchObject({ ok: true, gold: 0, shop: { freeRerolls: 0 } });
    expect(res.shop.rerolls ?? 0).toBe(0);
    expect(rerollPrice(res.shop, SHOP_CONFIG)).toBe(SHOP_CONFIG.rerollCost);
  });
});
