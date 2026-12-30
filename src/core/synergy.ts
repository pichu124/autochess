import { traitBonusOf } from './ruleBreakers';
import type {
  StarScalingTable,
  StatModifier,
  SynergyDefinition,
  SynergyId,
  SynergyStatus,
  UnitDefinition,
  UnitEffectiveStats,
  UnitInstance,
} from './types';

export const EMPTY_MODIFIER: Readonly<StatModifier> = {};

export const STAT_MODIFIER_KEYS: readonly (keyof StatModifier)[] = [
  'flatHp',
  'hpPct',
  'flatAtk',
  'atkPct',
  'flatDef',
  'attackSpeedPct',
  'skillPowerPct',
  'manaRegenPct',
  'hpRegenPctPerSec',
  'critChancePct',
  'critDamagePct',
  'damageReductionPct',
];

export function mergeStatModifiers(...mods: Array<StatModifier | null | undefined>): StatModifier {
  const result: StatModifier = {};
  for (const mod of mods) {
    if (!mod) continue;
    for (const key of STAT_MODIFIER_KEYS) {
      const value = mod[key];
      if (value !== undefined && value !== 0) {
        result[key] = (result[key] ?? 0) + value;
      }
    }
  }
  return result;
}

export function scaleStatModifier(mod: StatModifier, factor: number): StatModifier {
  const result: StatModifier = {};
  for (const key of STAT_MODIFIER_KEYS) {
    const value = mod[key];
    if (value !== undefined && value !== 0) {
      result[key] = Math.round(value * factor * 100) / 100;
    }
  }
  return result;
}

/**
 * Computes active Origin and Class synergies from deployed units.
 * Duplicate instances of the same unit definitionId count only once.
 */
export function calculateSynergies(
  deployedUnits: readonly UnitInstance[],
  unitDefs: Readonly<Record<string, UnitDefinition>>,
  synergyDefs: readonly SynergyDefinition[],
  /** Added to every origin that at least one unit has. */
  extraCount = 0,
): SynergyStatus[] {
  const uniqueDefIds = new Set<string>();
  for (const unit of deployedUnits) {
    if (unit.deployed) {
      uniqueDefIds.add(unit.definitionId);
      if (unit.fused) uniqueDefIds.add(unit.fused);
    }
  }

  const traitCounts = new Map<SynergyId, number>();
  for (const defId of uniqueDefIds) {
    const def = unitDefs[defId];
    if (!def) continue;
    for (const origin of new Set(def.origins)) {
      traitCounts.set(origin, (traitCounts.get(origin) ?? 0) + 1);
    }
    for (const unitClass of new Set(def.classes)) {
      traitCounts.set(unitClass, (traitCounts.get(unitClass) ?? 0) + 1);
    }
  }

  const everyTrait = traitBonusOf(deployedUnits, unitDefs);
  return synergyDefs.map((syn) => {
    const present = traitCounts.get(syn.id) ?? 0;
    const extra = everyTrait + (syn.kind === 'origin' ? extraCount : 0);
    const count = present > 0 ? present + extra : 0;
    const sortedThresholds = [...syn.thresholds].sort((a, b) => a.count - b.count);
    let activeThreshold = 0;
    let activeModifiers: StatModifier | null = null;
    let nextThreshold: number | null = null;

    for (const threshold of sortedThresholds) {
      if (count >= threshold.count) {
        activeThreshold = threshold.count;
        activeModifiers = threshold.modifiers;
      } else if (nextThreshold === null) {
        nextThreshold = threshold.count;
      }
    }

    return {
      id: syn.id,
      kind: syn.kind,
      count,
      activeThreshold,
      nextThreshold,
      activeModifiers,
    };
  });
}

export function unitHasSynergyTrait(unitDef: UnitDefinition, synergyId: SynergyId): boolean {
  return (
    unitDef.origins.includes(synergyId as UnitDefinition['origins'][number]) ||
    unitDef.classes.includes(synergyId as UnitDefinition['classes'][number])
  );
}

/**
 * Aggregates all active synergy modifiers that apply to a specific unit definition.
 */
export function aggregateSynergyModifiers(
  statuses: readonly SynergyStatus[],
  synergyDefs: readonly SynergyDefinition[],
  unitDef: UnitDefinition,
): StatModifier {
  const defMap = new Map<SynergyId, SynergyDefinition>(synergyDefs.map((def) => [def.id, def]));
  const applicable: StatModifier[] = [];

  for (const status of statuses) {
    if (!status.activeModifiers || status.activeThreshold <= 0) continue;
    const def = defMap.get(status.id);
    if (!def) continue;

    if (def.appliesTo === 'all' || unitHasSynergyTrait(unitDef, def.id)) {
      applicable.push(status.activeModifiers);
    }
  }

  return mergeStatModifiers(...applicable);
}

export interface ComputeUnitEffectiveStatsParams {
  unit: UnitInstance;
  unitDef: UnitDefinition;
  starScaling: StarScalingTable;
  synergyStatuses?: readonly SynergyStatus[];
  synergyDefs?: readonly SynergyDefinition[];
  equipmentModifiers?: readonly StatModifier[];
  runBuffModifiers?: StatModifier;
  talentModifiers?: StatModifier;
}

export function computeUnitEffectiveStats(
  params: ComputeUnitEffectiveStatsParams,
): UnitEffectiveStats {
  const {
    unit,
    unitDef,
    starScaling,
    synergyStatuses = [],
    synergyDefs = [],
    equipmentModifiers = [],
    runBuffModifiers,
    talentModifiers,
  } = params;

  const starKey = String(unit.star) as '1' | '2' | '3';
  const scaling = starScaling[starKey];
  const base = unitDef.baseStats;

  const synergyMod = aggregateSynergyModifiers(synergyStatuses, synergyDefs, unitDef);
  const totalMod = mergeStatModifiers(
    synergyMod,
    ...equipmentModifiers,
    runBuffModifiers,
    talentModifiers,
  );

  const scaledHp = base.hp * scaling.hpMult + (totalMod.flatHp ?? 0);
  const scaledAtk = base.atk * scaling.atkMult + (totalMod.flatAtk ?? 0);
  const scaledDef = base.def * scaling.defMult + (totalMod.flatDef ?? 0);

  const hp = Math.max(1, Math.round(scaledHp * (1 + (totalMod.hpPct ?? 0) / 100)));
  const atk = Math.max(1, Math.round(scaledAtk * (1 + (totalMod.atkPct ?? 0) / 100)));
  const def = Math.max(0, Math.round(scaledDef));
  const attackSpeed = Number(
    Math.max(0.2, base.attackSpeed * (1 + (totalMod.attackSpeedPct ?? 0) / 100)).toFixed(3),
  );
  const critChancePct = Math.min(100, Math.max(0, base.critChancePct + (totalMod.critChancePct ?? 0)));
  const critDamagePct = Math.max(100, base.critDamagePct + (totalMod.critDamagePct ?? 0));
  const damageReductionPct = Math.min(75, Math.max(0, totalMod.damageReductionPct ?? 0));

  return {
    hp,
    atk,
    def,
    attackSpeed,
    range: base.range,
    moveSpeed: base.moveSpeed,
    maxMana: base.maxMana,
    manaRegenPct: totalMod.manaRegenPct ?? 0,
    hpRegenPctPerSec: totalMod.hpRegenPctPerSec ?? 0,
    skillPowerPct: totalMod.skillPowerPct ?? 0,
    critChancePct,
    critDamagePct,
    damageReductionPct,
  };
}
