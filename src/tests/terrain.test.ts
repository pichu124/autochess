import { describe, expect, it } from 'vitest';
import { distanceToPath } from '../core/scenery';
import { createSeededRng } from '../core/rng';
import { generateRunStage } from '../core/stageGen';
import { glide, isOnPatch, placeTerrain, stagePath, terrainAt } from '../core/terrain';
import type { TerrainPatch } from '../core/types';
import { bakedUrl } from '../game/art/baked';
import { RUN_VARIATION_CONFIG, STAGES, TERRAIN_CONFIG, WORLD_EVENTS } from '../data';

const ice: TerrainPatch = { kind: 'ice', x: 100, y: 100, rx: 60, ry: 30 };
const lava: TerrainPatch = { kind: 'lava', x: 130, y: 100, rx: 40, ry: 40 };

describe('terrain patches', () => {
  it('are ellipses', () => {
    expect(isOnPatch(ice, { x: 155, y: 100 })).toBe(true);
    expect(isOnPatch(ice, { x: 100, y: 135 })).toBe(false);
  });

  it('burn rather than slide where they overlap', () => {
    expect(terrainAt([ice, lava], { x: 60, y: 100 })).toBe('ice');
    expect(terrainAt([ice, lava], { x: 130, y: 100 })).toBe('lava');
    expect(terrainAt([ice, lava], { x: 400, y: 400 })).toBeNull();
  });
});

describe('glide', () => {
  const run = (vx: number, wanted: number, seconds: number) => {
    let v = { x: vx, y: 0 };
    for (let t = 0; t < seconds; t += 1 / 60) v = glide(v, { x: wanted, y: 0 }, 1 / 60, TERRAIN_CONFIG.iceGrip);
    return v.x;
  };

  it('keeps moving for a while after the stick is let go, then stops', () => {
    expect(run(200, 0, 0.2)).toBeGreaterThan(90);
    expect(Math.abs(run(200, 0, 4))).toBeLessThan(5);
  });

  it('needs time to turn around, but gets there', () => {
    expect(run(200, -200, 0.1)).toBeGreaterThan(0);
    expect(run(200, -200, 4)).toBeCloseTo(-200, -1);
  });

  it('does not depend on the frame rate', () => {
    const once = glide({ x: 200, y: 0 }, { x: 0, y: 0 }, 0.1, 2);
    const twice = glide(glide({ x: 200, y: 0 }, { x: 0, y: 0 }, 0.05, 2), { x: 0, y: 0 }, 0.05, 2);
    expect(once.x).toBeCloseTo(twice.x);
  });
});

describe('terrain looks', () => {
  it('have a rendered surface each', () => {
    for (const { tile } of Object.values(TERRAIN_CONFIG.looks)) expect(bakedUrl(tile), tile).not.toBeNull();
  });
});

describe('placeTerrain', () => {
  const base = STAGES.find((stage) => stage.terrain?.length)!;

  it('gives the third stage both ice and lava, and the first two none', () => {
    expect(new Set(base.terrain!.map((entry) => entry.kind))).toEqual(new Set(['ice', 'lava']));
    expect(base.index).toBe(3);
    expect(STAGES.slice(0, 2).every((stage) => !stage.terrain?.length)).toBe(true);
  });

  it('keeps lava off the path, the start, and everything the player has to reach', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const run = generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed));
      expect(run.terrain.filter((patch) => patch.kind === 'ice').length).toBeGreaterThanOrEqual(3);
      const pools = run.terrain.filter((patch) => patch.kind === 'lava');
      expect(pools.length).toBeGreaterThanOrEqual(3);
      const goals = [run.stage.spawnPoint, ...run.stage.chests, ...run.stage.shrines, ...run.stage.camps, run.stage.boss, ...run.eventPoints];
      for (const pool of pools) {
        const reach = Math.max(pool.rx, pool.ry);
        expect(distanceToPath(pool, stagePath(run.stage))).toBeGreaterThan(reach);
        for (const goal of goals) expect(isOnPatch(pool, goal)).toBe(false);
      }
    }
  });

  it('is part of the run layout, so the same seed gives the same map', () => {
    const make = () => generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(4)).terrain;
    expect(make()).toEqual(make());
    expect(placeTerrain({ ...base, terrain: undefined }, [], TERRAIN_CONFIG, createSeededRng(1))).toEqual([]);
  });
});
