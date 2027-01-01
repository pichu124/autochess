import { beforeEach, describe, expect, it } from 'vitest';
import { regionSlot } from '../core/runSave';
import { createDefaultSaveState } from '../core/saveManager';
import type { CloudApi, StorageLike } from '../core/types';
import { createCloudStore } from '../ui/cloud/cloudStore';
import { createFreshStart } from '../ui/freshStart';
import { useGameStore } from '../ui/store/useGameStore';

function memory(): StorageLike {
  const held = new Map<string, string>();
  return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => void held.set(key, value), removeItem: (key) => void held.delete(key) };
}

function server() {
  const saves = new Map<string, { save: string; rev: number }>();
  const api: CloudApi = {
    async putSave(code, save, base) {
      const rev = saves.get(code)?.rev ?? 0;
      if (base !== null && base !== rev) return { ok: false, rev };
      saves.set(code, { save, rev: rev + 1 });
      return { ok: true, rev: rev + 1 };
    },
    getSave: async (code) => saves.get(code) ?? null,
    forget: async (code) => void saves.delete(code),
    putScore: async () => undefined,
    board: async () => ({ rows: [], mine: null, total: 0 }),
  };
  return { api, saves };
}

const play = (level: number, runs: number) => {
  const save = useGameStore.getState().saveState;
  useGameStore.getState().commitSave({ ...save, totalRunsCompleted: runs, commander: { ...save.commander, level } });
};
const now = () => useGameStore.getState().saveState;

describe('handing the phone to someone else', () => {
  beforeEach(() => useGameStore.setState({ saveState: createDefaultSaveState(), toasts: [] }));

  it('starts from nothing but keeps the comfort settings', () => {
    const storage = memory();
    const fresh = createFreshStart(createCloudStore(server().api, storage), storage);
    play(12, 40);
    useGameStore.getState().toggleSetting('large');
    fresh.getState().startOver();
    expect(now()).toMatchObject({ totalRunsCompleted: 0, tutorialDone: false, highestStageCleared: 0, commander: { level: 1 }, settings: { large: true } });
    expect(fresh.getState().kept).toMatchObject({ level: 12 });
  });

  it('gives the first player everything back, also after the game was closed', () => {
    const storage = memory();
    const cloud = createCloudStore(server().api, storage);
    play(12, 40);
    createFreshStart(cloud, storage).getState().startOver();
    play(2, 3);
    const later = createFreshStart(cloud, storage);
    later.getState().takeBack();
    expect(now()).toMatchObject({ totalRunsCompleted: 40, commander: { level: 12 } });
    expect(later.getState().kept).toBeNull();
    expect(createFreshStart(cloud, storage).getState().kept).toBeNull();
  });

  it('puts the runs of the regions aside too, so nobody plays on with the squad of another', () => {
    const storage = memory();
    const fresh = createFreshStart(createCloudStore(server().api, storage), storage);
    const slot = regionSlot('region_2');
    play(12, 40);
    storage.setItem(slot, 'the run of the owner');
    fresh.getState().startOver();
    expect(storage.getItem(slot)).toBeNull();
    storage.setItem(slot, 'the run of the guest');
    fresh.getState().takeBack();
    expect(storage.getItem(slot)).toBe('the run of the owner');
  });

  it('keeps the longest played progress when the phone goes round', () => {
    const storage = memory();
    const fresh = createFreshStart(createCloudStore(server().api, storage), storage);
    play(12, 40);
    fresh.getState().startOver();
    play(2, 3);
    fresh.getState().startOver();
    expect(fresh.getState().kept).toMatchObject({ level: 12 });
    play(20, 90);
    fresh.getState().startOver();
    expect(fresh.getState().kept).toMatchObject({ level: 20 });
  });

  it('leaves the save on the network alone, and goes on with it afterwards', async () => {
    const storage = memory();
    const { api, saves } = server();
    const cloud = createCloudStore(api, storage);
    const fresh = createFreshStart(cloud, storage);
    play(12, 40);
    await cloud.getState().turnOn();
    const code = cloud.getState().code!;
    const before = saves.get(code)!.save;
    fresh.getState().startOver();
    expect(cloud.getState()).toMatchObject({ code: null, isOn: false, name: null });
    play(2, 3);
    cloud.getState().noteChange();
    await cloud.getState().sync();
    expect(saves.size).toBe(1);
    expect(saves.get(code)!.save).toBe(before);
    fresh.getState().takeBack();
    expect(cloud.getState()).toMatchObject({ code, isOn: true });
    await cloud.getState().sync();
    expect(cloud.getState().found).toBeNull();
  });

  it('sends nothing when the phone changes hands in the middle of a sync', async () => {
    const storage = memory();
    const { api, saves } = server();
    const cloud = createCloudStore(api, storage);
    await cloud.getState().turnOn();
    cloud.getState().noteChange();
    const running = cloud.getState().sync();
    createFreshStart(cloud, storage).getState().startOver();
    await running;
    expect(saves.size).toBe(1);
    expect(cloud.getState().code).toBeNull();
  });

  it('does not wipe anything it could not keep', () => {
    const full: StorageLike = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => undefined };
    const fresh = createFreshStart(createCloudStore(server().api, memory()), full);
    play(12, 40);
    expect(fresh.getState().startOver()).toBe(false);
    expect(now().commander.level).toBe(12);
  });
});
