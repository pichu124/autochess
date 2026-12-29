import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from './combat';
import { placeUnit } from './formation';
import type { ArmyUnit, PlanConfig, SaveState, UnitInstance } from './types';

/** Keeps the code of a squad to build again, the newest first. */
export function savePlan(saveState: SaveState, code: string, { kept }: PlanConfig): SaveState {
  return { ...saveState, plans: [code, ...saveState.plans.filter((other) => other !== code)].slice(0, kept) };
}

export function removePlan(saveState: SaveState, code: string): SaveState {
  return {
    ...saveState,
    plans: saveState.plans.filter((other) => other !== code),
    planCode: saveState.planCode === code ? null : saveState.planCode,
  };
}

/** The squad the shop and the board point to; `null` for none. */
export function choosePlan(saveState: SaveState, code: string | null): SaveState {
  return { ...saveState, planCode: code };
}

const CELLS = Array.from({ length: COMBAT_GRID_ROWS * COMBAT_GRID_COLS }, (_, i) => ({ col: i % COMBAT_GRID_COLS, row: Math.floor(i / COMBAT_GRID_COLS) }));

const best = (roster: readonly UnitInstance[], id: string): UnitInstance | undefined =>
  roster.filter((unit) => unit.definitionId === id).sort((a, b) => b.star - a.star || Number(b.deployed) - Number(a.deployed))[0];

/** Kinds of units still worth buying for the plan. */
export function neededUnits(plan: readonly ArmyUnit[], roster: readonly UnitInstance[]): string[] {
  return [...new Set(plan.filter(({ id, star }) => (best(roster, id)?.star ?? 0) < star).map(({ id }) => id))];
}

/** Puts everyone the player owns where the plan wants them. Others make room when the squad is full. */
export function arrangeByPlan(roster: readonly UnitInstance[], plan: readonly ArmyUnit[], maxSquadSlots: number): UnitInstance[] {
  let next = [...roster];
  const placed = new Set<string>();
  for (const { id, col, row } of plan) {
    const unit = best(next.filter(({ instanceId }) => !placed.has(instanceId)), id);
    if (!unit) continue;
    if (!unit.deployed && next.filter(({ deployed }) => deployed).length >= maxSquadSlots) {
      const spare = next.find((other) => other.deployed && !placed.has(other.instanceId) && !plan.some((wish) => wish.id === other.definitionId))
        ?? next.find((other) => other.deployed && !placed.has(other.instanceId));
      if (!spare) break;
      next = placeUnit(next, unit.instanceId, { col: spare.gridCol!, row: spare.gridRow! }, maxSquadSlots).roster;
    } else if (!unit.deployed) {
      // Onto the field first, so that whoever stands in its place changes cells and is not sent off.
      const free = CELLS.find((cell) => !next.some((other) => other.deployed && other.gridCol === cell.col && other.gridRow === cell.row));
      if (free) next = placeUnit(next, unit.instanceId, free, maxSquadSlots).roster;
    }
    next = placeUnit(next, unit.instanceId, { col, row }, maxSquadSlots).roster;
    placed.add(unit.instanceId);
  }
  return next;
}
