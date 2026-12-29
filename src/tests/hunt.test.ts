import { beforeEach, describe, expect, it } from 'vitest';
import { sweepAngles } from '../core/bossPhase';
import { huntArchetype, huntArmies, huntFor, huntOf, recordHunt, triesLeft } from '../core/hunt';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { Rarity, SaveState } from '../core/types';
import { encodeArmy } from '../core/army';
import { ARMY_LISTS, ENEMY_MAP, HUNT_CONFIG, HUNT_STAGE, STAGE_MAP, UNIT_MAP, vi } from '../data';
import { useGameStore } from '../ui/store/useGameStore';

const WEEK = '2026-12-28';
const DAY = '2026-12-29';
const item = (minRarity: Rarity) => ({ instanceId: `prize_${minRarity}`, templateId: 'x', rarity: minRarity, enhanceLevel: 0, equippedBy: null });
const save = (over: Partial<SaveState> = {}): SaveState => ({ ...createDefaultSaveState(), highestStageCleared: 5, ...over });
const place = { weekKey: WEEK, dayKey: DAY };

describe('the boss of the week', () => {
  it('is the same all week and another one the next', () => {
    expect(huntFor(WEEK, HUNT_CONFIG)).toEqual(huntFor(WEEK, HUNT_CONFIG));
    const weeks = Array.from({ length: HUNT_CONFIG.bosses.length }, (_, i) => new Date(Date.parse(WEEK) + i * 7 * 86_400_000).toISOString().slice(0, 10));
    expect(new Set(weeks.map((week) => huntFor(week, HUNT_CONFIG).id)).size).toBe(HUNT_CONFIG.bosses.length);
  });

  it('knows two moves it never used before, from the first second', () => {
    for (const boss of HUNT_CONFIG.bosses) {
      const plain = ENEMY_MAP[boss.id]!;
      const hunted = huntArchetype(plain, boss, 5, 0, HUNT_CONFIG);
      const [first, ...rest] = hunted.bossConfig!.phases!;
      expect(first!.hpPct).toBe(100);
      for (const phase of [first!, ...rest]) expect(phase.abilities.map(({ kind }) => kind)).toEqual(expect.arrayContaining(boss.moves));
      expect(rest.map(({ hpPct }) => hpPct)).toEqual(plain.bossConfig!.phases!.map(({ hpPct }) => hpPct).filter((pct) => pct < 100));
      expect(plain.bossConfig!.phases!.flatMap(({ abilities }) => abilities).some(({ kind }) => (boss.moves as string[]).includes(kind))).toBe(false);
      expect(vi).toHaveProperty([`hunt.move.${boss.moves[0]}`]);
    }
  });

  it('grows with the player, but not in the middle of a week', () => {
    const early = huntOf(save({ highestStageCleared: 2 }), WEEK, HUNT_CONFIG);
    expect(huntOf(save(), WEEK, HUNT_CONFIG).maxHp).toBeGreaterThan(early.maxHp);
    const begun = recordHunt(save({ highestStageCleared: 2 }), place, 100, HUNT_CONFIG, item).saveState;
    expect(huntOf({ ...begun, highestStageCleared: 5, highestTierCleared: 3 }, WEEK, HUNT_CONFIG).maxHp).toBe(early.maxHp);
  });

  it('keeps its wounds until the week is over', () => {
    const once = recordHunt(save(), place, 1000, HUNT_CONFIG, item).saveState;
    const twice = recordHunt(once, place, 500, HUNT_CONFIG, item).saveState;
    expect(twice.hunt).toMatchObject({ dealt: 1500, best: 1000, tries: 2 });
    expect(huntOf(migrateSaveState(JSON.parse(JSON.stringify(twice))), WEEK, HUNT_CONFIG)).toEqual(twice.hunt);
    expect(huntOf(twice, '2027-01-04', HUNT_CONFIG)).toMatchObject({ dealt: 0, tries: 0, paid: 0 });
  });

  it('allows a few fights a day', () => {
    let state = save();
    for (let i = HUNT_CONFIG.triesPerDay; i > 0; i -= 1) {
      expect(triesLeft(huntOf(state, WEEK, HUNT_CONFIG), DAY, HUNT_CONFIG)).toBe(i);
      state = recordHunt(state, place, 10, HUNT_CONFIG, item).saveState;
    }
    expect(triesLeft(huntOf(state, WEEK, HUNT_CONFIG), DAY, HUNT_CONFIG)).toBe(0);
    expect(triesLeft(huntOf(state, WEEK, HUNT_CONFIG), '2026-12-30', HUNT_CONFIG)).toBe(HUNT_CONFIG.triesPerDay);
  });

  it('pays every mark once', () => {
    const { maxHp } = huntOf(save(), WEEK, HUNT_CONFIG);
    const half = recordHunt(save(), place, maxHp * 0.5, HUNT_CONFIG, item);
    const upToHalf = HUNT_CONFIG.marks.filter(({ pct }) => pct <= 50);
    expect(half.marks).toBe(upToHalf.length);
    expect(half.gold).toBe(upToHalf.reduce((sum, { gold }) => sum + gold, 0));
    expect(half.saveState.commander.gold).toBe(half.gold);
    expect(half.saveState.inventory.map(({ instanceId }) => instanceId)).toEqual(['prize_rare']);
    expect(recordHunt(half.saveState, place, 1, HUNT_CONFIG, item)).toMatchObject({ gold: 0, marks: 0 });
    const rest = recordHunt(half.saveState, place, maxHp * 9, HUNT_CONFIG, item);
    expect(rest.saveState.hunt.dealt).toBe(maxHp);
    expect(rest.saveState.hunt.paid).toBe(HUNT_CONFIG.marks.length);
    expect(triesLeft(rest.saveState.hunt, '2026-12-30', HUNT_CONFIG)).toBe(0);
  });

  it('lends a squad to whoever has none', () => {
    const [lent = [], ...others] = huntArmies([], HUNT_CONFIG, ARMY_LISTS);
    const own = encodeArmy(lent.slice(0, 2), ARMY_LISTS);
    expect(others).toEqual([]);
    expect(huntArmies([own, 'broken'], HUNT_CONFIG, ARMY_LISTS)).toEqual([lent.slice(0, 2)]);
    expect(lent.length).toBeGreaterThanOrEqual(4);
    for (const { id } of lent) expect(UNIT_MAP[id]).toBeDefined();
    expect(STAGE_MAP[HUNT_STAGE.id]).toBe(HUNT_STAGE);
  });

  it('sweeps its beam evenly over the arc, past the Commander', () => {
    const angles = sweepAngles(0, 90, 3);
    expect(angles.map((angle) => Math.round((angle * 180) / Math.PI))).toEqual([-45, 0, 45]);
  });
});

describe('hunting in the game', () => {
  beforeEach(() => useGameStore.setState({ saveState: save(), hubTab: 'stages' }));

  it('starts only while there are fights left', () => {
    const { startHunt } = useGameStore.getState();
    useGameStore.setState({ saveState: save({ highestStageCleared: HUNT_CONFIG.unlockStage - 1 }) });
    startHunt();
    expect(useGameStore.getState().hubTab).toBe('stages');
    useGameStore.setState({ saveState: save() });
    startHunt();
    expect(useGameStore.getState().hubTab).toBeNull();
  });
});
