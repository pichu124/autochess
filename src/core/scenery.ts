import type { SceneryKind } from './types';

interface Point {
  x: number;
  y: number;
}

export interface PlacedProp extends Point {
  kind: SceneryKind;
  /** Drawn size in world pixels. */
  size: number;
  flip: boolean;
}

export interface ScatterOptions {
  width: number;
  height: number;
  kinds: readonly SceneryKind[];
  /** Places solid props must stay out of. */
  zones: ReadonlyArray<Point & { radius: number }>;
  path: readonly Point[];
  random: () => number;
  /** Where props may stand at all; everywhere when left out. */
  allows?: (spot: Point, kind: SceneryKind) => boolean;
}

const TRIES_PER_PROP = 12;

export function distanceToPath(point: Point, path: readonly Point[]): number {
  let best = Infinity;
  for (let i = 0; i < path.length; i += 1) {
    const a = path[i]!;
    const b = path[i + 1] ?? a;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSq = dx * dx + dy * dy;
    const along = lengthSq > 0 ? ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq : 0;
    const p = Math.min(1, Math.max(0, along));
    best = Math.min(best, Math.hypot(point.x - a.x - dx * p, point.y - a.y - dy * p));
  }
  return best;
}

/** Places props at random. Solid ones keep clear of fights, the path and each other; one that finds no room is left out. */
export function scatterScenery({ width, height, kinds, zones, path, random, allows }: ScatterOptions): PlacedProp[] {
  const placed: PlacedProp[] = [];
  for (const kind of kinds) {
    for (let i = 0; i < kind.count; i += 1) {
      for (let attempt = 0; attempt < TRIES_PER_PROP; attempt += 1) {
        const spot = { x: random() * width, y: random() * height };
        if (allows && !allows(spot, kind)) continue;
        if (kind.solid) {
          if (zones.some((zone) => Math.hypot(spot.x - zone.x, spot.y - zone.y) <= zone.radius)) continue;
          if (distanceToPath(spot, path) < kind.pathGap) continue;
          const crowded = placed.some(
            (other) =>
              other.kind.solid &&
              Math.hypot(spot.x - other.x, spot.y - other.y) < Math.min(kind.gap, other.kind.gap),
          );
          if (crowded) continue;
        }
        placed.push({
          ...spot,
          kind,
          size: kind.size[0] + random() * (kind.size[1] - kind.size[0]),
          flip: random() < 0.5,
        });
        break;
      }
    }
  }
  return placed;
}
