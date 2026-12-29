import { describe, expect, it } from 'vitest';
import { keepAbove, lavaCeiling, riseLava, startLava } from '../core/volcano';
import type { BossAbility, LavaConfig } from '../core/types';
import { ENEMY_MAP, STAGE_MAP } from '../data';

const stage = STAGE_MAP['stage_8']!;
const lava = stage.lava!;
const plain: LavaConfig = { waitSec: 10, pxPerSec: 20, fightPxPerSec: 5, startBelow: 300, maxBehind: 800, room: 150, bossRoom: 90, bossWakesPct: 50, bossPxPerSec: 40, stopBelowBoss: 300, burnPct: 6, hotPx: 200 };

describe('riseLava', () => {
  const idle = { commanderY: 2000, top: 600 };

  it('waits a little, then climbs', () => {
    expect(riseLava(2700, 5, 1, plain, idle)).toBe(2700);
    expect(riseLava(2700, 11, 1, plain, idle)).toBe(2680);
  });

  it('never falls far behind whoever hurries ahead', () => {
    expect(riseLava(2700, 11, 1, plain, { commanderY: 1000, top: 600 })).toBe(1800);
    expect(riseLava(2700, 5, 1, plain, { commanderY: 1000, top: 600 }), 'still asleep').toBe(2700);
  });

  it('stops below the ledge of the boss, and never sinks', () => {
    expect(riseLava(610, 99, 1, plain, { commanderY: 300, top: 600 })).toBe(600);
    expect(riseLava(500, 99, 1, plain, idle)).toBe(500);
  });
});

describe('lavaCeiling', () => {
  it('leaves room in a fight, and less once the boss wakes the mountain', () => {
    expect(lavaCeiling(1000, plain, false)).toBe(1150);
    expect(lavaCeiling(1000, plain, true)).toBe(1090);
  });

  it('is slower in a fight', () => {
    expect(riseLava(1500, 99, 1, plain, { commanderY: 1000, top: 1150, isFight: true })).toBe(1495);
    expect(riseLava(1500, 99, 1, plain, { commanderY: 1000, top: 1090, isFight: true, isAwake: true })).toBe(1460);
  });
});

it('pushes people up to the rim, a step at a time', () => {
  expect(keepAbove(1000, { x: 5, y: 900 }, 40)).toEqual({ x: 5, y: 900 });
  expect(keepAbove(1000, { x: 5, y: 1010 }, 40)).toEqual({ x: 5, y: 1000 });
  expect(keepAbove(1000, { x: 5, y: 1100 }, 40)).toEqual({ x: 5, y: 1060 });
});

describe('the sleeping volcano', () => {
  it('starts with the lava out of sight, and leaves the boss dry ground', () => {
    expect(startLava(stage)).toBeGreaterThan(stage.spawnPoint.y + 200);
    expect(stage.boss.y + lava.stopBelowBoss).toBeGreaterThan(stage.boss.y + lava.room);
  });

  it('gives time to beat every camp without hurry, but not to rest', () => {
    // A minute per camp on the way up, fights included.
    const climb = stage.spawnPoint.y - stage.boss.y;
    expect(climb / lava.pxPerSec).toBeGreaterThan(110);
    expect(climb / lava.pxPerSec).toBeLessThan(420);
  });

  it('is home to those who do not mind the heat', () => {
    const foes = new Set([...stage.camps.flatMap(({ enemies }) => enemies.map(({ archetypeId }) => archetypeId)), stage.boss.archetypeId]);
    for (const id of foes) expect(ENEMY_MAP[id]!.lavaProof, id).toBe(true);
    const abilities: BossAbility[] = ENEMY_MAP[stage.boss.archetypeId]!.bossConfig!.phases!.flatMap((phase) => phase.abilities);
    expect(abilities.some(({ kind }) => kind === 'eruption')).toBe(true);
  });
});
