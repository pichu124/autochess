import { describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { afterTaleFight, openedSkill, taleOf, type TaleFight } from '../core/tales';
import type { SaveState, TaleStep } from '../core/types';
import { BOND_CONFIG, TALE_CONFIG as C, UNIT_MAP, VFX_CONFIG, vi } from '../data';

const [tale] = C.tales;
const id = tale!.unitId;
const save = (over: Partial<SaveState> = {}): SaveState => ({ ...createDefaultSaveState(), bonds: { [id]: BOND_CONFIG.ranks[C.opensAtRank - 1]!.points }, ...over });
const hero = (unitId: string, over = {}) => ({ unitId, isStanding: true, dealt: 100, taken: 100, healed: 100, ...over });
const fight = (over: Partial<TaleFight> = {}): TaleFight => ({ isBoss: false, heroes: [hero(id)], ...over });
const one = (step: TaleStep) => ({ ...C, tales: [{ ...tale!, steps: [step] }] });
const count = (step: TaleStep, news: TaleFight) => afterTaleFight(save(), news, one({ ...step, count: 1e9 } as TaleStep), BOND_CONFIG).saveState.tales[id]?.count ?? 0;

describe('the tale of a hero', () => {
  it('starts once the player knows them', () => {
    const { saveState } = afterTaleFight(save({ bonds: {} }), fight(), C, BOND_CONFIG);
    expect(saveState.tales).toEqual({});
    expect(taleOf(save({ bonds: {} }), id, C, BOND_CONFIG)).toMatchObject({ isOpen: false });
    expect(taleOf(save(), id, C, BOND_CONFIG)).toMatchObject({ isOpen: true, step: 0, count: 0, isDone: false });
    expect(taleOf(save(), 'nobody', C, BOND_CONFIG)).toBeNull();
  });

  it('counts what each step asks for', () => {
    expect(count({ kind: 'win', count: 1 }, fight())).toBe(1);
    expect(count({ kind: 'win', count: 1 }, fight({ heroes: [hero('someone')] }))).toBe(0);
    expect(count({ kind: 'boss', count: 1 }, fight())).toBe(0);
    expect(count({ kind: 'boss', count: 1 }, fight({ isBoss: true }))).toBe(1);
    expect(count({ kind: 'stand', count: 1 }, fight({ heroes: [hero(id, { isStanding: false })] }))).toBe(0);
    expect(count({ kind: 'flawless', count: 1 }, fight({ heroes: [hero(id), hero('b', { isStanding: false })] }))).toBe(0);
    expect(count({ kind: 'flawless', count: 1 }, fight({ heroes: [hero(id), hero('b')] }))).toBe(1);
    expect(count({ kind: 'beside', with: 'b', count: 1 }, fight())).toBe(0);
    expect(count({ kind: 'beside', with: 'b', count: 1 }, fight({ heroes: [hero(id), hero('b')] }))).toBe(1);
    expect(count({ kind: 'best', count: 1 }, fight({ heroes: [hero(id), hero('b', { dealt: 101 })] }))).toBe(0);
    expect(count({ kind: 'best', count: 1 }, fight({ heroes: [hero(id, { dealt: 102 }), hero('b', { dealt: 101 })] }))).toBe(1);
    expect(count({ kind: 'taken', count: 1 }, fight({ heroes: [hero(id, { taken: 70 }), hero(id, { taken: 30.4 })] }))).toBe(100);
    expect(count({ kind: 'dealt', count: 1 }, fight())).toBe(100);
    expect(count({ kind: 'healed', count: 1 }, fight())).toBe(100);
  });

  it('goes on step by step to the second skill, paid once', () => {
    let saveState = save();
    const news: number[] = [];
    for (let i = 0; i < 400; i += 1) {
      const done = afterTaleFight(saveState, fight({ isBoss: true, heroes: [hero(id, { dealt: 1000, taken: 1000, healed: 1000 }), hero('bark_guardian')] }), C, BOND_CONFIG);
      saveState = done.saveState;
      news.push(...done.news.map(({ step }) => step));
      if (taleOf(saveState, id, C, BOND_CONFIG)!.isDone) break;
      expect(openedSkill(saveState, id, C)).toBeNull();
    }
    expect(news).toEqual([1, 2, 3]);
    expect(openedSkill(saveState, id, C)?.skill.id).toBe(tale!.skill.id);
    expect(saveState.commander.gold).toBe(C.gems);
    expect(afterTaleFight(saveState, fight(), C, BOND_CONFIG)).toEqual({ saveState, news: [] });
  });

  it('is kept in the save, and never believes a broken one', () => {
    expect(migrateSaveState({ ...save(), tales: { [id]: { step: 1, count: 4 } } }).tales).toEqual({ [id]: { step: 1, count: 4 } });
    expect(migrateSaveState({ ...save(), tales: { [id]: { step: 'x' }, b: 3 } }).tales).toEqual({});
    expect(migrateSaveState({ ...save(), tales: undefined }).tales).toEqual({});
  });

  it('is written out in full', () => {
    const words: Record<string, string> = vi;
    for (const { unitId, steps, skill, look } of C.tales) {
      expect(UNIT_MAP[unitId], unitId).toBeDefined();
      expect(VFX_CONFIG.ultimates[look], look).toBeDefined();
      expect(steps).toHaveLength(3);
      for (let i = 0; i <= steps.length; i += 1) expect(words[`tale.${unitId}.${i}`], `${unitId} ${i}`).toBeTruthy();
      for (const step of steps) {
        expect(words[`tale.goal.${step.kind}`], step.kind).toBeTruthy();
        if (step.kind === 'beside') expect(UNIT_MAP[step.with], step.with).toBeDefined();
      }
      expect(words[`tale.skill.${skill.id}.name`]).toBeTruthy();
      expect(words[`tale.skill.${skill.id}.desc`]).toBeTruthy();
    }
  });
});
