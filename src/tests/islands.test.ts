import { describe, expect, it } from 'vitest';
import { closedBy, groundNear, isOnGround, islandAt, mirrorIslands, openIslands, secretIsland } from '../core/islands';
import { createSeededRng } from '../core/rng';
import type { IslandLayout, StageDefinition } from '../core/types';
import { gustAt, missesInWind } from '../core/wind';

/** a -> (b or c) -> d, going up. */
const layout: IslandLayout = {
  bridgeWidth: 60,
  islands: [
    { id: 'a', x: 500, y: 1000, rx: 100, ry: 80 },
    { id: 'b', x: 200, y: 600, rx: 100, ry: 80 },
    { id: 'c', x: 800, y: 600, rx: 100, ry: 80 },
    { id: 'd', x: 500, y: 200, rx: 100, ry: 80 },
  ],
  bridges: [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd']],
  forks: [{ routes: [['b'], ['c']] }],
  eventSpots: [],
};

describe('islands in the sky', () => {
  it('carry whoever stands on them or on a bridge', () => {
    expect(isOnGround(layout, { x: 500, y: 1000 })).toBe(true);
    expect(isOnGround(layout, { x: 350, y: 800 })).toBe(true);
    expect(isOnGround(layout, { x: 500, y: 600 })).toBe(false);
    expect(islandAt(layout, { x: 230, y: 610 })?.id).toBe('b');
    expect(islandAt(layout, { x: 350, y: 800 })).toBeNull();
  });

  it('stop whoever would step off at the edge', () => {
    expect(groundNear(layout, { x: 520, y: 1010 })).toEqual({ x: 520, y: 1010 });
    const back = groundNear(layout, { x: 500, y: 1200 });
    expect(back.x).toBeCloseTo(500);
    expect(back.y).toBeCloseTo(1080);
    const onBridge = groundNear(layout, { x: 380, y: 860 });
    expect(isOnGround(layout, onBridge)).toBe(true);
  });

  it('lose the other way once one is chosen', () => {
    expect(closedBy(layout, 'a')).toEqual([]);
    expect(closedBy(layout, 'd')).toEqual([]);
    expect(closedBy(layout, 'b')).toEqual(['c']);
    const open = openIslands(layout, ['c']);
    expect(open.islands.map(({ id }) => id)).toEqual(['a', 'b', 'd']);
    expect(open.bridges).toEqual([['a', 'b'], ['b', 'd']]);
    expect(isOnGround(open, { x: 800, y: 600 })).toBe(false);
  });

  it('may swap the sides of a fork, with everything on them', () => {
    const stage = {
      mapWidth: 1000,
      islands: { ...layout, eventSpots: [{ x: 210, y: 600 }] },
      camps: [{ id: 'k', x: 200, y: 600 }],
      chests: [{ id: 'h', x: 780, y: 620 }],
      shrines: [{ id: 's', x: 500, y: 1020 }],
    } as unknown as StageDefinition;
    const swapped = mirrorIslands(stage, () => 0);
    expect(swapped.camps[0]!.x).toBe(800);
    expect(swapped.chests[0]!.x).toBe(220);
    expect(swapped.shrines[0]!.x).toBe(500);
    expect(swapped.islands!.eventSpots[0]!.x).toBe(790);
    expect(swapped.islands!.islands.map(({ x }) => x)).toEqual([500, 800, 200, 500]);
    expect(mirrorIslands(stage, () => 0.9)).toEqual(stage);
  });

  it('give a hidden boss a free island near the player', () => {
    const at = secretIsland(layout, { x: 500, y: 200 }, [{ x: 200, y: 600 }, { x: 500, y: 200 }]);
    expect(at).toEqual({ x: 800, y: 600 });
  });
});

describe('wind', () => {
  const wind = { calmSec: 6, gustSec: 4, missPct: 60, fullRange: 300, driftPx: 80 };

  it('comes in gusts from changing sides', () => {
    expect(gustAt(wind, 3)).toBe(0);
    expect(gustAt(wind, 7)).toBe(1);
    expect(gustAt(wind, 13)).toBe(0);
    expect(gustAt(wind, 17)).toBe(-1);
    expect(gustAt(undefined, 7)).toBe(0);
  });

  it('spoils long shots more than short ones', () => {
    expect(missesInWind(wind, 1, 300, () => 0.59)).toBe(true);
    expect(missesInWind(wind, 1, 300, () => 0.61)).toBe(false);
    expect(missesInWind(wind, 1, 100, () => 0.3)).toBe(false);
    expect(missesInWind(wind, 0, 300, () => 0)).toBe(false);
  });
});

describe('the city above the clouds', async () => {
  const { STAGE_MAP, RUN_VARIATION_CONFIG, WORLD_EVENTS } = await import('../data');
  const { generateRunStage } = await import('../core/stageGen');
  const base = STAGE_MAP['stage_5']!;

  it('keeps everything on solid ground, whichever way it is laid out', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const { stage, eventPoints, terrain } = generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed));
      const places = [stage.spawnPoint, stage.boss, ...stage.camps, ...stage.chests, ...stage.shrines, ...eventPoints];
      for (const place of places) expect(islandAt(stage.islands!, place), `seed ${seed}`).not.toBeNull();
      expect(eventPoints.length).toBeGreaterThan(0);
      expect(terrain).toEqual([]);
    }
  });

  it('puts one risky camp on one side of every fork, with more to gain', () => {
    const { forks, islands } = base.islands!;
    expect(forks.length).toBeGreaterThan(1);
    for (const { routes } of forks) {
      const gold = routes.map((ids) => {
        const on = <T extends { x: number; y: number }>(list: T[]) => list.filter((it) => ids.includes(islandAt(base.islands!, it)?.id ?? ''));
        return { risky: on(base.camps).filter((camp) => camp.risky).length, gold: on(base.chests).reduce((sum, chest) => sum + chest.gold, 0) };
      });
      expect(gold.filter(({ risky }) => risky === 1)).toHaveLength(1);
      const [hard, easy] = gold[0]!.risky ? gold : [...gold].reverse();
      expect(hard!.gold).toBeGreaterThan(easy!.gold);
    }
    expect(new Set(islands.map(({ id }) => id)).size).toBe(islands.length);
  });

  it('can always be walked from the start to the boss, by any choice of ways', () => {
    const { forks } = base.islands!;
    const choices = forks.reduce<string[][]>((all, { routes }) => all.flatMap((closed) => routes.map((ids) => [...closed, ...ids])), [[]]);
    for (const closed of choices) {
      const open = openIslands(base.islands!, closed);
      const seen = new Set([islandAt(open, base.spawnPoint)!.id]);
      for (let i = 0; i < open.bridges.length; i += 1) for (const [a, b] of open.bridges) if (seen.has(a) || seen.has(b)) seen.add(a).add(b);
      expect(seen.has(islandAt(open, base.boss)!.id)).toBe(true);
    }
  });
});
