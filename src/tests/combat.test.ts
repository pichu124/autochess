import { describe, expect, it } from 'vitest';
import {
  COMBAT_GRID_COLS,
  COMBAT_GRID_ROWS,
  clampArenaCenter,
  computeAttackDamage,
  computeCommanderSkillValue,
  computeGridSlotPosition,
  gridColumnFor,
  computeManaGainOnAttack,
  computeManaGainOnHit,
  computeMitigatedDamage,
} from '../core/combat';
import { SKILL_MAP } from '../data';

describe('pure combat math & 3x4 grid positioning', () => {
  it('mitigates damage with defense and caps damage reduction at 75%', () => {
    expect(computeMitigatedDamage(100, 0, 0)).toBe(100);
    expect(computeMitigatedDamage(100, 100, 0)).toBe(50);
    expect(computeMitigatedDamage(100, 0, 50)).toBe(50);
    // DR capped at 75%
    expect(computeMitigatedDamage(100, 0, 99)).toBe(25);
    // Always deals at least 1 damage
    expect(computeMitigatedDamage(0, 500, 75)).toBe(1);
  });

  it('computes attack damage for both non-crit and crit rolls', () => {
    const nonCrit = computeAttackDamage(
      { atk: 100, critChancePct: 25, critDamagePct: 180, targetDef: 0 },
      () => 0.9,
    );
    expect(nonCrit).toEqual({ damage: 100, isCrit: false });

    const crit = computeAttackDamage(
      { atk: 100, critChancePct: 25, critDamagePct: 180, targetDef: 0 },
      () => 0.1,
    );
    expect(crit).toEqual({ damage: 180, isCrit: true });
  });

  it('computes mana gains on attack and on hit scaled by manaRegenPct', () => {
    expect(computeManaGainOnAttack(0)).toBe(14);
    expect(computeManaGainOnAttack(50)).toBeCloseTo(21, 5);

    const lowHit = computeManaGainOnHit(50, 1000, 0);
    const hugeHit = computeManaGainOnHit(1000, 1000, 0);
    expect(lowHit).toBeGreaterThan(6);
    expect(hugeHit).toBe(20); // base 6 + capped 14
    expect(computeManaGainOnHit(1000, 1000, 25)).toBe(25);
  });

  it('scales commander active skill power value by skill level', () => {
    const meteor = SKILL_MAP['meteor_strike']!;
    expect(computeCommanderSkillValue(meteor, 1)).toBe(meteor.powerValue);
    expect(computeCommanderSkillValue(meteor, 2)).toBe(Math.round(meteor.powerValue * (1 + meteor.levelScalingPct / 100)));
    expect(computeCommanderSkillValue(meteor, 3)).toBe(Math.round(meteor.powerValue * 1.6));
  });

  it('clamps combat arena center inside map bounds and orders 3x4 grid positions properly', () => {
    const clamped = clampArenaCenter(10, 10, 1440, 1920);
    expect(clamped.x).toBeGreaterThan(100);
    expect(clamped.y).toBeGreaterThan(100);

    expect(COMBAT_GRID_COLS).toBe(4);
    expect(COMBAT_GRID_ROWS).toBe(3);

    const enemyFront = computeGridSlotPosition(500, 500, 'enemy', 1, 0);
    const enemyBack = computeGridSlotPosition(500, 500, 'enemy', 1, 2);
    const playerFront = computeGridSlotPosition(500, 500, 'player', 1, 0);
    const playerBack = computeGridSlotPosition(500, 500, 'player', 1, 2);

    expect(enemyFront.y).toBeLessThan(500);
    expect(enemyBack.y).toBeLessThan(enemyFront.y);
    expect(playerFront.y).toBeGreaterThan(500);
    expect(playerBack.y).toBeGreaterThan(playerFront.y);

    const leftCol = computeGridSlotPosition(500, 500, 'player', 0, 0);
    const rightCol = computeGridSlotPosition(500, 500, 'player', 3, 0);
    expect(leftCol.x).toBeLessThan(rightCol.x);
  });
});

describe('gridColumnFor', () => {
  it('gives every fighter in a row its own column, from the middle outwards', () => {
    expect([0, 1, 2, 3].map(gridColumnFor)).toEqual([1, 2, 0, 3]);
    expect([4, 5].map(gridColumnFor)).toEqual([1, 2]);
  });
});
