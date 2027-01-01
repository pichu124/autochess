import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { decodeSave, encodeSave } from '../core/saveCode';
import { createDefaultSaveState, getDefaultBrowserStorage } from '../core/saveManager';
import { regionSlot } from '../core/runSave';
import { REGIONS } from '../data';
import type { StorageLike } from '../core/types';
import { useCloudStore, type CloudState, type CloudPlace } from './cloud/cloudStore';
import { useGameStore } from './store/useGameStore';

const STORAGE_KEY = 'autochess_before_reset_v1';
const SLOTS = REGIONS.map(({ stage }) => regionSlot(stage.id));

/** The progress put aside while someone else plays. */
interface Kept {
  save: string;
  runs: number;
  level: number;
  cloud: CloudPlace;
  /** Runs under way in the regions. */
  regions?: Record<string, string>;
}

interface FreshStartState {
  kept: Kept | null;
  /** Begins a new game. False when the present one could not be put aside; it then stays. */
  startOver: () => boolean;
  takeBack: () => void;
}

function load(storage: StorageLike | null): Kept | null {
  try {
    const kept = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null') as Kept | null;
    return kept && decodeSave(kept.save, Date.now()) ? kept : null;
  } catch {
    return null;
  }
}

export function createFreshStart(cloud: UseBoundStore<StoreApi<CloudState>>, storage: StorageLike | null): UseBoundStore<StoreApi<FreshStartState>> {
  return create<FreshStartState>((set, get) => ({
    kept: load(storage),

    startOver: () => {
      const { saveState, restoreSave } = useGameStore.getState();
      const { code, isOn, rev, isDirty, name } = cloud.getState();
      const present: Kept = {
        save: encodeSave(saveState),
        runs: saveState.totalRunsCompleted,
        level: saveState.commander.level,
        cloud: { code, isOn, rev, isDirty, name },
        regions: Object.fromEntries(SLOTS.flatMap((slot) => { const run = storage?.getItem(slot); return run ? [[slot, run]] : []; })),
      };
      const { kept } = get();
      // When the phone goes round, the owner's progress is the one played longest.
      if (!kept || present.runs > kept.runs) {
        try {
          if (!storage) return false;
          storage.setItem(STORAGE_KEY, JSON.stringify(present));
        } catch {
          return false;
        }
        set({ kept: present });
      }
      cloud.getState().leave();
      for (const slot of SLOTS) storage?.removeItem(slot);
      return restoreSave(encodeSave(createDefaultSaveState()));
    },

    takeBack: () => {
      const { kept } = get();
      if (!kept) return;
      cloud.getState().leave();
      if (!useGameStore.getState().restoreSave(kept.save)) return;
      cloud.getState().rejoin(kept.cloud);
      for (const slot of SLOTS) {
        const run = kept.regions?.[slot];
        if (run) storage?.setItem(slot, run);
        else storage?.removeItem(slot);
      }
      storage?.removeItem(STORAGE_KEY);
      set({ kept: null });
    },
  }));
}

export const useFreshStart = createFreshStart(useCloudStore, getDefaultBrowserStorage());
