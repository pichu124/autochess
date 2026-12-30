import { describe, expect, it } from 'vitest';
import { bonusPartSlots, chestUpgrades, comesRunner, fleeStep } from '../core/surprises';
import { RARITY_ORDER } from '../core/equipment';
import { NO_LUCK, rollLoot } from '../core/loot';
import { createSeededRng } from '../core/rng';
import { BOSS_PARTS_CONFIG, COMMANDER_BASE_STATS, ITEM_TEMPLATE_MAP, LOOT_RULES, SURPRISE_CONFIG, t } from '../data';

const { chest, runner, bossParts } = SURPRISE_CONFIG;
const share = (n: number, isIt: (rng: () => number) => boolean) => {
  const rng = createSeededRng(3);
  let hits = 0;
  for (let i = 0; i < n; i += 1) if (isIt(rng)) hits += 1;
  return hits / n;
};

describe('chests that turn into better ones', () => {
  it('climb one step after the other and stop at the first miss', () => {
    expect(chestUpgrades(chest, () => 0.999)).toEqual([]);
    expect(chestUpgrades(chest, () => 0)).toEqual(chest.steps.map(({ rarity }) => rarity));
    const once = [0, 0.999];
    expect(chestUpgrades(chest, () => once.shift()!)).toEqual([chest.steps[0]!.rarity]);
  });

  it('keep to the odds the player is shown', () => {
    expect(share(20_000, (rng) => chestUpgrades(chest, rng).length > 0)).toBeCloseTo(chest.steps[0]!.chancePct / 100, 1);
    const ranks = chest.steps.map(({ rarity }) => RARITY_ORDER.indexOf(rarity));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });
});

describe('the chest that runs away', () => {
  it('comes now and then, once per run at most', () => {
    expect(comesRunner(runner, true, () => 0)).toBe(false);
    expect(share(20_000, (rng) => comesRunner(runner, false, rng))).toBeCloseTo(runner.chancePct / 100, 1);
  });

  it('can be caught, but not by standing still', () => {
    expect(runner.speed).toBeLessThan(COMMANDER_BASE_STATS.moveSpeed);
    const room = { width: 1440, height: 1920, margin: 80 };
    const chase = (speed: number) => {
      let it = { x: 720, y: 960 - runner.startPx, angle: -Math.PI / 2 };
      const hunter = { x: 720, y: 960 };
      for (let sec = 0; sec < runner.sec; sec += 1 / 60) {
        it = fleeStep(it, hunter, [], room, runner.speed, 1 / 60);
        const gap = Math.hypot(it.x - hunter.x, it.y - hunter.y);
        if (gap < runner.catchPx) return true;
        hunter.x += ((it.x - hunter.x) / gap) * speed * (1 / 60);
        hunter.y += ((it.y - hunter.y) / gap) * speed * (1 / 60);
      }
      return false;
    };
    expect(chase(COMMANDER_BASE_STATS.moveSpeed)).toBe(true);
    expect(chase(0)).toBe(false);
  });

  it('never leaves the map nor leads into a fight', () => {
    const room = { width: 900, height: 900, margin: 80 };
    const zones = [{ x: 600, y: 300, radius: 180 }];
    const rng = createSeededRng(5);
    let it = { x: 300, y: 600, angle: 0 };
    const hunter = { x: 300, y: 700 };
    for (let i = 0; i < 3000; i += 1) {
      it = fleeStep(it, hunter, zones, room, runner.speed, 1 / 30);
      hunter.x += (it.x - hunter.x) * 0.02 + (rng() - 0.5) * 8;
      hunter.y += (it.y - hunter.y) * 0.02 + (rng() - 0.5) * 8;
      expect(it.x).toBeGreaterThanOrEqual(room.margin);
      expect(it.x).toBeLessThanOrEqual(room.width - room.margin);
      expect(it.y).toBeGreaterThanOrEqual(room.margin);
      expect(it.y).toBeLessThanOrEqual(room.height - room.margin);
      expect(Math.hypot(it.x - 600, it.y - 300)).toBeGreaterThanOrEqual(179);
    }
  });
});

describe('extra loot for broken boss parts', () => {
  const [weapon, armor] = BOSS_PARTS_CONFIG.parts['boss_mist_treant']!;

  it('needs a broken part, and what drops fits the part', () => {
    expect(bonusPartSlots([], bossParts, () => 0)).toEqual([]);
    expect(bonusPartSlots([weapon!, armor!], bossParts, () => 0)).toEqual([
      { partId: weapon!.id, slot: 'weapon' },
      { partId: armor!.id, slot: 'armor' },
    ]);
    expect(bonusPartSlots([weapon!, armor!], bossParts, () => 0.999)).toEqual([]);
  });

  it('can roll items of one slot only', () => {
    const rng = createSeededRng(2);
    for (let i = 0; i < 100; i += 1) {
      const { item } = rollLoot(NO_LUCK, 3, LOOT_RULES, () => 'x', rng, bossParts.minRarity, 'armor');
      expect(ITEM_TEMPLATE_MAP[item.templateId]!.slot).toBe('armor');
    }
  });
});

it('has words for every surprise', () => {
  for (const key of ['surprise.chest', 'surprise.runner.comes', 'surprise.runner.caught', 'surprise.runner.gone', 'surprise.part', 'surprise.title', 'surprise.odds.chest', 'surprise.odds.runner', 'surprise.odds.part']) expect(t(key)).not.toBe(key);
});
