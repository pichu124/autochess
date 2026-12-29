import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { generateRunStage } from '../core/stageGen';
import { fightRoom, flatAt, isDeep, keepWithin, moveTide, pullToward, shoreNear, tideAhead, tideTarget } from '../core/tide';
import type { TideConfig } from '../core/types';
import { COMMANDER_BASE_STATS, ENEMY_MAP, RUN_VARIATION_CONFIG, STAGE_MAP, WORLD_EVENTS } from '../data';

const tide: TideConfig = {
  lowSec: 10,
  highSec: 8,
  turnSec: 2,
  deepFrom: 0.5,
  washPct: 5,
  room: { low: 320, high: 180 },
  bossHoldsPct: 50,
  flats: [{ x: 500, y: 500, rx: 200, ry: 100 }],
  eventSpots: [],
};

describe('the tide', () => {
  it('starts out, comes in and goes out again', () => {
    expect([0, 9.9, 10, 17.9, 18, 28].map((sec) => tideTarget(tide, sec))).toEqual([0, 0, 1, 1, 0, 1]);
  });

  it('tells how long the present state lasts', () => {
    expect(tideAhead(tide, 0)).toBe(10);
    expect(tideAhead(tide, 12)).toBe(6);
    expect(tideAhead(tide, 20)).toBe(8);
  });

  it('turns gradually and stops at the mark', () => {
    expect(moveTide(0, 1, 2, 0.5)).toBeCloseTo(0.25);
    expect(moveTide(0.9, 1, 2, 1)).toBe(1);
    expect(moveTide(0.1, 0, 2, 1)).toBe(0);
    expect(isDeep(tide, 0.49)).toBe(false);
    expect(isDeep(tide, 0.5)).toBe(true);
  });

  it('leaves less room to fight the higher it stands', () => {
    expect(fightRoom(tide, 0)).toBe(320);
    expect(fightRoom(tide, 0.5)).toBe(250);
    expect(fightRoom(tide, 1)).toBe(180);
  });

  it('carries whoever stands in the water to the nearest shore', () => {
    const dry = { x: 100, y: 500 };
    expect(shoreNear(tide.flats, dry)).toBe(dry);
    const out = shoreNear(tide.flats, { x: 600, y: 500 });
    expect(out.y).toBeCloseTo(500);
    expect(out.x).toBeGreaterThanOrEqual(700);
    expect(flatAt(tide.flats, out)).toBeNull();
    expect(flatAt(tide.flats, shoreNear(tide.flats, { x: 500, y: 500 }))).toBeNull();
  });
});

describe('the sunken sea', () => {
  const base = STAGE_MAP['stage_6']!;
  const { flats, room } = base.tide!;

  it('hides treasure on the sea bed, enough to wake what sleeps there', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { stage, eventPoints } = generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed));
      const wet = stage.chests.filter((chest) => flatAt(stage.tide!.flats, chest));
      expect(wet.length, `seed ${seed}`).toBeGreaterThanOrEqual(stage.secret!.goal);
      expect(wet.some(({ locked }) => locked)).toBe(false);
      const dry = [stage.spawnPoint, stage.boss, ...stage.camps, ...stage.shrines, ...eventPoints];
      for (const place of dry) expect(flatAt(stage.tide!.flats, place), `seed ${seed}`).toBeNull();
      expect(eventPoints.length).toBeGreaterThan(0);
    }
  });

  it('is laid out either way round', () => {
    const xs = new Set(Array.from({ length: 20 }, (_, i) => generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(i + 1)).stage.camps[0]!.x));
    expect(xs.size).toBe(2);
  });

  it('keeps pools apart, off the edge of the map and out of the fights', () => {
    for (const flat of flats) {
      expect(flat.x - flat.rx).toBeGreaterThan(40);
      expect(flat.x + flat.rx).toBeLessThan(base.mapWidth - 40);
      for (const spot of [...base.camps, base.boss]) {
        const near = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2).map((a) => Math.hypot(flat.x + Math.cos(a) * flat.rx - spot.x, flat.y + Math.sin(a) * flat.ry - spot.y));
        expect(Math.min(...near), spot.id).toBeGreaterThan(room.high - 50);
      }
      for (const other of flats) if (other !== flat) expect(Math.hypot(other.x - flat.x, other.y - flat.y)).toBeGreaterThan(Math.min(flat.rx, flat.ry) + Math.min(other.rx, other.ry) + 60);
    }
  });

  it('leaves room to step out of the way of the slam at high tide', () => {
    for (const id of [base.boss.archetypeId, base.secret!.bossId]) expect(ENEMY_MAP[id]!.bossConfig!.slamRadius).toBeLessThan(room.high);
  });
});

describe('pulling', () => {
  it('draws toward the middle and stops there', () => {
    expect(pullToward({ x: 100, y: 0 }, { x: 0, y: 0 }, 50, 1)).toEqual({ x: 50, y: 0 });
    expect(pullToward({ x: 10, y: 0 }, { x: 0, y: 0 }, 50, 1)).toEqual({ x: 0, y: 0 });
  });

  it('brings back whoever stands outside the room, a step at a time', () => {
    const inside = { x: 90, y: 0 };
    expect(keepWithin({ x: 0, y: 0 }, 100, inside, 10)).toBe(inside);
    expect(keepWithin({ x: 0, y: 0 }, 100, { x: 150, y: 0 }, 10)).toEqual({ x: 140, y: 0 });
    expect(keepWithin({ x: 0, y: 0 }, 100, { x: 104, y: 0 }, 10)).toEqual({ x: 100, y: 0 });
  });

  it('is what the rulers of the sea do, slowly enough to walk out of', () => {
    for (const id of ['boss_kraken', 'boss_moon_jelly']) {
      const pools = ENEMY_MAP[id]!.bossConfig!.phases!.flatMap(({ abilities }) => abilities).filter((ability) => ability.kind === 'whirlpool');
      expect(pools.length, id).toBeGreaterThan(0);
      for (const ability of pools) if (ability.kind === 'whirlpool') expect(ability.pullPxPerSec).toBeLessThan(COMMANDER_BASE_STATS.moveSpeed * 0.7);
    }
  });
});
