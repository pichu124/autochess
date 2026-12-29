import type { DuoConfig, DuoMove, SaveState, UnitInstance } from './types';

type Placed = Pick<UnitInstance, 'definitionId' | 'gridCol' | 'gridRow'>;

/** Whether two units stand on neighbouring cells, corners included. */
export function standTogether(a: Placed, b: Placed): boolean {
  if ([a.gridCol, a.gridRow, b.gridCol, b.gridRow].some((value) => value === undefined)) return false;
  return Math.max(Math.abs(a.gridCol! - b.gridCol!), Math.abs(a.gridRow! - b.gridRow!)) === 1;
}

/** The move a unit has with someone beside it. */
export function findDuo<T extends Placed>(unit: Placed, others: readonly T[], duos: readonly DuoMove[]): { duo: DuoMove; partner: T } | null {
  for (const duo of duos) {
    if (!duo.units.includes(unit.definitionId)) continue;
    const partnerId = duo.units.find((id) => id !== unit.definitionId);
    const partner = others.find((other) => other.definitionId === partnerId && standTogether(unit, other));
    if (partner) return { duo, partner };
  }
  return null;
}

/** Every pair of a squad that stands together. */
export function activeDuos(squad: readonly Placed[], duos: readonly DuoMove[]): DuoMove[] {
  return duos.filter((duo) => squad.some((unit) => findDuo(unit, squad, [duo])));
}

/** Notes a pair and pays for finding it; null when there is nothing new. */
export function discoverDuo(saveState: SaveState, id: string, { duos, foundGold }: DuoConfig): SaveState | null {
  if (saveState.duosFound.includes(id) || !duos.some((duo) => duo.id === id)) return null;
  return {
    ...saveState,
    duosFound: [...saveState.duosFound, id],
    commander: { ...saveState.commander, gold: saveState.commander.gold + foundGold },
  };
}
