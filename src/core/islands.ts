import type { Island, IslandLayout, StageDefinition } from './types';

interface Point {
  x: number;
  y: number;
}

/** 1 at the shore, less inside. */
const depthIn = ({ x, y, rx, ry }: Island, point: Point): number => Math.hypot((point.x - x) / rx, (point.y - y) / ry);

export function islandAt(layout: IslandLayout, point: Point): Island | null {
  return layout.islands.find((island) => depthIn(island, point) <= 1) ?? null;
}

/** The middle lines of the bridges. */
export function bridgeLines({ islands, bridges }: IslandLayout): Array<[Island, Island]> {
  const find = (id: string) => islands.find((island) => island.id === id)!;
  return bridges.map(([a, b]) => [find(a), find(b)]);
}

function onLine(point: Point, a: Point, b: Point): Point {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const along = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
  return { x: a.x + dx * along, y: a.y + dy * along };
}

/** The point itself when it has ground under it, else the nearest edge. */
export function groundNear(layout: IslandLayout, point: Point): Point {
  let best = point;
  let bestGap = Infinity;
  const offer = (at: Point) => {
    const gap = Math.hypot(at.x - point.x, at.y - point.y);
    if (gap < bestGap) [best, bestGap] = [at, gap];
  };
  for (const island of layout.islands) {
    const depth = depthIn(island, point);
    if (depth <= 1) return point;
    offer({ x: island.x + (point.x - island.x) / depth, y: island.y + (point.y - island.y) / depth });
  }
  const half = layout.bridgeWidth / 2;
  for (const [a, b] of bridgeLines(layout)) {
    const middle = onLine(point, a, b);
    const away = Math.hypot(point.x - middle.x, point.y - middle.y);
    if (away <= half) return point;
    offer({ x: middle.x + ((point.x - middle.x) / away) * half, y: middle.y + ((point.y - middle.y) / away) * half });
  }
  return best;
}

export function isOnGround(layout: IslandLayout, point: Point): boolean {
  return groundNear(layout, point) === point;
}

/** The islands that can no longer be reached once this one is entered. */
export function closedBy({ forks }: IslandLayout, islandId: string): string[] {
  const fork = forks.find(({ routes }) => routes.some((route) => route.includes(islandId)));
  return fork ? fork.routes.filter((route) => !route.includes(islandId)).flat() : [];
}

/** What is left when some islands are gone, with their bridges. */
export function openIslands(layout: IslandLayout, closed: readonly string[]): IslandLayout {
  if (closed.length === 0) return layout;
  return {
    ...layout,
    islands: layout.islands.filter(({ id }) => !closed.includes(id)),
    bridges: layout.bridges.filter((ends) => !ends.some((id) => closed.includes(id))),
  };
}

/** Swaps left and right of some forks, so that nobody learns the way by heart. */
export function mirrorIslands(stage: StageDefinition, rng: () => number): StageDefinition {
  const layout = stage.islands;
  if (!layout) return stage;
  const swapped = layout.forks.filter(() => rng() < 0.5).flatMap(({ routes }) => routes.flat());
  const move = <T extends Point>(thing: T): T =>
    swapped.includes(islandAt(layout, thing)?.id ?? '') ? { ...thing, x: stage.mapWidth - thing.x } : thing;
  return {
    ...stage,
    islands: { ...layout, islands: layout.islands.map(move), eventSpots: layout.eventSpots.map(move) },
    camps: stage.camps.map(move),
    chests: stage.chests.map(move),
    shrines: stage.shrines.map(move),
  };
}

/** The middle of the nearest island with nothing in `taken` on it. */
export function secretIsland(layout: IslandLayout, from: Point, taken: readonly Point[]): Point {
  const away = (at: Point) => Math.hypot(at.x - from.x, at.y - from.y);
  const free = layout.islands.filter((island) => !taken.some((point) => depthIn(island, point) <= 1));
  const { x, y } = [...(free.length > 0 ? free : layout.islands)].sort((a, b) => away(a) - away(b))[0]!;
  return { x, y };
}
