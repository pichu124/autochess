import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { generateRunStage } from '../core/stageGen';
import { RUN_VARIATION_CONFIG, STAGES, WORLD_EVENTS } from '../data';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

function layout(stageIndex: number, seed: number) {
  return generateRunStage(
    STAGES[stageIndex]!,
    WORLD_EVENTS,
    RUN_VARIATION_CONFIG,
    createSeededRng(seed),
  );
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('createSeededRng', () => {
  it('repeats the same numbers for the same seed', () => {
    const a = createSeededRng(7);
    const b = createSeededRng(7);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(first.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(createSeededRng(8)()).not.toBe(first[0]);
  });
});

describe('generateRunStage', () => {
  it('moves the map around between runs but repeats for one seed', () => {
    expect(layout(0, 1)).toEqual(layout(0, 1));
    const xs = new Set(SEEDS.map((seed) => layout(0, seed).stage.camps[0]!.x));
    expect(xs.size).toBeGreaterThan(100);
  });

  it('keeps ids, enemies and rewards of the stage', () => {
    const { stage } = layout(1, 3);
    const strip = <T extends { x: number; y: number }>(list: T[]) =>
      list.map(({ x: _x, y: _y, ...rest }) => rest);
    expect(strip(stage.camps)).toEqual(strip(STAGES[1]!.camps));
    expect(strip(stage.chests)).toEqual(strip(STAGES[1]!.chests));
    expect(strip(stage.shrines)).toEqual(strip(STAGES[1]!.shrines));
  });

  it.each([0, 1])('never overlaps fights, props or the spawn point on stage %i', (index) => {
    const base = STAGES[index]!;
    for (const seed of SEEDS) {
      const { stage, eventPoints } = layout(index, seed);
      const zones = [...stage.camps, stage.boss];
      const props = [...stage.chests, ...stage.shrines, ...eventPoints];

      zones.forEach((zone, i) => {
        expect(distance(zone, base.spawnPoint)).toBeGreaterThan(zone.aggroRadius + 60);
        for (const other of zones.slice(i + 1)) {
          expect(distance(zone, other)).toBeGreaterThan(zone.aggroRadius + other.aggroRadius);
        }
        for (const prop of props) {
          expect(distance(zone, prop)).toBeGreaterThan(zone.aggroRadius);
        }
      });
      props.forEach((prop, i) => {
        for (const other of props.slice(i + 1)) expect(distance(prop, other)).toBeGreaterThan(90);
      });
      for (const point of [...zones, ...props]) {
        expect(point.x).toBeGreaterThan(40);
        expect(point.x).toBeLessThan(base.mapWidth - 40);
        expect(point.y).toBeGreaterThan(40);
        expect(point.y).toBeLessThan(base.mapHeight - 40);
      }
    }
  });

  it('places different events in one run', () => {
    for (const seed of SEEDS) {
      const { eventPoints } = layout(0, seed);
      expect(eventPoints).toHaveLength(RUN_VARIATION_CONFIG.eventsPerRun);
      expect(new Set(eventPoints.map((p) => p.eventId)).size).toBe(eventPoints.length);
    }
  });
});
