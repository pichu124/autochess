import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from './combat';
import type { BossAbility, GridCell, MirrorConfig, UnitInstance } from './types';

/** Who of the squad steps out of the mirrors: the strongest first, those in front before those behind. */
export function pickReflected(roster: readonly UnitInstance[], count: number): UnitInstance[] {
  return roster
    .filter(({ deployed }) => deployed)
    .sort((a, b) => b.star - a.star || (a.gridRow ?? 0) - (b.gridRow ?? 0))
    .slice(0, count);
}

/** Places for the others of the same side; shooters stand in the last row, the rest as far in front as they can. */
export function freeCells(taken: readonly GridCell[], isShooter: readonly boolean[]): GridCell[] {
  const cells = Array.from({ length: COMBAT_GRID_ROWS * COMBAT_GRID_COLS }, (_, i) => ({ col: i % COMBAT_GRID_COLS, row: Math.floor(i / COMBAT_GRID_COLS) }));
  const free = cells.filter(({ col, row }) => !taken.some((other) => other.col === col && other.row === row));
  return isShooter.map((shoots) => {
    const row = shoots ? Math.max(...free.map((cell) => cell.row)) : Math.min(...free.map((cell) => cell.row));
    const at = Math.max(0, free.findIndex((cell) => cell.row === row));
    return free.length > 0 ? free.splice(at, 1)[0]! : { col: 0, row: COMBAT_GRID_ROWS - 1 };
  });
}

/** The Commander's skills come back one after the other, each as a move of the boss. */
export function mirrorMove(skills: readonly string[], turn: number, { moves }: MirrorConfig): { skillId: string; ability: BossAbility } {
  const known = skills.filter((id) => moves[id]);
  const skillId = known[turn % known.length] ?? Object.keys(moves)[0]!;
  return { skillId, ability: moves[skillId]! };
}
