import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EventBus } from '../game/EventBus';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';
import { avenge, isNemesisFoe, nemesisAfterLoss, nemesisCamp, nemesisGems, nemesisStat } from '../core/nemesis';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ENEMY_MAP, NEMESIS_CONFIG as C, PET_CONFIG, STAGE_MAP, t } from '../data';

const wolf = ENEMY_MAP['forest_wolf']!;
const first = nemesisAfterLoss(null, { archetypeId: 'forest_wolf', scar: 'forest_ranger' }, () => 0, C);

describe('the foe that beat the player', () => {
  it('gets a name and remembers who hurt it most', () => {
    expect(first).toEqual({ archetypeId: 'forest_wolf', nameId: 0, level: 1, wins: 1, scar: 'forest_ranger' });
  });

  it('keeps its place when somebody else wins, and grows when it wins again', () => {
    expect(nemesisAfterLoss(first, { archetypeId: 'mist_slime' }, () => 0.9, C)).toBe(first);
    const again = nemesisAfterLoss(first, { archetypeId: 'forest_wolf', scar: 'iron_vanguard', isNemesis: true }, () => 0.9, C);
    expect(again).toEqual({ ...first, level: 2, wins: 2, scar: 'iron_vanguard' });
    let grown = again;
    for (let i = 0; i < 20; i += 1) grown = nemesisAfterLoss(grown, { archetypeId: 'forest_wolf', isNemesis: true }, () => 0, C);
    expect(grown).toMatchObject({ level: C.maxLevel, wins: 22, scar: 'iron_vanguard' });
  });

  it('is never a boss, nor somebody who runs into the fight only to blow up', () => {
    expect(isNemesisFoe(wolf)).toBe(true);
    expect(isNemesisFoe(ENEMY_MAP['boss_mist_treant'])).toBe(false);
    expect(isNemesisFoe(ENEMY_MAP['spore_bomb'])).toBe(false);
    expect(isNemesisFoe(undefined)).toBe(false);
  });

  it('is stronger and worth more with every level', () => {
    expect(nemesisStat(2, C)).toBeGreaterThan(nemesisStat(1, C));
    expect(nemesisStat(1, C)).toBeGreaterThan(1);
    expect(nemesisGems(3, C)).toBeGreaterThan(nemesisGems(1, C));
  });
});

describe('where it waits', () => {
  const stage = STAGE_MAP['stage_2']!;

  it('takes a camp after the first one, not one that is taken', () => {
    const taken = stage.camps[1]!.id;
    for (let i = 0; i < 10; i += 1) {
      const id = nemesisCamp(stage, [taken], () => i / 10, C);
      expect(stage.camps.slice(1).map((camp) => camp.id)).toContain(id);
      expect(id).not.toBe(taken);
    }
  });

  it('leaves the first stages alone', () => {
    expect(nemesisCamp(STAGE_MAP['stage_1']!, [], () => 0, { ...C, fromStage: 2 })).toBeNull();
  });
});

describe('the save', () => {
  const save = { ...createDefaultSaveState(0), nemesis: first };

  it('pays for revenge once and forgets the foe', () => {
    const { gems, saveState } = avenge(save, C);
    expect(gems).toBe(nemesisGems(1, C));
    expect(saveState).toMatchObject({ nemesis: null, avenged: 1 });
    expect(saveState.commander.gold).toBe(save.commander.gold + gems);
    expect(avenge(saveState, C)).toEqual({ gems: 0, saveState });
  });

  it('comes back from storage, without broken pieces', () => {
    expect(migrateSaveState(save).nemesis).toEqual(first);
    expect(migrateSaveState({ ...save, nemesis: { archetypeId: 3 } }).nemesis).toBeNull();
    expect(migrateSaveState({ ...save, nemesis: undefined, avenged: -4 })).toMatchObject({ nemesis: null, avenged: 0 });
  });
});

it('has a text for every name and every line it says', () => {
  for (let i = 0; i < C.names; i += 1) expect(t(`nemesis.name.${i}`)).not.toBe(`nemesis.name.${i}`);
  for (let i = 0; i < C.lines; i += 1) expect(t(`nemesis.line.${i}`)).not.toBe(`nemesis.line.${i}`);
});

describe('after a lost run', () => {
  let off = () => {};
  beforeEach(() => {
    off = bindGameEvents();
  });
  afterEach(() => off());

  const lose = () => {
    const roster = ['forest_ranger', 'iron_vanguard', 'forest_ranger', 'iron_vanguard'].map((definitionId, i) => ({ instanceId: `u${i}`, definitionId, star: 1 as const, deployed: true, cell: { col: i, row: 0 } }));
    const base = createDefaultSaveState(Date.now());
    const petId = PET_CONFIG.pets[0]!.id;
    useGameStore.setState({ saveState: { ...base, pet: { ...base.pet, chosen: petId } }, runState: { roster, commanderId: 'knight', stageId: 'stage_2' } as never });
    EventBus.emit('run:ended', { victory: false, stageId: 'stage_2', tier: 0, gold: 0, commanderExp: 0, campsCleared: 1, totalCamps: 4, felledBy: { archetypeId: 'forest_wolf', scar: 'forest_ranger' } });
    return { petId, saveState: useGameStore.getState().saveState };
  };

  it('keeps the foe, the walk of the pet and the squad, all three', () => {
    const { petId, saveState } = lose();
    expect(saveState.nemesis).toMatchObject({ archetypeId: 'forest_wolf', scar: 'forest_ranger' });
    expect(saveState.pet.love[petId]).toBeGreaterThan(0);
    expect(saveState.tally.runs['knight']).toBe(1);
  });

  it('pays when it falls', () => {
    const before = lose().saveState.commander.gold;
    EventBus.emit('nemesis:slain', undefined);
    const { nemesis, avenged, commander } = useGameStore.getState().saveState;
    expect([nemesis, avenged, commander.gold]).toEqual([null, 1, before + nemesisGems(1, C)]);
  });
});
