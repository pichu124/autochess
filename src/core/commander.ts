import { computeCommanderSkillValue } from './combat';
import { mergeStatModifiers } from './synergy';
import type {
  ActiveSkillDefinition,
  CommanderBaseStats,
  CommanderEffectiveStats,
  StatModifier,
} from './types';

export function computeCommanderEffectiveStats(
  base: CommanderBaseStats,
  modifiers: readonly StatModifier[],
): CommanderEffectiveStats {
  const total = mergeStatModifiers(...modifiers);
  return {
    hp: Math.max(1, Math.round((base.hp + (total.flatHp ?? 0)) * (1 + (total.hpPct ?? 0) / 100))),
    atk: Math.max(1, Math.round((base.atk + (total.flatAtk ?? 0)) * (1 + (total.atkPct ?? 0) / 100))),
    def: Math.max(0, Math.round(base.def + (total.flatDef ?? 0))),
    moveSpeed: base.moveSpeed,
    magnetRadius: base.magnetRadius,
    skillPowerPct: total.skillPowerPct ?? 0,
    hpRegenPctPerSec: total.hpRegenPctPerSec ?? 0,
    damageReductionPct: Math.min(75, Math.max(0, total.damageReductionPct ?? 0)),
  };
}

/**
 * Commander skill strength after gear and talents.
 * Damage scales with attack and skill power, healing with skill power only,
 * and the squad haste percentage only with the skill level.
 */
export function computeCommanderSkillPower(
  skill: ActiveSkillDefinition,
  skillLevel: number,
  stats: CommanderEffectiveStats,
  base: CommanderBaseStats,
): number {
  const value = computeCommanderSkillValue(skill, skillLevel);
  if (skill.effect === 'squad_haste') return value;

  const skillPowerMult = 1 + stats.skillPowerPct / 100;
  const attackMult = skill.effect === 'aoe_heal' ? 1 : stats.atk / Math.max(1, base.atk);
  return Math.round(value * skillPowerMult * attackMult);
}
