import type { MutationConfig, MutationDefinition, MutationRoll, StageDefinition } from './types';

/** Picks the camp of a run whose foes are different, if there is one. */
export function rollMutation(stage: StageDefinition, eliteCampId: string | null, config: MutationConfig, rng: () => number): MutationRoll | null {
  if (stage.index < config.fromStage || rng() * 100 >= config.chancePct) return null;
  const camps = stage.camps.slice(1).filter(({ id }) => id !== eliteCampId);
  const camp = camps[Math.floor(rng() * camps.length)];
  const kind = config.kinds[Math.floor(rng() * config.kinds.length)];
  return camp && kind ? { campId: camp.id, mutationId: kind.id } : null;
}

/** Whether nobody can aim at it, this long into the fight. */
export function isVeiled({ veil }: MutationDefinition, fightSec: number): boolean {
  return veil !== undefined && fightSec % (veil.hiddenSec + veil.shownSec) < veil.hiddenSec;
}

/** What an attacker gets back from a blow struck at close range. */
export function reflected(mutation: MutationDefinition | null, damage: number, attackerMaxHp: number): number {
  const { reflectPct = 0, reflectCapPct = 0 } = mutation ?? {};
  return Math.min((damage * reflectPct) / 100, (attackerMaxHp * reflectCapPct) / 100);
}
