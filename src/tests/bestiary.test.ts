import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { foeDamagePct, foeRank, nextRankAt, recordFoe, whereabouts } from '../core/bestiary';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ANSWER_CONFIG, BESTIARY_CONFIG, ENEMY_ARCHETYPES, ENEMY_MAP, STAGES, vi } from '../data';
import { EventBus } from '../game/EventBus';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const slime = ENEMY_MAP['mist_slime']!;
const boss = ENEMY_MAP['boss_mist_treant']!;

describe('the book of foes', () => {
  it('has a word on everyone, and knows where they live', () => {
    for (const foe of ENEMY_ARCHETYPES) expect(vi).toHaveProperty([`bestiary.${foe.id}`]);
    expect(whereabouts('boss_mist_treant', STAGES)).toEqual(['stage_1']);
    expect(whereabouts('boss_mushroom_king', STAGES)).toEqual(['stage_1']);
    for (const { id } of ENEMY_ARCHETYPES.filter(({ id }) => id !== 'gold_champion')) expect(whereabouts(id, STAGES, ANSWER_CONFIG).length, id).toBeGreaterThan(0);
  });

  it('learns bosses from fewer fights than the crowd', () => {
    const { crowd, boss: lords } = BESTIARY_CONFIG.ranks;
    expect(lords.length).toBe(crowd.length);
    expect(foeRank(slime, 0, BESTIARY_CONFIG)).toBe(0);
    crowd.forEach(({ kills, damagePct }, i) => {
      expect(foeRank(slime, kills - 1, BESTIARY_CONFIG)).toBe(i);
      expect(foeRank(slime, kills, BESTIARY_CONFIG)).toBe(i + 1);
      expect(foeDamagePct(slime, kills, BESTIARY_CONFIG)).toBe(damagePct);
      expect(lords[i]!.kills).toBeLessThan(kills);
    });
    expect(foeRank(boss, lords[0]!.kills, BESTIARY_CONFIG)).toBe(1);
    expect(nextRankAt(slime, 0, BESTIARY_CONFIG)).toBe(crowd[0]!.kills);
    expect(nextRankAt(slime, 99_999, BESTIARY_CONFIG)).toBeNull();
    // Knowing a foe helps a little; it never decides a fight.
    expect(crowd.at(-1)!.damagePct).toBeLessThanOrEqual(10);
  });

  it('counts, and says when a rank is reached', () => {
    let save = createDefaultSaveState();
    const need = BESTIARY_CONFIG.ranks.crowd[0]!.kills;
    for (let i = 1; i < need; i += 1) {
      const next = recordFoe(save, slime, BESTIARY_CONFIG);
      expect(next.rank).toBeNull();
      save = next.saveState;
    }
    const last = recordFoe(save, slime, BESTIARY_CONFIG);
    expect(last.rank).toBe(1);
    expect(last.saveState.foes).toEqual({ mist_slime: need });
    expect(migrateSaveState(JSON.parse(JSON.stringify(last.saveState))).foes).toEqual({ mist_slime: need });
    expect(migrateSaveState({}).foes).toEqual({});
  });
});

describe('the book in the game', () => {
  let off = () => {};
  beforeEach(() => {
    useGameStore.setState({ saveState: createDefaultSaveState(), toasts: [] });
    off = bindGameEvents();
  });
  afterEach(() => off());

  it('writes down who fell and tells of the first boss', () => {
    EventBus.emit('foe:defeated', { archetypeId: 'mist_slime' });
    EventBus.emit('foe:defeated', { archetypeId: 'nobody' });
    expect(useGameStore.getState().saveState.foes).toEqual({ mist_slime: 1 });
    expect(useGameStore.getState().toasts).toEqual([]);
    EventBus.emit('foe:defeated', { archetypeId: 'boss_mist_treant' });
    expect(useGameStore.getState().toasts).toHaveLength(1);
  });
});
