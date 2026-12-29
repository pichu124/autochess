import { beforeEach, describe, expect, it } from 'vitest';
import { blockHit, choosePet, nearestWithin, patPet, petLevel, petsHome, petTalent, walkPet } from '../core/pets';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { PET_CONFIG, STAGES, vi } from '../data';
import { bakedUrl } from '../game/art/baked';
import { useGameStore } from '../ui/store/useGameStore';

const saved = (cleared: number) => ({ ...createDefaultSaveState(), highestStageCleared: cleared });
const [fox] = PET_CONFIG.pets;
const last = PET_CONFIG.pets.at(-1)!;

describe('pets', () => {
  it('move into the village one after another', () => {
    expect(petsHome(saved(0), PET_CONFIG)).toEqual([]);
    expect(petsHome(saved(fox!.stage), PET_CONFIG)).toEqual([fox]);
    expect(petsHome(saved(STAGES.length), PET_CONFIG)).toEqual(PET_CONFIG.pets);
  });

  it('come along one at a time, and only from home', () => {
    const save = choosePet(saved(1), fox!.id, PET_CONFIG);
    expect(save.pet.chosen).toBe(fox!.id);
    expect(choosePet(save, last.id, PET_CONFIG)).toBe(save);
    expect(choosePet(save, null, PET_CONFIG).pet.chosen).toBeNull();
  });

  it('like being patted, once a day', () => {
    const once = patPet(saved(1), fox!.id, '2026-05-01', PET_CONFIG);
    expect(once.pet.love[fox!.id]).toBe(PET_CONFIG.love.pat);
    expect(patPet(once, fox!.id, '2026-05-01', PET_CONFIG)).toBe(once);
    expect(patPet(once, fox!.id, '2026-05-02', PET_CONFIG).pet.love[fox!.id]).toBe(PET_CONFIG.love.pat * 2);
    expect(patPet(once, last.id, '2026-05-02', PET_CONFIG)).toBe(once);
  });

  it('grow closer on every expedition, more so on a won one', () => {
    const save = choosePet(saved(1), fox!.id, PET_CONFIG);
    expect(walkPet(save, false, PET_CONFIG).pet.love[fox!.id]).toBe(PET_CONFIG.love.run);
    expect(walkPet(save, true, PET_CONFIG).pet.love[fox!.id]).toBe(PET_CONFIG.love.run + PET_CONFIG.love.win);
    const alone = saved(1);
    expect(walkPet(alone, true, PET_CONFIG)).toBe(alone);
  });

  it('get better at their talent with each level', () => {
    const { levels } = PET_CONFIG;
    expect(petLevel(0, PET_CONFIG)).toBe(1);
    expect(petLevel(levels[1]! - 1, PET_CONFIG)).toBe(1);
    expect(petLevel(levels[1]!, PET_CONFIG)).toBe(2);
    expect(petLevel(99_999, PET_CONFIG)).toBe(levels.length);
    expect(petTalent(saved(1), PET_CONFIG)).toBeNull();
    for (const { id, talent, values } of PET_CONFIG.pets) {
      expect(values).toHaveLength(levels.length);
      expect([...values].sort((a, b) => a - b)).toEqual(values);
      const save = { ...saved(9), pet: { chosen: id, love: { [id]: levels[1]! }, pattedOn: '' } };
      expect(petTalent(save, PET_CONFIG)).toEqual({ id, talent, value: values[1] });
    }
  });

  it('have a picture and words', () => {
    for (const { id, talent } of PET_CONFIG.pets) {
      expect(bakedUrl(`ally_${id}_1`)).toBeTruthy();
      for (const key of ['name', 'desc', 'pat']) expect(vi).toHaveProperty([`pet.${id}.${key}`]);
      expect(vi).toHaveProperty([`pet.talent.${talent}`]);
    }
  });

  it('stay in the save, and old or broken saves have none', () => {
    const save = patPet(choosePet(saved(1), fox!.id, PET_CONFIG), fox!.id, '2026-05-01', PET_CONFIG);
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).pet).toEqual(save.pet);
    const { pet: _, ...old } = save;
    expect(migrateSaveState(old).pet).toEqual({ chosen: null, love: {}, pattedOn: '' });
    expect(migrateSaveState({ ...save, pet: { chosen: 3, love: 'x' } }).pet).toEqual({ chosen: null, love: {}, pattedOn: '' });
  });
});

describe('talents', () => {
  it('finds the nearest thing within reach', () => {
    const spots = [{ x: 90, y: 0 }, { x: 0, y: 40 }, { x: 400, y: 0 }];
    expect(nearestWithin({ x: 0, y: 0 }, spots, 100)).toBe(spots[1]);
    expect(nearestWithin({ x: 0, y: 0 }, spots, 30)).toBeNull();
  });

  it('takes one real blow, not a scratch', () => {
    const { minHitPct } = PET_CONFIG;
    expect(blockHit(minHitPct * 10 - 1, 1000, 80, PET_CONFIG)).toBeNull();
    expect(blockHit(200, 1000, 80, PET_CONFIG)).toBe(40);
    expect(blockHit(200, 1000, 100, PET_CONFIG)).toBe(0);
  });
});

describe('the pet in the game', () => {
  beforeEach(() => useGameStore.setState({ saveState: saved(1), toasts: [] }));

  it('is chosen and patted from the village', () => {
    const { takePet, pat } = useGameStore.getState();
    takePet(fox!.id);
    pat(fox!.id);
    const { chosen, love } = useGameStore.getState().saveState.pet;
    expect(chosen).toBe(fox!.id);
    expect(love[fox!.id]).toBe(PET_CONFIG.love.pat);
    takePet(fox!.id);
    expect(useGameStore.getState().saveState.pet.chosen).toBeNull();
  });
});
