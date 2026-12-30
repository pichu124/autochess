import { describe, expect, it } from 'vitest';
import {
  answerReforge, buyDecor, buyFeast, buyGood, buyOutfit, goodsOfWeek, NO_MARKET, openShards, reforge, reforgeCost, takeFeast,
} from '../core/market';
import { computeItemStats, fuseItems } from '../core/equipment';
import { chooseOutfit } from '../core/outfits';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import {
  ACHIEVEMENTS, CHALLENGE_CONFIG, ENHANCE_CONFIG, HUNT_CONFIG, IDLE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATES, ITEM_TEMPLATE_MAP, JOURNEY_CONFIG, LADDER_CONFIG,
  MARKET_CONFIG, OUTFITS, QUEST_CONFIG, STAGES, VILLAGE_CONFIG, t,
} from '../data';
import { bakedUrl } from '../game/art/baked';
import type { ItemInstance, SaveState } from '../core/types';

const WEEK = '2026-12-28';
const NEXT = '2027-01-04';
const piece = (extra: Partial<ItemInstance> = {}): ItemInstance => ({ instanceId: 'a', templateId: 'iron_blade', rarity: 'epic', enhanceLevel: 0, equippedBy: null, ...extra });
const rich = (extra: Partial<SaveState> = {}): SaveState => {
  const save = createDefaultSaveState(0);
  return { ...save, highestStageCleared: 8, inventory: [piece()], ...extra, commander: { ...save.commander, gold: 50_000 } };
};
const gems = (save: SaveState) => save.commander.gold;
const id = () => 'new';

describe('a second line of stats', () => {
  it('is written at once on a piece without one, and counts', () => {
    const save = reforge(rich(), 'a', WEEK, MARKET_CONFIG, () => 0);
    const { sub } = save.inventory[0]!;
    const [first] = MARKET_CONFIG.reforge.lines;
    expect(sub).toEqual({ stat: first!.stat, value: (first!.value * MARKET_CONFIG.reforge.rollPct[0]) / 100 });
    const stats = (item: ItemInstance) => computeItemStats(item, ITEM_TEMPLATE_MAP['iron_blade']!, ITEM_RARITIES, ENHANCE_CONFIG).flatAtk!;
    expect(stats(save.inventory[0]!) - stats(piece())).toBeCloseTo(sub!.value * ITEM_RARITIES.epic.statMultiplier);
  });

  it('asks before it takes the old one away', () => {
    const once = reforge(rich(), 'a', WEEK, MARKET_CONFIG, () => 0);
    const twice = reforge(once, 'a', WEEK, MARKET_CONFIG, () => 0.99);
    expect(twice.inventory[0]!.sub).toEqual(once.inventory[0]!.sub);
    expect(twice.market.offer!.itemId).toBe('a');
    expect(answerReforge(twice, false).inventory[0]!.sub).toEqual(once.inventory[0]!.sub);
    const taken = answerReforge(twice, true);
    expect(taken.inventory[0]!.sub).toEqual(twice.market.offer!.sub);
    expect(taken.market.offer).toBeNull();
  });

  it('costs more each time and starts over every week', () => {
    let save = rich();
    const paid: number[] = [];
    for (let i = 0; i < 20; i += 1) {
      const next = reforge(save, 'a', WEEK, MARKET_CONFIG);
      paid.push(gems(save) - gems(next));
      save = next;
    }
    const { baseCost, costStep, maxCost } = MARKET_CONFIG.reforge;
    expect(paid.slice(0, 2)).toEqual([baseCost, baseCost + costStep]);
    expect(paid.at(-1)).toBe(maxCost);
    expect(reforgeCost(save.market, NEXT, MARKET_CONFIG)).toBe(baseCost);
  });

  it('needs a good enough piece and enough gems', () => {
    const plain = rich({ inventory: [piece({ rarity: 'common' })] });
    expect(reforge(plain, 'a', WEEK, MARKET_CONFIG)).toBe(plain);
    const poor = { ...rich(), commander: { ...rich().commander, gold: 10 } };
    expect(reforge(poor, 'a', WEEK, MARKET_CONFIG)).toBe(poor);
  });

  it('survives fusing', () => {
    const sub = { stat: 'flatAtk' as const, value: 7 };
    const three = [piece({ sub }), piece({ instanceId: 'b', enhanceLevel: 4 }), piece({ instanceId: 'c' })];
    expect(fuseItems(three, ['a', 'b', 'c'], ENHANCE_CONFIG, id).fusedItem!.sub).toEqual(sub);
  });
});

describe('the merchant of the week', () => {
  it('has the same goods all week and others the next', () => {
    expect(goodsOfWeek(WEEK, MARKET_CONFIG, ITEM_TEMPLATES)).toEqual(goodsOfWeek(WEEK, MARKET_CONFIG, ITEM_TEMPLATES));
    const weeks = Array.from({ length: 12 }, (_, i) => goodsOfWeek(`2027-0${1 + (i % 9)}-${10 + i}`, MARKET_CONFIG, ITEM_TEMPLATES).map(({ templateId }) => templateId).join());
    expect(new Set(weeks).size).toBeGreaterThan(6);
  });

  it('sells each thing once a week', () => {
    const save = rich();
    const bought = buyGood(save, 'legendary', WEEK, MARKET_CONFIG, ITEM_TEMPLATES, id);
    expect(gems(save) - gems(bought)).toBe(1500);
    expect(bought.inventory.at(-1)).toMatchObject({ rarity: 'legendary', instanceId: 'new' });
    expect(buyGood(bought, 'legendary', WEEK, MARKET_CONFIG, ITEM_TEMPLATES, id)).toBe(bought);
    expect(buyGood(bought, 'legendary', NEXT, MARKET_CONFIG, ITEM_TEMPLATES, id)).not.toBe(bought);
  });

  it('makes an ancient piece out of enough shards', () => {
    const save = rich({ market: { ...NO_MARKET, shards: MARKET_CONFIG.shardsForAncient } });
    const opened = openShards(save, MARKET_CONFIG, ITEM_TEMPLATES, id, () => 0);
    expect(opened.inventory.at(-1)).toMatchObject({ rarity: 'ancient' });
    expect(opened.market.shards).toBe(0);
    expect(openShards(opened, MARKET_CONFIG, ITEM_TEMPLATES, id)).toBe(opened);
  });
});

describe('things only to look at', () => {
  it('are bought once; keepsakes need the stage they come from', () => {
    const young = rich({ highestStageCleared: 1 });
    expect(buyDecor(young, 'nest', MARKET_CONFIG)).toBe(young);
    const save = buyDecor(rich(), 'nest', MARKET_CONFIG);
    expect(save.market.decor).toEqual(['nest']);
    expect(buyDecor(save, 'nest', MARKET_CONFIG)).toBe(save);
  });

  it('let a bought outfit be worn', () => {
    const outfit = MARKET_CONFIG.outfits[0]!.id;
    expect(chooseOutfit(rich(), 'knight', outfit, ACHIEVEMENTS).outfits['knight']).toBeUndefined();
    expect(chooseOutfit(buyOutfit(rich(), outfit, MARKET_CONFIG), 'knight', outfit, ACHIEVEMENTS).outfits['knight']).toBe(outfit);
  });

  it('have a picture and a name', () => {
    for (const { id: decorId, key } of MARKET_CONFIG.decor) {
      expect(bakedUrl(key)).toBeTruthy();
      expect(t(`decor.${decorId}`)).not.toBe(`decor.${decorId}`);
    }
    for (const { id: outfitId } of MARKET_CONFIG.outfits) expect(OUTFITS.some((outfit) => outfit.id === outfitId)).toBe(true);
  });
});

describe('a feast before the run', () => {
  it('is one at a time and eaten once', () => {
    const save = buyFeast(rich(), 'rice', MARKET_CONFIG);
    expect(buyFeast(save, 'soup', MARKET_CONFIG)).toBe(save);
    const eaten = takeFeast(save, MARKET_CONFIG)!;
    expect(eaten.feast.gold).toBeGreaterThan(0);
    expect(takeFeast(eaten.saveState, MARKET_CONFIG)).toBeNull();
  });
});

it('keeps the market in the save and drops nonsense', () => {
  const market = { ...NO_MARKET, weekKey: WEEK, bought: ['epic'], shards: 2, rolls: 3, feast: 'rice', decor: ['oak'], outfits: ['shop_ocean'] };
  const save = { ...rich(), market, inventory: [piece({ sub: { stat: 'flatAtk', value: 5 } })] };
  const back = migrateSaveState(JSON.parse(JSON.stringify(save)), 0);
  expect(back.market).toEqual(market);
  expect(back.inventory[0]!.sub).toEqual({ stat: 'flatAtk', value: 5 });
  expect(migrateSaveState({ ...save, market: 7 }, 0).market).toEqual(NO_MARKET);
  expect(migrateSaveState({ ...save, inventory: [{ ...piece(), sub: { stat: 'boom', value: 9 } }] }, 0).inventory[0]!.sub).toBeUndefined();
});

/** Someone who plays five days a week, clears one more stage each week, rerolls eight lines a week and likes most of what is for sale. */
describe('eight weeks of a steady player', () => {
  const incomeOf = (week: number) => {
    const stage = STAGES[week]!;
    const cleared = week + 1;
    const idle = 7 * 10 * 60 * IDLE_CONFIG.baseGoldPerMinute * (1 + (cleared - 1) * IDLE_CONFIG.goldStageMultiplier);
    const quest = QUEST_CONFIG.pool.reduce((sum, { rewardGold }) => sum + rewardGold, 0) / QUEST_CONFIG.pool.length;
    const active = cleared < 2 ? 0 : HUNT_CONFIG.marks.slice(0, Math.min(4, cleared)).reduce((sum, { gold }) => sum + gold, 0) + JOURNEY_CONFIG.legs.reduce((sum, { gold }) => sum + gold, 0) + LADDER_CONFIG.leagues[Math.min(2, week - 1)]!.gold;
    return { idle, total: idle + 5 * QUEST_CONFIG.questsPerDay * quest + 9 * (stage.boss.goldReward + 30) + 4 * CHALLENGE_CONFIG.firstWinGold + active };
  };

  it('spends most of what comes in, and always has something left to save for', () => {
    const rng = createSeededRng(1);
    let save = { ...rich(), highestStageCleared: 1, inventory: [piece()], commander: { ...rich().commander, gold: 0 } };
    let earned = 0;
    const want = [
      ...VILLAGE_CONFIG.houses.flatMap(({ costs, needs }) => costs.map((cost, i) => ({ cost, week: needs[i]! - 1 }))),
      ...MARKET_CONFIG.decor.slice(0, 7).map(({ cost, stage }) => ({ cost, week: stage })),
      ...MARKET_CONFIG.outfits.slice(0, 2).map(({ cost }, i) => ({ cost, week: 3 + i })),
      // Six pieces to +10.
      ...Array.from({ length: 6 }, (_, i) => ({ cost: 1150, week: 1 + i })),
    ].sort((a, b) => a.cost - b.cost);
    for (let week = 0; week < 8; week += 1) {
      const { total } = incomeOf(week);
      earned += total;
      save = { ...save, highestStageCleared: week + 1, commander: { ...save.commander, gold: save.commander.gold + total } };
      const key = `2027-01-${10 + week}`;
      for (let i = 0; i < 5; i += 1) save = takeFeast(buyFeast(save, 'rice', MARKET_CONFIG), MARKET_CONFIG)?.saveState ?? save;
      if (week >= 2) for (let i = 0; i < 8; i += 1) save = answerReforge(reforge(save, 'a', key, MARKET_CONFIG, rng), true);
      for (const thing of want.filter((one) => one.week <= week)) {
        if (save.commander.gold < thing.cost) continue;
        save = { ...save, commander: { ...save.commander, gold: save.commander.gold - thing.cost } };
        want.splice(want.indexOf(thing), 1);
      }
      if (week >= 2) for (const good of ['shard', 'legendary']) save = buyGood(save, good, key, MARKET_CONFIG, ITEM_TEMPLATES, id);
    }
    const spent = (earned - save.commander.gold) / earned;
    expect(spent).toBeGreaterThanOrEqual(0.7);
    expect(spent).toBeLessThanOrEqual(0.95);
  });

  it('earns more by playing than by staying away', () => {
    for (const week of [1, 4, 7]) expect(incomeOf(week).idle / incomeOf(week).total).toBeLessThan(0.4);
  });
});
