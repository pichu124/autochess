import { describe, expect, it } from 'vitest';
import { nearestWithin, readGesture, slowFor, standOrder } from '../core/orders';
import { ORDERS_CONFIG } from '../data';

const config = { grabRadius: 30, aimRadius: 50, partRadius: 30, dragPx: 14, holdSec: 0.4, slowScale: 0.25, slowMaxSec: 3, backSec: 5, backGap: 50, hintAtWins: [2] };

describe('nearestWithin', () => {
  const list = [{ x: 0, y: 0, alive: true }, { x: 20, y: 0, alive: true }, { x: 11, y: 0, alive: false }];

  it('finds whoever is closest to the finger, among the living', () => {
    expect(nearestWithin({ x: 12, y: 0 }, list, 30)).toBe(list[1]);
  });

  it('finds nobody out of reach', () => {
    expect(nearestWithin({ x: 100, y: 0 }, list, 30)).toBeNull();
  });
});

describe('readGesture', () => {
  it('is an attack when dragged onto a foe', () => {
    expect(readGesture({ draggedPx: 80, heldSec: 0.2, overFoe: true }, config)).toBe('attack');
  });

  it('is nothing when let go over empty ground', () => {
    expect(readGesture({ draggedPx: 80, heldSec: 2, overFoe: false }, config)).toBeNull();
  });

  it('calls back when held in place, but not on a short tap', () => {
    expect(readGesture({ draggedPx: 3, heldSec: 0.5, overFoe: false }, config)).toBe('back');
    expect(readGesture({ draggedPx: 3, heldSec: 0.1, overFoe: false }, config)).toBeNull();
  });

  it('does not mistake holding a hero who stands next to a foe for an attack', () => {
    expect(readGesture({ draggedPx: 3, heldSec: 0.5, overFoe: true }, config)).toBe('back');
  });
});

describe('slowFor', () => {
  it('slows the fight while aiming, but not for ever', () => {
    expect(slowFor(0.5, config)).toBe(0.25);
    expect(slowFor(3.1, config)).toBe(1);
  });
});

describe('standOrder', () => {
  const foe = { alive: true, isVeiled: false };

  it('keeps an attack until its foe is gone or hidden', () => {
    const order = { kind: 'attack' as const, foe };
    expect(standOrder(order, 1)).toBe(order);
    expect(standOrder({ kind: 'attack', foe: { alive: false, isVeiled: false } }, 1)).toBeNull();
    expect(standOrder({ kind: 'attack', foe: { alive: true, isVeiled: true } }, 1)).toBeNull();
  });

  it('ends a call back after a while', () => {
    const order = standOrder<typeof foe>({ kind: 'back', leftSec: 2 }, 0.5);
    expect(order).toEqual({ kind: 'back', leftSec: 1.5 });
    expect(standOrder(order, 1.6)).toBeNull();
  });
});

it('leaves room for a thumb', () => {
  expect(ORDERS_CONFIG.grabRadius).toBeGreaterThanOrEqual(22);
  expect(ORDERS_CONFIG.aimRadius).toBeGreaterThan(ORDERS_CONFIG.grabRadius);
});
