import type { BondConfig, OutfitDye, SaveState, StatModifier, UnitLookId } from './types';

/** How well the player knows a unit, from 0 up. */
export function bondRank(points: number, { ranks }: BondConfig): number {
  return ranks.filter((rank) => points >= rank.points).length;
}

/** Everyone who fought together grows closer, each kind of unit once. */
export function addBonds(
  saveState: SaveState,
  unitIds: readonly string[],
  points: number,
  config: BondConfig,
): { saveState: SaveState; raised: Array<{ unitId: string; rank: number }> } {
  const bonds = { ...saveState.bonds };
  const raised: Array<{ unitId: string; rank: number }> = [];
  for (const unitId of new Set(unitIds)) {
    const before = bonds[unitId] ?? 0;
    bonds[unitId] = before + points;
    const rank = bondRank(before + points, config);
    if (rank > bondRank(before, config)) raised.push({ unitId, rank });
  }
  return { saveState: { ...saveState, bonds }, raised };
}

export function bondModifiers(points: number, config: BondConfig): StatModifier {
  const total: StatModifier = {};
  for (const { modifiers } of config.ranks.slice(0, bondRank(points, config))) {
    for (const key of Object.keys(modifiers ?? {}) as Array<keyof StatModifier>) total[key] = (total[key] ?? 0) + modifiers![key]!;
  }
  return total;
}

/** The rank that opens a look. */
export function lookRank(look: UnitLookId, { ranks }: BondConfig): number {
  return ranks.findIndex((rank) => rank.look === look) + 1;
}

/** `null` is the look a unit starts with. Looks share the wardrobe of the Commanders. */
export function chooseLook(saveState: SaveState, unitId: string, look: UnitLookId | null, config: BondConfig): SaveState {
  if (look && bondRank(saveState.bonds[unitId] ?? 0, config) < lookRank(look, config)) return saveState;
  const { [unitId]: _, ...others } = saveState.outfits;
  return { ...saveState, outfits: look ? { ...others, [unitId]: look } : others };
}

export function lookOf(
  { outfits }: Pick<SaveState, 'outfits'>,
  unitId: string,
  { units, looks }: BondConfig,
): { id: UnitLookId; dye: OutfitDye } | null {
  const id = outfits[unitId];
  const own = units[unitId];
  if (!own || (id !== 'fresh' && id !== 'gold')) return null;
  return { id, dye: id === 'fresh' ? own.fresh : looks.gold };
}
