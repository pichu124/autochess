import { describe, expect, it } from 'vitest';
import { foesOf } from '../core/pictures';
import { ANSWER_CONFIG, STAGE_MAP } from '../data';

describe('the pictures a stage starts with', () => {
  it('are of everyone who can turn up there', () => {
    const first = foesOf(STAGE_MAP['stage_1']!, ANSWER_CONFIG);
    expect(first).toEqual(expect.arrayContaining(['mist_slime', 'boss_mist_treant', 'boss_mushroom_king']));
    expect(first).not.toContain('chain_jailer');
    expect(new Set(first).size).toBe(first.length);
    expect(foesOf(STAGE_MAP['stage_3']!, ANSWER_CONFIG)).toContain('chain_jailer');
  });
});
