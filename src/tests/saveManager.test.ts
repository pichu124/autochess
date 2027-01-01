import { describe, expect, it } from 'vitest';
import {
  LocalStorageSaveAdapter,
  MemorySaveAdapter,
  SAVE_SCHEMA_VERSION,
  createDefaultSaveState,
  migrateSaveState,
} from '../core/saveManager';
import type { StorageLike } from '../core/types';

function createMockStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('saveManager & adapters', () => {
  it('creates a valid default v1 SaveState with all 4 skills at level 1', () => {
    const save = createDefaultSaveState(123456);
    expect(save.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(save.lastActiveTimestamp).toBe(123456);
    expect(save.highestStageCleared).toBe(0);
    expect(save.commander.level).toBe(1);
    expect(save.commander.skillLevels).toEqual({
      rally_heal: 1,
      attack_order: 1,
      loot_vortex: 1,
      meteor_strike: 1,
    });
    expect(save.inventory).toEqual([]);
  });

  it('migrates and repairs malformed or partial save data safely', () => {
    const migrated = migrateSaveState(
      {
        highestStageCleared: -4,
        commander: {
          level: 0,
          gold: 250.9,
          skillLevels: { rally_heal: 3 },
          talentRanks: { talent_vitality: 2 },
        },
        inventory: [
          { instanceId: 'ok_1', templateId: 'iron_blade', rarity: 'rare', enhanceLevel: 2, equippedBy: null },
          { instanceId: 'bad_rarity', templateId: 'iron_blade', rarity: 'mythic' },
          null,
        ],
      },
      999999,
    );

    expect(migrated.schemaVersion).toBe(SAVE_SCHEMA_VERSION);
    expect(migrated.lastActiveTimestamp).toBe(999999);
    expect(migrated.highestStageCleared).toBe(0);
    expect(migrated.commander.level).toBe(1);
    expect(migrated.commander.gold).toBe(250);
    expect(migrated.commander.skillLevels['rally_heal']).toBe(3);
    expect(migrated.commander.skillLevels['meteor_strike']).toBe(1);
    expect(migrated.inventory).toHaveLength(1);
    expect(migrated.inventory[0]?.instanceId).toBe('ok_1');
  });

  it('persists, reloads, handles corrupt JSON, and clears via LocalStorageSaveAdapter', () => {
    const storage = createMockStorage();
    const adapter = new LocalStorageSaveAdapter('test_key', storage, () => 5000);

    const initial = adapter.load();
    expect(initial.lastActiveTimestamp).toBe(5000);

    const modified = {
      ...initial,
      highestStageCleared: 2,
      commander: { ...initial.commander, gold: 420 },
    };
    adapter.save(modified);

    const reloaded = adapter.load();
    expect(reloaded.highestStageCleared).toBe(2);
    expect(reloaded.commander.gold).toBe(420);

    storage.setItem('test_key', '{corrupt-json');
    expect(adapter.load().commander.level).toBe(1);

    adapter.clear();
    expect(storage.getItem('test_key')).toBeNull();
  });

  it('falls back safely when storage is null', () => {
    const adapter = new LocalStorageSaveAdapter('test_key', null, () => 777);
    expect(adapter.load().lastActiveTimestamp).toBe(777);
    expect(() => adapter.save(createDefaultSaveState(777))).not.toThrow();
    expect(() => adapter.clear()).not.toThrow();
  });

  it('isolates clones inside MemorySaveAdapter', () => {
    const adapter = new MemorySaveAdapter(undefined, () => 100);
    const save = adapter.load();
    save.commander.gold = 999;
    adapter.save(save);

    save.commander.gold = 0;
    expect(adapter.load().commander.gold).toBe(999);
    adapter.clear();
    expect(adapter.load().commander.gold).toBe(0);
  });

  it('keeps settings and turns them on for saves that have none', () => {
    expect(migrateSaveState({}, 0).settings).toMatchObject({ sound: true, music: true, shake: true, sharp: true, fast: false });
    expect(migrateSaveState({ settings: { sound: false, shake: 'x' } }, 0).settings).toMatchObject({
      sound: false,
      music: false,
      shake: true,
      sharp: true,
      fast: false,
    });
    expect(migrateSaveState({ settings: { sharp: false } }, 0).settings.sharp).toBe(false);
  });

  it('skips the tutorial for players who already finished a run', () => {
    expect(migrateSaveState({}, 0).tutorialDone).toBe(false);
    expect(migrateSaveState({ totalRunsCompleted: 1 }, 0).tutorialDone).toBe(true);
    expect(migrateSaveState({}, 0).tutorialSeen).toEqual([]);
    expect(migrateSaveState({ tutorialSeen: ['moved', 'nonsense', 3, 'cast'] }, 0).tutorialSeen).toEqual(['moved', 'cast']);
    expect(migrateSaveState({ tutorialDone: true }, 0).tutorialDone).toBe(true);
  });

  it('fills the collection book from gear the player already owns and drops bad data', () => {
    const inventory = [{ instanceId: 'a', templateId: 'iron_blade', rarity: 'epic', enhanceLevel: 0 }];
    const collection = { units: { forest_ranger: 2, bad: 9 }, items: { iron_blade: 'common', x: 'nope' } };
    expect(migrateSaveState({ inventory, collection }, 0).collection).toEqual({
      units: { forest_ranger: 2 },
      items: { iron_blade: 'epic' },
    });
  });

  it('sanitises daily quest progress', () => {
    const daily = { dayKey: '2027-01-15', progress: { q: 2, bad: 'x' }, claimed: ['q', 5] };
    expect(migrateSaveState({ daily }, 0).daily).toEqual({
      dayKey: '2027-01-15',
      progress: { q: 2 },
      claimed: ['q'],
    });
    expect(migrateSaveState({}, 0).daily).toEqual({ dayKey: '', progress: {}, claimed: [] });
  });
});
