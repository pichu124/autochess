import type { CurrentsConfig, NatureConfig, SeaCurrent, SnowBank, SnowConfig, StageDefinition, WindWeight } from './types';

interface Point {
  x: number;
  y: number;
}

/** Two heaps of snow above a fight. Each slides through its middle and on to the other side. */
export function placeSnow(centre: Point, { sideX, upY }: SnowConfig): SnowBank[] {
  return [-1, 1].map((side) => ({
    x: centre.x + side * sideX,
    y: centre.y - upY,
    to: { x: centre.x - side * sideX, y: centre.y + upY },
    load: 0,
    state: 'still' as const,
    left: 0,
  }));
}

/** Blows and pushes add up until the snow comes loose. */
export function shakeSnow(bank: SnowBank, load: number, warnSec = 1.1): SnowBank {
  if (bank.state !== 'still' || load <= 0) return bank;
  const next = bank.load + load;
  return next >= 1 ? { ...bank, load: 1, state: 'loose', left: warnSec } : { ...bank, load: next };
}

export function tickSnow(bank: SnowBank, dtSec: number, { againSec, settlePerSec }: SnowConfig): SnowBank {
  if (bank.state === 'still') return bank.load === 0 ? bank : { ...bank, load: Math.max(0, bank.load - settlePerSec * dtSec) };
  const left = bank.left - dtSec;
  if (left > 0) return { ...bank, left };
  return bank.state === 'loose' ? { ...bank, state: 'gone', left: againSec } : { ...bank, state: 'still', load: 0, left: 0 };
}

/** Whether someone stands where the snow comes down. */
export function inLane({ x, y, to }: Pick<SnowBank, 'x' | 'y' | 'to'>, point: Point, width: number): boolean {
  const [dx, dy] = [to.x - x, to.y - y];
  const length = Math.hypot(dx, dy);
  const along = ((point.x - x) * dx + (point.y - y) * dy) / length;
  const beside = Math.abs((point.x - x) * dy - (point.y - y) * dx) / length;
  return along >= -width / 2 && along <= length + width / 2 && beside <= width / 2;
}

/** How far a gust moves somebody sideways. */
export function windStep(gust: number, weight: WindWeight, dtSec: number, { pxPerSec }: NatureConfig['wind']): number {
  return gust * pxPerSec[weight] * dtSec;
}

/** One stream beside every camp, across the way to it. */
export function placeCurrents({ camps, spawnPoint, mapWidth, mapHeight }: Pick<StageDefinition, 'camps' | 'spawnPoint' | 'mapWidth' | 'mapHeight'>, { away, length }: CurrentsConfig, rng: () => number): SeaCurrent[] {
  return camps.map((camp) => {
    let spot = { x: camp.x, y: camp.y };
    for (let i = 0; i < 12; i += 1) {
      const side = rng() * Math.PI * 2;
      const far = away[0] + rng() * (away[1] - away[0]);
      spot = { x: Math.min(mapWidth - 80, Math.max(80, camp.x + Math.cos(side) * far)), y: Math.min(mapHeight - 80, Math.max(80, camp.y + Math.sin(side) * far)) };
      if (Math.hypot(spot.x - spawnPoint.x, spot.y - spawnPoint.y) > length) break;
    }
    // Across the line to the camp, so that it can be ridden round the fight.
    const angle = Math.atan2(spot.y - camp.y, spot.x - camp.x) + (rng() < 0.5 ? 1 : -1) * (Math.PI / 2);
    return { ...spot, angle };
  });
}

/** Where the water carries somebody in a second. */
export function flowAt(currents: readonly SeaCurrent[], point: Point, { length, width, pxPerSec }: CurrentsConfig): Point {
  const flow = { x: 0, y: 0 };
  for (const { x, y, angle } of currents) {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [dx, dy] = [point.x - x, point.y - y];
    const depth = Math.hypot((dx * cos + dy * sin) / (length / 2), (dy * cos - dx * sin) / (width / 2));
    if (depth >= 1) continue;
    const speed = pxPerSec * Math.min(1, (1 - depth) * 2);
    flow.x += cos * speed;
    flow.y += sin * speed;
  }
  return flow;
}
