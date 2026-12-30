import { describe, expect, it } from 'vitest';
import { vi } from '../data';

/** What is kept between runs, or paid straight into it. */
const GEMS = [
  'hub.savedGold', 'hub.gemsHint', 'inventory.enhanceCost', 'idle.gold', 'run.summary.gold', 'run.summary.gemsHint',
  'quest.claim', 'quest.reward', 'achievement.claim', 'achievement.claimOutfit', 'achievement.reward', 'achievement.rewardOutfit',
  'tower.cleared', 'tower.result.gold', 'challenge.firstWin', 'season.gold', 'journey.gold', 'today.gold', 'today.village.open',
  'hunt.markGold', 'hunt.result.paid', 'ladder.paid', 'ladder.prize', 'duo.how', 'duo.found', 'reaction.how', 'reaction.found',
  'feature.goals.text', 'feature.village.text', 'village.build', 'village.grow', 'village.house.forge.desc', 'backup.found', 'cloud.progress', 'workshop.noReward',
];
/** What only buys things during a run. */
const GOLD = ['app.unitCost', 'hud.gold', 'world.loot.gold', 'shop.err.insufficientGold', 'shop.soldToast', 'run.summary.goldLost', 'event.cost.gold', 'siege.repairCost', 'siege.callGold', 'tower.prize.gold', 'advice.gold'];

describe('the two kinds of money', () => {
  const text = (key: string) => (vi as Record<string, string>)[key] ?? '';

  it.each(GEMS)('%s speaks of gems', (key) => {
    expect(text(key)).toMatch(/ngọc/i);
    if (key !== 'run.summary.gemsHint') expect(text(key)).not.toMatch(/vàng/i);
  });

  it.each(GOLD)('%s speaks of gold', (key) => {
    expect(text(key)).toMatch(/vàng/i);
    expect(text(key)).not.toMatch(/ngọc/i);
  });
});
