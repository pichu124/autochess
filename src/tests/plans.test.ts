import { describe, expect, it } from 'vitest';
import { decodeArmy, encodeArmy } from '../core/army';
import { arrangeByPlan, choosePlan, neededUnits, removePlan, savePlan } from '../core/plans';
import { calculateSynergies } from '../core/synergy';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { ArmyUnit, UnitInstance } from '../core/types';
import { ARMY_LISTS, PLAN_CONFIG, PRESET_PLANS, UNIT_MAP, SYNERGIES, t } from '../data';

const wish = (id: string, col: number, row: number, star: 1 | 2 | 3 = 2): ArmyUnit => ({ id, star, col, row, gear: [] });
const own = (instanceId: string, definitionId: string, star: 1 | 2 | 3, cell?: [number, number]): UnitInstance => ({
  instanceId,
  definitionId,
  star,
  deployed: cell !== undefined,
  ...(cell && { gridCol: cell[0], gridRow: cell[1] }),
});
const PLAN = [wish('iron_vanguard', 1, 0), wish('forest_ranger', 2, 2), wish('phoenix', 0, 2)];
const cellOf = (roster: UnitInstance[], id: string) => {
  const unit = roster.find(({ instanceId }) => instanceId === id)!;
  return unit.deployed ? [unit.gridCol, unit.gridRow] : null;
};

describe('squads to build towards', () => {
  it('are kept newest first, each once, and only a few', () => {
    let save = createDefaultSaveState();
    const codes = Array.from({ length: PLAN_CONFIG.kept + 2 }, (_, i) => encodeArmy([wish('phoenix', i % 4, Math.floor(i / 4))], ARMY_LISTS));
    for (const code of codes) save = savePlan(save, code, PLAN_CONFIG);
    expect(save.plans).toEqual(codes.reverse().slice(0, PLAN_CONFIG.kept));
    expect(savePlan(save, codes[1]!, PLAN_CONFIG).plans).toHaveLength(PLAN_CONFIG.kept);
    const chosen = choosePlan(save, codes[0]!);
    expect(chosen.planCode).toBe(codes[0]);
    expect(migrateSaveState(JSON.parse(JSON.stringify(chosen)))).toMatchObject({ plans: save.plans, planCode: codes[0] });
    expect(removePlan(chosen, codes[0]!)).toMatchObject({ plans: save.plans.slice(1), planCode: null });
    expect(migrateSaveState({})).toMatchObject({ plans: [], planCode: null });
  });

  it('say who is still missing or not grown enough', () => {
    const roster = [own('a', 'iron_vanguard', 2, [0, 0]), own('b', 'forest_ranger', 1, [1, 1])];
    expect(neededUnits(PLAN, roster)).toEqual(['forest_ranger', 'phoenix']);
    expect(neededUnits(PLAN, [...roster, own('c', 'forest_ranger', 3), own('d', 'phoenix', 2)])).toEqual([]);
  });

  it('put everyone in place, the strongest of a kind first', () => {
    const roster = [own('a', 'iron_vanguard', 1, [2, 2]), own('b', 'forest_ranger', 1, [1, 0]), own('c', 'iron_vanguard', 2)];
    const next = arrangeByPlan(roster, PLAN, 3);
    expect(cellOf(next, 'c')).toEqual([1, 0]);
    expect(cellOf(next, 'b')).toEqual([2, 2]);
    expect(next.filter(({ deployed }) => deployed)).toHaveLength(3);
  });

  it('bench someone else when the squad is full', () => {
    const roster = [own('x', 'frost_fox', 3, [3, 0]), own('a', 'iron_vanguard', 1, [1, 0]), own('p', 'phoenix', 1)];
    const next = arrangeByPlan(roster, PLAN, 2);
    expect(cellOf(next, 'p')).toEqual([0, 2]);
    expect(cellOf(next, 'x')).toBeNull();
    expect(arrangeByPlan(roster, [wish('ice_bear', 0, 0)], 2)).toEqual(roster);
  });

  it('come with a few good examples', () => {
    expect(PRESET_PLANS.length).toBeGreaterThanOrEqual(4);
    for (const { id, code } of PRESET_PLANS) {
      const army = decodeArmy(code, ARMY_LISTS)!;
      expect(army.length, id).toBeLessThanOrEqual(7);
      expect(army.every((unit) => UNIT_MAP[unit.id])).toBe(true);
      expect(calculateSynergies(army.map((unit, i) => own(`u${i}`, unit.id, 1, [unit.col, unit.row])), UNIT_MAP, SYNERGIES, 0).filter(({ activeThreshold }) => activeThreshold > 0).length, id).toBeGreaterThanOrEqual(3);
      expect(t(`plan.${id}`)).not.toBe(`plan.${id}`);
    }
  });
});
