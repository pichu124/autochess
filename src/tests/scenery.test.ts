import { describe, expect, it } from 'vitest';
import { distanceToPath, scatterScenery } from '../core/scenery';
import { createSeededRng } from '../core/rng';
import { SCENERY_CONFIG, STAGES } from '../data';
import { ASSET_MANIFEST_MAP } from '../game/textures/assetManifest';

describe('distanceToPath', () => {
  const path = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }];
  it('measures to the nearest stretch of the path', () => {
    expect(distanceToPath({ x: 50, y: 30 }, path)).toBeCloseTo(30);
    expect(distanceToPath({ x: 130, y: 50 }, path)).toBeCloseTo(30);
    expect(distanceToPath({ x: -30, y: -40 }, path)).toBeCloseTo(50);
  });
});

describe('scatterScenery', () => {
  const stage = STAGES[0]!;
  const zones = [
    ...stage.camps.map((c) => ({ x: c.x, y: c.y, radius: c.aggroRadius })),
    { x: stage.boss.x, y: stage.boss.y, radius: stage.boss.aggroRadius },
  ];
  const path = [stage.spawnPoint, ...stage.camps, stage.boss];
  const place = (seed: number) =>
    scatterScenery({ width: stage.mapWidth, height: stage.mapHeight, kinds: SCENERY_CONFIG[stage.id]!.props, zones, path, random: createSeededRng(seed) });

  it('keeps solid props off fights and paths, and inside the map', () => {
    const props = place(7);
    expect(props.length).toBeGreaterThan(60);
    for (const prop of props) {
      expect(prop.x).toBeGreaterThanOrEqual(0);
      expect(prop.x).toBeLessThanOrEqual(stage.mapWidth);
      expect(prop.y).toBeLessThanOrEqual(stage.mapHeight);
      if (!prop.kind.solid) continue;
      expect(distanceToPath(prop, path)).toBeGreaterThanOrEqual(prop.kind.pathGap);
      for (const zone of zones) expect(Math.hypot(prop.x - zone.x, prop.y - zone.y)).toBeGreaterThan(zone.radius);
    }
  });

  it('keeps solid props apart from each other', () => {
    const solid = place(11).filter((prop) => prop.kind.solid);
    solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => {
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(Math.min(a.kind.gap, b.kind.gap));
    }));
  });

  it('gives the same map for the same seed', () => {
    expect(place(3)).toEqual(place(3));
    expect(place(3)).not.toEqual(place(4));
  });
});

describe('scenery data', () => {
  it('covers every stage with drawings that exist', () => {
    for (const stage of STAGES) {
      const scenery = SCENERY_CONFIG[stage.id];
      expect(scenery, stage.id).toBeDefined();
      for (const kind of scenery!.props) expect(ASSET_MANIFEST_MAP[kind.key], kind.key).toBeDefined();
    }
  });
});
