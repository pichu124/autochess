import { describe, expect, it } from 'vitest';
import {
  aggregateSynergyModifiers,
  calculateSynergies,
  computeUnitEffectiveStats,
  mergeStatModifiers,
} from '../core/synergy';
import type { UnitInstance } from '../core/types';
import { STAR_SCALING, SYNERGIES, UNIT_MAP } from '../data';

describe('synergy calculation', () => {
  it('counts duplicate deployed unit definitions only once', () => {
    const deployed: UnitInstance[] = [
      { instanceId: 'u1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'u2', definitionId: 'iron_vanguard', star: 2, deployed: true },
      { instanceId: 'u3', definitionId: 'iron_vanguard', star: 1, deployed: true },
    ];

    const statuses = calculateSynergies(deployed, UNIT_MAP, SYNERGIES);
    const thietGiap = statuses.find((s) => s.id === 'thiet_giap');
    const doDon = statuses.find((s) => s.id === 'do_don');

    expect(thietGiap?.count).toBe(1);
    expect(thietGiap?.activeThreshold).toBe(0);
    expect(thietGiap?.activeModifiers).toBeNull();
    expect(thietGiap?.nextThreshold).toBe(2);
    expect(doDon?.count).toBe(1);
  });

  it('ignores bench (non-deployed) units', () => {
    const roster: UnitInstance[] = [
      { instanceId: 'u1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'u2', definitionId: 'steel_gunner', star: 1, deployed: false },
    ];

    const statuses = calculateSynergies(roster, UNIT_MAP, SYNERGIES);
    const thietGiap = statuses.find((s) => s.id === 'thiet_giap');
    expect(thietGiap?.count).toBe(1);
  });

  it('activates (2) and (4) thresholds for both Origins and Classes', () => {
    const fourThietGiap: UnitInstance[] = [
      { instanceId: 'u1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'u2', definitionId: 'steel_gunner', star: 1, deployed: true },
      { instanceId: 'u3', definitionId: 'moss_colossus', star: 1, deployed: true },
      { instanceId: 'u4', definitionId: 'void_archon', star: 1, deployed: true },
    ];

    const statuses = calculateSynergies(fourThietGiap, UNIT_MAP, SYNERGIES);
    const thietGiap = statuses.find((s) => s.id === 'thiet_giap');
    const huKhong = statuses.find((s) => s.id === 'hu_khong');
    const doDon = statuses.find((s) => s.id === 'do_don');
    const xaThu = statuses.find((s) => s.id === 'xa_thu');
    const phapSu = statuses.find((s) => s.id === 'phap_su');

    expect(thietGiap?.count).toBe(4);
    expect(thietGiap?.activeThreshold).toBe(4);
    expect(thietGiap?.nextThreshold).toBeNull();
    expect(huKhong?.count).toBe(2);
    expect(huKhong?.activeThreshold).toBe(2);
    expect(doDon?.count).toBe(3);
    expect(doDon?.activeThreshold).toBe(2);
    expect(doDon?.nextThreshold).toBe(4);
    expect(xaThu?.activeThreshold).toBe(2);
    expect(phapSu?.activeThreshold).toBe(2);
  });

  it('applies origin bonuses to all units and class bonuses only to matching units', () => {
    const deployed: UnitInstance[] = [
      { instanceId: 'u1', definitionId: 'iron_vanguard', star: 1, deployed: true },
      { instanceId: 'u2', definitionId: 'bark_guardian', star: 1, deployed: true },
      { instanceId: 'u3', definitionId: 'forest_ranger', star: 1, deployed: true },
    ];
    // Rung Sau (2) -> origin applies to ALL (including iron_vanguard)
    // Do Don (2) -> class applies only to do_don units (NOT forest_ranger)
    const statuses = calculateSynergies(deployed, UNIT_MAP, SYNERGIES);

    const vanguardMod = aggregateSynergyModifiers(statuses, SYNERGIES, UNIT_MAP['iron_vanguard']!);
    const rangerMod = aggregateSynergyModifiers(statuses, SYNERGIES, UNIT_MAP['forest_ranger']!);

    expect(vanguardMod.hpRegenPctPerSec).toBe(2.5);
    expect(vanguardMod.flatDef).toBe(18);
    expect(vanguardMod.hpPct).toBe(34);

    expect(rangerMod.hpRegenPctPerSec).toBe(2.5);
    expect(rangerMod.hpPct).toBe(12);
    expect(rangerMod.flatDef).toBeUndefined();
  });

  it('computes effective stats combining star scaling, synergy, equipment, run buffs, and talents', () => {
    const unit: UnitInstance = {
      instanceId: 'u1',
      definitionId: 'iron_vanguard',
      star: 2,
      deployed: true,
    };
    const baseDef = UNIT_MAP['iron_vanguard']!;
    const stats = computeUnitEffectiveStats({
      unit,
      unitDef: baseDef,
      starScaling: STAR_SCALING,
      equipmentModifiers: [{ flatAtk: 20, flatHp: 100 }],
      runBuffModifiers: { atkPct: 20 },
      talentModifiers: { hpPct: 10, critChancePct: 5 },
    });

    // star 2: hp = 680*1.8 = 1224, +100 flat = 1324, *1.1 = 1456.4 -> 1456
    expect(stats.hp).toBe(1456);
    // star 2: atk = 46*1.75 = 80.5, +20 flat = 100.5, *1.2 = 120.6 -> 121
    expect(stats.atk).toBe(121);
    expect(stats.critChancePct).toBe(15);
  });

  it('merges stat modifiers cleanly without mutating inputs', () => {
    const a = { flatAtk: 10, hpPct: 5 };
    const b = { flatAtk: 15, flatDef: 8 };
    const merged = mergeStatModifiers(a, null, undefined, b);

    expect(merged).toEqual({ flatAtk: 25, hpPct: 5, flatDef: 8 });
    expect(a.flatAtk).toBe(10);
  });
});
