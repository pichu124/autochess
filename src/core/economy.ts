import { rollFragment } from './gear';
import { rollShopSlots, settle } from './shop';
import type { EconomyConfig, GearConfig, MergeEvent, PickOffer, ShopConfig, Streak, UnitDefinition, UnitInstance } from './types';

/** What the gold in hand earns after a won camp. */
export function savingsOf(held: number, { interest: { per, gold, max } }: EconomyConfig): number {
  return Math.min(max, Math.floor(held / per) * gold);
}

/** `fallen` is how many heroes went down in the fight that was just won. */
export function streakAfter(streak: Streak | undefined, fallen: number): Streak {
  const kind = fallen === 0 ? 'clean' : 'rough';
  return { kind, count: streak?.kind === kind ? streak.count + 1 : 1 };
}

export function streakGold({ kind, count }: Streak, { streak }: EconomyConfig): number {
  const steps = streak[kind];
  return steps[Math.min(count, steps.length) - 1] ?? 0;
}

/** Heroes to choose one from for free, each with a part of gear. They are a little better than those in the shop. */
export function rollPick(
  runLevel: number,
  pool: readonly UnitDefinition[],
  shopConfig: ShopConfig,
  gearConfig: GearConfig,
  { pick }: EconomyConfig,
  rng: () => number,
): PickOffer[] {
  const offers: PickOffer[] = [];
  let left = [...pool];
  while (offers.length < pick.offers && left.length > 0) {
    const [slot] = rollShopSlots(runLevel + pick.levelBonus, left, { ...shopConfig, slotsCount: 1 }, rng);
    if (!slot?.unitId) break;
    offers.push({ unitId: slot.unitId, gearId: rollFragment(gearConfig, rng) });
    left = left.filter(({ id }) => id !== slot.unitId);
  }
  return offers;
}

function equalsOf(unit: UnitInstance, pool: readonly UnitDefinition[]): UnitDefinition[] {
  const cost = pool.find(({ id }) => id === unit.definitionId)?.cost;
  return pool.filter((def) => def.cost === cost && def.id !== unit.definitionId);
}

export function canTrade(unit: UnitInstance, pool: readonly UnitDefinition[]): boolean {
  return unit.star < 3 && equalsOf(unit, pool).length > 0;
}

/** Sends a hero away for another of the same price and stars. Null when that cannot be done. */
export function tradeUnit(
  roster: readonly UnitInstance[],
  unitId: string,
  pool: readonly UnitDefinition[],
  shopConfig: ShopConfig,
  rng: () => number,
): { roster: UnitInstance[]; merges: MergeEvent[]; got: UnitDefinition } | null {
  const mine = roster.find(({ instanceId }) => instanceId === unitId);
  if (!mine || !canTrade(mine, pool)) return null;
  const equals = equalsOf(mine, pool);
  const got = equals[Math.floor(rng() * equals.length)]!;
  const swapped = roster.map((unit) => (unit === mine ? { ...unit, definitionId: got.id } : unit));
  const defs = Object.fromEntries(pool.map((def) => [def.id, def]));
  const { roster: next, merges } = settle(swapped, defs, shopConfig);
  return { roster: next, merges, got };
}
