import type { OrdersConfig, UnitOrder } from './types';

interface Point {
  x: number;
  y: number;
}

/** Whoever living is closest to a point and within reach of it. */
export function nearestWithin<T extends Point & { alive: boolean }>(at: Point, all: readonly T[], radius: number): T | null {
  let best: T | null = null;
  let bestDistance = radius;
  for (const one of all) {
    const distance = Math.hypot(one.x - at.x, one.y - at.y);
    if (!one.alive || distance > bestDistance) continue;
    best = one;
    bestDistance = distance;
  }
  return best;
}

/** What a finger that went down on a hero meant once it lets go. */
export function readGesture(
  { draggedPx, heldSec, overFoe }: { draggedPx: number; heldSec: number; overFoe: boolean },
  { dragPx, holdSec }: OrdersConfig,
): UnitOrder<unknown>['kind'] | null {
  if (draggedPx >= dragPx) return overFoe ? 'attack' : null;
  return heldSec >= holdSec ? 'back' : null;
}

/** Speed of the fight while a finger aims. */
export function slowFor(heldSec: number, { slowScale, slowMaxSec }: OrdersConfig): number {
  return heldSec < slowMaxSec ? slowScale : 1;
}

/** The order a moment later, or null once it is done. */
export function standOrder<Foe extends { alive: boolean; isVeiled: boolean }>(order: UnitOrder<Foe> | null, dtSec: number): UnitOrder<Foe> | null {
  if (!order) return null;
  if (order.kind === 'attack') return order.foe.alive && !order.foe.isVeiled ? order : null;
  const leftSec = order.leftSec - dtSec;
  return leftSec > 0 ? { ...order, leftSec } : null;
}
