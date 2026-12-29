import type { LavaConfig, StageDefinition } from './types';

interface Point {
  x: number;
  y: number;
}

/** Where the lava lies when the run starts. */
export function startLava({ spawnPoint, lava }: Pick<StageDefinition, 'spawnPoint' | 'lava'>): number {
  return spawnPoint.y + (lava?.startBelow ?? 0);
}

/** The highest the lava comes while people fight around `middleY`. */
export function lavaCeiling(middleY: number, { room, bossRoom }: LavaConfig, isAwake: boolean): number {
  return middleY + (isAwake ? bossRoom : room);
}

export interface LavaPull {
  commanderY: number;
  /** Never higher than this. */
  top: number;
  isFight?: boolean;
  /** The boss has woken the mountain. */
  isAwake?: boolean;
}

/** The new edge of the lava. Smaller is higher; it never sinks again. */
export function riseLava(y: number, runSec: number, dtSec: number, config: LavaConfig, { commanderY, top, isFight = false, isAwake = false }: LavaPull): number {
  if (runSec < config.waitSec || y <= top) return y;
  const speed = isAwake ? config.bossPxPerSec : isFight ? config.fightPxPerSec : config.pxPerSec;
  const next = y - speed * dtSec;
  return Math.max(top, isFight ? next : Math.min(next, commanderY + config.maxBehind));
}

/** Where someone ends up who may not be below the edge, moving at most `step`. */
export function keepAbove<T extends Point>(edgeY: number, point: T, step: number): Point {
  return point.y <= edgeY ? point : { x: point.x, y: Math.max(edgeY, point.y - step) };
}
