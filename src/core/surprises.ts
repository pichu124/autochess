import type { BossPart, EquipmentSlot, Rarity, SurpriseConfig } from './types';

/** The better kinds a chest turns into, one after the other. */
export function chestUpgrades({ steps }: SurpriseConfig['chest'], rng: () => number = Math.random): Rarity[] {
  const missed = steps.findIndex(({ chancePct }) => rng() * 100 >= chancePct);
  return steps.slice(0, missed < 0 ? steps.length : missed).map(({ rarity }) => rarity);
}

/** Whether a won camp lets the chest with legs out. */
export function comesRunner({ chancePct }: SurpriseConfig['runner'], cameBefore: boolean, rng: () => number = Math.random): boolean {
  return !cameBefore && rng() * 100 < chancePct;
}

/** What broken parts of a boss add: what it struck with gives weapons, what covered it gives armor. */
export function bonusPartSlots(broken: readonly BossPart[], { chancePct }: SurpriseConfig['bossParts'], rng: () => number = Math.random): Array<{ partId: string; slot: EquipmentSlot }> {
  return broken.filter(() => rng() * 100 < chancePct).map(({ id, stops }) => ({ partId: id, slot: stops ? 'weapon' : 'armor' }));
}

export interface Runner {
  x: number;
  y: number;
  angle: number;
}

const TURNS = 24;
const LOOK_AHEAD = 70;

/** One step away from the hunter, around fights and along the edge of the map. */
export function fleeStep(
  { x, y, angle }: Runner,
  hunter: { x: number; y: number },
  zones: ReadonlyArray<{ x: number; y: number; radius: number }>,
  { width, height, margin }: { width: number; height: number; margin: number },
  speed: number,
  dtSec: number,
): Runner {
  const isFree = (px: number, py: number) =>
    px >= margin && px <= width - margin && py >= margin && py <= height - margin && zones.every((zone) => Math.hypot(px - zone.x, py - zone.y) >= zone.radius);
  const step = speed * dtSec;
  let best: { at: Runner; score: number } | null = null;
  for (let i = 0; i < TURNS; i += 1) {
    const way = angle + (i / TURNS) * Math.PI * 2;
    const [dx, dy] = [Math.cos(way), Math.sin(way)];
    if (!isFree(x + dx * step, y + dy * step)) continue;
    const gap = Math.hypot(x + dx * LOOK_AHEAD - hunter.x, y + dy * LOOK_AHEAD - hunter.y);
    // Rather straight on than back and forth, and not into a corner.
    const score = gap + dx * Math.cos(angle) * 25 + dy * Math.sin(angle) * 25 - (isFree(x + dx * LOOK_AHEAD, y + dy * LOOK_AHEAD) ? 0 : 90);
    if (!best || score > best.score) best = { at: { x: x + dx * step, y: y + dy * step, angle: way }, score };
  }
  return best?.at ?? { x, y, angle };
}
