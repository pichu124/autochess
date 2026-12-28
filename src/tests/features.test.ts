import { describe, expect, it } from 'vitest';
import { VETERAN_FIGHTS, isFeatureOpen, nextNewFeature, openFeatures, seeFeature } from '../core/features';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { FEATURES, t } from '../data';

const save = (fightsWon: number, highestStageCleared = 0) => ({ ...createDefaultSaveState(), fightsWon, highestStageCleared });

describe('features open little by little', () => {
  it('starts with nothing but the squad and the shop', () => {
    expect(openFeatures(save(0), FEATURES)).toEqual([]);
  });

  it('opens each with the fights and the stage it asks for', () => {
    for (const { id, fights, stage } of FEATURES) {
      expect(isFeatureOpen(id, save(fights, stage), FEATURES), id).toBe(true);
      if (fights > 0) expect(isFeatureOpen(id, save(fights - 1, stage), FEATURES), id).toBe(false);
      if (stage > 0) expect(isFeatureOpen(id, save(fights, stage - 1), FEATURES), id).toBe(false);
    }
  });

  it('introduces them one at a time until each was seen', () => {
    let state = save(2);
    const met: string[] = [];
    for (let next = nextNewFeature(state, FEATURES); next; next = nextNewFeature(state, FEATURES)) {
      met.push(next.id);
      state = seeFeature(state, next.id);
    }
    expect(met).toEqual(openFeatures(state, FEATURES));
    expect(met.length).toBeGreaterThan(0);
  });

  it('leaves everything open, without lessons, for those who know the game', () => {
    const veteran = save(VETERAN_FIGHTS);
    expect(openFeatures(veteran, FEATURES)).toHaveLength(FEATURES.length);
    expect(nextNewFeature(veteran, FEATURES)).toBeNull();
    for (const old of [{ tutorialDone: true }, { totalRunsCompleted: 2 }, { highestStageCleared: 1 }]) {
      expect(migrateSaveState(old).fightsWon).toBe(VETERAN_FIGHTS);
    }
  });

  it('counts on after a reload', () => {
    const state = { ...save(3), tutorialDone: true, featuresSeen: ['gear'] };
    expect(migrateSaveState(JSON.parse(JSON.stringify(state)))).toMatchObject({ fightsWon: 3, featuresSeen: ['gear'] });
    expect(migrateSaveState({}).fightsWon).toBe(0);
  });

  it('has a name and an explanation for each', () => {
    for (const { id } of FEATURES) for (const key of ['name', 'text']) expect(t(`feature.${id}.${key}`)).not.toBe(`feature.${id}.${key}`);
  });
});
