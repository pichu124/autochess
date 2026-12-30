import type { RouteConfig, RouteKind, RouteMap, RouteStop } from './types';

/** Places to pass on the way to the boss, rung by rung. No rung offers the same thing twice. */
export function rollRoute({ rungs, lanes, weights }: RouteConfig, rng: () => number): RouteMap {
  return Array.from({ length: rungs }, () => {
    const left = Object.entries(weights) as Array<[RouteKind, number]>;
    return Array.from({ length: lanes }, () => {
      let at = rng() * left.reduce((sum, [, weight]) => sum + weight, 0);
      const found = left.findIndex(([, weight]) => (at -= weight) < 0);
      return left.splice(Math.max(0, found), 1)[0]![0];
    });
  });
}

/** `path` holds the lane taken on each rung so far. */
export function canStep(path: readonly number[], lane: number, { rungs, lanes }: Pick<RouteConfig, 'rungs' | 'lanes'>): boolean {
  if (path.length >= rungs || lane < 0 || lane >= lanes) return false;
  const last = path.at(-1);
  return last === undefined || Math.abs(last - lane) <= 1;
}

export function isWhole(path: readonly number[], { rungs }: Pick<RouteConfig, 'rungs'>): boolean {
  return path.length === rungs;
}

/** Where in the run each chosen place comes. */
export function stopsOf(map: RouteMap, path: readonly number[], camps: number): RouteStop[] {
  return path.map((lane, rung) => ({ kind: map[rung]![lane]!, after: Math.round(((rung + 1) * camps) / (map.length + 1)) }));
}
