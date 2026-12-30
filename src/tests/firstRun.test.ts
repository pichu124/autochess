import { describe, expect, it } from 'vitest';
import { firstRoster, firstStage, isNewcomer, nudge } from '../core/firstRun';
import { createDefaultSaveState } from '../core/saveManager';
import { buyShopUnit, createInitialShop } from '../core/shop';
import { ENEMY_MAP, FIRST_RUN_CONFIG, PROGRESSION_CONFIG, SHOP_CONFIG, STAGES, UNITS, UNIT_MAP } from '../data';

const stage = firstStage(STAGES[0]!, FIRST_RUN_CONFIG);

describe('the first run', () => {
  it('is for whoever has never played', () => {
    const fresh = createDefaultSaveState();
    expect(isNewcomer(fresh)).toBe(true);
    expect(isNewcomer({ ...fresh, tutorialDone: true })).toBe(false);
    expect(isNewcomer({ ...fresh, totalRunsCompleted: 1 })).toBe(false);
    expect(isNewcomer({ ...fresh, highestStageCleared: 1 })).toBe(false);
    expect(isNewcomer({ ...fresh, fightsWon: 1 })).toBe(false);
  });

  it('has its first fight a few steps away, and nothing to search for', () => {
    const first = stage.camps[0]!;
    const steps = Math.hypot(first.x - stage.spawnPoint.x, first.y - stage.spawnPoint.y) - first.aggroRadius;
    expect(steps).toBeGreaterThan(40);
    expect(steps).toBeLessThan(160);
    expect(stage.secret).toBeUndefined();
    expect(stage.chests).toEqual([]);
  });

  it('keeps camps known to the stage, so an interrupted run can go on', () => {
    const known = STAGES[0]!.camps.map(({ id }) => id);
    for (const camp of stage.camps) expect(known).toContain(camp.id);
  });

  it('lets fights happen one at a time', () => {
    const places = [...stage.camps, stage.boss];
    places.slice(1).forEach((place, i) => {
      const before = places[i]!;
      expect(Math.hypot(place.x - before.x, place.y - before.y)).toBeGreaterThan(place.aggroRadius + 100);
    });
    for (const { enemies } of stage.camps) for (const { archetypeId } of enemies) expect(ENEMY_MAP[archetypeId]).toBeDefined();
    expect(ENEMY_MAP[stage.boss.archetypeId]).toBeDefined();
  });

  it('gives a three-star hero for the gold in hand', () => {
    const pool = UNITS.filter(({ id }) => FIRST_RUN_CONFIG.shopUnits.includes(id));
    let shop = createInitialShop(1, pool, SHOP_CONFIG);
    let roster = firstRoster(FIRST_RUN_CONFIG, PROGRESSION_CONFIG.startingMaxSquadSlots);
    let gold = FIRST_RUN_CONFIG.startingGold;
    expect(roster.filter(({ deployed }) => deployed)).toHaveLength(PROGRESSION_CONFIG.startingMaxSquadSlots);
    for (let slotIndex = 0; slotIndex < 3; slotIndex += 1) {
      const bought = buyShopUnit({ shop, slotIndex, gold, roster, unitDefs: UNIT_MAP, shopConfig: SHOP_CONFIG, idGenerator: () => `new_${slotIndex}` });
      expect(bought.ok).toBe(true);
      ({ shop, roster, gold } = bought);
    }
    expect(roster.some(({ star }) => star === 3)).toBe(true);
  });
});

describe('a newcomer who does nothing', () => {
  it('is walked towards the first foes after a while, until they take over', () => {
    const { idleSec } = FIRST_RUN_CONFIG.nudge;
    const still = { x: 0, y: 0 };
    expect(nudge(still, idleSec - 0.1, FIRST_RUN_CONFIG)).toEqual(still);
    expect(nudge(still, idleSec, FIRST_RUN_CONFIG).y).toBeLessThan(0);
    expect(nudge({ x: 1, y: 0 }, idleSec, FIRST_RUN_CONFIG)).toEqual({ x: 1, y: 0 });
  });
});
