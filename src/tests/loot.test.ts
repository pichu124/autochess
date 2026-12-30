import { describe, expect, it } from 'vitest';
import { ITEM_RARITIES, ITEM_TEMPLATES, ITEM_TEMPLATE_MAP, LOOT_CONFIG, STAGES, t } from '../data';
import { ancientEffects, itemsUntilSure, NO_LUCK, rarityChances, rollLoot, type LuckState } from '../core/loot';
import { canFuseItems, getNextRarity, RARITY_ORDER } from '../core/equipment';
import { NO_GEAR_EFFECTS } from '../core/gear';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { ItemInstance, Rarity, StageDefinition } from '../core/types';

const RULES = { templates: ITEM_TEMPLATES, rarities: ITEM_RARITIES, pity: LOOT_CONFIG.pity };
const roll = (luck: LuckState, stage: number, rng: () => number, min: Rarity = 'common') => rollLoot(luck, stage, RULES, () => 'x', rng, min);
const sum = (chances: Record<Rarity, number>) => Object.values(chances).reduce((a, b) => a + b, 0);

/** Runs of a stage until the first item this good, for each of many players. */
function drought(stage: StageDefinition, isIt: (rarity: Rarity) => boolean, players = 400): number[] {
  const rng = createSeededRng(7);
  return Array.from({ length: players }, () => {
    let luck: LuckState = NO_LUCK;
    for (let run = 1; ; run += 1) {
      const drops: Rarity[] = [
        ...stage.camps.flatMap((camp): Rarity[] => (rng() < camp.lootChance ? ['common'] : [])),
        ...stage.chests.flatMap((chest): Rarity[] => (chest.guaranteedItem ? ['common'] : [])),
        stage.boss.guaranteedRarityMin,
      ];
      let found = false;
      for (const min of drops) {
        const drop = roll(luck, stage.index, rng, min);
        luck = drop.luck;
        found ||= isIt(drop.item.rarity);
      }
      if (found) return run;
    }
  }).sort((a, b) => a - b);
}

describe('chances of loot', () => {
  it('add up to one on every stage and never go below what was promised', () => {
    for (const stage of [1, 4, 8, 14]) {
      for (const min of ['common', 'rare', 'epic'] as const) {
        const chances = rarityChances(NO_LUCK, stage, RULES, min);
        expect(sum(chances)).toBeCloseTo(1);
        for (const rarity of RARITY_ORDER.slice(0, RARITY_ORDER.indexOf(min))) expect(chances[rarity]).toBe(0);
      }
    }
  });

  it('keep ancient pieces for the later stages', () => {
    expect(rarityChances(NO_LUCK, 4, RULES).ancient).toBe(0);
    expect(rarityChances(NO_LUCK, 5, RULES).ancient).toBeGreaterThan(0);
    expect(rarityChances(NO_LUCK, 8, RULES).ancient).toBeLessThan(rarityChances(NO_LUCK, 8, RULES).legendary);
  });
});

describe('bad luck protection', () => {
  const { softFrom, sureAt } = LOOT_CONFIG.pity.legendary;

  it('changes nothing at first, then helps more with every miss', () => {
    const at = (legendary: number) => rarityChances({ legendary, ancient: 0 }, 1, RULES).legendary;
    expect(at(softFrom)).toBeCloseTo(at(0));
    expect(at(softFrom + 10)).toBeGreaterThan(at(softFrom + 5));
    expect(at(sureAt - 1)).toBe(1);
  });

  it('counts misses and starts over after a hit', () => {
    expect(roll({ legendary: 3, ancient: 0 }, 1, () => 0).luck.legendary).toBe(4);
    const hit = roll({ legendary: sureAt - 1, ancient: 0 }, 1, () => 0);
    expect(hit.item.rarity).toBe('legendary');
    expect(hit.luck.legendary).toBe(0);
  });

  it('counts towards an ancient piece only where one can drop', () => {
    expect(roll(NO_LUCK, 4, () => 0).luck.ancient).toBe(0);
    expect(roll(NO_LUCK, 5, () => 0).luck.ancient).toBe(1);
    expect(roll({ legendary: 9, ancient: LOOT_CONFIG.pity.ancient.sureAt - 1 }, 5, () => 0)).toMatchObject({
      item: { rarity: 'ancient' },
      luck: { legendary: 0, ancient: 0 },
    });
  });

  it('says how many items are left until it is sure', () => {
    expect(itemsUntilSure({ legendary: 0, ancient: 0 }, 'legendary', LOOT_CONFIG.pity)).toBe(sureAt);
    expect(itemsUntilSure({ legendary: sureAt - 1, ancient: 0 }, 'legendary', LOOT_CONFIG.pity)).toBe(1);
  });

  it('gives everyone a legendary piece within 15 runs of the first stage', () => {
    const runs = drought(STAGES[0]!, (rarity) => rarity === 'legendary' || rarity === 'ancient');
    expect(runs.at(-1)).toBeLessThanOrEqual(15);
  });

  it('keeps something to look for on the last stage', () => {
    const last = STAGES.at(-1)!;
    const legendary = drought(last, (rarity) => rarity === 'legendary');
    const ancient = drought(last, (rarity) => rarity === 'ancient');
    expect(legendary[200]).toBeGreaterThanOrEqual(2);
    expect(ancient[200]).toBeGreaterThanOrEqual(6);
    expect(ancient.at(-1)).toBeLessThanOrEqual(25);
  });

  it('is saved, and old saves start fresh', () => {
    const save = { ...createDefaultSaveState(0), luck: { legendary: 12, ancient: 30 } };
    expect(migrateSaveState(JSON.parse(JSON.stringify(save)), 0).luck).toEqual({ legendary: 12, ancient: 30 });
    const { luck: _, ...old } = save;
    expect(migrateSaveState(old, 0).luck).toEqual(NO_LUCK);
    expect(migrateSaveState({ ...save, luck: { legendary: -4, ancient: 'x' } }, 0).luck).toEqual(NO_LUCK);
  });
});

describe('ancient pieces', () => {
  const piece = (templateId: string, equippedBy: string | null, rarity: Rarity = 'ancient'): ItemInstance => ({ instanceId: templateId, templateId, rarity, enhanceLevel: 0, equippedBy });

  it('each have an effect of their own that can be put into words', () => {
    const pool = ITEM_TEMPLATES.filter(({ secret }) => !secret);
    const effects = pool.map(({ ancient }) => Object.keys(ancient ?? {}).join());
    expect(new Set(effects).size).toBe(pool.length);
    for (const effect of effects) expect(t(`gear.fx.${effect}`)).not.toBe(`gear.fx.${effect}`);
  });

  it('give the effect to who wears them, and a share to the squad when the Commander does', () => {
    const bag = [piece('iron_blade', 'hero'), piece('steel_plate', 'commander'), piece('hunter_bow', null), piece('war_hammer', 'hero', 'legendary')];
    const { iron_blade: blade, steel_plate: plate } = ITEM_TEMPLATE_MAP;
    const share = LOOT_CONFIG.commanderSharePct / 100;
    expect(ancientEffects(bag, 'hero', ITEM_TEMPLATE_MAP, LOOT_CONFIG)).toEqual({
      ...NO_GEAR_EFFECTS,
      executePct: blade!.ancient!.executePct,
      openingShieldPct: plate!.ancient!.openingShieldPct! * share,
    });
    expect(ancientEffects(bag, 'other', ITEM_TEMPLATE_MAP, LOOT_CONFIG).executePct).toBe(0);
  });

  it('are only found, never fused', () => {
    expect(getNextRarity('legendary')).toBeNull();
    expect(canFuseItems(['a', 'b', 'c'].map((id) => ({ ...piece('iron_blade', null, 'legendary'), instanceId: id })))).toBe(false);
  });
});

describe('how a drop looks and sounds', () => {
  it('grows with its rarity', () => {
    const looks = RARITY_ORDER.map((rarity) => LOOT_CONFIG.looks[rarity]);
    for (let i = 1; i < looks.length; i += 1) {
      expect(looks[i]!.beam[1]).toBeGreaterThan(looks[i - 1]!.beam[1]);
      expect(looks[i]!.sparks).toBeGreaterThanOrEqual(looks[i - 1]!.sparks);
    }
    expect(new Set(looks.map(({ sound }) => sound)).size).toBe(looks.length);
  });
});
