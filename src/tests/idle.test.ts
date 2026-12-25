import { describe, expect, it } from 'vitest';
import { calculateIdleRewards, claimIdleRewards } from '../core/idle';
import { createDefaultSaveState } from '../core/saveManager';
import { IDLE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATES, PROGRESSION_CONFIG } from '../data';

function makeIdGen(): () => string {
  let i = 0;
  return () => {
    i += 1;
    return `idle_item_${i}`;
  };
}

describe('offline idle rewards', () => {
  const start = 1_700_000_000_000;

  it('returns ineligible for less than 1 minute or negative elapsed time', () => {
    const tooShort = calculateIdleRewards(
      start,
      start + 45_000,
      1,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.1,
    );
    expect(tooShort.eligible).toBe(false);
    expect(tooShort.gold).toBe(0);

    const negative = calculateIdleRewards(
      start,
      start - 10 * 60_000,
      2,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.1,
    );
    expect(negative.eligible).toBe(false);
    expect(negative.elapsedMinutes).toBe(0);
  });

  it('calculates stage-scaled rewards and clamps duration to 12 hours', () => {
    const oneHour = calculateIdleRewards(
      start,
      start + 60 * 60_000,
      1,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.1,
    );
    expect(oneHour.eligible).toBe(true);
    expect(oneHour.clampedMinutes).toBe(60);
    expect(oneHour.gold).toBe(60 * IDLE_CONFIG.baseGoldPerMinute);
    expect(oneHour.lootChests).toBe(1);
    expect(oneHour.bonusItems).toHaveLength(1);

    const stage2OneHour = calculateIdleRewards(
      start,
      start + 60 * 60_000,
      2,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.1,
    );
    expect(stage2OneHour.gold).toBeGreaterThan(oneHour.gold);
    expect(stage2OneHour.commanderExp).toBeGreaterThan(oneHour.commanderExp);

    const twentyFourHours = calculateIdleRewards(
      start,
      start + 24 * 60 * 60_000,
      2,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.2,
    );
    expect(twentyFourHours.clampedMinutes).toBe(IDLE_CONFIG.maxHours * 60);
    expect(twentyFourHours.lootChests).toBeLessThanOrEqual(IDLE_CONFIG.maxLootChests);
  });

  it('claims idle rewards into SaveState and updates lastActiveTimestamp and talent points', () => {
    const baseSave = createDefaultSaveState(start);
    const now = start + 180 * 60_000;
    const rewards = calculateIdleRewards(
      start,
      now,
      2,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      makeIdGen(),
      () => 0.2,
    );

    const updated = claimIdleRewards(baseSave, rewards, PROGRESSION_CONFIG, now);
    expect(updated.lastActiveTimestamp).toBe(now);
    expect(updated.commander.gold).toBe(rewards.gold);
    expect(updated.inventory).toHaveLength(rewards.bonusItems.length);
    expect(updated.commander.level).toBeGreaterThan(1);
    expect(updated.commander.talentPoints).toBe(updated.commander.level - 1);
  });
});
