import type { ControlConfig, SummonDefinition, UnitDefinition, UnitEffectiveStats } from './types';
import { MELEE_RANGE } from './formation';

interface Point {
  readonly x: number;
  readonly y: number;
}

const ROW_TOLERANCE = 27;
const MAP_MARGIN = 24;

/** Whom an assassin jumps on: the shooter furthest back, or failing that the nearest enemy of the back row. */
export function pickLeapTarget<T extends Point & { range: number }>(from: Point, enemies: readonly T[]): T | null {
  const shooters = enemies.filter((enemy) => enemy.range > MELEE_RANGE);
  const pool = shooters.length > 0 ? shooters : enemies;
  const backY = Math.min(...pool.map((enemy) => enemy.y));
  const distance = (enemy: T) => Math.hypot(enemy.x - from.x, enemy.y - from.y);
  return (
    pool
      .filter((enemy) => enemy.y - backY < ROW_TOLERANCE)
      .sort((a, b) => distance(a) - distance(b))[0] ?? null
  );
}

/** Where an assassin comes down: on the far side of the target, inside the map. */
export function landBehind(target: Point, gap: number, map: { width: number; height: number }): { x: number; y: number } {
  const inside = (value: number, size: number) => Math.max(MAP_MARGIN, Math.min(size - MAP_MARGIN, value));
  return { x: inside(target.x, map.width), y: inside(target.y - gap, map.height) };
}

export function weakestTargets<T extends { hp: number }>(enemies: readonly T[], count: number): T[] {
  return [...enemies].sort((a, b) => a.hp - b.hp).slice(0, Math.max(0, count));
}

export function strongestTargets<T extends { hp: number }>(enemies: readonly T[], count: number): T[] {
  return [...enemies].sort((a, b) => b.hp - a.hp).slice(0, count);
}

/** Where a storm goes: from one enemy to the nearest fresh one within reach. */
export function jumpTargets<T extends Point>(first: T, enemies: readonly T[], count: number, reach: number): T[] {
  const path = [first];
  while (path.length < count) {
    const from = path.at(-1)!;
    const away = (to: T) => Math.hypot(to.x - from.x, to.y - from.y);
    const next = enemies.filter((enemy) => !path.includes(enemy) && away(enemy) <= reach).sort((a, b) => away(a) - away(b))[0];
    if (!next) break;
    path.push(next);
  }
  return path;
}

/** A helper called into the fight; its health and attack are shares of the caller's. */
export function buildSummon(
  summon: SummonDefinition,
  caster: { hp: number; atk: number },
  summonPowerPct: number,
): { definition: UnitDefinition; stats: UnitEffectiveStats } {
  const share = (value: number, pct: number) => Math.max(1, Math.round((value * pct * (1 + summonPowerPct / 100)) / 100));
  const stats: UnitEffectiveStats = {
    hp: share(caster.hp, summon.hpPct),
    atk: share(caster.atk, summon.atkPct),
    def: summon.def,
    attackSpeed: summon.attackSpeed,
    range: summon.range,
    moveSpeed: summon.moveSpeed,
    maxMana: Number.POSITIVE_INFINITY,
    manaRegenPct: 0,
    hpRegenPctPerSec: 0,
    skillPowerPct: 0,
    critChancePct: 0,
    critDamagePct: 100,
    damageReductionPct: 0,
  };
  return {
    stats,
    definition: {
      id: summon.id,
      nameKey: summon.nameKey,
      cost: 0,
      origins: [],
      classes: [],
      baseStats: { ...stats, startingMana: 0 },
      ultimate: { id: '', nameKey: '', descriptionKey: '', effect: 'summon', powerMultiplier: 0, radius: 0 },
      visual: summon.visual,
    },
  };
}

/** How long a freeze really lasts. Nobody can be frozen again right after thawing, and bosses thaw sooner. */
export function freezeSeconds(wantedSec: number, isBoss: boolean, immuneSec: number, config: ControlConfig): number {
  if (immuneSec > 0) return 0;
  return isBoss ? (wantedSec * config.bossFreezePct) / 100 : wantedSec;
}
