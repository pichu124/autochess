import { feedCopies, hungryOf } from './awakening';
import type {
  MergeEvent,
  ShopConfig,
  ShopSlot,
  ShopState,
  StarLevel,
  UnitCost,
  UnitDefinition,
  UnitInstance,
} from './types';

const COSTS: readonly UnitCost[] = ['1', '2', '3', '4', '5'];

function pickTierWeights(playerLevel: number, shopConfig: ShopConfig): Record<UnitCost, number> {
  const sorted = [...shopConfig.tierWeightsByLevel].sort((a, b) => a.minLevel - b.minLevel);
  const reached = sorted.filter(({ minLevel }) => playerLevel >= minLevel).at(-1) ?? sorted[0];
  return reached?.weights ?? { '1': 100, '2': 0, '3': 0, '4': 0, '5': 0 };
}

function rollTierCost(weights: Record<UnitCost, number>, rng: () => number): number {
  let left = rng() * COSTS.reduce((sum, cost) => sum + weights[cost], 0);
  return Number(COSTS.find((cost) => (left -= weights[cost]) < 0) ?? 1);
}

export function rollShopSlots(
  playerLevel: number,
  unitDefs: readonly UnitDefinition[],
  shopConfig: ShopConfig,
  rng: () => number = Math.random,
  ownedIds: readonly string[] = [],
  pinnedIds: readonly string[] = [],
): ShopSlot[] {
  const weightOf = ({ id }: UnitDefinition) =>
    pinnedIds.includes(id) ? shopConfig.pinnedWeight : ownedIds.includes(id) ? shopConfig.ownedWeight : 1;
  const weights = pickTierWeights(playerLevel, shopConfig);
  const byCost = new Map<number, UnitDefinition[]>();
  for (const def of unitDefs) {
    const bucket = byCost.get(def.cost) ?? [];
    bucket.push(def);
    byCost.set(def.cost, bucket);
  }

  const slots: ShopSlot[] = [];
  for (let i = 0; i < shopConfig.slotsCount; i += 1) {
    const rolledCost = rollTierCost(weights, rng);
    const pool = byCost.get(rolledCost);
    const candidatePool = pool && pool.length > 0 ? pool : unitDefs;
    let left = rng() * candidatePool.reduce((sum, def) => sum + weightOf(def), 0);
    const chosen = candidatePool.find((def) => (left -= weightOf(def)) < 0) ?? candidatePool.at(-1);

    slots.push({
      slotIndex: i,
      unitId: chosen ? chosen.id : null,
      cost: chosen ? chosen.cost : 0,
      sold: !chosen,
    });
  }

  return slots;
}

export function createInitialShop(
  playerLevel: number,
  unitDefs: readonly UnitDefinition[],
  shopConfig: ShopConfig,
  rng: () => number = Math.random,
): ShopState {
  return {
    slots: rollShopSlots(playerLevel, unitDefs, shopConfig, rng),
    rerollCost: shopConfig.rerollCost,
  };
}

export interface RerollShopResult {
  ok: boolean;
  reason?: 'insufficient_gold' | 'all_locked';
  gold: number;
  shop: ShopState;
}

/** What the next reroll costs. */
export function rerollPrice({ rerollCost, rerolls = 0, freeRerolls = 0 }: ShopState, { rerollRise: { every, most } }: ShopConfig): number {
  if (freeRerolls > 0) return 0;
  return rerollCost + Math.min(most, Math.floor(rerolls / every));
}

export function rerollShop(
  shopState: ShopState,
  gold: number,
  playerLevel: number,
  unitDefs: readonly UnitDefinition[],
  shopConfig: ShopConfig,
  rng: () => number = Math.random,
  ownedIds: readonly string[] = [],
): RerollShopResult {
  const stays = (slot: ShopSlot | undefined) => slot?.locked === true && !slot.sold;
  if (shopState.slots.every(stays)) return { ok: false, reason: 'all_locked', gold, shop: shopState };
  const price = rerollPrice(shopState, shopConfig);
  if (gold < price) return { ok: false, reason: 'insufficient_gold', gold, shop: shopState };

  const fresh = rollShopSlots(playerLevel, unitDefs, shopConfig, rng, ownedIds, shopState.pinned);

  return {
    ok: true,
    gold: gold - price,
    shop: {
      ...shopState,
      ...(shopState.freeRerolls ? { freeRerolls: shopState.freeRerolls - 1 } : { rerolls: (shopState.rerolls ?? 0) + 1 }),
      slots: fresh.map((slot, i) => (stays(shopState.slots[i]) ? shopState.slots[i]! : slot)),
    },
  };
}

export function toggleSlotLock(shop: ShopState, slotIndex: number): ShopState {
  const flip = (slot: ShopSlot) => (slot.slotIndex === slotIndex && !slot.sold ? { ...slot, locked: !slot.locked } : slot);
  return { ...shop, slots: shop.slots.map(flip) };
}

/** Marks a unit as wanted, or no longer. One too many is not added. */
export function togglePinned(shop: ShopState, unitId: string, { maxPinned }: ShopConfig): ShopState {
  const pinned = shop.pinned ?? [];
  if (pinned.includes(unitId)) return { ...shop, pinned: pinned.filter((id) => id !== unitId) };
  return pinned.length < maxPinned ? { ...shop, pinned: [...pinned, unitId] } : shop;
}

export interface EquipmentReassignment {
  fromUnitId: string;
  toUnitId: string;
}

export interface ResolveMergesResult {
  roster: UnitInstance[];
  merges: MergeEvent[];
  reassignedEquipment: EquipmentReassignment[];
}

/**
 * Automatically merges 3 identical 1-star units into 2-star, and 3 identical 2-star units into 3-star.
 * Preserves deployed state and grid coordinates if any consumed unit was deployed.
 */
export function resolveStarUpMerges(
  roster: readonly UnitInstance[],
  unitDefs?: Readonly<Record<string, UnitDefinition>>,
): ResolveMergesResult {
  let working: UnitInstance[] = roster.map((unit) => ({ ...unit }));
  const merges: MergeEvent[] = [];
  const reassignedEquipment: EquipmentReassignment[] = [];

  let mergedAny = true;
  while (mergedAny) {
    mergedAny = false;
    const groups = new Map<string, UnitInstance[]>();

    for (const unit of working) {
      if (unit.star >= 3) continue;
      if (unitDefs && !unitDefs[unit.definitionId]) continue;
      const key = `${unit.definitionId}::${unit.star}`;
      const list = groups.get(key) ?? [];
      list.push(unit);
      groups.set(key, list);
    }

    for (const group of groups.values()) {
      if (group.length < 3) continue;

      // Prefer keeping a deployed unit as the survivor so formation stays intact.
      const ordered = [...group].sort((a, b) => Number(b.deployed) - Number(a.deployed));
      const survivor = ordered[0];
      const second = ordered[1];
      const third = ordered[2];
      if (!survivor || !second || !third) continue;

      const fromStar = survivor.star;
      const toStar = (fromStar + 1) as StarLevel;
      const consumedIds = new Set<string>([second.instanceId, third.instanceId]);

      const updatedSurvivor: UnitInstance = {
        ...survivor,
        star: toStar,
        deployed: survivor.deployed || second.deployed || third.deployed,
        ...(group.some(({ fused }) => fused) && { fused: [survivor, second, third].find(({ fused }) => fused)?.fused }),
        gridCol: survivor.gridCol ?? second.gridCol ?? third.gridCol,
        gridRow: survivor.gridRow ?? second.gridRow ?? third.gridRow,
      };

      working = working
        .filter((unit) => !consumedIds.has(unit.instanceId))
        .map((unit) => (unit.instanceId === survivor.instanceId ? updatedSurvivor : unit));

      merges.push({
        definitionId: survivor.definitionId,
        fromStar,
        toStar,
        consumedInstanceIds: [survivor.instanceId, second.instanceId, third.instanceId],
        resultInstanceId: survivor.instanceId,
      });

      reassignedEquipment.push(
        { fromUnitId: second.instanceId, toUnitId: survivor.instanceId },
        { fromUnitId: third.instanceId, toUnitId: survivor.instanceId },
      );

      mergedAny = true;
      break;
    }
  }

  return {
    roster: working,
    merges,
    reassignedEquipment,
  };
}

/** Merges first; then what is left over goes into units that already have all their stars. */
export function settle(roster: readonly UnitInstance[], unitDefs: Readonly<Record<string, UnitDefinition>>, { awakening }: ShopConfig): ResolveMergesResult {
  const early = feedCopies(roster, unitDefs, awakening);
  const merged = resolveStarUpMerges(early.roster, unitDefs);
  const late = feedCopies(merged.roster, unitDefs, awakening);
  return {
    roster: late.roster,
    merges: [...early.merges, ...merged.merges, ...late.merges],
    reassignedEquipment: [...early.reassignedEquipment, ...merged.reassignedEquipment, ...late.reassignedEquipment],
  };
}

function copiesIn({ star, fed = 0 }: UnitInstance): number {
  return 3 ** (star - 1) + fed;
}

const FULL_STAR_COPIES = 9;

/** What the next copy of a hero costs somebody with this roster. */
export function priceOf(
  unitId: string,
  roster: readonly UnitInstance[],
  unitDefs: Readonly<Record<string, UnitDefinition>>,
  { priceRise }: ShopConfig,
): number {
  const owned = roster.filter(({ definitionId }) => definitionId === unitId).reduce((sum, unit) => sum + copiesIn(unit), 0);
  const beyond = Math.max(0, Math.floor((owned - FULL_STAR_COPIES) / priceRise.copies) + 1);
  return (unitDefs[unitId]?.cost ?? 0) + Math.floor(owned / priceRise.copies) * priceRise.gold + beyond * priceRise.fullStarGold;
}

export interface BuyShopUnitParams {
  shop: ShopState;
  slotIndex: number;
  gold: number;
  roster: readonly UnitInstance[];
  unitDefs: Readonly<Record<string, UnitDefinition>>;
  shopConfig: ShopConfig;
  idGenerator: () => string;
}

export interface BuyShopUnitResult {
  ok: boolean;
  reason?: 'invalid_slot' | 'already_sold' | 'insufficient_gold' | 'bench_full';
  gold: number;
  shop: ShopState;
  roster: UnitInstance[];
  purchasedUnit?: UnitInstance;
  merges: MergeEvent[];
  reassignedEquipment: EquipmentReassignment[];
}

export function buyShopUnit(params: BuyShopUnitParams): BuyShopUnitResult {
  const { shop, slotIndex, gold, roster, unitDefs, shopConfig, idGenerator } = params;
  const slot = shop.slots.find((entry) => entry.slotIndex === slotIndex);
  if (!slot || !slot.unitId) {
    return {
      ok: false,
      reason: 'invalid_slot',
      gold,
      shop,
      roster: [...roster],
      merges: [],
      reassignedEquipment: [],
    };
  }

  if (slot.sold) {
    return {
      ok: false,
      reason: 'already_sold',
      gold,
      shop,
      roster: [...roster],
      merges: [],
      reassignedEquipment: [],
    };
  }

  const def = unitDefs[slot.unitId];
  if (!def) {
    return {
      ok: false,
      reason: 'invalid_slot',
      gold,
      shop,
      roster: [...roster],
      merges: [],
      reassignedEquipment: [],
    };
  }

  const price = priceOf(slot.unitId, roster, unitDefs, shopConfig);
  if (gold < price) {
    return {
      ok: false,
      reason: 'insufficient_gold',
      gold,
      shop,
      roster: [...roster],
      merges: [],
      reassignedEquipment: [],
    };
  }

  const benchCount = roster.filter((unit) => !unit.deployed).length;
  const sameOneStarCount = roster.filter(
    (unit) => unit.definitionId === slot.unitId && unit.star === 1,
  ).length;
  const willMergeOnBuy = sameOneStarCount >= 2 || hungryOf(roster, slot.unitId, unitDefs, shopConfig.awakening) !== null;

  if (benchCount >= shopConfig.benchCapacity && !willMergeOnBuy) {
    return {
      ok: false,
      reason: 'bench_full',
      gold,
      shop,
      roster: [...roster],
      merges: [],
      reassignedEquipment: [],
    };
  }

  const purchasedUnit: UnitInstance = {
    instanceId: idGenerator(),
    definitionId: slot.unitId,
    star: 1,
    deployed: false,
  };

  const nextRoster = [...roster, purchasedUnit];
  const mergeResult = settle(nextRoster, unitDefs, shopConfig);

  const nextShop: ShopState = {
    ...shop,
    slots: shop.slots.map((entry) =>
      entry.slotIndex === slotIndex ? { ...entry, sold: true } : entry,
    ),
  };

  return {
    ok: true,
    gold: gold - price,
    shop: nextShop,
    roster: mergeResult.roster,
    purchasedUnit,
    merges: mergeResult.merges,
    reassignedEquipment: mergeResult.reassignedEquipment,
  };
}

export interface SellUnitResult {
  ok: boolean;
  reason?: 'unit_not_found';
  roster: UnitInstance[];
  refundGold: number;
  removedUnitId: string | null;
}

export function sellUnit(
  roster: readonly UnitInstance[],
  unitId: string,
  unitDefs: Readonly<Record<string, UnitDefinition>>,
  shopConfig: ShopConfig,
): SellUnitResult {
  const target = roster.find((unit) => unit.instanceId === unitId);
  if (!target) {
    return {
      ok: false,
      reason: 'unit_not_found',
      roster: [...roster],
      refundGold: 0,
      removedUnitId: null,
    };
  }

  const def = unitDefs[target.definitionId];
  const baseCost = def ? def.cost : 1;
  const copyCount = copiesIn(target);
  const rawRefund = baseCost * copyCount * (target.star === 1 ? 1 : shopConfig.sellRefundRatio);
  const refundGold = Math.max(1, Math.floor(rawRefund));

  return {
    ok: true,
    roster: roster.filter((unit) => unit.instanceId !== unitId),
    refundGold,
    removedUnitId: unitId,
  };
}

export interface ToggleDeploymentResult {
  ok: boolean;
  reason?: 'unit_not_found' | 'squad_full' | 'bench_full' | 'min_one_deployed';
  roster: UnitInstance[];
}

export function toggleUnitDeployment(
  roster: readonly UnitInstance[],
  unitId: string,
  maxSquadSlots: number,
  benchCapacity: number,
): ToggleDeploymentResult {
  const target = roster.find((unit) => unit.instanceId === unitId);
  if (!target) {
    return {
      ok: false,
      reason: 'unit_not_found',
      roster: roster.map((unit) => ({ ...unit })),
    };
  }

  const deployedCount = roster.filter((unit) => unit.deployed).length;
  const benchCount = roster.length - deployedCount;

  if (!target.deployed) {
    if (deployedCount >= maxSquadSlots) {
      return {
        ok: false,
        reason: 'squad_full',
        roster: roster.map((unit) => ({ ...unit })),
      };
    }
    return {
      ok: true,
      roster: roster.map((unit) =>
        unit.instanceId === unitId ? { ...unit, deployed: true } : { ...unit },
      ),
    };
  }

  if (deployedCount <= 1) {
    return {
      ok: false,
      reason: 'min_one_deployed',
      roster: roster.map((unit) => ({ ...unit })),
    };
  }

  if (benchCount >= benchCapacity) {
    return {
      ok: false,
      reason: 'bench_full',
      roster: roster.map((unit) => ({ ...unit })),
    };
  }

  return {
    ok: true,
    roster: roster.map((unit) =>
      unit.instanceId === unitId ? { ...unit, deployed: false } : { ...unit },
    ),
  };
}

/**
 * Promotes highest-star (tie-break newest/highest index) bench units to deployed
 * until deployed count reaches maxSquadSlots or bench is empty.
 */
export function autoDeployUpToLimit(
  roster: readonly UnitInstance[],
  maxSquadSlots: number,
): UnitInstance[] {
  const working = roster.map((unit) => ({ ...unit }));
  let deployedCount = working.filter((unit) => unit.deployed).length;

  while (deployedCount < maxSquadSlots) {
    let bestIdx = -1;
    let bestStar = -1;
    for (let i = 0; i < working.length; i += 1) {
      const unit = working[i]!;
      if (unit.deployed) continue;
      if (unit.star > bestStar || (unit.star === bestStar && i > bestIdx)) {
        bestStar = unit.star;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const chosen = working[bestIdx]!;
    working[bestIdx] = { ...chosen, deployed: true };
    deployedCount += 1;
  }

  return working;
}

/** Adds a unit that costs nothing. Null when the bench is full and it would not merge. */
export function recruitUnit(
  roster: readonly UnitInstance[],
  definitionId: string,
  unitDefs: Record<string, UnitDefinition>,
  shopConfig: ShopConfig,
  idGenerator: () => string,
): { roster: UnitInstance[]; merges: MergeEvent[] } | null {
  const alike = roster.filter((unit) => unit.definitionId === definitionId && unit.star === 1).length;
  const hasRoom = roster.filter((unit) => !unit.deployed).length < shopConfig.benchCapacity;
  if (alike < 2 && !hasRoom && !hungryOf(roster, definitionId, unitDefs, shopConfig.awakening)) return null;
  return settle([...roster, { instanceId: idGenerator(), definitionId, star: 1, deployed: false }], unitDefs, shopConfig);
}
