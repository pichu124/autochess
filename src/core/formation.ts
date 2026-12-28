import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS, DEFAULT_CELL_H, DEFAULT_CELL_W, gridColumnFor } from './combat';
import type { GridCell, UnitDefinition, UnitInstance } from './types';

/** Units that reach further than this stand at the back by default. */
export const MELEE_RANGE = 100;

export function isValidCell(cell: { col?: unknown; row?: unknown }): cell is GridCell {
  const inside = (value: unknown, size: number) => Number.isInteger(value) && (value as number) >= 0 && (value as number) < size;
  return inside(cell.col, COMBAT_GRID_COLS) && inside(cell.row, COMBAT_GRID_ROWS);
}

const keyOf = (cell: GridCell) => `${cell.col},${cell.row}`;

function defaultCells(ranged: boolean): GridCell[] {
  const rows = Array.from({ length: COMBAT_GRID_ROWS }, (_, row) => (ranged ? COMBAT_GRID_ROWS - 1 - row : row));
  return rows.flatMap((row) => Array.from({ length: COMBAT_GRID_COLS }, (_, i) => ({ col: gridColumnFor(i), row })));
}

/**
 * Gives every deployed unit its own cell: the one it already has, else the one the player last chose for its kind,
 * else the best free one for its reach. Units on the bench have no cell.
 */
export function arrangeFormation(
  roster: readonly UnitInstance[],
  unitDefs: Readonly<Record<string, UnitDefinition>>,
  preferred: Readonly<Record<string, GridCell>> = {},
): UnitInstance[] {
  const taken = new Set<string>();
  const cells = new Map<string, GridCell>();
  const claim = (unit: UnitInstance, cell: GridCell | undefined) => {
    if (!cell || !isValidCell(cell) || taken.has(keyOf(cell))) return;
    taken.add(keyOf(cell));
    cells.set(unit.instanceId, { col: cell.col, row: cell.row });
  };

  const deployed = roster.filter((unit) => unit.deployed);
  const waiting = () => deployed.filter((unit) => !cells.has(unit.instanceId));
  for (const unit of deployed) claim(unit, { col: unit.gridCol!, row: unit.gridRow! });
  for (const unit of waiting()) claim(unit, preferred[unit.definitionId]);
  for (const unit of waiting()) {
    const ranged = (unitDefs[unit.definitionId]?.baseStats.range ?? 0) > MELEE_RANGE;
    claim(unit, defaultCells(ranged).find((cell) => !taken.has(keyOf(cell))));
  }

  return roster.map((unit) => {
    const cell = cells.get(unit.instanceId);
    return { ...unit, gridCol: cell?.col, gridRow: cell?.row };
  });
}

export interface PlaceUnitResult {
  ok: boolean;
  reason?: 'invalid' | 'squad_full';
  roster: UnitInstance[];
}

/** Moves a unit to a cell. Someone already there swaps places, or goes to the bench if the unit came from it. */
export function placeUnit(
  roster: readonly UnitInstance[],
  unitId: string,
  cell: GridCell,
  maxSquadSlots: number,
): PlaceUnitResult {
  const moving = roster.find((unit) => unit.instanceId === unitId);
  if (!moving || !isValidCell(cell)) return { ok: false, reason: 'invalid', roster: [...roster] };
  const standing = roster.find(
    (unit) => unit.deployed && unit !== moving && unit.gridCol === cell.col && unit.gridRow === cell.row,
  );
  const deployedCount = roster.filter((unit) => unit.deployed).length;
  if (!moving.deployed && !standing && deployedCount >= maxSquadSlots) {
    return { ok: false, reason: 'squad_full', roster: [...roster] };
  }

  return {
    ok: true,
    roster: roster.map((unit) => {
      if (unit === moving) return { ...unit, deployed: true, gridCol: cell.col, gridRow: cell.row };
      if (unit !== standing) return unit;
      return { ...unit, deployed: moving.deployed, gridCol: moving.gridCol, gridRow: moving.gridRow };
    }),
  };
}

interface Point {
  x: number;
  y: number;
}

/** Whether an ally stands ahead of `unit` in the same column. The enemy is at the top. */
export function isCovered(unit: Point, allies: readonly Point[]): boolean {
  return allies.some((ally) => unit.y - ally.y > DEFAULT_CELL_H / 2 && Math.abs(unit.x - ally.x) < DEFAULT_CELL_W / 2);
}

/** Index of the row that holds the most units, or -1 when no unit is on any. */
export function pickCrowdedRow(units: readonly Point[], rowYs: readonly number[], rowHeight: number): number {
  let best = -1;
  let bestCount = 0;
  rowYs.forEach((rowY, index) => {
    const count = units.filter((unit) => Math.abs(unit.y - rowY) <= rowHeight / 2).length;
    if (count > bestCount) {
      best = index;
      bestCount = count;
    }
  });
  return best;
}
