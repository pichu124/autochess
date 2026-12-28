import type { CampEnemySpawn, DangerId, EnemyArchetype, FightRating, ScoutingConfig } from './types';

interface Fighter {
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
}

/** Everything about an enemy worth knowing before the fight. */
export function dangersOf({ role, behavior, bossConfig }: EnemyArchetype): DangerId[] {
  const moves = (bossConfig?.phases ?? []).flatMap(({ abilities }) => abilities.map(({ kind }) => kind));
  const all: DangerId[] = [
    ...(role === 'ranged' ? (['ranged'] as const) : []),
    ...(behavior ? [behavior.kind] : []),
    ...(bossConfig ? (['slam'] as const) : []),
    ...moves,
  ];
  return [...new Set(all)];
}

export function countSpawns(groups: readonly CampEnemySpawn[]): CampEnemySpawn[] {
  const counts = new Map<string, number>();
  for (const { archetypeId, count } of groups) counts.set(archetypeId, (counts.get(archetypeId) ?? 0) + count);
  return [...counts].map(([archetypeId, count]) => ({ archetypeId, count }));
}

/** How much a side can take times how much it deals, scaled so that twice the fighters are twice the power. */
export function fightPower(side: readonly Fighter[]): number {
  const toughness = side.reduce((sum, { hp, def }) => sum + hp * (1 + def / 100), 0);
  const damage = side.reduce((sum, { atk, attackSpeed }) => sum + atk * attackSpeed, 0);
  return Math.sqrt(toughness * damage);
}

export function rateFight(enemies: readonly Fighter[], squad: readonly Fighter[], { rating }: ScoutingConfig): FightRating {
  const ratio = fightPower(enemies) / Math.max(1, fightPower(squad));
  if (ratio <= rating.easy) return 'easy';
  return ratio <= rating.fair ? 'fair' : 'hard';
}
