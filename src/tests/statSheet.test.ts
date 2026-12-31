import { describe, expect, it } from 'vitest';
import { commanderModifiers, plainUnitStats, statRows } from '../core/statSheet';
import { computeCommanderEffectiveStats } from '../core/commander';
import { createDefaultSaveState } from '../core/saveManager';
import { COMMANDER_BASE_STATS, ENHANCE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, PASSIVE_TALENTS, PATH_CONFIG, STAR_SCALING, UNIT_MAP, VILLAGE_CONFIG, vi as texts } from '../data';

const knight = UNIT_MAP['iron_vanguard']!;
const config = { templates: ITEM_TEMPLATE_MAP, rarities: ITEM_RARITIES, enhance: ENHANCE_CONFIG, talents: PASSIVE_TALENTS, village: VILLAGE_CONFIG, path: PATH_CONFIG };

describe('the numbers of a hero', () => {
  it('are those of the data at one star and grow with the stars', () => {
    const one = plainUnitStats(knight, 1, STAR_SCALING);
    expect(one).toMatchObject({ hp: knight.baseStats.hp, atk: knight.baseStats.atk, def: knight.baseStats.def });
    expect(plainUnitStats(knight, 3, STAR_SCALING).hp).toBeGreaterThan(plainUnitStats(knight, 2, STAR_SCALING).hp);
  });

  it('tell what came on top, and leave out extras that are nothing', () => {
    const plain = plainUnitStats(knight, 1, STAR_SCALING);
    const rows = statRows({ ...plain, atk: plain.atk + 12, attackSpeed: plain.attackSpeed + 0.1, skillPowerPct: 20 }, plain);
    expect(rows.find(({ key }) => key === 'atk')).toEqual({ key: 'atk', value: plain.atk + 12, bonus: 12 });
    expect(rows.find(({ key }) => key === 'attackSpeed')!.bonus).toBe(0.1);
    expect(rows.find(({ key }) => key === 'hp')!.bonus).toBe(0);
    expect(rows.find(({ key }) => key === 'skillPowerPct')).toEqual({ key: 'skillPowerPct', value: 20, bonus: 20 });
    expect(rows.some(({ key }) => key === 'manaRegenPct')).toBe(false);
  });

  it('all have a name', () => {
    const plain = plainUnitStats(knight, 1, STAR_SCALING);
    const all = { ...plain, skillPowerPct: 1, manaRegenPct: 1, hpRegenPctPerSec: 1, damageReductionPct: 1 };
    for (const { key } of [...statRows(all, plain), ...statRows(COMMANDER_BASE_STATS, COMMANDER_BASE_STATS)]) expect(texts, key).toHaveProperty([`sheet.stat.${key}`]);
  });
});

describe('the numbers of the Commander', () => {
  const statsOf = (save: ReturnType<typeof createDefaultSaveState>) => computeCommanderEffectiveStats(COMMANDER_BASE_STATS, commanderModifiers(save, save.commanderId, config));

  it('are the plain ones for a newcomer', () => {
    expect(statsOf(createDefaultSaveState())).toMatchObject({ hp: COMMANDER_BASE_STATS.hp, atk: COMMANDER_BASE_STATS.atk });
  });

  it('count the garden of the village', () => {
    expect(statsOf({ ...createDefaultSaveState(), village: { garden: 3 } }).hp).toBe(Math.round(COMMANDER_BASE_STATS.hp * 1.15));
  });
});
