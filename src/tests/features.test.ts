import { describe, expect, it } from 'vitest';
import { VETERAN_FIGHTS, isFeatureOpen, nextNewFeature, nextToOpen, openFeatures, seeFeature } from '../core/features';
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

  it('opens the ways to play one after another, not all at once', () => {
    const after = (fights: number, stage: number) => openFeatures(save(fights, stage), FEATURES);
    const steps = [5, 7, 9, 11, 12, 13, 14, 15].map((fights) => after(fights, 1).length);
    for (let i = 1; i < steps.length; i += 1) expect(steps[i]! - steps[i - 1]!).toBeLessThanOrEqual(1);
    expect(after(5, 1)).toContain('quick');
    expect(after(5, 1)).not.toContain('tower');
    expect(after(99, 1)).not.toContain('hunt');
  });

  it('keeps open what an earlier version had opened together', () => {
    const old = migrateSaveState({ ...save(6, 1), featuresSeen: ['synergy', 'modes', 'village'] });
    for (const id of ['quick', 'challenge', 'tower', 'friends', 'village'] as const) expect(isFeatureOpen(id, old, FEATURES), id).toBe(true);
    expect(isFeatureOpen('hunt', old, FEATURES)).toBe(false);
    expect(isFeatureOpen('hunt', { ...old, highestStageCleared: 2 }, FEATURES)).toBe(true);
    expect(isFeatureOpen('journey', { ...old, highestStageCleared: 2 }, FEATURES)).toBe(true);
  });

  it('tells what comes next', () => {
    expect(nextToOpen(['tower', 'friends'], save(10, 1), FEATURES)).toMatchObject({ id: 'tower', fightsLeft: 2, stage: null });
    expect(nextToOpen(['hunt'], save(10, 1), FEATURES)).toMatchObject({ id: 'hunt', stage: 2 });
    expect(nextToOpen(['tower'], save(12, 1), FEATURES)).toBeNull();
  });

  it('has a name and an explanation for each', () => {
    for (const { id } of FEATURES) for (const key of ['name', 'text']) expect(t(`feature.${id}.${key}`)).not.toBe(`feature.${id}.${key}`);
  });
});
