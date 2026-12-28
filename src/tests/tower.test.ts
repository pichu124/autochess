import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { applyTowerFloor, buildTowerFloor, prizeGold, rollDoor, slotsAfterFloor, towerFloorReward } from '../core/tower';
import { ENEMY_MAP, PROGRESSION_CONFIG, STAGES, STAGE_MAP, SCENERY_CONFIG, TOWER_CONFIG, TOWER_STAGE, vi as texts } from '../data';

const build = (floor: number, seed = 1) => buildTowerFloor(floor, TOWER_CONFIG, createSeededRng(seed));
const cost = (id: string) => TOWER_CONFIG.pool.find((entry) => entry.archetypeId === id)!.cost;

describe('tower floors', () => {
  it('spend no more than their budget, and stay small enough to fit the arena', () => {
    for (let floor = 1; floor <= 60; floor += 1) {
      const { enemies, bossId } = build(floor, floor);
      if (bossId) continue;
      const spent = enemies.reduce((sum, entry) => sum + entry.count * cost(entry.archetypeId), 0);
      const count = enemies.reduce((sum, entry) => sum + entry.count, 0);
      expect(count, `floor ${floor}`).toBeGreaterThan(0);
      expect(count).toBeLessThanOrEqual(TOWER_CONFIG.maxEnemies);
      expect(spent).toBeLessThanOrEqual(TOWER_CONFIG.baseBudget + TOWER_CONFIG.budgetPerFloor * floor);
    }
  });

  it('only use monsters that have been introduced', () => {
    for (let seed = 1; seed < 40; seed += 1) {
      for (const { archetypeId } of build(1, seed).enemies) {
        expect(TOWER_CONFIG.pool.find((entry) => entry.archetypeId === archetypeId)!.minFloor).toBe(1);
      }
    }
    for (const { archetypeId } of TOWER_CONFIG.pool) expect(ENEMY_MAP[archetypeId], archetypeId).toBeDefined();
  });

  it('have a boss every few floors, taking turns', () => {
    const { bossEvery, bosses } = TOWER_CONFIG;
    expect(build(bossEvery - 1).bossId).toBeNull();
    const met = bosses.map((_, i) => build(bossEvery * (i + 1)).bossId);
    expect(met).toEqual(bosses);
    expect(build(bossEvery * (bosses.length + 1)).bossId).toBe(bosses[0]);
    for (const id of bosses) expect(ENEMY_MAP[id]?.role).toBe('boss');
  });

  it('get harder and pay more on every floor', () => {
    const plain = [1, 2, 3, 6, 11, 21, 31, 51].map((floor) => build(floor).statScale);
    expect(plain).toEqual([...plain].sort((a, b) => a - b));
    expect(new Set(plain).size).toBe(plain.length);
    expect(towerFloorReward(9, TOWER_CONFIG).gold).toBeGreaterThan(towerFloorReward(8, TOWER_CONFIG).gold);
    expect(towerFloorReward(10, TOWER_CONFIG).gold).toBeGreaterThan(towerFloorReward(11, TOWER_CONFIG).gold);
  });
});

describe('squad slots', () => {
  it('grow by one every few floors, up to the usual cap', () => {
    const { slotEvery } = TOWER_CONFIG;
    const cap = PROGRESSION_CONFIG.maxSquadSlotsCap;
    expect(slotsAfterFloor(slotEvery - 1, 3, TOWER_CONFIG, PROGRESSION_CONFIG)).toBe(3);
    expect(slotsAfterFloor(slotEvery, 3, TOWER_CONFIG, PROGRESSION_CONFIG)).toBe(4);
    expect(slotsAfterFloor(slotEvery, cap, TOWER_CONFIG, PROGRESSION_CONFIG)).toBe(cap);
  });
});

describe('tower record', () => {
  it('banks the reward of a floor at once and only ever raises the record', () => {
    const save = { ...createDefaultSaveState(0), towerBest: 4 };
    const early = applyTowerFloor(save, 2, TOWER_CONFIG, PROGRESSION_CONFIG);
    expect(early.towerBest).toBe(4);
    expect(early.commander.gold).toBe(towerFloorReward(2, TOWER_CONFIG).gold);
    expect(applyTowerFloor(save, 7, TOWER_CONFIG, PROGRESSION_CONFIG).towerBest).toBe(7);
    expect(applyTowerFloor(save, 7, TOWER_CONFIG, PROGRESSION_CONFIG).highestStageCleared).toBe(0);
  });

  it('is kept in the save, and starts at 0 for older saves', () => {
    expect(migrateSaveState({ towerBest: 12 }).towerBest).toBe(12);
    expect(migrateSaveState({ towerBest: -3 }).towerBest).toBe(0);
    expect(migrateSaveState({}).towerBest).toBe(0);
  });
});

describe('tower stage', () => {
  it('is reachable by id but is not one of the campaign stages', () => {
    expect(STAGE_MAP[TOWER_STAGE.id]).toBe(TOWER_STAGE);
    expect(STAGES).not.toContain(TOWER_STAGE);
    expect(SCENERY_CONFIG[TOWER_STAGE.id]).toBeDefined();
  });
});

describe('tower doors', () => {
  const { doors, bossEvery, maxEnemies } = TOWER_CONFIG;
  const enemiesOf = (floor: number, riskId: string | null, seed: number) =>
    buildTowerFloor(floor, TOWER_CONFIG, createSeededRng(seed), riskId);
  const count = (built: { enemies: Array<{ count: number }> }) => built.enemies.reduce((sum, entry) => sum + entry.count, 0);

  it('offer a hard way on every floor but those of bosses', () => {
    expect(rollDoor(bossEvery, TOWER_CONFIG, Math.random)).toBeNull();
    const seen = new Set<string>();
    for (let seed = 1; seed < 200; seed += 1) {
      const door = rollDoor(2, TOWER_CONFIG, createSeededRng(seed))!;
      seen.add(door.riskId).add(door.prizeId);
    }
    for (const { id } of [...doors.risks, ...doors.prizes]) expect(seen.has(id), id).toBe(true);
  });

  it('make the floor harder in the way they say', () => {
    for (let floor = 2; floor < 30; floor += 1) {
      if (floor % bossEvery === 0) continue;
      const plain = enemiesOf(floor, null, floor);
      for (const risk of doors.risks) {
        const hard = enemiesOf(floor, risk.id, floor);
        expect(count(hard), `${risk.id} ${floor}`).toBeLessThanOrEqual(maxEnemies + (risk.extra?.count ?? 0) + (risk.extraEnemies ?? 0));
        expect(hard.statScale).toBeCloseTo(plain.statScale * (1 + (risk.statPct ?? 0) / 100));
        expect(hard.attackSpeedPct).toBe(risk.attackSpeedPct ?? 0);
        if (risk.extra) expect(hard.enemies.some((entry) => entry.archetypeId === risk.extra!.archetypeId)).toBe(true);
      }
    }
  });

  it('bring more monsters behind the crowded door', () => {
    const crowd = doors.risks.find((risk) => risk.budgetPct)!;
    const total = (riskId: string | null) => Array.from({ length: 40 }, (_, seed) => count(enemiesOf(4, riskId, seed + 1))).reduce((a, b) => a + b);
    expect(total(crowd.id)).toBeGreaterThan(total(null) * 1.2);
  });

  it('pay more gold higher up', () => {
    const prize = doors.prizes.find((entry) => entry.gold)!;
    expect(prizeGold(prize, 20)).toBeGreaterThan(prizeGold(prize, 2));
    expect(prizeGold({ id: 'relic' }, 9)).toBe(0);
  });

  it('are explained', () => {
    for (const { id } of doors.risks) expect(texts).toHaveProperty([`tower.risk.${id}`]);
    for (const { id } of doors.prizes) expect(texts).toHaveProperty([`tower.prize.${id}`]);
    for (const { extra } of doors.risks) if (extra) expect(ENEMY_MAP[extra.archetypeId]).toBeDefined();
  });
});
