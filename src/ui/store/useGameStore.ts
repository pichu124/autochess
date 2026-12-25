import { create } from 'zustand';
import { LocalStorageSaveAdapter } from '../../core/saveManager';
import type {
  DraftOption,
  ItemInstance,
  MergeEvent,
  RunState,
  SaveState,
  SynergyStatus,
} from '../../core/types';
import { STAGE_MAP } from '../../data';
import { EventBus } from '../../game/EventBus';

export type MobileDrawerTab = 'none' | 'synergy' | 'inventory';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'loot' | 'heal' | 'warning';
}

export interface ExplorationTelemetry {
  commanderX: number;
  commanderY: number;
  commanderHp: number;
  commanderMaxHp: number;
  fogExploredPct: number;
  nearbyCampId: string | null;
  nearbyIsBoss: boolean;
  clearedChests: number;
  totalChests: number;
  totalCamps: number;
}

export interface CombatStatus {
  active: boolean;
  campId: string | null;
  isBoss: boolean;
  enemiesAlive: number;
  enemiesTotal: number;
  bossHp?: number;
  bossMaxHp?: number;
}

export interface ActiveSkillBuffs {
  hasteRemainingSec: number;
  hastePct: number;
  vortexRemainingSec: number;
}

export interface RunEndedSummary {
  victory: boolean;
  stageId: string;
  gold: number;
  campsCleared: number;
  totalCamps: number;
}

const saveAdapter = new LocalStorageSaveAdapter();

interface GameStoreState {
  saveState: SaveState;
  runState: RunState | null;
  synergies: SynergyStatus[];
  telemetry: ExplorationTelemetry;
  combatStatus: CombatStatus;
  activeBuffs: ActiveSkillBuffs;
  runEnded: RunEndedSummary | null;
  shopOpen: boolean;
  draftOptions: DraftOption[] | null;
  recentMerge: MergeEvent | null;
  skillCooldowns: Record<string, { remainingSec: number; totalSec: number }>;
  toasts: ToastMessage[];
  activeMobileDrawer: MobileDrawerTab;
  setActiveMobileDrawer: (tab: MobileDrawerTab) => void;
  setShopOpen: (open: boolean) => void;
  pushToast: (text: string, tone: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
  addInventoryItem: (item: ItemInstance) => void;
  recordStageCompletion: (stageId: string, goldEarned: number) => void;
  clearRunEnded: () => void;
  touchLastActive: () => void;
}

let nextToastId = 1;

export const useGameStore = create<GameStoreState>((set, get) => ({
  saveState: saveAdapter.load(),
  runState: null,
  synergies: [],
  telemetry: {
    commanderX: 0,
    commanderY: 0,
    commanderHp: 900,
    commanderMaxHp: 900,
    fogExploredPct: 0,
    nearbyCampId: null,
    nearbyIsBoss: false,
    clearedChests: 0,
    totalChests: 3,
    totalCamps: 4,
  },
  combatStatus: {
    active: false,
    campId: null,
    isBoss: false,
    enemiesAlive: 0,
    enemiesTotal: 0,
  },
  activeBuffs: {
    hasteRemainingSec: 0,
    hastePct: 0,
    vortexRemainingSec: 0,
  },
  runEnded: null,
  shopOpen: false,
  draftOptions: null,
  recentMerge: null,
  skillCooldowns: {},
  toasts: [],
  activeMobileDrawer: 'none',

  setActiveMobileDrawer: (tab) => set({ activeMobileDrawer: tab }),

  setShopOpen: (open) => set({ shopOpen: open }),

  pushToast: (text, tone) => {
    const id = nextToastId++;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, text, tone }],
    }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 3000);
    }
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),

  addInventoryItem: (item) => {
    const current = get().saveState;
    if (current.inventory.some((entry) => entry.instanceId === item.instanceId)) {
      return;
    }
    const updated: SaveState = {
      ...current,
      lastActiveTimestamp: Date.now(),
      inventory: [...current.inventory, item],
    };
    saveAdapter.save(updated);
    set({ saveState: updated });
    EventBus.emit('save:updated', { saveState: updated });
    EventBus.emit('inventory:changed', { inventory: updated.inventory });
  },

  recordStageCompletion: (stageId, goldEarned) => {
    const current = get().saveState;
    const stageIndex = STAGE_MAP[stageId]?.index ?? 1;
    const updated: SaveState = {
      ...current,
      lastActiveTimestamp: Date.now(),
      highestStageCleared: Math.max(current.highestStageCleared, stageIndex),
      totalRunsCompleted: current.totalRunsCompleted + 1,
      commander: {
        ...current.commander,
        gold: current.commander.gold + Math.max(0, goldEarned),
      },
    };
    saveAdapter.save(updated);
    set({ saveState: updated });
    EventBus.emit('save:updated', { saveState: updated });
  },

  clearRunEnded: () => set({ runEnded: null }),

  touchLastActive: () => {
    const updated: SaveState = {
      ...get().saveState,
      lastActiveTimestamp: Date.now(),
    };
    saveAdapter.save(updated);
    set({ saveState: updated });
  },
}));

/**
 * Connects EventBus events and visibilitychange persistence to the Zustand store.
 * Returns a cleanup callback safe for React 19 StrictMode double-mounts.
 */
export function bindGameEvents(): () => void {
  const unsubscribers: Array<() => void> = [
    EventBus.on('game:ready', () => {
      useGameStore.setState({ runEnded: null, shopOpen: false, draftOptions: null, recentMerge: null });
    }),
    EventBus.on('run:stateChanged', ({ runState, synergies }) => {
      useGameStore.setState({ runState, synergies });
    }),
    EventBus.on('exploration:telemetry', (telemetry) => {
      useGameStore.setState({ telemetry });
    }),
    EventBus.on('combat:status', (combatStatus) => {
      useGameStore.setState({ combatStatus });
    }),
    EventBus.on('skill:buffUpdated', (activeBuffs) => {
      useGameStore.setState({ activeBuffs });
    }),
    EventBus.on('run:ended', (summary) => {
      useGameStore.setState({ runEnded: summary, shopOpen: false, draftOptions: null });
    }),
    EventBus.on('draft:opened', ({ options }) => {
      useGameStore.setState({ draftOptions: options, shopOpen: false, activeMobileDrawer: 'none' });
    }),
    EventBus.on('draft:closed', () => {
      useGameStore.setState({ draftOptions: null });
    }),
    EventBus.on('shop:merged', ({ event }) => {
      useGameStore.setState({ recentMerge: event });
    }),
    EventBus.on('stage:completed', ({ stageId, goldEarned }) => {
      useGameStore.getState().recordStageCompletion(stageId, goldEarned);
    }),
    EventBus.on('loot:pickedUp', ({ item }) => {
      if (item) {
        useGameStore.getState().addInventoryItem(item);
      }
    }),
    EventBus.on('world:toast', ({ text, tone }) => {
      useGameStore.getState().pushToast(text, tone);
    }),
    EventBus.on('skill:cooldownUpdated', ({ skillId, remainingSec, totalSec }) => {
      useGameStore.setState((state) => ({
        skillCooldowns: {
          ...state.skillCooldowns,
          [skillId]: { remainingSec, totalSec },
        },
      }));
    }),
  ];

  const onVisibilityChange = () => {
    useGameStore.getState().touchLastActive();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}
