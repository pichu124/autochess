import { describe, expect, it } from 'vitest';
import { foesOf, isEarlyFilm, mayFetchRest } from '../core/pictures';
import { ANSWER_CONFIG, PICTURE_CONFIG, STAGE_MAP, UNITS } from '../data';

describe('the pictures a stage starts with', () => {
  it('are of everyone who can turn up there', () => {
    const first = foesOf(STAGE_MAP['stage_1']!, ANSWER_CONFIG);
    expect(first).toEqual(expect.arrayContaining(['mist_slime', 'boss_mist_treant', 'boss_mushroom_king']));
    expect(first).not.toContain('chain_jailer');
    expect(new Set(first).size).toBe(first.length);
    expect(foesOf(STAGE_MAP['stage_3']!, ANSWER_CONFIG)).toContain('chain_jailer');
  });
});

describe('the films that come with the app', () => {
  const isEarly = (name: string) => isEarlyFilm(`src/game/art/baked/films/${name}.webp`, PICTURE_CONFIG);

  it('are those of the first run', () => {
    expect(isEarly('commander_1')).toBe(true);
    expect(isEarly('enemy_boss_mist_treant_1')).toBe(true);
    for (const { id } of UNITS.filter(({ cost }) => cost === 1)) expect(isEarly(`unit_${id}_1`), id).toBe(true);
  });

  it('are few', () => {
    expect(isEarly('unit_time_maiden_1')).toBe(false);
    expect(isEarly('unit_iron_vanguard_3')).toBe(false);
  });
});

describe('fetching the other films ahead of time', () => {
  const player = { hasCleared: true, isInstalled: false, saveData: false };

  it('waits until somebody stays', () => {
    expect(mayFetchRest(player)).toBe(true);
    expect(mayFetchRest({ ...player, hasCleared: false })).toBe(false);
    expect(mayFetchRest({ ...player, hasCleared: false, isInstalled: true })).toBe(true);
  });

  it('leaves mobile data alone', () => {
    expect(mayFetchRest({ ...player, saveData: true })).toBe(false);
    expect(mayFetchRest({ ...player, line: 'cellular' })).toBe(false);
    expect(mayFetchRest({ ...player, line: 'wifi' })).toBe(true);
  });
});
