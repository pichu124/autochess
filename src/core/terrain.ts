import { distanceToPath } from './scenery';
import type { StageDefinition, TerrainConfig, TerrainKind, TerrainPatch } from './types';

interface Point {
  x: number;
  y: number;
}

export function isOnPatch(patch: TerrainPatch, { x, y }: Point): boolean {
  return ((x - patch.x) / patch.rx) ** 2 + ((y - patch.y) / patch.ry) ** 2 <= 1;
}

/** What is underfoot. Lava wins where patches overlap. */
export function terrainAt(patches: readonly TerrainPatch[], point: Point): TerrainKind | null {
  let found: TerrainKind | null = null;
  for (const patch of patches) {
    if (found === patch.kind || !isOnPatch(patch, point)) continue;
    if (patch.kind === 'lava') return 'lava';
    found = patch.kind;
  }
  return found;
}

/** Moves the present speed toward the wanted one; the lower the grip, the longer the slide. */
export function glide(now: Point, wanted: Point, dtSec: number, gripPerSec: number): Point {
  const keep = Math.exp(-gripPerSec * dtSec);
  return { x: wanted.x + (now.x - wanted.x) * keep, y: wanted.y + (now.y - wanted.y) * keep };
}

/** The trodden way through a stage, from the start past every camp and shrine to the boss. */
export function stagePath({
  spawnPoint,
  camps,
  shrines,
  boss,
  siege,
}: Pick<StageDefinition, 'spawnPoint' | 'camps' | 'shrines' | 'boss' | 'siege'>): Point[] {
  const stops = (siege ? [boss, ...shrines] : [...camps, ...shrines]).sort((a, b) => b.y - a.y);
  // A siege comes down the road from the far end of the map.
  return [spawnPoint, ...stops, siege ? { x: boss.x, y: 0 } : boss];
}

/**
 * Spreads the stage's ice and lava. Lava stays off the path, out of fights and away from whatever the player has to
 * reach; ice only stays away from the start. A patch that finds no room is left out.
 */
export function placeTerrain(
  stage: StageDefinition,
  goals: readonly Point[],
  config: TerrainConfig,
  rng: () => number,
): TerrainPatch[] {
  const path = stagePath(stage);
  const fights = [...stage.camps, stage.boss];
  const patches: TerrainPatch[] = [];
  for (const { kind, count, size } of stage.terrain ?? []) {
    for (let i = 0; i < count; i += 1) {
      for (let attempt = 0; attempt < config.triesPerPatch; attempt += 1) {
        const rx = size[0] + rng() * (size[1] - size[0]);
        const ry = rx * (config.flatness[0] + rng() * (config.flatness[1] - config.flatness[0]));
        const patch: TerrainPatch = {
          kind,
          rx: Math.round(rx),
          ry: Math.round(ry),
          x: Math.round(rx + rng() * (stage.mapWidth - rx * 2)),
          y: Math.round(ry + rng() * (stage.mapHeight - ry * 2)),
        };
        const near = (point: Point, room: number) => Math.hypot(point.x - patch.x, point.y - patch.y) < rx + room;
        if (near(stage.spawnPoint, config.spawnRoom)) continue;
        if (patches.some((other) => near(other, other.rx * config.patchGap))) continue;
        if (kind === 'lava') {
          if (distanceToPath(patch, path) < rx + config.lavaPathRoom) continue;
          if (goals.some((goal) => near(goal, config.lavaGoalRoom))) continue;
          if (fights.some((fight) => near(fight, fight.aggroRadius))) continue;
        }
        patches.push(patch);
        break;
      }
    }
  }
  return patches;
}
