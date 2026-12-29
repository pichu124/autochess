import { describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { discoverReaction, touchElement } from '../core/reactions';
import { REACTION_CONFIG, UNITS } from '../data';

const { reactions, markSec, againSec } = REACTION_CONFIG;
const touch = (marks: Parameters<typeof touchElement>[0], element: Parameters<typeof touchElement>[1], at: number, isWet = false) =>
  touchElement(marks, element, at, isWet, REACTION_CONFIG);

describe('touchElement', () => {
  it('leaves a mark, and a second element on top of it reacts', () => {
    const first = touch(undefined, 'fire', 0);
    expect(first.reaction).toBeNull();
    const second = touch(first.marks, 'ice', 1);
    expect(second.reaction?.id).toBe('steam');
  });

  it('works in either order', () => {
    expect(touch(touch(undefined, 'ice', 0).marks, 'fire', 1).reaction?.id).toBe('steam');
  });

  it('forgets a mark after a while', () => {
    expect(touch(touch(undefined, 'fire', 0).marks, 'ice', markSec + 0.1).reaction).toBeNull();
  });

  it('uses both marks up', () => {
    const steam = touch(touch(undefined, 'fire', 0).marks, 'ice', 1);
    expect(touch(steam.marks, 'lightning', 1.1).reaction).toBeNull();
  });

  it('does not repeat one reaction on the same foe right away', () => {
    let state = touch(touch(undefined, 'fire', 0).marks, 'ice', 1);
    state = touch(state.marks, 'fire', 2);
    state = touch(state.marks, 'ice', 2.5);
    expect(state.reaction).toBeNull();
    state = touch(state.marks, 'fire', 1 + againSec);
    expect(state.reaction?.id).toBe('steam');
  });

  it('counts everybody as soaked in the rain, as often as it rains', () => {
    expect(touch(undefined, 'lightning', 0, true).reaction?.id).toBe('conduct');
    expect(touch(undefined, 'lightning', 0, false).reaction).toBeNull();
  });

  it('does nothing when the same element comes twice', () => {
    expect(touch(touch(undefined, 'fire', 0).marks, 'fire', 1).reaction).toBeNull();
  });
});

describe('the reactions', () => {
  it('have one entry for each pair', () => {
    const pairs = reactions.map(({ of }) => [...of].sort().join('+'));
    expect(new Set(pairs).size).toBe(reactions.length);
    expect(reactions.length).toBeGreaterThanOrEqual(6);
  });

  it('can all be made with units of the game', () => {
    const ids = UNITS.map(({ id }) => id);
    for (const id of REACTION_CONFIG.thornUnits) expect(ids).toContain(id);
    for (const element of ['fire', 'ice', 'lightning']) expect(UNITS.some(({ ultimate }) => ultimate.element === element)).toBe(true);
  });
});

describe('discoverReaction', () => {
  it('pays once', () => {
    const save = createDefaultSaveState();
    const found = discoverReaction(save, 'steam', REACTION_CONFIG)!;
    expect(found.reactionsFound).toEqual(['steam']);
    expect(found.commander.gold).toBe(save.commander.gold + REACTION_CONFIG.foundGold);
    expect(discoverReaction(found, 'steam', REACTION_CONFIG)).toBeNull();
    expect(discoverReaction(save, 'nonsense', REACTION_CONFIG)).toBeNull();
  });

  it('is kept in the save', () => {
    const found = discoverReaction(createDefaultSaveState(), 'steam', REACTION_CONFIG)!;
    expect(migrateSaveState(JSON.parse(JSON.stringify(found))).reactionsFound).toEqual(['steam']);
    expect(migrateSaveState({}).reactionsFound).toEqual([]);
  });
});
