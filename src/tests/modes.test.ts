import { describe, expect, it } from 'vitest';
import { VETERAN_FIGHTS } from '../core/features';
import { groupOfMode, openGroups, shownStage } from '../core/modes';
import { createDefaultSaveState } from '../core/saveManager';
import { FEATURES, MODE_GROUPS, STAGES, t } from '../data';

const save = (fightsWon: number, highestStageCleared = 0) => ({ ...createDefaultSaveState(), fightsWon, highestStageCleared });

describe('three groups of ways to play', () => {
  it('put every mode in exactly one group, each with a name', () => {
    const all = MODE_GROUPS.flatMap(({ modes }) => modes);
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual(['challenge', 'friends', 'hunt', 'journey', 'puzzle', 'quick', 'tower']);
    expect(MODE_GROUPS.map(({ id }) => id)).toEqual(['adventure', 'daily', 'friends']);
    for (const { id } of MODE_GROUPS) expect(t(`stage.group.${id}`)).not.toBe(`stage.group.${id}`);
  });

  it('find the group of a mode', () => {
    expect(groupOfMode('hunt', MODE_GROUPS)).toBe('daily');
    expect(groupOfMode('journey', MODE_GROUPS)).toBe('adventure');
  });

  it('show a group once something in it is open; the adventure is always there', () => {
    expect(openGroups(save(0), MODE_GROUPS, FEATURES)).toEqual(['adventure']);
    expect(openGroups(save(9, 1), MODE_GROUPS, FEATURES)).toEqual(['adventure', 'daily']);
    expect(openGroups(save(VETERAN_FIGHTS), MODE_GROUPS, FEATURES)).toEqual(['adventure', 'daily', 'friends']);
  });
});

describe('the stage that is spread out in the list', () => {
  it('is the one being played, else the next to beat', () => {
    expect(shownStage('stage_2', 5, STAGES)).toBe('stage_2');
    expect(shownStage(undefined, 3, STAGES)).toBe('stage_4');
    expect(shownStage('tower', 0, STAGES)).toBe('stage_1');
  });

  it('is the last one when all are beaten', () => {
    expect(shownStage(undefined, STAGES.length, STAGES)).toBe(STAGES[STAGES.length - 1]!.id);
  });
});
