import { describe, expect, it } from 'vitest';
import { Ground, placeGround } from '../core/ground';
import { createSeededRng } from '../core/rng';
import { GROUND_CONFIG, STAGES } from '../data';

const { cell } = GROUND_CONFIG;
const at = (column: number, row = 0) => ({ x: (column + 0.5) * cell, y: (row + 0.5) * cell });
const row = (length: number) => Array.from({ length }, (_, column) => ({ column, row: 0 }));
const calm = { wind: { x: 0, y: 0 }, isRain: false };
const ground = (grass = 0, water = 0) => new Ground(GROUND_CONFIG, [...row(grass).map((spot) => ({ ...spot, kind: 'grass' as const })), ...row(water).map((spot) => ({ ...spot, kind: 'water' as const }))]);
const run = (what: Ground, seconds: number, air = calm, rng: () => number = createSeededRng(3)) => {
  const lit = [];
  for (let i = 0; i < seconds * 10; i += 1) lit.push(...what.tick(0.1, air, rng));
  return lit;
};

describe('fire', () => {
  it('lights grass and nothing else', () => {
    const field = ground(1);
    field.touch('fire', at(0), 10);
    field.touch('fire', at(5), 10);
    expect(field.at(at(0))).toBe('fire');
    expect(field.at(at(5))).toBeNull();
  });

  it('runs along the grass, tells what it lights, and leaves ash that does not burn', () => {
    const field = ground(6);
    field.touch('fire', at(0), 10);
    expect(run(field, 40, calm, () => 0).length).toBe(5);
    expect(field.at(at(5))).toBe('ash');
    field.touch('fire', at(5), 10);
    expect(field.at(at(5))).toBe('ash');
  });

  it('goes with the wind', () => {
    const reach = (x: number) => {
      let cells = 0;
      for (let seed = 1; seed <= 60; seed += 1) {
        const field = ground(12);
        field.touch('fire', at(0), 10);
        cells += run(field, 3, { wind: { x, y: 0 }, isRain: false }, createSeededRng(seed)).length;
      }
      return cells;
    };
    expect(reach(1)).toBeGreaterThan(reach(0) * 1.3);
    expect(reach(-1)).toBeLessThan(reach(0));
  });

  it('dies in the rain', () => {
    const field = ground(6);
    field.touch('fire', at(0), 10);
    expect(run(field, 5, { ...calm, isRain: true })).toEqual([]);
    expect(field.at(at(0))).toBe('ash');
    expect(field.at(at(1))).toBe('grass');
  });
});

describe('water and ice', () => {
  it('ice puts out fire and leaves a puddle that dries', () => {
    const field = ground(1);
    field.touch('fire', at(0), 10);
    field.touch('ice', at(0), 10);
    expect(field.at(at(0))).toBe('water');
    run(field, GROUND_CONFIG.puddleSec + 1);
    expect(field.at(at(0))).toBeNull();
  });

  it('water freezes over, melts again, and fire melts it at once', () => {
    const pond = ground(0, 1);
    pond.touch('ice', at(0), 10);
    expect(pond.at(at(0))).toBe('ice');
    run(pond, GROUND_CONFIG.iceSec + 1);
    expect(pond.at(at(0))).toBe('water');
    pond.touch('ice', at(0), 10);
    pond.touch('fire', at(0), 10);
    expect(pond.at(at(0))).toBe('water');
    run(pond, 100);
    expect(pond.at(at(0))).toBe('water');
  });

  it('lightning runs through the whole pond, and only that one', () => {
    const pond = new Ground(GROUND_CONFIG, [...row(5).map((spot) => ({ ...spot, kind: 'water' as const })), { column: 8, row: 0, kind: 'water' }]);
    const struck = pond.touch('lightning', at(0), 10);
    expect(struck).toHaveLength(5);
    expect(pond.isStruck(struck, at(4))).toBe(true);
    expect(pond.isStruck(struck, at(8))).toBe(false);
    expect(ground(3).touch('lightning', at(0), 10)).toEqual([]);
  });
});

it('tells which cells look different since it was last asked', () => {
  const field = ground(3);
  expect(field.takeChanges()).toEqual([]);
  field.touch('fire', at(1), 10);
  expect(field.takeChanges()).toEqual([{ column: 1, row: 0 }]);
  expect(field.takeChanges()).toEqual([]);
});

describe('the lay of the land', () => {
  const stages = STAGES.filter(({ id }) => GROUND_CONFIG.stages[id]);

  it('covers the first stage', () => expect(stages.map(({ id }) => id)).toContain('stage_1'));

  it.each(stages.map((stage) => [stage.id, stage] as const))('%s: the same seed gives the same ground, clear of the start', (id, stage) => {
    const lay = (seed: number) => placeGround(stage, [], GROUND_CONFIG, createSeededRng(seed));
    expect(lay(4)).toEqual(lay(4));
    for (let seed = 1; seed <= 30; seed += 1) {
      const cells = lay(seed);
      expect(cells.length, id).toBeGreaterThan(20);
      expect(new Set(cells.map(({ column, row: r }) => `${column},${r}`)).size).toBe(cells.length);
      for (const { column, row: r } of cells) {
        const { x, y } = at(column, r);
        expect(x > 0 && x < stage.mapWidth && y > 0 && y < stage.mapHeight).toBe(true);
        expect(Math.hypot(x - stage.spawnPoint.x, y - stage.spawnPoint.y)).toBeGreaterThan(100);
      }
    }
  });
});
