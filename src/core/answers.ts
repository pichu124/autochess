import { COMMANDER_ROW } from './fightReport';
import type { AnswerConfig, CampEnemySpawn, FightReportRow, HabitId, StageDefinition } from './types';

const CLOSE_RANGE = 100;

/** Habits of a squad that foes can make use of, the plainest first. */
export function habitsOf(rows: readonly FightReportRow[], squad: ReadonlyArray<{ range: number }>, { habits, leastUnits }: AnswerConfig): HabitId[] {
  const units = rows.filter(({ id }) => id !== COMMANDER_ROW);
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

/** Which habit to answer now. `given` are the answers so far, the last one at the end. */
export function answerTo(habits: readonly HabitId[], given: readonly HabitId[]): HabitId | null {
  return habits.find((id) => id !== given[given.length - 1]) ?? habits[0] ?? null;
}

export function withAnswer(enemies: readonly CampEnemySpawn[], habit: HabitId | undefined, { habits }: AnswerConfig): readonly CampEnemySpawn[] {
  if (!habit) return enemies;
  const biggest = enemies.reduce((best, group) => (group.count > best.count ? group : best));
  const rest = enemies.map((group) => (group === biggest ? { ...group, count: group.count - 1 } : group)).filter(({ count }) => count > 0);
  return [...rest, { archetypeId: habits[habit].foe, count: 1 }];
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
