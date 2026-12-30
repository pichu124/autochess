import { mirrorIslands } from './islands';
import { mirrorCoast } from './tide';
import { placeTerrain } from './terrain';
import { layoutPace } from './pacing';
import { offeredEvents } from './worldEvents';
import type {
  RunStage,
  RunVariationConfig,
  StageDefinition,
  WorldEventDefinition,
  WorldEventPoint,
} from './types';

interface Point {
  x: number;
  y: number;
}

/** Kept free around the gate of a siege. */
const GATE_ROOM = 150;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Draws `count` different entries, weighted. */
function pickWeighted<T extends { weight: number }>(
  entries: readonly T[],
  count: number,
  rng: () => number,
): T[] {
  const pool = [...entries];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    let cursor = rng() * pool.reduce((sum, entry) => sum + entry.weight, 0);
    let index = pool.findIndex((entry) => (cursor -= entry.weight) < 0);
    if (index < 0) index = pool.length - 1;
    picked.push(...pool.splice(index, 1));
  }
  return picked;
}

/** Never the first camp, where the squad is still small. */
function rollEliteCamp(base: StageDefinition, rng: () => number): string | null {
  const camps = base.camps.slice(1);
  if (rng() * 100 >= base.elite.chancePct) return null;
  return camps[Math.floor(rng() * camps.length)]?.id ?? null;
}

function tryLayout(
  base: StageDefinition,
  events: readonly WorldEventDefinition[],
  config: RunVariationConfig,
  rng: () => number,
): RunStage | null {
  const zones: Array<Point & { aggroRadius: number }> = [];
  const props: Point[] = [];

  const randomPoint = (y: number, jitterY: number, margin: number): Point => ({
    x: Math.round(margin + rng() * (base.mapWidth - margin * 2)),
    y: Math.round(
      Math.min(base.mapHeight - margin, Math.max(margin, y + (rng() * 2 - 1) * jitterY)),
    ),
  });

  const search = (make: () => Point, isFree: (point: Point) => boolean): Point | null => {
    for (let i = 0; i < config.triesPerPoint; i += 1) {
      const point = make();
      if (isFree(point)) return point;
    }
    return null;
  };

  const boss = {
    ...base.boss,
    // Whoever holds a gate always fights in front of it.
    x: base.siege ? base.boss.x : Math.round(base.boss.x + (rng() * 2 - 1) * config.bossJitterX),
  };
  zones.push(boss);
  if (base.siege) zones.push({ ...base.siege.gate, aggroRadius: GATE_ROOM });

  const camps: StageDefinition['camps'] = [];
  for (const camp of base.camps) {
    if (base.siege) {
      camps.push(camp);
      continue;
    }
    // Camps keep their rough height on the map so the later ones stay the harder ones.
    const point = search(
      () => randomPoint(camp.y, config.campJitterY, config.campMargin),
      (candidate) =>
        distance(candidate, base.spawnPoint) > camp.aggroRadius + config.spawnClearance &&
        zones.every(
          (zone) =>
            distance(candidate, zone) > camp.aggroRadius + zone.aggroRadius + config.zoneGap,
        ),
    );
    if (!point) return null;
    const placed = { ...camp, ...point };
    zones.push(placed);
    camps.push(placed);
  }

  const placeProp = (make: () => Point): Point | null => {
    const point = search(
      make,
      (candidate) =>
        distance(candidate, base.spawnPoint) > config.spawnClearance &&
        zones.every((zone) => distance(candidate, zone) > zone.aggroRadius + config.propZoneGap) &&
        props.every((prop) => distance(candidate, prop) > config.propGap),
    );
    if (point) props.push(point);
    return point;
  };

  const placeAll = <T extends Point>(entries: readonly T[]): T[] | null => {
    const placed: T[] = [];
    for (const entry of entries) {
      const point = placeProp(() => randomPoint(entry.y, config.propJitterY, config.propMargin));
      if (!point) return null;
      placed.push({ ...entry, ...point });
    }
    return placed;
  };

  const shrines = placeAll(base.shrines);
  const chests = shrines && placeAll(base.chests);
  if (!shrines || !chests) return null;

  const eventPoints: WorldEventPoint[] = [];
  for (const event of pickWeighted(offeredEvents(events), config.eventsPerRun, rng)) {
    const point = placeProp(() =>
      randomPoint(base.mapHeight / 2, base.mapHeight / 2, config.propMargin),
    );
    if (!point) return null;
    eventPoints.push({ id: `event_${event.id}`, eventId: event.id, ...point });
  }

  const stage = { ...base, camps, chests, shrines, boss };
  const eliteCampId = rollEliteCamp(base, rng);
  const terrain = placeTerrain(stage, [...chests, ...shrines, ...eventPoints], config.terrain, rng);
  return { stage, eventPoints, eliteCampId, terrain };
}

/** Islands and coasts are mirrored rather than moved. */
function fixedLayout(base: StageDefinition, events: readonly WorldEventDefinition[], config: RunVariationConfig, rng: () => number): RunStage {
  const stage = base.islands ? mirrorIslands(base, rng) : mirrorCoast(base, rng);
  const picked = pickWeighted(offeredEvents(events), config.eventsPerRun, rng);
  const spots = pickWeighted((stage.islands ?? stage.tide)!.eventSpots.map((spot) => ({ ...spot, weight: 1 })), picked.length, rng);
  const eventPoints = spots.map(({ x, y }, i) => ({ id: `event_${picked[i]!.id}`, eventId: picked[i]!.id, x, y }));
  return { stage, eventPoints, eliteCampId: rollEliteCamp(stage, rng), terrain: [] };
}

function bestPaced(layouts: readonly RunStage[], { rhythm }: RunVariationConfig): RunStage {
  const scored = layouts.map((layout) => ({ layout, score: layoutPace(layout.stage, layout.eventPoints, rhythm).score }));
  return scored.reduce((best, one) => (one.score < best.score ? one : best)).layout;
}

/** Rearranges a stage for one run. Falls back to the hand-made layout if nothing fits. */
export function generateRunStage(
  base: StageDefinition,
  events: readonly WorldEventDefinition[],
  config: RunVariationConfig,
  rng: () => number = Math.random,
): RunStage {
  const { candidates } = config.rhythm;
  if (base.islands || base.tide) {
    return bestPaced(Array.from({ length: candidates }, () => fixedLayout(base, events, config, rng)), config);
  }
  const layouts: RunStage[] = [];
  for (let i = 0; i < config.layoutTries * candidates && layouts.length < candidates; i += 1) {
    const layout = tryLayout(base, events, config, rng);
    if (layout) layouts.push(layout);
    else if (layouts.length === 0 && i >= config.layoutTries) break;
  }
  if (layouts.length > 0) return bestPaced(layouts, config);
  const eliteCampId = rollEliteCamp(base, rng);
  const terrain = placeTerrain(base, [...base.chests, ...base.shrines], config.terrain, rng);
  return { stage: base, eventPoints: [], eliteCampId, terrain };
}

/** How strong a camp is beside the others of its stage. */
export function campStrength(index: number, count: number, [first, last]: [number, number]): number {
  return count < 2 ? first : first + ((last - first) * index) / (count - 1);
}
