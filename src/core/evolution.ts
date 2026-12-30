import { gearEffects, gearModifiers } from './gear';
import type { CraftedGear, Evolutions, GearDefinition, GearEffects, StatModifier, UnitEvolution, UnitInstance } from './types';

type GearLookup = Readonly<Record<string, GearDefinition | CraftedGear | undefined>>;

const EVOLVING_STAR = 3;

const wayOf = ({ definitionId }: UnitInstance, id: string | undefined, evolutions: Evolutions) =>
  evolutions[definitionId]?.find((way) => way.id === id) ?? null;

export function evolutionOf(unit: UnitInstance, evolutions: Evolutions): UnitEvolution | null {
  return unit.star === EVOLVING_STAR ? wayOf(unit, unit.evolution, evolutions) : null;
}

/** The colour of a unit's skills: its own until it takes a way. */
export function unitColor(unit: UnitInstance, own: string, evolutions: Evolutions): string {
  return evolutionOf(unit, evolutions)?.color ?? own;
}

/** The first unit that has yet to choose its way. */
export function nextToEvolve(roster: readonly UnitInstance[], evolutions: Evolutions): UnitInstance | null {
  return roster.find((unit) => unit.star === EVOLVING_STAR && evolutions[unit.definitionId] && !evolutionOf(unit, evolutions)) ?? null;
}

/** A way once taken stays. */
export function chooseEvolution(roster: readonly UnitInstance[], unitId: string, wayId: string, evolutions: Evolutions): UnitInstance[] {
  return roster.map((unit) => {
    const isReady = unit.instanceId === unitId && unit.star === EVOLVING_STAR && !evolutionOf(unit, evolutions);
    return isReady && wayOf(unit, wayId, evolutions) ? { ...unit, evolution: wayId } : unit;
  });
}

export function unitModifiers(unit: UnitInstance, gear: GearLookup, evolutions: Evolutions): StatModifier[] {
  const way = evolutionOf(unit, evolutions);
  return [...gearModifiers(unit, gear), ...(way ? [way.modifiers] : [])];
}

export function unitEffects(unit: UnitInstance, gear: GearLookup, evolutions: Evolutions): GearEffects {
  const total = gearEffects(unit, gear);
  const extra = evolutionOf(unit, evolutions)?.effects ?? {};
  for (const key of Object.keys(extra) as Array<keyof GearEffects>) total[key] += extra[key] ?? 0;
  return total;
}
