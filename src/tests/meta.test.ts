import { describe, expect, it } from 'vitest';
import { computeCommanderEffectiveStats, computeCommanderSkillPower } from '../core/commander';
import {
  COMMANDER_TARGET_ID,
  createUniqueIdGenerator,
  findFusionTriplet,
  getEquipmentModifiers,
  releaseOrphanedEquipment,
  transferEquipmentOnMerge,
} from '../core/equipment';
import { applyStageCompletion, isStageUnlocked } from '../core/progression';
import { createDefaultSaveState } from '../core/saveManager';
import type { ItemInstance, MergeEvent } from '../core/types';
import {
  COMMANDER_BASE_STATS,
  ENHANCE_CONFIG,
  ITEM_RARITIES,
  ITEM_TEMPLATE_MAP,
  PROGRESSION_CONFIG,
  SKILL_MAP,
} from '../data';

function item(instanceId: string, overrides: Partial<ItemInstance> = {}): ItemInstance {
  return {
    instanceId,
    templateId: 'iron_blade',
    rarity: 'common',
    enhanceLevel: 0,
    equippedBy: null,
    ...overrides,
  };
}

const merge: MergeEvent = {
  definitionId: 'forest_ranger',
  fromStar: 1,
  toStar: 2,
  consumedInstanceIds: ['u1', 'u2', 'u3'],
  resultInstanceId: 'u1',
};

describe('unique item ids', () => {
  it('does not repeat ids inside one session', () => {
    const next = createUniqueIdGenerator('item', () => 1000, () => 0.5);
    expect(new Set([next(), next(), next()]).size).toBe(3);
  });

  it('does not reuse ids after a page reload restarts the counter', () => {
    const before = createUniqueIdGenerator('item', () => 1000, () => 0.5);
    const after = createUniqueIdGenerator('item', () => 2000, () => 0.5);
    expect(after()).not.toBe(before());
  });
});

describe('findFusionTriplet', () => {
  it('keeps the chosen item and prefers the highest-enhanced copies', () => {
    const inventory = [
      item('a'),
      item('b', { enhanceLevel: 1 }),
      item('c', { enhanceLevel: 5 }),
      item('d', { enhanceLevel: 3 }),
    ];
    expect(findFusionTriplet(inventory, 'a')).toEqual(['a', 'c', 'd']);
  });

  it('ignores equipped copies and other templates or rarities', () => {
    const inventory = [
      item('a'),
      item('b'),
      item('worn', { equippedBy: COMMANDER_TARGET_ID }),
      item('rare', { rarity: 'rare' }),
      item('bow', { templateId: 'hunter_bow' }),
    ];
    expect(findFusionTriplet(inventory, 'a')).toBeNull();
  });

  it('rejects legendary items because no higher rarity exists', () => {
    const inventory = ['a', 'b', 'c'].map((id) => item(id, { rarity: 'legendary' }));
    expect(findFusionTriplet(inventory, 'a')).toBeNull();
  });
});

describe('equipment follows units through merges and sales', () => {
  it('moves gear from consumed copies onto the merged unit', () => {
    const next = transferEquipmentOnMerge(
      [item('sword', { equippedBy: 'u2' }), item('plate', { templateId: 'steel_plate', equippedBy: 'u3' })],
      merge,
      ITEM_TEMPLATE_MAP,
    );
    expect(next.map((entry) => entry.equippedBy)).toEqual(['u1', 'u1']);
  });

  it('keeps the gear of the surviving unit and returns same-slot extras to the bag', () => {
    const next = transferEquipmentOnMerge(
      [item('extra', { equippedBy: 'u2' }), item('own', { equippedBy: 'u1' })],
      merge,
      ITEM_TEMPLATE_MAP,
    );
    expect(next.find((entry) => entry.instanceId === 'own')?.equippedBy).toBe('u1');
    expect(next.find((entry) => entry.instanceId === 'extra')?.equippedBy).toBeNull();
  });

  it('returns gear of departed units to the bag but never strips the Commander', () => {
    const next = releaseOrphanedEquipment(
      [item('a', { equippedBy: 'sold' }), item('b', { equippedBy: 'u1' }), item('c', { equippedBy: COMMANDER_TARGET_ID })],
      ['u1'],
    );
    expect(next.map((entry) => entry.equippedBy)).toEqual([null, 'u1', COMMANDER_TARGET_ID]);
  });

  it('returns the same array when nothing is orphaned', () => {
    const inventory = [item('a'), item('b', { equippedBy: 'u1' })];
    expect(releaseOrphanedEquipment(inventory, ['u1'])).toBe(inventory);
  });
});

describe('commander effective stats', () => {
  it('collects modifiers only from items worn by the target', () => {
    const mods = getEquipmentModifiers(
      [item('a', { equippedBy: COMMANDER_TARGET_ID }), item('b')],
      COMMANDER_TARGET_ID,
      ITEM_TEMPLATE_MAP,
      ITEM_RARITIES,
      ENHANCE_CONFIG,
    );
    expect(mods).toEqual([{ flatAtk: 14, critChancePct: 3 }]);
  });

  it('equals base stats without gear or talents', () => {
    const stats = computeCommanderEffectiveStats(COMMANDER_BASE_STATS, []);
    expect(stats).toMatchObject({ ...COMMANDER_BASE_STATS, damageReductionPct: 0, skillPowerPct: 0 });
  });

  it('applies flat then percent bonuses and caps damage reduction at 75%', () => {
    const stats = computeCommanderEffectiveStats(COMMANDER_BASE_STATS, [
      { flatHp: 100, flatDef: 5, damageReductionPct: 50 },
      { hpPct: 10, damageReductionPct: 50 },
    ]);
    expect(stats.hp).toBe(1100);
    expect(stats.def).toBe(27);
    expect(stats.damageReductionPct).toBe(75);
  });

  it('scales damage skills with attack and skill power', () => {
    const stats = computeCommanderEffectiveStats(COMMANDER_BASE_STATS, [{ atkPct: 100, skillPowerPct: 50 }]);
    expect(computeCommanderSkillPower(SKILL_MAP['meteor_strike']!, 1, stats, COMMANDER_BASE_STATS)).toBe(SKILL_MAP['meteor_strike']!.powerValue * 3);
  });

  it('scales healing with skill power only', () => {
    const stats = computeCommanderEffectiveStats(COMMANDER_BASE_STATS, [{ atkPct: 100, skillPowerPct: 50 }]);
    expect(computeCommanderSkillPower(SKILL_MAP['rally_heal']!, 1, stats, COMMANDER_BASE_STATS)).toBe(SKILL_MAP['rally_heal']!.powerValue * 1.5);
  });

  it('leaves the squad haste percentage untouched by gear', () => {
    const stats = computeCommanderEffectiveStats(COMMANDER_BASE_STATS, [{ atkPct: 100, skillPowerPct: 50 }]);
    expect(computeCommanderSkillPower(SKILL_MAP['attack_order']!, 1, stats, COMMANDER_BASE_STATS)).toBe(40);
  });
});

describe('stage completion rewards', () => {
  it('banks gold, commander EXP and one talent point per level gained', () => {
    const save = createDefaultSaveState(0);
    const next = applyStageCompletion(save, { stageIndex: 1, gold: 120, exp: 160 }, PROGRESSION_CONFIG);
    expect(next.commander).toMatchObject({ gold: 120, level: 2, exp: 60, talentPoints: 1 });
    expect(next.highestStageCleared).toBe(1);
    expect(next.totalRunsCompleted).toBe(1);
  });

  it('never lowers highestStageCleared when replaying an earlier stage', () => {
    const save = { ...createDefaultSaveState(0), highestStageCleared: 2 };
    expect(
      applyStageCompletion(save, { stageIndex: 1, gold: 0, exp: 0 }, PROGRESSION_CONFIG).highestStageCleared,
    ).toBe(2);
  });

  it('unlocks only the stage after the highest cleared one', () => {
    expect(isStageUnlocked(1, 0)).toBe(true);
    expect(isStageUnlocked(2, 0)).toBe(false);
    expect(isStageUnlocked(2, 1)).toBe(true);
  });
});
