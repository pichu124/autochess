import { isHeroRow } from './fightReport';
import type { AnswerConfig, CampEnemySpawn, FightReportRow, HabitId, StageDefinition } from './types';

const CLOSE_RANGE = 100;

/** Habits of a squad that foes can make use of, the plainest first. */
export function habitsOf(rows: readonly FightReportRow[], squad: ReadonlyArray<{ range: number }>, { habits, leastUnits }: AnswerConfig): HabitId[] {
  const units = rows.filter(({ id }) => isHeroRow(id));
  if (squad.length < leastUnits) return [];
  const sum = (deed: 'dealt' | 'taken' | 'healed') => units.reduce((total, row) => total + row[deed], 0);
  const ranged = squad.filter(({ range }) => range > CLOSE_RANGE).length / squad.length;
  const shares: Record<HabitId, number> = {
    carry: Math.max(0, ...units.map(({ dealt }) => dealt)) / Math.max(1, sum('dealt')),
    ranged,
    healing: sum('healed') / Math.max(1, sum('taken')),
    close: 1 - ranged,
  };
  return (Object.keys(habits) as HabitId[])
    .filter((id) => shares[id] >= habits[id].from)
    .sort((a, b) => shares[b] / habits[b].from - shares[a] / habits[a].from);
}

/** `takenPct` is the damage of the last fight as a share of the squad's health. */
export function heatAfter(heat: number, takenPct: number, { easyPct, hardPct, most }: AnswerConfig['heat']): number {
  if (takenPct <= easyPct) return Math.min(most, heat + 1);
  return takenPct >= hardPct ? Math.max(0, heat - 1) : heat;
}

export function heatStat(heat: number | undefined, { statPct }: Pick<AnswerConfig['heat'], 'statPct'>, share = 1): number {
  return 1 + ((heat ?? 0) * statPct * share) / 100;
}

export function waryMost(tier: number, { base, perTier, most }: AnswerConfig['wary']): number {
  return Math.min(most, base + tier * perTier);
}

/** Foes get used to the blows of a famous hero, and forget whoever rests. */
export function waryAfter(
  wary: Readonly<Record<string, number>>,
  rows: readonly FightReportRow[],
  isAwake: (definitionId: string) => boolean,
  most: number,
  { fromShare, starPct, awakePct, restPct }: AnswerConfig['wary'],
): Record<string, number> {
  const heroes = rows.filter(({ id }) => isHeroRow(id));
  const all = Math.max(1, heroes.reduce((sum, { dealt }) => sum + dealt, 0));
  const famous = new Set(heroes.filter(({ star }) => star === 3).map(({ definitionId }) => definitionId));
  const next: Record<string, number> = {};
  for (const id of new Set([...Object.keys(wary), ...famous])) {
    const share = heroes.filter(({ definitionId }) => definitionId === id).reduce((sum, { dealt }) => sum + dealt, 0) / all;
    const change = famous.has(id) && share >= fromShare ? (isAwake(id) ? awakePct : starPct) : -restPct;
    const pct = Math.min(most, (wary[id] ?? 0) + change);
    if (pct > 0) next[id] = pct;
  }
  return next;
}

/** Which habit to answer now. `given` are the answers so far, the last one at the end. */
export function answerTo(habits: readonly HabitId[], given: readonly HabitId[]): HabitId | null {
  return habits.find((id) => id !== given[given.length - 1]) ?? habits[0] ?? null;
}

/** Somebody else takes the place of one of them. Who stands alone is there for a reason, and gets company instead. */
export function withAnswer(enemies: readonly CampEnemySpawn[], habit: HabitId | undefined, { habits }: AnswerConfig): readonly CampEnemySpawn[] {
  if (!habit) return enemies;
  const answer = { archetypeId: habits[habit].foe, count: 1 };
  if (enemies.reduce((sum, { count }) => sum + count, 0) <= 1) return [...enemies, answer];
  const biggest = enemies.reduce((best, group) => (group.count > best.count ? group : best));
  const rest = enemies.map((group) => (group === biggest ? { ...group, count: group.count - 1 } : group)).filter(({ count }) => count > 0);
  return [...rest, answer];
}

/** The camps that have the time to prepare: the nearest ones, or the next wave of a siege. */
export function campsToAnswer(
  stage: Pick<StageDefinition, 'index' | 'camps' | 'siege'>,
  cleared: readonly string[],
  answers: Readonly<Record<string, HabitId>>,
  from: { x: number; y: number },
  { fromStage, campsAhead }: AnswerConfig,
): string[] {
  if (stage.index < fromStage) return [];
  const open = stage.camps.filter(({ id }) => !cleared.includes(id));
  if (stage.siege) return open.slice(0, 1).flatMap(({ id }) => (answers[id] ? [] : [id]));
  return open
    .filter(({ id, mirror }) => !answers[id] && !mirror)
    .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))
    .slice(0, campsAhead)
    .map(({ id }) => id);
}
