import type { CraftedGear, GearConfig, GearDefinition, GearEffects, StatModifier, UnitInstance } from './types';

export const NO_GEAR_EFFECTS: GearEffects = {
  executePct: 0,
  splashPct: 0,
  lifestealPct: 0,
  giantHitPct: 0,
  manaPerHit: 0,
  openingHastePct: 0,
  dodgePct: 0,
  freezeChancePct: 0,
  chainPct: 0,
  thornsPct: 0,
  guardPct: 0,
  openingShieldPct: 0,
  revivePct: 0,
  castHealPct: 0,
  openingManaPct: 0,
};

/** What two fragments become; null unless both are fragments. */
export function combineGear(a: string, b: string, config: GearConfig): string | null {
  const recipe = config.crafted.find(
    ({ from }) => (from[0] === a && from[1] === b) || (from[0] === b && from[1] === a),
  );
  return recipe?.id ?? null;
}

/** Where a new piece would go: the slot of a fragment it merges with, or a free one. */
function plan(worn: readonly string[], gearId: string, config: GearConfig): { slot: number; result: string } | null {
  for (let slot = 0; slot < worn.length; slot += 1) {
    const result = combineGear(worn[slot]!, gearId, config);
    if (result) return { slot, result };
  }
  return worn.length < config.slotsPerUnit ? { slot: worn.length, result: gearId } : null;
}

/** What the unit would hold after getting this piece; null when it has no room. */
export function previewEquip(unit: UnitInstance, gearId: string, config: GearConfig): string | null {
  return plan(unit.gear ?? [], gearId, config)?.result ?? null;
}

export interface EquipGearResult {
  ok: boolean;
  reason?: 'unit_not_found' | 'not_in_bag' | 'slots_full';
  roster: UnitInstance[];
  bag: string[];
  /** The finished piece this just forged. */
  crafted: string | null;
}

const without = (bag: readonly string[], gearId: string): string[] => {
  const index = bag.indexOf(gearId);
  return bag.filter((_, i) => i !== index);
};

export function equipGear(
  roster: readonly UnitInstance[],
  bag: readonly string[],
  unitId: string,
  gearId: string,
  config: GearConfig,
): EquipGearResult {
  const refuse = (reason: EquipGearResult['reason']): EquipGearResult => ({
    ok: false,
    reason,
    roster: [...roster],
    bag: [...bag],
    crafted: null,
  });
  const target = roster.find((unit) => unit.instanceId === unitId);
  if (!target) return refuse('unit_not_found');
  if (!bag.includes(gearId)) return refuse('not_in_bag');
  const worn = target.gear ?? [];
  const step = plan(worn, gearId, config);
  if (!step) return refuse('slots_full');

  const gear = [...worn];
  gear[step.slot] = step.result;
  return {
    ok: true,
    roster: roster.map((unit) => (unit === target ? { ...unit, gear } : unit)),
    bag: without(bag, gearId),
    crafted: step.result === gearId ? null : step.result,
  };
}

export function unequipGear(
  roster: readonly UnitInstance[],
  bag: readonly string[],
  unitId: string,
  gearId: string,
): { ok: boolean; roster: UnitInstance[]; bag: string[] } {
  const target = roster.find((unit) => unit.instanceId === unitId && unit.gear?.includes(gearId));
  if (!target) return { ok: false, roster: [...roster], bag: [...bag] };
  return {
    ok: true,
    roster: roster.map((unit) => (unit === target ? { ...unit, gear: without(unit.gear ?? [], gearId) } : unit)),
    bag: [...bag, gearId],
  };
}

/** Units that were sold or merged away leave their gear in the bag. */
export function reclaimLostGear(
  before: readonly UnitInstance[],
  after: readonly UnitInstance[],
  bag: readonly string[],
): string[] {
  const kept = new Set(after.map((unit) => unit.instanceId));
  return [...bag, ...before.filter((unit) => !kept.has(unit.instanceId)).flatMap((unit) => unit.gear ?? [])];
}

type GearLookup = Readonly<Record<string, GearDefinition | CraftedGear | undefined>>;

const wornBy = (unit: UnitInstance, gear: GearLookup) => (unit.gear ?? []).flatMap((id) => gear[id] ?? []);

export function gearModifiers(unit: UnitInstance, gear: GearLookup): StatModifier[] {
  return wornBy(unit, gear).map((piece) => piece.modifiers);
}

export function gearEffects(unit: UnitInstance, gear: GearLookup): GearEffects {
  return wornBy(unit, gear).reduce((total, { effects = {} }) => addEffects(total, effects), NO_GEAR_EFFECTS);
}

export function addEffects(total: GearEffects, extra: Partial<GearEffects>, share = 1): GearEffects {
  const sum = { ...total };
  for (const key of Object.keys(extra) as Array<keyof GearEffects>) sum[key] += (extra[key] ?? 0) * share;
  return sum;
}

export function rollFragment(config: GearConfig, rng: () => number = Math.random): string {
  return config.fragments[Math.min(config.fragments.length - 1, Math.floor(rng() * config.fragments.length))]!.id;
}
