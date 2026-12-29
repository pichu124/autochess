import type { StageDefinition, TideConfig, TideFlat } from './types';

interface Point {
  x: number;
  y: number;
}

/** How far past the waterline the sea sets people down. */
const BEACH = 1.04;

/** Where the water is heading: 0 out, 1 in. It is out when a run begins. */
export function tideTarget({ lowSec, highSec }: TideConfig, timeSec: number): 0 | 1 {
  return timeSec % (lowSec + highSec) < lowSec ? 0 : 1;
}

/** Seconds until it turns. */
export function tideAhead({ lowSec, highSec }: TideConfig, timeSec: number): number {
  const at = timeSec % (lowSec + highSec);
  return (at < lowSec ? lowSec : lowSec + highSec) - at;
}

export function moveTide(level: number, target: number, turnSec: number, dtSec: number): number {
  const step = dtSec / turnSec;
  return level < target ? Math.min(target, level + step) : Math.max(target, level - step);
}

/** Too deep to stand in. */
export function isDeep({ deepFrom }: TideConfig, level: number): boolean {
  return level >= deepFrom;
}

/** How far from the middle of a fight one can still stand. */
export function fightRoom({ room }: TideConfig, level: number): number {
  return room.low + (room.high - room.low) * level;
}

export function flatAt(flats: readonly TideFlat[], { x, y }: Point): TideFlat | null {
  return flats.find((flat) => Math.hypot((x - flat.x) / flat.rx, (y - flat.y) / flat.ry) <= 1) ?? null;
}

/** The point itself when it is dry, else the shore straight away from the middle of the pool. */
export function shoreNear(flats: readonly TideFlat[], point: Point): Point {
  const flat = flatAt(flats, point);
  if (!flat) return point;
  const [dx, dy] = [(point.x - flat.x) / flat.rx, (point.y - flat.y) / flat.ry];
  const depth = Math.hypot(dx, dy);
  // The middle has no side of its own.
  const [ux, uy] = depth > 0 ? [dx / depth, dy / depth] : [0, 1];
  return { x: flat.x + ux * flat.rx * BEACH, y: flat.y + uy * flat.ry * BEACH };
}

/** One step toward a spot, without going past it. */
export function pullToward(point: Point, to: Point, pxPerSec: number, dtSec: number): Point {
  const away = Math.hypot(to.x - point.x, to.y - point.y);
  const step = pxPerSec * dtSec;
  if (away <= step) return { x: to.x, y: to.y };
  return { x: point.x + ((to.x - point.x) / away) * step, y: point.y + ((to.y - point.y) / away) * step };
}

/** The point itself when it is inside the circle, else at most `step` closer to it. */
export function keepWithin(center: Point, radius: number, point: Point, step: number): Point {
  const away = Math.hypot(point.x - center.x, point.y - center.y);
  return away <= radius ? point : pullToward(point, center, Math.min(step, away - radius), 1);
}

/** Turns the whole coast around on some runs. */
export function mirrorCoast(stage: StageDefinition, rng: () => number): StageDefinition {
  const { tide } = stage;
  if (!tide || rng() < 0.5) return stage;
  const move = <T extends Point>(thing: T): T => ({ ...thing, x: stage.mapWidth - thing.x });
  return {
    ...stage,
    tide: { ...tide, flats: tide.flats.map(move), eventSpots: tide.eventSpots.map(move) },
    camps: stage.camps.map(move),
    chests: stage.chests.map(move),
    shrines: stage.shrines.map(move),
  };
}
