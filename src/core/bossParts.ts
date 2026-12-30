import type { BossAbility, BossPart, BossPartState, BossPartsConfig } from './types';

/** `health` is what the shares of the parts are taken from. */
export function bossParts(archetypeId: string, health: number, { parts }: BossPartsConfig): BossPartState[] {
  return (parts[archetypeId] ?? []).map((part) => {
    const maxHp = Math.max(1, Math.round((health * part.hpPct) / 100));
    return { part, hp: maxHp, maxHp };
  });
}

/** Lets a blow count for the parts. `aimedId` is the part the hero was sent to. */
export function hitParts(
  parts: readonly BossPartState[],
  damage: number,
  aimedId: string | null,
  { orderedBodyPct, strayPct }: BossPartsConfig,
): { bodyMult: number; broken: BossPart | null } {
  const whole = parts.filter(({ hp }) => hp > 0);
  const aimed = whole.find(({ part }) => part.id === aimedId);
  const hit = aimed ?? whole[0];
  if (!hit) return { bodyMult: 1, broken: null };
  hit.hp = Math.max(0, hit.hp - (aimed ? damage : (damage * strayPct) / 100));
  return { bodyMult: aimed ? orderedBodyPct / 100 : 1, broken: hit.hp <= 0 ? hit.part : null };
}

export const brokenOf = (parts: readonly BossPartState[]) => parts.filter(({ hp }) => hp <= 0).map(({ part }) => part);

/** What the boss cannot do any more. */
export function lostMoves(parts: readonly BossPartState[]): Set<BossAbility['kind']> {
  return new Set(brokenOf(parts).flatMap(({ stops = [] }) => stops));
}

/** How much more every blow hurts, now that a guard is gone. */
export function weakPct(parts: readonly BossPartState[]): number {
  return brokenOf(parts).reduce((sum, part) => sum + (part.weakPct ?? 0), 0);
}
