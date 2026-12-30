import { describe, expect, it } from 'vitest';
import { achievementProgress, claimAchievement, countClaimableAchievements, countFeats, newlyDone, winKey } from '../core/achievements';
import { chooseOutfit, dye, isOutfitUnlocked, outfitOf } from '../core/outfits';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ACHIEVEMENTS, COMMANDERS, FEAT_LIMITS, OUTFITS, MARKET_CONFIG, SEASON_CONFIG, STAGES, vi } from '../data';

const save = () => createDefaultSaveState(1);
const get = (id: string) => ACHIEVEMENTS.find((entry) => entry.id === id)!;

describe('achievements', () => {
  it('have texts, a target and a reward; every outfit but the first can be earned or bought', () => {
    for (const entry of ACHIEVEMENTS) {
      expect(vi).toHaveProperty([entry.nameKey]);
      expect(vi).toHaveProperty([entry.descriptionKey]);
      expect(entry.target).toBeGreaterThan(0);
      expect(entry.rewardGold).toBeGreaterThan(0);
    }
    const earned = [...ACHIEVEMENTS.flatMap((entry) => entry.outfitId ?? []), ...SEASON_CONFIG.seasons.map(({ outfitId }) => outfitId), ...MARKET_CONFIG.outfits.map(({ id }) => id)];
    expect([...earned].sort()).toEqual(OUTFITS.slice(1).map((o) => o.id).sort());
    expect(get('campaign').target).toBe(STAGES.length);
    expect(get('all_commanders').target).toBe(COMMANDERS.length);
  });

  it('counts what has been done over all runs', () => {
    const state = { ...save(), stats: { unitsMerged: 40 } };
    expect(achievementProgress(state, get('merger'))).toBe(40);
    expect(achievementProgress({ ...state, stats: { unitsMerged: 4000 } }, get('merger'))).toBe(get('merger').target);
  });

  it('reads records and wins per Commander from the save', () => {
    expect(achievementProgress({ ...save(), towerBest: 7 }, get('tower_10'))).toBe(7);
    expect(achievementProgress({ ...save(), highestStageCleared: 2 }, get('campaign'))).toBe(2);
    const wins = { ...save(), stats: { [winKey('knight')]: 9, [winKey('frost')]: 1 } };
    expect(achievementProgress(wins, get('all_commanders'))).toBe(2);
  });

  it('recognises feats in a won boss fight', () => {
    const fight = { victory: true, isBoss: true, fallen: 0, squadSize: FEAT_LIMITS.smallSquad };
    expect(countFeats(fight, FEAT_LIMITS)).toEqual(['flawlessBosses', 'smallSquadBosses']);
    expect(countFeats({ ...fight, fallen: 1, squadSize: 5 }, FEAT_LIMITS)).toEqual([]);
    expect(countFeats({ ...fight, victory: false }, FEAT_LIMITS)).toEqual([]);
    expect(countFeats({ ...fight, isBoss: false }, FEAT_LIMITS)).toEqual([]);
  });

  it('tells which ones a change has just finished', () => {
    const before = { ...save(), towerBest: 9 };
    expect(newlyDone(before, { ...before, towerBest: 10 }, ACHIEVEMENTS).map((a) => a.id)).toEqual(['tower_10']);
    expect(newlyDone(before, before, ACHIEVEMENTS)).toEqual([]);
  });

  it('pays once, and only when finished', () => {
    const entry = get('tower_10');
    expect(claimAchievement(save(), entry.id, ACHIEVEMENTS)).toBeNull();
    const ready = { ...save(), towerBest: 12 };
    expect(countClaimableAchievements(ready, ACHIEVEMENTS)).toBe(1);
    const paid = claimAchievement(ready, entry.id, ACHIEVEMENTS)!;
    expect(paid.commander.gold).toBe(entry.rewardGold);
    expect(paid.achievements).toEqual([entry.id]);
    expect(countClaimableAchievements(paid, ACHIEVEMENTS)).toBe(0);
    expect(claimAchievement(paid, entry.id, ACHIEVEMENTS)).toBeNull();
  });

  it('survives saving', () => {
    const state = { ...save(), stats: { unitsMerged: 3 }, achievements: ['tower_10'], outfits: { knight: 'jade' } };
    expect(migrateSaveState(JSON.parse(JSON.stringify(state)), 1)).toMatchObject({ stats: { unitsMerged: 3 }, achievements: ['tower_10'], outfits: { knight: 'jade' } });
    expect(migrateSaveState({ ...state, stats: 1, achievements: 'x', outfits: [2] }, 1)).toMatchObject({ stats: {}, achievements: [], outfits: {} });
  });
});

describe('outfits', () => {
  const jade = OUTFITS.find((outfit) => outfit.id === 'jade')!;
  const earned = { ...save(), achievements: [ACHIEVEMENTS.find((a) => a.outfitId === 'jade')!.id] };

  it('must be earned before they can be worn', () => {
    expect(isOutfitUnlocked(OUTFITS[0]!.id, save(), ACHIEVEMENTS)).toBe(true);
    expect(isOutfitUnlocked(jade.id, save(), ACHIEVEMENTS)).toBe(false);
    expect(chooseOutfit(save(), 'knight', jade.id, ACHIEVEMENTS)).toEqual(save());
    const worn = chooseOutfit(earned, 'knight', jade.id, ACHIEVEMENTS);
    expect(outfitOf(worn, 'knight', OUTFITS)).toBe(jade);
    expect(outfitOf(worn, 'frost', OUTFITS)).toBe(OUTFITS[0]);
  });

  it('has a cloth colour for every Commander', () => {
    for (const { cloth } of COMMANDERS) expect(cloth.range).toBeGreaterThan(0);
  });

  it('changes the cloth and nothing else', () => {
    const red = [200, 30, 40, 255];
    const skin = [240, 200, 170, 255];
    const metal = [220, 170, 30, 255];
    const pixels = new Uint8ClampedArray([...red, ...skin, ...metal, 0, 0, 0, 0]);
    dye(pixels, { hue: 356, range: 14 }, { hue: 120, saturation: 1, lightness: 1 });
    expect(pixels[1]).toBeGreaterThan(pixels[0]!);
    expect(pixels[1]).toBeGreaterThan(150);
    expect([...pixels.slice(4)]).toEqual([...skin, ...metal, 0, 0, 0, 0]);
  });

  it('keeps light and shade of the cloth', () => {
    const pixels = new Uint8ClampedArray([220, 40, 50, 255, 90, 15, 20, 255]);
    dye(pixels, { hue: 356, range: 14 }, { hue: 270, saturation: 1, lightness: 1 });
    expect(pixels[2]!).toBeGreaterThan(pixels[6]! + 60);
  });
});
