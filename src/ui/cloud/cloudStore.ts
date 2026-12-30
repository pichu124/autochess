import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { boardEntry } from '../../core/boards';
import { cleanName, decideSync, newSyncCode, readSyncCode } from '../../core/cloud';
import { getDayKey } from '../../core/quests';
import { decodeSave, encodeSave } from '../../core/saveCode';
import { getDefaultBrowserStorage } from '../../core/saveManager';
import type { BoardId, CloudApi, CloudBoard, CloudSave, SaveState, StorageLike } from '../../core/types';
import { CLOUD_CONFIG, TOWER_STAGE } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { createCloudClient } from './cloudClient';

const STORAGE_KEY = 'autochess_cloud_v1';
const PUSH_DELAY_MS = 20_000;

/** What this device remembers between visits. */
export interface CloudPlace {
  code: string | null;
  /** Whether progress is sent; a code alone only marks a place on the board. */
  isOn: boolean;
  /** The revision this device last sent or took. */
  rev: number;
  isDirty: boolean;
  name: string | null;
}

export interface CloudState extends CloudPlace {
  status: 'idle' | 'busy' | 'saved' | 'offline';
  /** Progress from the network that waits for a decision. */
  found: (CloudSave & { code: string; progress: SaveState }) | null;
  board: (CloudBoard & { id: BoardId }) | null;
  boardFailed: boolean;
  /** The code of this player, made up when there is none yet. */
  ownCode: () => string;
  turnOn: () => Promise<void>;
  /** Also wipes what the server holds. */
  turnOff: () => Promise<void>;
  /** Forgets the code on this device only; the server keeps its save. */
  leave: () => void;
  /** Goes on with a code this device left. */
  rejoin: (place: CloudPlace) => void;
  sync: () => Promise<void>;
  noteChange: () => void;
  /** Looks up a code from another device. */
  find: (typed: string) => Promise<boolean>;
  takeFound: () => void;
  dropFound: () => void;
  keepMine: () => Promise<void>;
  setName: (typed: string) => boolean;
  /** Fetches the board, after handing in the player's best score if they gave a name. */
  loadBoard: (id: BoardId) => Promise<void>;
}

function load(storage: StorageLike | null): CloudPlace {
  const none: CloudPlace = { code: null, isOn: false, rev: 0, isDirty: false, name: null };
  try {
    const raw = JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null') as Partial<CloudPlace> | null;
    const code = typeof raw?.code === 'string' ? readSyncCode(raw.code) : null;
    if (!raw || !code) return none;
    return { code, isOn: raw.isOn === true, rev: Number(raw.rev) || 0, isDirty: raw.isDirty === true, name: typeof raw.name === 'string' ? cleanName(raw.name) : null };
  } catch {
    return none;
  }
}

export function createCloudStore(api: CloudApi, storage: StorageLike | null): UseBoundStore<StoreApi<CloudState>> {
  return create<CloudState>((set, get) => {
    const keep = (next: Partial<CloudState>) => {
      set(next);
      const { code, isOn, rev, isDirty, name } = get();
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify({ code, isOn, rev, isDirty, name }));
      } catch {
        // A full storage only costs the memory of the last sync.
      }
    };
    const ownCode = () => {
      const code = get().code ?? newSyncCode(crypto.getRandomValues(new Uint8Array(16)));
      if (code !== get().code) keep({ code });
      return code;
    };
    const show = (code: string, remote: CloudSave): boolean => {
      const progress = decodeSave(remote.save, Date.now());
      if (progress) set({ found: { ...remote, code, progress } });
      return progress !== null;
    };
    const push = async (baseRev: number | null) => {
      const code = ownCode();
      keep({ isDirty: false });
      try {
        const { ok, rev } = await api.putSave(code, encodeSave(useGameStore.getState().saveState), baseRev);
        if (ok) return keep({ rev, status: 'saved' });
        keep({ isDirty: true });
        const remote = await api.getSave(code);
        if (remote) show(code, remote);
      } catch (error) {
        keep({ isDirty: true });
        throw error;
      }
    };
    /** One request at a time; a failed one leaves everything for later. */
    const attempt = async (work: () => Promise<unknown>): Promise<boolean> => {
      if (get().status === 'busy') return false;
      set({ status: 'busy' });
      try {
        await work();
        if (get().status === 'busy') set({ status: get().isOn ? 'saved' : 'idle' });
        return true;
      } catch {
        set({ status: 'offline' });
        return false;
      }
    };

    return {
      ...load(storage),
      status: 'idle',
      found: null,
      board: null,
      boardFailed: false,

      ownCode,

      turnOn: async () => {
        ownCode();
        keep({ isOn: true, isDirty: true });
        await get().sync();
      },

      turnOff: async () => {
        const { code } = get();
        await attempt(async () => {
          if (code) await api.forget(code);
          keep({ isOn: false, rev: 0, isDirty: false, code: null, name: null, board: null });
        });
      },

      leave: () => keep({ code: null, isOn: false, rev: 0, isDirty: false, name: null, found: null, board: null, status: 'idle' }),

      rejoin: ({ code, isOn, rev, isDirty, name }) => keep({ code, isOn, rev, isDirty, name }),

      sync: async () => {
        const { code, isOn, found } = get();
        if (!isOn || !code || found) return;
        await attempt(async () => {
          const remote = await api.getSave(code);
          // Someone else plays on this device by now.
          if (get().code !== code) return;
          const step = decideSync(get(), remote?.rev ?? null);
          if (step === 'push') await push(remote?.rev ?? 0);
          if (step === 'ask') show(code, remote!);
        });
      },

      noteChange: () => {
        if (get().isOn && !get().isDirty) keep({ isDirty: true });
      },

      find: async (typed) => {
        const code = readSyncCode(typed);
        if (!code) return false;
        let isFound = false;
        await attempt(async () => {
          const remote = await api.getSave(code);
          isFound = remote !== null && show(code, remote);
        });
        return isFound;
      },

      takeFound: () => {
        const { found } = get();
        if (!found) return;
        useGameStore.getState().restoreSave(found.save);
        keep({ code: found.code, rev: found.rev, isOn: true, isDirty: false, found: null, status: 'saved' });
      },

      dropFound: () => set({ found: null }),

      keepMine: async () => {
        set({ found: null });
        await attempt(() => push(null));
      },

      setName: (typed) => {
        const name = cleanName(typed);
        if (name) keep({ name });
        return name !== null;
      },

      loadBoard: async (id) => {
        const code = ownCode();
        const { name } = get();
        const entry = boardEntry(id, useGameStore.getState().saveState, getDayKey(Date.now()));
        set({ boardFailed: false });
        try {
          if (name && entry.score > 0) await api.putScore(code, name, entry);
          const board = await api.board(code, entry);
          set({ board: { ...board, id } });
        } catch {
          set({ boardFailed: true });
        }
      },
    };
  });
}

/** Nothing of this shows up until a server is set in src/data/cloud.json. */
export const isCloudReady = CLOUD_CONFIG.url !== '';

export const cloudApi = createCloudClient(CLOUD_CONFIG.url, CLOUD_CONFIG.key);

export const useCloudStore = createCloudStore(cloudApi, getDefaultBrowserStorage());

/** Sends changes a little after they happen, and at once when the game is put away. */
export function bindCloud(): () => void {
  if (!isCloudReady) return () => {};
  const { sync, noteChange, loadBoard } = useCloudStore.getState();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (useCloudStore.getState().isDirty) void sync();
  };
  const offs = [
    EventBus.on('save:updated', () => {
      noteChange();
      if (useCloudStore.getState().isDirty) timer ??= setTimeout(flush, PUSH_DELAY_MS);
    }),
    // Listens after the game store, so today's best already counts this run.
    EventBus.on('run:ended', ({ challenge, stageId, hunt }) => {
      const id: BoardId | null = challenge?.dayKey ? 'daily' : stageId === TOWER_STAGE.id ? 'tower' : hunt ? 'hunt' : null;
      if (id && CLOUD_CONFIG.boards.includes(id) && useCloudStore.getState().name) void loadBoard(id);
    }),
  ];
  offs.push(useCloudStore.subscribe(({ found }) => useGameStore.setState({ choosingSave: found !== null })));
  const onVisibility = () => (document.visibilityState === 'hidden' ? flush() : void sync());
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('online', onVisibility);
  void sync();
  return () => {
    clearTimeout(timer);
    for (const off of offs) off();
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('online', onVisibility);
  };
}
