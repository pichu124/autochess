import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { huntOf } from '../../core/hunt';
import { weekKeyOf } from '../../core/journey';
import { newPackCode, packShare, payPack } from '../../core/pack';
import { getDayKey } from '../../core/quests';
import type { PackApi, PackMember } from '../../core/types';
import { HUNT_CONFIG, PACK_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { cloudApi, useCloudStore, type CloudState } from './cloudStore';

export interface PackStore {
  status: 'idle' | 'busy' | 'offline';
  /** The group as the server last told it. */
  members: PackMember[] | null;
  isFull: boolean;
  /** Joins the group with this code, or starts a new one. */
  join: (code: string | null) => Promise<void>;
  /** Hands in the own share and fetches those of the others. */
  sync: () => Promise<void>;
  leave: () => Promise<void>;
}

const WEEK_MS = 7 * 24 * 3600 * 1000;
const thisWeek = () => weekKeyOf(getDayKey(Date.now()));

export function createPackStore(api: PackApi, cloud: Pick<StoreApi<CloudState>, 'getState'>): UseBoundStore<StoreApi<PackStore>> {
  return create<PackStore>((set, get) => {
    const attempt = async (work: () => Promise<void>) => {
      if (get().status === 'busy') return;
      set({ status: 'busy' });
      try {
        await work();
        set({ status: 'idle' });
      } catch {
        set({ status: 'offline' });
      }
    };
    /** False when the group has no place left. */
    const handIn = async (code: string): Promise<boolean> => {
      const { name, ownCode } = cloud.getState();
      if (!name) return false;
      const week = thisWeek();
      const { members, last } = await api.putPack(ownCode(), week, code, name, packShare(huntOf(useGameStore.getState().saveState, week, HUNT_CONFIG)));
      set({ isFull: members === null });
      if (!members) return false;
      set({ members });
      const weekBefore = getDayKey(Date.parse(`${week}T12:00:00`) - WEEK_MS);
      // The boss may have fallen after the last visit of the week before.
      for (const [when, group] of [[weekBefore, last ?? []], [week, members]] as const) {
        const { saveState, commitSave, pushToast } = useGameStore.getState();
        const paid = payPack(saveState, when, group, PACK_CONFIG);
        if (!paid) continue;
        commitSave(paid);
        pushToast(t('pack.paid', { gems: PACK_CONFIG.gems }), 'loot');
      }
      return true;
    };
    const keepCode = (code: string | null) => {
      const { saveState, commitSave } = useGameStore.getState();
      commitSave({ ...saveState, pack: { ...saveState.pack, code } });
    };

    return {
      status: 'idle',
      members: null,
      isFull: false,

      join: (typed) =>
        attempt(async () => {
          const code = typed ?? newPackCode(crypto.getRandomValues(new Uint8Array(6)));
          if (await handIn(code)) keepCode(code);
        }),

      sync: async () => {
        const { code } = useGameStore.getState().saveState.pack;
        if (code) await attempt(async () => void (await handIn(code)));
      },

      leave: () =>
        attempt(async () => {
          const { code } = useGameStore.getState().saveState.pack;
          if (code) await api.leavePack(cloud.getState().ownCode(), thisWeek(), code);
          keepCode(null);
          set({ members: null, isFull: false });
        }),
    };
  });
}

export const usePackStore = createPackStore(cloudApi, useCloudStore);
