import type { EnemyArchetype, TameConfig, TameSkillId, UnitDefinition, UnitEffectiveStats } from './types';

const NOT_FOR_TAMING: ReadonlySet<string> = new Set(['exploder', 'breaker', 'caster']);

/** Bosses and champions follow nobody, and some only know how to blow up or how to break gates. */
export function canTame({ bossConfig, dropMinRarity, behavior }: EnemyArchetype): boolean {
  return !bossConfig && !dropMinRarity && !NOT_FOR_TAMING.has(behavior?.kind ?? '');
}

/** Who stays behind after a won camp, and how many camps in a row nobody did. */
export function meetTame(
  camp: readonly EnemyArchetype[],
  current: string | undefined,
  misses: number,
  rng: () => number,
  { chancePct, sureAfter }: TameConfig,
): { archetypeId: string | null; misses: number } {
  const willing = camp.filter((foe) => canTame(foe) && foe.id !== current);
  if (willing.length === 0) return { archetypeId: null, misses };
  if (misses < sureAfter && rng() * 100 >= chancePct) return { archetypeId: null, misses: misses + 1 };
  return { archetypeId: willing[Math.floor(rng() * willing.length)]!.id, misses: 0 };
}

/** The foe as a fighter of the player: its own body, and a skill like the trick it had. */
export function tamedUnit(foe: EnemyArchetype, stageStat: number, campsWon: number, config: TameConfig): { definition: UnitDefinition; stats: UnitEffectiveStats } {
  const share = (config.statPct / 100) * stageStat * (1 + (config.perCampPct * campsWon) / 100);
  const kind = foe.behavior?.kind;
  const id: TameSkillId = kind && kind in config.skills ? (kind as TameSkillId) : foe.role === 'boss' ? 'melee' : foe.role;
  const stats: UnitEffectiveStats = {
    hp: Math.round(foe.hp * share),
    atk: Math.round(foe.atk * share),
    def: foe.def,
    attackSpeed: foe.attackSpeed,
    range: foe.range,
    moveSpeed: foe.moveSpeed,
    maxMana: config.mana,
    manaRegenPct: 0,
    hpRegenPctPerSec: 0,
    skillPowerPct: 0,
    critChancePct: 5,
    critDamagePct: 150,
    damageReductionPct: 0,
  };
  return {
    stats,
    definition: {
      id: foe.id,
      nameKey: foe.nameKey,
      cost: 0,
      origins: [],
      classes: [],
      baseStats: { ...stats, startingMana: config.startingMana },
      ultimate: { ...config.skills[id], id: `tame_${id}`, nameKey: `tame.skill.${id}`, descriptionKey: '' },
      visual: { textureKey: foe.textureKey ?? `enemy_${foe.id}`, primaryColor: foe.color, accentColor: foe.color, shape: 'circle' },
    },
  };
}
