import { describe, expect, it } from 'vitest';
import { edgePoint, guideMarks, type Mark } from '../core/landmarks';
import { layoutPace } from '../core/pacing';
import { createSeededRng } from '../core/rng';
import { generateRunStage } from '../core/stageGen';
import { LANDMARK_CONFIG, RUN_VARIATION_CONFIG, SCENERY_CONFIG, STAGES, WORLD_EVENTS } from '../data';

const { rhythm } = RUN_VARIATION_CONFIG;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const paces = (index: number, candidates: number) =>
  SEEDS.map((seed) => {
    const { stage, eventPoints } = generateRunStage(STAGES[index]!, WORLD_EVENTS, { ...RUN_VARIATION_CONFIG, rhythm: { ...rhythm, candidates } }, createSeededRng(seed));
    return layoutPace(stage, eventPoints, rhythm);
  });
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const OPEN = STAGES.flatMap((stage, i) => (stage.siege ? [] : [i]));

describe('the 40 second rule', () => {
  const at = (x: number, y: number) => ({ x, y });
  const camp = (id: string, foe: string, y: number) => ({ id, ...at(0, y), aggroRadius: 0, enemies: [{ archetypeId: foe, count: 1 }], lootChance: 0 });

  it('measures the time until something of another kind, fights included', () => {
    const stage = { spawnPoint: at(0, 0), camps: [camp('a', 'wolf', -rhythm.speed), camp('b', 'wolf', -2 * rhythm.speed), camp('c', 'golem', -3 * rhythm.speed)], chests: [], shrines: [] };
    // 1 s walk to the wolves; the second wolves are nothing new, so the golems come after two fights and two walks.
    expect(layoutPace(stage, [], rhythm).waits).toEqual([1, 2 * rhythm.fightSec + 2]);
    expect(layoutPace(stage, [], rhythm).repeats).toBe(1);
  });

  it.each(OPEN)('gives something new within 40 seconds most of the time on stage index %i', (index) => {
    const waits = paces(index, rhythm.candidates).flatMap((pace) => pace.waits);
    expect(waits.filter((sec) => sec <= rhythm.everySec).length / waits.length).toBeGreaterThanOrEqual(0.8);
  });

  it('picks a map with a better rhythm than the first one that fits', () => {
    for (const index of [0, 1, 2, 6, 7]) {
      expect(mean(paces(index, rhythm.candidates).map(({ score }) => score))).toBeLessThan(mean(paces(index, 1).map(({ score }) => score)) * 0.75);
    }
  });
});

describe('landmarks', () => {
  const mark = (kind: Mark['kind'], x: number, id = `${kind}_${x}`): Mark => ({ id, kind, x, y: 0 });

  it('always point to the lair, the nearest danger and the nearest safe place', () => {
    const marks = [mark('boss', 3000), mark('camp', 700), mark('camp', 300), mark('chest', 500), mark('shrine', 900), mark('event', 650)];
    expect(guideMarks({ x: 0, y: 0 }, marks).map(({ id }) => id)).toEqual(['boss_3000', 'camp_300', 'chest_500']);
    expect(guideMarks({ x: 0, y: 0 }, [mark('boss', 10)]).map(({ id }) => id)).toEqual(['boss_10']);
  });

  it('put the light on the edge of the view, on the way to what is out of sight', () => {
    const view = { x: 0, y: 0, width: 400, height: 800 };
    const inset = { top: 100, right: 20, bottom: 200, left: 20 };
    expect(edgePoint(view, inset, { x: 200, y: 300 })).toBeNull();
    // Straight up from the middle of the free part.
    expect(edgePoint(view, inset, { x: 200, y: -900 })).toEqual({ x: 200, y: 100 });
    const right = edgePoint(view, inset, { x: 5000, y: 350 })!;
    expect(right.x).toBeCloseTo(380);
    expect(right.y).toBeCloseTo(350);
  });

  it('look different for every kind, and every stage has a lair of its own', () => {
    const { looks } = LANDMARK_CONFIG;
    expect(new Set(Object.values(looks).map(({ color }) => color)).size).toBe(Object.keys(looks).length);
    const lairs = STAGES.map(({ id }) => SCENERY_CONFIG[id]!.lair!.key);
    expect(new Set(lairs).size).toBe(lairs.length);
  });
});
