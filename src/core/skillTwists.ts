import type { ActiveSkillDefinition, DraftUpgradeDefinition, SkillTwist } from './types';

/** However many twists come together, a skill keeps at least this share of a number. */
const LEAST = 0.2;

const scaled = (value: number, pct: number) => value * Math.max(LEAST, 1 + pct / 100);

/** The twists a skill has in this run: from cards picked and from the path of the Commander. */
export function twistsFor(
  skillId: string,
  picks: Readonly<Record<string, number>>,
  upgrades: readonly DraftUpgradeDefinition[],
  own: ReadonlyArray<Readonly<Record<string, SkillTwist>> | undefined>,
): SkillTwist[] {
  const cards = upgrades.flatMap((card) => (card.skillId === skillId && card.twist && (picks[card.id] ?? 0) > 0 ? [card.twist] : []));
  return [...own.flatMap((twists) => twists?.[skillId] ?? []), ...cards];
}

/** The same skill with its numbers changed and everything that now comes on top of it. */
export function twistSkill(skill: ActiveSkillDefinition, twists: readonly SkillTwist[]): ActiveSkillDefinition {
  if (twists.length === 0) return skill;
  const sum = (key: 'powerPct' | 'cooldownPct' | 'radiusPct' | 'hpCostPct' | 'count') => twists.reduce((total, twist) => total + (twist[key] ?? 0), 0);
  return {
    ...skill,
    powerValue: scaled(skill.powerValue, sum('powerPct')),
    cooldownSec: scaled(skill.cooldownSec, sum('cooldownPct')),
    radius: scaled(skill.radius, sum('radiusPct')),
    ...(skill.count !== undefined && { count: skill.count + sum('count') }),
    ...(skill.hpCostPct !== undefined && { hpCostPct: skill.hpCostPct * Math.max(0, 1 + sum('hpCostPct') / 100) }),
    echoes: twists.flatMap(({ echo }) => echo ?? []),
    after: twists.flatMap(({ after }) => after ?? []),
  };
}
