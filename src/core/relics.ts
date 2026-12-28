import type { RelicConfig, RelicDefinition, RelicRules, UnitDefinition, UnitEffectiveStats } from './types';

export const NO_RELIC_RULES: Readonly<RelicRules> = {
  cheapHastePct: 0,
  lowHpPct: 0,
  smallSquadPct: 0,
  dealtPct: 0,
  takenPct: 0,
  openingCrit: 0,
  goldArmorPct: 0,
  echoPct: 0,
  vengeancePct: 0,
  heldPct: 0,
  extraTraitCount: 0,
  openingManaPct: 0,
  commanderRevivePct: 0,
  costlyHpPct: 0,
  goldPct: 0,
  commandHastePct: 0,
  commanderNoHeal: 0,
  squadNoHeal: 0,
  squadHpPct: 0,
  hastePct: 0,
  skillPowerPct: 0,
  bleedPctPerSec: 0,
  rerollExtra: 0,
  extraSlots: 0,
};

/** Different relics the player does not own yet; fewer when not enough are left. At most one is cursed, the last. */
export function rollRelicOptions(
  relics: readonly Pick<RelicDefinition, 'id' | 'cursed'>[],
  owned: readonly string[],
  count: number,
  rng: () => number = Math.random,
  cursedPct = 0,
): string[] {
  const fresh = relics.filter(({ id }) => !owned.includes(id));
  const curses = fresh.filter(({ cursed }) => cursed);
  if (cursedPct > 0 && curses.length > 0 && rng() * 100 < cursedPct) {
    const curse = curses[Math.floor(rng() * curses.length)]!.id;
    return [...rollRelicOptions(relics, owned, count - 1, rng), curse];
  }
  const pool = fresh.filter(({ cursed }) => !cursed).map(({ id }) => id);
  const picked: string[] = [];
  while (picked.length < count && pool.length > 0) {
    picked.push(...pool.splice(Math.min(pool.length - 1, Math.floor(rng() * pool.length)), 1));
  }
  return picked;
}

export function collectRelicRules(
  owned: readonly string[],
  relics: Readonly<Record<string, Pick<RelicDefinition, 'rules'> | undefined>>,
): RelicRules {
  const total = { ...NO_RELIC_RULES };
  for (const id of owned) {
    const rules = relics[id]?.rules ?? {};
    for (const key of Object.keys(rules) as Array<keyof RelicRules>) total[key] += rules[key] ?? 0;
  }
  return total;
}

/** Rules that depend on the unit and the size of the squad. */
export function applyRelicStats(
  stats: UnitEffectiveStats,
  unit: Pick<UnitDefinition, 'cost'>,
  deployed: number,
  rules: RelicRules,
  config: RelicConfig,
): UnitEffectiveStats {
  const small = deployed <= config.smallSquadMax ? rules.smallSquadPct : 0;
  const costly = unit.cost >= config.costlyCost ? rules.costlyHpPct : 0;
  const haste = unit.cost <= config.cheapCost ? rules.cheapHastePct : 0;
  return {
    ...stats,
    hp: Math.round(stats.hp * (1 + (small + costly + rules.squadHpPct) / 100)),
    atk: Math.round(stats.atk * (1 + small / 100)),
    skillPowerPct: stats.skillPowerPct + rules.skillPowerPct,
    attackSpeed: Number((stats.attackSpeed * (1 + (haste + rules.hastePct) / 100)).toFixed(3)),
  };
}

export interface BlowContext {
  /** Health the attacker has left, 0 to 1. */
  hpShare: number;
  /** Friends that fell in this fight. */
  fallen: number;
  /** The target is stunned or frozen. */
  targetHeld: boolean;
}

export function damageDealtMult(rules: RelicRules, { hpShare, fallen, targetHeld }: BlowContext): number {
  const pct =
    rules.dealtPct +
    rules.lowHpPct * (1 - Math.min(1, Math.max(0, hpShare))) +
    rules.vengeancePct * fallen +
    (targetHeld ? rules.heldPct : 0);
  return 1 + pct / 100;
}

export function damageTakenMult(rules: RelicRules, gold: number, config: RelicConfig): number {
  const armor = Math.min(config.goldArmorMaxPct, Math.floor(gold / config.goldPerArmorStep) * rules.goldArmorPct);
  return (1 + rules.takenPct / 100) * (1 - armor / 100);
}
