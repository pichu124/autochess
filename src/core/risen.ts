import type { EnemyArchetype, SummonDefinition } from './types';

/** Who fell last, oldest first. Bosses never come back. */
export function rememberFallen(fallen: EnemyArchetype[], enemy: EnemyArchetype, kept: number): EnemyArchetype[] {
  return enemy.role === 'boss' ? fallen : [...fallen, enemy].slice(-kept);
}

/** Whom to raise: the last to fall first, starting over when there are too few. */
export function pickRisen(fallen: readonly EnemyArchetype[], count: number): EnemyArchetype[] {
  if (fallen.length === 0) return [];
  return Array.from({ length: count }, (_, i) => fallen[fallen.length - 1 - (i % fallen.length)]!);
}

/** A helper that looks like a fallen enemy and reaches as far. */
export function risenFrom(base: SummonDefinition, enemy: EnemyArchetype): SummonDefinition {
  return {
    ...base,
    nameKey: enemy.nameKey,
    range: Math.max(base.range, enemy.range),
    visual: { ...base.visual, textureKey: enemy.textureKey ?? `enemy_${enemy.id}` },
  };
}
