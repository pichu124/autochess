import { describe, expect, it } from 'vitest';
import { applyQuickRun, quickStage, quickStages } from '../core/quickRun';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState } from '../core/saveManager';
import { generateRunStage } from '../core/stageGen';
import { PROGRESSION_CONFIG, QUICK_CONFIG, RUN_VARIATION_CONFIG, STAGES, WORLD_EVENTS } from '../data';

const small = (index = 0) => quickStage(STAGES[index]!, QUICK_CONFIG);
const variation = { ...RUN_VARIATION_CONFIG, ...QUICK_CONFIG.variation };

describe('a quick run', () => {
  it('takes place on open land the player has cleared', () => {
    expect(quickStages(STAGES, 0)).toEqual([]);
    expect(quickStages(STAGES, 1).map(({ id }) => id)).toEqual(['stage_1']);
    for (const stage of quickStages(STAGES, 99)) expect(stage.siege ?? stage.islands ?? stage.tide).toBeUndefined();
  });

  it('has a small map with three camps, the last ones harder, and the boss', () => {
    for (const base of quickStages(STAGES, 99)) {
      const stage = quickStage(base, QUICK_CONFIG);
      expect(stage.camps).toHaveLength(3);
      expect(stage.camps.at(-1)!.id).toBe(base.camps.at(-1)!.id);
      expect(stage.mapWidth * stage.mapHeight).toBeLessThan(base.mapWidth * base.mapHeight * 0.75);
      expect(stage.secret).toBeUndefined();
      expect(stage.chests.every(({ locked }) => !locked)).toBe(true);
      const ys = stage.camps.map(({ y }) => y);
      expect(ys).toEqual([...ys].sort((a, b) => b - a));
    }
  });

  it('is arranged anew each time, never falling back to the plain layout', () => {
    for (const base of quickStages(STAGES, 99)) {
      const stage = quickStage(base, QUICK_CONFIG);
      const maps = Array.from({ length: 25 }, (_, seed) => generateRunStage(stage, WORLD_EVENTS, variation, createSeededRng(seed + 1)));
      expect(new Set(maps.map((map) => `${map.stage.camps[0]!.x}`)).size).toBeGreaterThan(10);
      expect(maps.filter((map) => map.stage === stage).length).toBeLessThanOrEqual(1);
      for (const { stage: made } of maps) for (const { x, y } of [...made.camps, ...made.chests, ...made.shrines, made.boss]) {
        expect(x > 0 && x < made.mapWidth && y > 0 && y < made.mapHeight).toBe(true);
      }
    }
  });

  it('pays gold and experience but opens nothing', () => {
    const save = { ...createDefaultSaveState(), highestStageCleared: 1 };
    const next = applyQuickRun(save, 80, 90, PROGRESSION_CONFIG);
    expect(next.commander.gold).toBe(save.commander.gold + 80);
    expect(next.commander.exp).toBe(90);
    expect(next).toMatchObject({ highestStageCleared: 1, highestTierCleared: 0 });
  });

  it('starts from the small map only', () => {
    expect(small().spawnPoint.y).toBeLessThan(small().mapHeight);
  });
});
