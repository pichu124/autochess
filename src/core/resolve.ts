import type { ResolveConfig, StatModifier } from './types';

const keyOf = (stageId: string, tier: number): string => `${stageId}@${tier}`;

export function resolveStacks(losses: Readonly<Record<string, number>>, stageId: string, tier: number): number {
  return losses[keyOf(stageId, tier)] ?? 0;
}

/** A loss makes the next try at the same stage and tier a little easier; a win ends the help. */
export function recordRunResult(
  losses: Readonly<Record<string, number>>,
  stageId: string,
  tier: number,
  victory: boolean,
  { maxStacks }: ResolveConfig,
): Record<string, number> {
  const { [keyOf(stageId, tier)]: stacks = 0, ...others } = losses;
  return victory ? others : { ...others, [keyOf(stageId, tier)]: Math.min(maxStacks, stacks + 1) };
}

export function resolveModifiers(stacks: number, { hpPct, atkPct }: ResolveConfig): StatModifier {
  return stacks > 0 ? { hpPct: hpPct * stacks, atkPct: atkPct * stacks } : {};
}
