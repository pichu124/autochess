import { masteryOf, ultimateFor } from './mastery';
import type { StarLevel, UltimateMastery, UnitDefinition, UnitEvolution, UnitInstance, UnitUltimateConfig } from './types';

type UnitDefs = Readonly<Record<string, UnitDefinition>>;

const deployedDefs = (roster: readonly UnitInstance[], defs: UnitDefs): UnitDefinition[] =>
  roster.filter(({ deployed }) => deployed).flatMap(({ definitionId }) => defs[definitionId] ?? []);

/** Gold the squad earns on what it holds after a won camp. Two of a kind pay no more than one. */
export function interestOf(gold: number, roster: readonly UnitInstance[], defs: UnitDefs): number {
  const paid = deployedDefs(roster, defs).map(({ passive }) => (passive?.interest ? Math.min(passive.interest.max, Math.floor(gold / passive.interest.per)) : 0));
  return Math.max(0, ...paid);
}

/** How many units more every trait of the squad counts. */
export function traitBonusOf(roster: readonly UnitInstance[], defs: UnitDefs): number {
  return Math.max(0, ...deployedDefs(roster, defs).map(({ passive }) => passive?.traitCount ?? 0));
}

/** What the gold in hand does to the power of an ultimate. */
export function goldPowerMult({ goldPower }: UnitUltimateConfig, gold: number): number {
  return goldPower ? 1 + Math.min(goldPower.maxPct, gold * goldPower.pctPerGold) / 100 : 1;
}

export interface CastPlan {
  /** Whose ultimate it is. */
  from: UnitDefinition;
  ult: UnitUltimateConfig;
  mastery: UltimateMastery | null;
}

/** What a unit casts: its own ultimate, or for a thief the last one a friend has cast. */
export function borrowUltimate(definition: UnitDefinition, star: StarLevel, way: UnitEvolution | null, last: UnitDefinition | null): CastPlan {
  const { copy } = definition.ultimate;
  if (!copy || !last) return { from: definition, ult: ultimateFor(definition, star, way), mastery: masteryOf(definition, star, way) };
  const ult = ultimateFor(last, star);
  return { from: last, ult: { ...ult, powerMultiplier: ult.powerMultiplier * copy.powerMult }, mastery: masteryOf(last, star) };
}
