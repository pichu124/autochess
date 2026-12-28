import { describe, expect, it } from 'vitest';
import {
  autoDeployUpToLimit,
  buyShopUnit,
  createInitialShop,
  rerollShop,
  resolveStarUpMerges,
  sellUnit,
  togglePinned,
  toggleSlotLock,
  toggleUnitDeployment,
} from '../core/shop';
import type { ShopState, UnitInstance } from '../core/types';
import { SHOP_CONFIG, UNIT_MAP, UNITS } from '../data';

function seqRng(values: number[]): () => number {
  let i = 0;
  return () => {
    const val = values[i % values.length] ?? 0;
    i += 1;
    return val;
  };
}

function makeIdGen(prefix = 'id'): () => string {
  let count = 0;
  return () => {
    count += 1;
    return `${prefix}_${count}`;
  };
}

describe('shop economy & 3-to-1 star-up merges', () => {
  it('rolls 5 shop slots respecting configured shop size', () => {
    const shop = createInitialShop(1, UNITS, SHOP_CONFIG, seqRng([0.1, 0.2, 0.8, 0.4, 0.99]));
    expect(shop.slots).toHaveLength(5);
    expect(shop.rerollCost).toBe(SHOP_CONFIG.rerollCost);
    for (const slot of shop.slots) {
      expect(slot.unitId).not.toBeNull();
      expect(slot.sold).toBe(false);
    }
  });

  it('offers 4-gold legends only later in a run, and seldom', () => {
    const legends = (level: number) => {
      const rolls = Array.from({ length: 400 }, () => createInitialShop(level, UNITS, SHOP_CONFIG).slots).flat();
      return rolls.filter(({ cost }) => cost === 4).length / rolls.length;
    };
    expect(legends(1)).toBe(0);
    expect(legends(9)).toBeGreaterThan(0.05);
    expect(legends(9)).toBeLessThan(0.3);
  });

  it('keeps a higher price for refreshing once it was raised', () => {
    const shop = { ...createInitialShop(1, UNITS, SHOP_CONFIG), rerollCost: 4 };
    const next = rerollShop(shop, 10, 1, UNITS, SHOP_CONFIG);
    expect(next.gold).toBe(6);
    expect(next.shop.rerollCost).toBe(4);
  });

  it('prevents reroll when gold is insufficient and deducts cost otherwise', () => {
    const initial = createInitialShop(1, UNITS, SHOP_CONFIG, seqRng([0.1]));
    const fail = rerollShop(initial, 1, 1, UNITS, SHOP_CONFIG, seqRng([0.5]));
    expect(fail.ok).toBe(false);
    expect(fail.reason).toBe('insufficient_gold');
    expect(fail.gold).toBe(1);

    const ok = rerollShop(initial, 10, 3, UNITS, SHOP_CONFIG, seqRng([0.9, 0.5]));
    expect(ok.ok).toBe(true);
    expect(ok.gold).toBe(8);
    expect(ok.shop.slots).toHaveLength(5);
  });

  it('keeps locked offers when the rest is replaced', () => {
    const shop = toggleSlotLock(createInitialShop(5, UNITS, SHOP_CONFIG), 2);
    expect(shop.slots[2]!.locked).toBe(true);
    for (let i = 0; i < 20; i += 1) {
      const next = rerollShop(shop, 10, 5, UNITS, SHOP_CONFIG).shop;
      expect(next.slots[2]).toEqual(shop.slots[2]);
      expect(next.slots.filter(({ locked }) => locked)).toHaveLength(1);
    }
    expect(toggleSlotLock(shop, 2).slots[2]!.locked).toBe(false);
  });

  it('replaces a locked offer once it was bought, and takes no gold when nothing can change', () => {
    const shop = createInitialShop(5, UNITS, SHOP_CONFIG);
    const bought = { ...shop, slots: shop.slots.map((slot) => ({ ...slot, locked: true, sold: slot.slotIndex === 0 })) };
    const next = rerollShop(bought, 10, 5, UNITS, SHOP_CONFIG);
    expect(next.shop.slots[0]).toMatchObject({ sold: false });
    const full = { ...shop, slots: shop.slots.map((slot) => ({ ...slot, locked: true })) };
    expect(rerollShop(full, 10, 5, UNITS, SHOP_CONFIG)).toMatchObject({ ok: false, reason: 'all_locked', gold: 10 });
  });

  it('brings pinned units more often, up to a few of them', () => {
    const shop = createInitialShop(5, UNITS, SHOP_CONFIG);
    const pinned = togglePinned(shop, 'frost_fox', SHOP_CONFIG);
    const share = (from: ShopState) => {
      const slots = Array.from({ length: 400 }, () => rerollShop(from, 10, 5, UNITS, SHOP_CONFIG).shop.slots).flat();
      return slots.filter(({ unitId }) => unitId === 'frost_fox').length / slots.length;
    };
    expect(share(pinned)).toBeGreaterThan(share(shop) * 1.8);
    expect(rerollShop(pinned, 10, 5, UNITS, SHOP_CONFIG).shop.pinned).toEqual(['frost_fox']);
    expect(togglePinned(pinned, 'frost_fox', SHOP_CONFIG).pinned).toEqual([]);

    const many = UNITS.reduce((state, { id }) => togglePinned(state, id, SHOP_CONFIG), shop);
    expect(many.pinned).toHaveLength(SHOP_CONFIG.maxPinned);
  });

  it('merges 3 identical 1-star units into 2-star while preserving deployed status', () => {
    const roster: UnitInstance[] = [
      { instanceId: 'a', definitionId: 'iron_vanguard', star: 1, deployed: false },
      {
        instanceId: 'b',
        definitionId: 'iron_vanguard',
        star: 1,
        deployed: true,
        gridCol: 1,
        gridRow: 2,
      },
      { instanceId: 'c', definitionId: 'iron_vanguard', star: 1, deployed: false },
    ];

    const res = resolveStarUpMerges(roster, UNIT_MAP);
    expect(res.roster).toHaveLength(1);
    expect(res.roster[0]).toMatchObject({
      instanceId: 'b',
      definitionId: 'iron_vanguard',
      star: 2,
      deployed: true,
      gridCol: 1,
      gridRow: 2,
    });
    expect(res.merges).toHaveLength(1);
    expect(res.merges[0]).toMatchObject({
      definitionId: 'iron_vanguard',
      fromStar: 1,
      toStar: 2,
      resultInstanceId: 'b',
    });
    expect(res.reassignedEquipment).toEqual([
      { fromUnitId: 'a', toUnitId: 'b' },
      { fromUnitId: 'c', toUnitId: 'b' },
    ]);
  });

  it('cascades merges from 1-star to 2-star to 3-star automatically', () => {
    const roster: UnitInstance[] = Array.from({ length: 9 }, (_, i) => ({
      instanceId: `u${i + 1}`,
      definitionId: 'forest_ranger',
      star: 1 as const,
      deployed: i === 4,
    }));

    const res = resolveStarUpMerges(roster, UNIT_MAP);
    expect(res.roster).toHaveLength(1);
    expect(res.roster[0]?.star).toBe(3);
    expect(res.roster[0]?.deployed).toBe(true);
    expect(res.merges).toHaveLength(4); // three 1->2 merges + one 2->3 merge
  });

  it('allows buying a unit when bench is full if it completes a 3-of-a-kind merge', () => {
    const fullBench: UnitInstance[] = [
      { instanceId: 'v1', definitionId: 'iron_vanguard', star: 1, deployed: false },
      { instanceId: 'v2', definitionId: 'iron_vanguard', star: 1, deployed: false },
      ...Array.from({ length: SHOP_CONFIG.benchCapacity - 2 }, (_, idx) => {
        const fillerIds = [
          'bark_guardian',
          'void_acolyte',
          'steel_gunner',
          'thorn_weaver',
          'moss_colossus',
          'void_archon',
        ];
        return {
          instanceId: `b${idx}`,
          definitionId: fillerIds[idx % fillerIds.length]!,
          star: 1 as const,
          deployed: false,
        };
      }),
    ];

    const shop: ShopState = {
      rerollCost: 2,
      slots: [
        { slotIndex: 0, unitId: 'iron_vanguard', cost: 1, sold: false },
        { slotIndex: 1, unitId: 'forest_ranger', cost: 1, sold: false },
      ],
    };

    const failNonMerge = buyShopUnit({
      shop,
      slotIndex: 1,
      gold: 10,
      roster: fullBench,
      unitDefs: UNIT_MAP,
      shopConfig: SHOP_CONFIG,
      idGenerator: makeIdGen(),
    });
    expect(failNonMerge.ok).toBe(false);
    expect(failNonMerge.reason).toBe('bench_full');

    const okMerge = buyShopUnit({
      shop,
      slotIndex: 0,
      gold: 10,
      roster: fullBench,
      unitDefs: UNIT_MAP,
      shopConfig: SHOP_CONFIG,
      idGenerator: makeIdGen(),
    });
    expect(okMerge.ok).toBe(true);
    expect(okMerge.gold).toBe(9);
    expect(okMerge.merges).toHaveLength(1);
    expect(okMerge.shop.slots[0]?.sold).toBe(true);
    expect(okMerge.roster.filter((u) => u.definitionId === 'iron_vanguard' && u.star === 2)).toHaveLength(1);
  });

  it('refunds gold properly when selling a 1-star or merged unit', () => {
    const roster: UnitInstance[] = [
      { instanceId: 'u1', definitionId: 'iron_vanguard', star: 1, deployed: false },
      { instanceId: 'u2', definitionId: 'steel_gunner', star: 2, deployed: false },
    ];

    const sell1 = sellUnit(roster, 'u1', UNIT_MAP, SHOP_CONFIG);
    expect(sell1.ok).toBe(true);
    expect(sell1.refundGold).toBe(1);
    expect(sell1.removedUnitId).toBe('u1');

    const sell2 = sellUnit(sell1.roster, 'u2', UNIT_MAP, SHOP_CONFIG);
    expect(sell2.ok).toBe(true);
    // cost 2 * 3 copies * 0.7 = 4.2 -> 4
    expect(sell2.refundGold).toBe(4);
    expect(sell2.roster).toHaveLength(0);
  });

  it('toggles unit deployment respecting squad cap, bench cap, and minimum 1 deployed', () => {
    const roster: UnitInstance[] = [
      { instanceId: 'd1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'd2', definitionId: 'bark_guardian', star: 1, deployed: true },
      { instanceId: 'b1', definitionId: 'forest_ranger', star: 1, deployed: false },
    ];

    const squadFull = toggleUnitDeployment(roster, 'b1', 2, 8);
    expect(squadFull.ok).toBe(false);
    expect(squadFull.reason).toBe('squad_full');

    const deployOk = toggleUnitDeployment(roster, 'b1', 3, 8);
    expect(deployOk.ok).toBe(true);
    expect(deployOk.roster.find((u) => u.instanceId === 'b1')?.deployed).toBe(true);

    const benchOk = toggleUnitDeployment(roster, 'd2', 3, 8);
    expect(benchOk.ok).toBe(true);
    expect(benchOk.roster.find((u) => u.instanceId === 'd2')?.deployed).toBe(false);

    const minOne = toggleUnitDeployment(benchOk.roster, 'd1', 3, 8);
    expect(minOne.ok).toBe(false);
    expect(minOne.reason).toBe('min_one_deployed');

    const benchFullRoster: UnitInstance[] = [
      { instanceId: 'd1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'd2', definitionId: 'bark_guardian', star: 1, deployed: true },
      { instanceId: 'b1', definitionId: 'forest_ranger', star: 1, deployed: false },
    ];
    const benchFull = toggleUnitDeployment(benchFullRoster, 'd2', 3, 1);
    expect(benchFull.ok).toBe(false);
    expect(benchFull.reason).toBe('bench_full');
  });

  it('auto-deploys highest-star bench units up to maxSquadSlots', () => {
    const roster: UnitInstance[] = [
      { instanceId: 'd1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'b1', definitionId: 'bark_guardian', star: 1, deployed: false },
      { instanceId: 'b2', definitionId: 'void_archon', star: 2, deployed: false },
      { instanceId: 'b3', definitionId: 'forest_ranger', star: 1, deployed: false },
    ];

    const promoted = autoDeployUpToLimit(roster, 3);
    expect(promoted.filter((u) => u.deployed).map((u) => u.instanceId).sort()).toEqual([
      'b2',
      'b3',
      'd1',
    ]);
  });
});
