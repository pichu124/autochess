import type { BossHoldConfig } from './types';

interface Point {
  x: number;
  y: number;
}

/** What keeps a newcomer from the boss of an early stage: how many camps of those asked for are cleared. Null lets through. */
export function bossHold(stageId: string, cleared: number, isBeaten: boolean, config: BossHoldConfig): { done: number; need: number } | null {
  if (isBeaten || cleared >= config.camps || !config.stages.includes(stageId)) return null;
  return { done: cleared, need: config.camps };
}

/** The nearest spot outside the ring; `at` itself when it is out already. */
export function stayOutside(at: Point, ring: Point & { radius: number }): Point {
  const [dx, dy] = [at.x - ring.x, at.y - ring.y];
  const distance = Math.hypot(dx, dy);
  if (distance > ring.radius) return at;
  // From the very middle the way out is down, where the player comes from.
  const [ux, uy] = distance === 0 ? [0, 1] : [dx / distance, dy / distance];
  const reach = ring.radius + 1;
  return { x: ring.x + ux * reach, y: ring.y + uy * reach };
}
