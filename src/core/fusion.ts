import type { UnionConfig, StatModifier, UnitInstance } from './types';

export function canFuse(one: UnitInstance, other: UnitInstance, { star }: UnionConfig): boolean {
  return one.star === star && other.star === star && one.definitionId !== other.definitionId && !one.fused && !other.fused;
}

/** Everybody the unit could become one with. */
export function fusionMates(roster: readonly UnitInstance[], unitId: string, config: UnionConfig): UnitInstance[] {
  const unit = roster.find(({ instanceId }) => instanceId === unitId);
  return unit ? roster.filter((other) => canFuse(unit, other, config)) : [];
}

/** The first unit takes the second in: it keeps its shape and place, and gains the other's skill and families. */
export function fuse(
  roster: readonly UnitInstance[],
  keepId: string,
  giveId: string,
  gearSlots: number,
  config: UnionConfig,
): { roster: UnitInstance[]; spareGear: string[] } | null {
  const keep = roster.find(({ instanceId }) => instanceId === keepId);
  const give = roster.find(({ instanceId }) => instanceId === giveId);
  if (!keep || !give || !canFuse(keep, give, config)) return null;
  const gear = [...(keep.gear ?? []), ...(give.gear ?? [])];
  const place = keep.deployed ? keep : give;
  const one: UnitInstance = { ...keep, fused: give.definitionId, deployed: place.deployed, gridCol: place.gridCol, gridRow: place.gridRow, gear: gear.slice(0, gearSlots) };
  return { roster: roster.filter((unit) => unit !== give).map((unit) => (unit === keep ? one : unit)), spareGear: gear.slice(gearSlots) };
}

export function fusionModifiers({ fused }: UnitInstance, { modifiers }: UnionConfig): StatModifier {
  return fused ? modifiers : {};
}
