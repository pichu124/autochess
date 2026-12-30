import type { BossAbility, EnemyArchetype, SaveState, StageDefinition, UnitEffectiveStats, VillainConfig, VillainMove, VillainMoveKind } from './types';

interface Point {
  x: number;
  y: number;
}

/** Bosses of the campaign the player has beaten, in order. */
export function beatenBosses({ highestStageCleared }: Pick<SaveState, 'highestStageCleared'>, stages: readonly StageDefinition[]): string[] {
  return stages.filter(({ index }) => index <= highestStageCleared).map(({ boss }) => boss.archetypeId);
}

/** The buttons of a boss: its slam, then the most telling of its other moves. */
export function villainMoves({ bossConfig }: EnemyArchetype, { order, maxMoves, moves }: VillainConfig): VillainMove[] {
  const known = new Map<VillainMoveKind, BossAbility>();
  for (const { abilities } of bossConfig?.phases ?? []) for (const ability of abilities) if (ability.kind in moves && !known.has(ability.kind as VillainMoveKind)) known.set(ability.kind as VillainMoveKind, ability);
  const own = order.filter((kind) => known.has(kind)).slice(0, maxMoves);
  return [{ kind: 'slam', cooldownSec: moves.slam.cooldownSec }, ...own.map((kind) => ({ kind, cooldownSec: moves[kind].cooldownSec, ability: known.get(kind)! }))];
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The boss, as strong as the squad it meets asks for. Every win makes the next one a little harder. */
export function villainArchetype(boss: EnemyArchetype, squad: readonly UnitEffectiveStats[], wins: number, config: VillainConfig): EnemyArchetype {
  const perSec = sum(squad.map(({ atk, attackSpeed, critChancePct, critDamagePct, skillPowerPct }) => atk * attackSpeed * (1 + skillPowerPct / 100) * (1 + (critChancePct / 100) * (critDamagePct / 100 - 1))));
  const health = sum(squad.map(({ hp, def, damageReductionPct }) => (hp * (1 + def / 100)) / (1 - damageReductionPct / 100))) / Math.max(1, squad.length);
  const ease = 1 - (Math.min(wins, config.maxWinsCounted) * config.easierPctPerWin) / 100;
  const quick = <T extends { telegraphSec: number }>(ability: T): T => ({ ...ability, telegraphSec: ability.telegraphSec * config.telegraphMult });
  return {
    ...boss,
    hp: Math.round((perSec * config.secToFall * ease) / (1 + boss.def / 100)),
    atk: Math.round((health / config.blowsToFell) * (0.6 + 0.4 * ease)),
    moveSpeed: Math.max(boss.moveSpeed, config.minMoveSpeed),
    goldReward: 0,
    expReward: 0,
    ...(boss.bossConfig && {
      bossConfig: {
        ...boss.bossConfig,
        slamTelegraphSec: boss.bossConfig.slamTelegraphSec * config.telegraphMult,
        ...(boss.bossConfig.phases && { phases: boss.bossConfig.phases.map((phase) => ({ ...phase, abilities: phase.abilities.map(quick) })) }),
      },
    }),
  };
}

/**
 * Where the other Commander steps: away from the boss when it is near, else round their own squad, and never stuck at
 * the edge. The answer is at most 1 long, like a stick.
 */
export function dodgeStep(at: Point, boss: Point, squad: Point, field: { width: number; height: number }, seconds: number, { safeDistance }: VillainConfig): Point {
  const far = Math.max(1, Math.hypot(at.x - boss.x, at.y - boss.y));
  const fear = Math.max(0, 1 - far / safeDistance) * 2;
  const round = { x: squad.x + Math.cos(seconds * 0.9) * 90 - at.x, y: squad.y + 70 + Math.sin(seconds * 0.9) * 50 - at.y };
  const pull = Math.min(1, Math.hypot(round.x, round.y) / 60) / Math.max(1, Math.hypot(round.x, round.y));
  const step = { x: ((at.x - boss.x) / far) * fear + round.x * pull, y: ((at.y - boss.y) / far) * fear + round.y * pull };
  const edge = 90;
  if (at.x < edge) step.x = Math.max(step.x, (edge - at.x) / edge);
  if (at.x > field.width - edge) step.x = Math.min(step.x, (field.width - edge - at.x) / edge);
  if (at.y < edge) step.y = Math.max(step.y, (edge - at.y) / edge);
  if (at.y > field.height - edge) step.y = Math.min(step.y, (field.height - edge - at.y) / edge);
  const length = Math.max(1, Math.hypot(step.x, step.y));
  return { x: step.x / length, y: step.y / length };
}

/** Notes a fight as this boss. The first wins pay the most. */
export function recordVillain(save: SaveState, bossId: string, victory: boolean, { prizes }: VillainConfig): { saveState: SaveState; gems: number } {
  if (!victory) return { saveState: save, gems: 0 };
  const wins = save.villain.wins[bossId] ?? 0;
  const gems = prizes[Math.min(wins, prizes.length - 1)]!;
  return {
    gems,
    saveState: { ...save, villain: { wins: { ...save.villain.wins, [bossId]: wins + 1 } }, commander: { ...save.commander, gold: save.commander.gold + gems } },
  };
}
