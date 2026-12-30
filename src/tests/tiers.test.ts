import { describe, expect, it } from 'vitest';
import { applyStageCompletion } from '../core/progression';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { getHighestSelectableTier, getIdleStageIndex, campTierMult, getTierModifiers, rageSteps } from '../core/tiers';
import { IDLE_CONFIG, PROGRESSION_CONFIG, STAGES, TIER_CONFIG, vi } from '../data';

const LAST = STAGES.length;

describe('the way through a stage on a high tier', () => {
  it('starts gently, while the squad is young, and reaches full strength at the last camp', () => {
    const full = getTierModifiers(9, TIER_CONFIG).enemyStatMult;
    const steps = [0, 1, 2, 3, 4, 5, 6].map((index) => campTierMult(9, index, 7, TIER_CONFIG));
    expect(steps.at(-1)).toBeCloseTo(full);
    expect(steps[0]).toBeCloseTo(1 + ((full - 1) * TIER_CONFIG.firstCampPct) / 100);
    for (let i = 1; i < steps.length; i += 1) expect(steps[i]!).toBeGreaterThan(steps[i - 1]!);
    expect(campTierMult(0, 0, 7, TIER_CONFIG)).toBe(1);
    expect(campTierMult(9, 0, 1, TIER_CONFIG)).toBeCloseTo(full);
  });
});

describe('a boss who loses patience', () => {
  const affix = TIER_CONFIG.affixes.find(({ bossRage }) => bossRage)!;
  const rage = affix.bossRage!;

  it('hits harder the longer the fight goes on, after a fair while', () => {
    expect(rageSteps(rage.fromSec - 0.1, rage)).toBe(0);
    expect(rageSteps(rage.fromSec, rage)).toBe(1);
    expect(rageSteps(rage.fromSec + 2 * rage.everySec, rage)).toBe(3);
  });

  it('is only met on the higher tiers', () => {
    expect(affix.minTier).toBeGreaterThan(2);
    expect(getTierModifiers(affix.minTier - 1, TIER_CONFIG).bossRage).toBeUndefined();
    expect(getTierModifiers(affix.minTier, TIER_CONFIG).bossRage).toEqual(rage);
    expect(rageSteps(999, undefined)).toBe(0);
  });
});

describe('difficulty tiers', () => {
  it('leaves tier 0 exactly as the base game', () => {
    expect(getTierModifiers(0, TIER_CONFIG)).toEqual({
      enemyStatMult: 1,
      rewardMult: 1,
      lootStageBonus: 0,
      enemyAttackSpeedPct: 0,
      bossCooldownPct: 0,
      shrineHealPct: 0,
      affixes: [],
    });
  });

  it('gets harder and pays more at every step', () => {
    for (let tier = 1; tier <= TIER_CONFIG.maxTier; tier += 1) {
      const now = getTierModifiers(tier, TIER_CONFIG);
      const before = getTierModifiers(tier - 1, TIER_CONFIG);
      expect(now.enemyStatMult).toBeGreaterThan(before.enemyStatMult);
      expect(now.rewardMult).toBeGreaterThan(before.rewardMult);
      expect(now.affixes.length).toBeGreaterThanOrEqual(before.affixes.length);
    }
    expect(getTierModifiers(TIER_CONFIG.maxTier, TIER_CONFIG).affixes).toHaveLength(TIER_CONFIG.affixes.length);
    for (const affix of TIER_CONFIG.affixes) {
      expect((vi as Record<string, string>)[affix.descriptionKey]).toBeTruthy();
    }
  });

  it('opens tier 1 after the last stage, then one tier per clear', () => {
    let save = createDefaultSaveState(0);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(0);

    const clear = (stageIndex: number, tier: number) => {
      save = applyStageCompletion(save, { stageIndex, tier, isLastStage: stageIndex === LAST, gold: 0, exp: 0 }, PROGRESSION_CONFIG);
    };
    clear(1, 0);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(0);
    clear(LAST, 0);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(1);
    clear(1, 1);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(1);
    clear(LAST, 1);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(2);
    clear(LAST, 0);
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(2);

    save = { ...save, highestTierCleared: TIER_CONFIG.maxTier };
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(TIER_CONFIG.maxTier);
  });

  it('keeps tiers open for a save that beat them before the last stage was added', () => {
    const save = { ...createDefaultSaveState(0), highestStageCleared: LAST - 1, highestTierCleared: 3 };
    expect(getHighestSelectableTier(save, LAST, TIER_CONFIG)).toBe(4);
  });

  it('keeps idle rewards growing with tiers', () => {
    const save = { ...createDefaultSaveState(0), highestStageCleared: 2 };
    expect(getIdleStageIndex(save, IDLE_CONFIG)).toBe(2);
    expect(getIdleStageIndex({ ...save, highestTierCleared: 5 }, IDLE_CONFIG)).toBeGreaterThan(3);
  });

  it('loads saves from before tiers existed', () => {
    expect(migrateSaveState({ highestStageCleared: 2 }, 0).highestTierCleared).toBe(0);
  });
});
