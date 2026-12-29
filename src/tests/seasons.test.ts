import { describe, expect, it } from 'vitest';
import { lunarToSolar } from '../core/lunar';
import { chooseOutfit, isOutfitUnlocked } from '../core/outfits';
import { activeSeason, claimSeasonQuest, countSeasonRewards, dressScenery, freshSeason, recordSeason } from '../core/seasons';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ACHIEVEMENTS, OUTFITS, SCENERY_CONFIG, SEASON_CONFIG, vi } from '../data';
import { ASSET_MANIFEST_MAP } from '../game/textures/assetManifest';

const save = () => createDefaultSaveState(1);

describe('the lunar calendar of Vietnam', () => {
  it.each([
    [2007, '2007-02-17'], // a day before China
    [1985, '1985-01-21'], // a month before China
    [2024, '2024-02-10'],
    [2025, '2025-01-29'],
    [2026, '2026-02-17'],
    [2027, '2027-02-06'],
  ])('knows the first day of %i', (year, day) => expect(lunarToSolar(1, 1, year)).toBe(day));

  it.each([
    [2023, '2023-09-29'],
    [2024, '2024-09-17'],
    [2025, '2025-10-06'],
    [2026, '2026-09-25'],
  ])('knows the Mid-Autumn night of %i', (year, day) => expect(lunarToSolar(15, 8, year)).toBe(day));
});

describe('the seasons', () => {
  it('come and go with the calendar', () => {
    const id = (day: string) => activeSeason(day, SEASON_CONFIG)?.def.id ?? null;
    expect(id('2026-12-29')).toBe('noel');
    expect(id('2027-01-02')).toBe('noel');
    expect(id('2027-01-20')).toBeNull();
    expect(id('2027-02-06')).toBe('tet');
    expect(id('2027-01-30')).toBe('tet');
    expect(id('2026-09-25')).toBe('moon');
    expect(id('2026-07-01')).toBeNull();
  });

  it('are one and the same across New Year, and a new one the year after', () => {
    const key = (day: string) => activeSeason(day, SEASON_CONFIG)!.key;
    expect(key('2027-01-02')).toBe(key('2026-12-20'));
    expect(key('2027-12-25')).not.toBe(key('2026-12-25'));
    expect(activeSeason('2026-12-29', SEASON_CONFIG)!.daysLeft).toBeGreaterThan(1);
  });

  it('never overlap', () => {
    for (let day = Date.UTC(2026, 0, 1); day < Date.UTC(2040, 0, 1); day += 86_400_000) {
      const key = new Date(day).toISOString().slice(0, 10);
      const on = SEASON_CONFIG.seasons.filter((def) => activeSeason(key, { ...SEASON_CONFIG, seasons: [def] }));
      expect(on.length, key).toBeLessThan(2);
    }
  });

  it('count towards their own tasks only while they last', () => {
    const def = SEASON_CONFIG.seasons.find(({ id }) => id === 'noel')!;
    const quest = def.quests[0]!;
    const before = save();
    expect(recordSeason(before, quest.metric, 1, '2026-07-01', SEASON_CONFIG)).toBe(before);
    const after = recordSeason(before, quest.metric, 2, '2026-12-29', SEASON_CONFIG);
    expect(after.season.progress[quest.id]).toBe(2);
    expect(recordSeason(after, quest.metric, 999, '2026-12-30', SEASON_CONFIG).season.progress[quest.id]).toBe(quest.target);
    expect(freshSeason(after, 'noel-2027').season).toEqual({ key: 'noel-2027', progress: {}, claimed: [] });
  });

  it('give their outfit for good once every task is claimed', () => {
    const day = '2026-12-29';
    const def = SEASON_CONFIG.seasons.find(({ id }) => id === 'noel')!;
    let state = save();
    expect(claimSeasonQuest(state, def.quests[0]!.id, day, SEASON_CONFIG)).toBeNull();
    expect(chooseOutfit(state, 'knight', def.outfitId, ACHIEVEMENTS)).toBe(state);
    for (const [i, quest] of def.quests.entries()) {
      state = recordSeason(state, quest.metric, quest.target, day, SEASON_CONFIG);
      const claimed = claimSeasonQuest(state, quest.id, day, SEASON_CONFIG)!;
      expect(claimed.outfitId).toBe(i === def.quests.length - 1 ? def.outfitId : null);
      expect(claimed.saveState.commander.gold).toBe(state.commander.gold + quest.rewardGold);
      state = claimed.saveState;
      expect(claimSeasonQuest(state, quest.id, day, SEASON_CONFIG)).toBeNull();
    }
    const later = migrateSaveState(JSON.parse(JSON.stringify(freshSeason(state, 'tet-2027'))), 1);
    expect(isOutfitUnlocked(def.outfitId, later, ACHIEVEMENTS)).toBe(true);
  });

  it('survive a broken save', () => {
    expect(migrateSaveState({ ...save(), season: 5, seasonOutfits: 'x' }, 1)).toMatchObject({ season: { key: '', progress: {}, claimed: [] }, seasonOutfits: [] });
  });

  it('decorate a place without moving what was there', () => {
    const plain = SCENERY_CONFIG['stage_1']!;
    for (const def of SEASON_CONFIG.seasons) {
      const dressed = dressScenery(plain, def);
      expect(dressed.props.slice(0, plain.props.length)).toEqual(plain.props);
      expect(dressed.props.length).toBeGreaterThan(plain.props.length);
    }
    expect(dressScenery(plain, null)).toBe(plain);
  });

  it.each(SEASON_CONFIG.seasons)('$id is complete', ({ id, outfitId, quests, props, village }) => {
    expect(OUTFITS.some((outfit) => outfit.id === outfitId)).toBe(true);
    expect(new Set(quests.map(({ metric }) => metric)).size).toBe(quests.length);
    for (const { id: questId } of quests) expect(vi).toHaveProperty([`season.${id}.${questId}`]);
    for (const { key } of [...props, ...village]) expect(ASSET_MANIFEST_MAP[key], key).toBeDefined();
    for (const key of ['name', 'desc']) expect(vi).toHaveProperty([`season.${id}.${key}`]);
  });
});

describe('the reminder', () => {
  it('counts the holiday rewards that wait', () => {
    const quest = SEASON_CONFIG.seasons.find(({ id }) => id === 'noel')!.quests[0]!;
    const state = recordSeason(save(), quest.metric, quest.target, '2026-12-29', SEASON_CONFIG);
    expect(countSeasonRewards(save(), '2026-12-29', SEASON_CONFIG)).toBe(0);
    expect(countSeasonRewards(state, '2026-12-29', SEASON_CONFIG)).toBe(1);
    expect(countSeasonRewards(state, '2027-07-01', SEASON_CONFIG)).toBe(0);
    expect(countSeasonRewards(claimSeasonQuest(state, quest.id, '2026-12-29', SEASON_CONFIG)!.saveState, '2026-12-29', SEASON_CONFIG)).toBe(0);
  });
});
