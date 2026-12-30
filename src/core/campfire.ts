import type { CampfireChoice, CampfireConfig, CampfireSeat, DuoMove, StatModifier, UnitInstance } from './types';

/** After how many camps the squad sits down. */
export function campfireAt(camps: number): number {
  return Math.max(1, Math.floor(camps / 2));
}

/** The two who talk: a pair with a move of its own if there is one, else the strongest two. */
export function campfirePair(roster: readonly UnitInstance[], duos: readonly DuoMove[]): [string, string] | null {
  const best = [...roster].filter(({ deployed }) => deployed).sort((a, b) => b.star - a.star);
  const ids = [...new Set(best.map(({ definitionId }) => definitionId))];
  const duo = duos.find(({ units }) => units.every((id) => ids.includes(id)));
  const [one, other] = duo?.units ?? ids;
  return one && other ? [one, other] : null;
}

/** What stays of the evening; null for a choice nobody can make. */
export function sitDown(choice: CampfireChoice, roster: readonly UnitInstance[], duos: readonly DuoMove[]): CampfireSeat | null {
  if (choice.kind === 'rest') return { kind: 'rest', unitIds: [] };
  if (choice.kind === 'train') return roster.some(({ definitionId }) => definitionId === choice.unitId) ? { kind: 'train', unitIds: [choice.unitId] } : null;
  const pair = campfirePair(roster, duos);
  return pair && { kind: 'pals', unitIds: pair };
}

export function campfireModifiers(seat: CampfireSeat | null | undefined, unitId: string, onField: readonly string[], { train, pals }: CampfireConfig): StatModifier {
  if (!seat?.unitIds.includes(unitId)) return {};
  if (seat.kind === 'train') return train;
  return seat.unitIds.every((id) => onField.includes(id)) ? pals : {};
}
