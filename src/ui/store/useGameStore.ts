import { create } from 'zustand';
import {
  createUniqueIdGenerator,
  enhanceItem,
  equipItem,
  findFusionTriplet,
  fuseItems,
  releaseOrphanedEquipment,
  transferEquipmentOnMerge,
  unequipItem,
} from '../../core/equipment';
import { calculateIdleRewards, claimIdleRewards } from '../../core/idle';
import { applyStageCompletion, isStageUnlocked, upgradePassiveTalent } from '../../core/progression';
import { LocalStorageSaveAdapter } from '../../core/saveManager';
import type {
  DraftOption,
  IdleRewardPreview,
  ItemInstance,
  MergeEvent,
  RunState,
  SaveState,
  SynergyStatus,
} from '../../core/types';
import {
  ENHANCE_CONFIG,
  FUSION_CONFIG,
  IDLE_CONFIG,
  ITEM_RARITIES,
  ITEM_TEMPLATE_MAP,
  ITEM_TEMPLATES,
  PASSIVE_TALENTS,
  PROGRESSION_CONFIG,
  STAGE_MAP,
  t,
} from '../../data';
import { EventBus } from '../../game/EventBus';

export type MobileDrawerTab = 'none' | 'synergy' | 'inventory';
export type HubTab = 'equipment' | 'talents' | 'stages';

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
  commanderExp: number;
  campsCleared: number;
  totalCamps: number;
}

const saveAdapter = new LocalStorageSaveAdapter();
const nextIdleItemId = createUniqueIdGenerator('idle');
const nextFusedItemId = createUniqueIdGenerator('fused');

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
  hubTab: HubTab | null;
  selectedItemId: string | null;
  idlePreview: IdleRewardPreview | null;
  openHub: (tab: HubTab, itemId?: string) => void;
  closeHub: () => void;
  selectItem: (itemId: string | null) => void;
  equipInventoryItem: (itemId: string, targetId: string) => void;
  unequipInventoryItem: (itemId: string) => void;
  enhanceInventoryItem: (itemId: string) => void;
  fuseInventoryItem: (itemId: string) => void;
  upgradeTalent: (talentId: string) => void;
  startStage: (stageId: string) => void;
  checkIdleRewards: () => void;
  claimIdle: () => void;
  commitSave: (next: SaveState) => void;
  setActiveMobileDrawer: (tab: MobileDrawerTab) => void;
  setShopOpen: (open: boolean) => void;
  pushToast: (text: string, tone: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
  addInventoryItem: (item: ItemInstance) => void;
  recordStageCompletion: (stageId: string, goldEarned: number, expEarned: number) => void;
  touchLastActive: () => void;
  /** Tracks the app going to background and coming back, for idle rewards. */
  setAppActive: (active: boolean) => void;
  /** Closes the topmost panel. Returns false when there is nothing to close. */
  handleBack: () => boolean;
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
  hubTab: null,
  selectedItemId: null,
  idlePreview: null,

  /**
   * Persists and announces a new save. While idle rewards wait to be claimed the last-active
   * time stays frozen, so closing the app before claiming does not lose them.
   */
  commitSave: (next) => {
    const saveState: SaveState = {
      ...next,
      lastActiveTimestamp: get().idlePreview
        ? get().saveState.lastActiveTimestamp
        : Date.now(),
    };
    saveAdapter.save(saveState);
    set({ saveState });
    EventBus.emit('save:updated', { saveState });
  },

  openHub: (tab, itemId) =>
    set((state) => ({
      hubTab: tab,
      selectedItemId: itemId ?? state.selectedItemId,
      shopOpen: false,
      activeMobileDrawer: 'none',
    })),

  closeHub: () => set({ hubTab: null, selectedItemId: null }),

  selectItem: (itemId) => set({ selectedItemId: itemId }),

  equipInventoryItem: (itemId, targetId) => {
    const { saveState, commitSave } = get();
    const result = equipItem(saveState.inventory, itemId, targetId, ITEM_TEMPLATE_MAP);
    if (result.ok) commitSave({ ...saveState, inventory: result.inventory });
  },

  unequipInventoryItem: (itemId) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, inventory: unequipItem(saveState.inventory, itemId) });
  },

  enhanceInventoryItem: (itemId) => {
    const { saveState, commitSave } = get();
    const target = saveState.inventory.find((entry) => entry.instanceId === itemId);
    if (!target) return;
    const result = enhanceItem(target, saveState.commander.gold, ENHANCE_CONFIG);
    if (!result.ok) return;
    commitSave({
      ...saveState,
      commander: { ...saveState.commander, gold: result.gold },
      inventory: saveState.inventory.map((entry) =>
        entry.instanceId === itemId ? result.item : entry,
      ),
    });
  },

  fuseInventoryItem: (itemId) => {
    const { saveState, commitSave } = get();
    const triplet = findFusionTriplet(saveState.inventory, itemId);
    if (!triplet) return;
    const result = fuseItems(
      saveState.inventory,
      triplet,
      ENHANCE_CONFIG,
      nextFusedItemId,
      FUSION_CONFIG.keepHighestEnhance,
    );
    if (!result.ok || !result.fusedItem) return;
    commitSave({ ...saveState, inventory: result.inventory });
    set({ selectedItemId: result.fusedItem.instanceId });
  },

  upgradeTalent: (talentId) => {
    const { saveState, commitSave } = get();
    const result = upgradePassiveTalent(saveState, talentId, PASSIVE_TALENTS);
    if (result.ok) commitSave(result.saveState);
  },

  startStage: (stageId) => {
    const stage = STAGE_MAP[stageId];
    if (!stage || !isStageUnlocked(stage.index, get().saveState.highestStageCleared)) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null });
    EventBus.emit('game:resetStage', { stageId });
  },

  checkIdleRewards: () => {
    const { saveState } = get();
    const preview = calculateIdleRewards(
      saveState.lastActiveTimestamp,
      Date.now(),
      saveState.highestStageCleared,
      IDLE_CONFIG,
      ITEM_TEMPLATES,
      ITEM_RARITIES,
      nextIdleItemId,
    );
    set({ idlePreview: preview.eligible ? preview : null });
  },

  claimIdle: () => {
    const { idlePreview, saveState, commitSave } = get();
    if (!idlePreview) return;
    set({ idlePreview: null });
    commitSave(claimIdleRewards(saveState, idlePreview, PROGRESSION_CONFIG, Date.now()));
  },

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
    get().commitSave({ ...current, inventory: [...current.inventory, item] });
  },

  recordStageCompletion: (stageId, goldEarned, expEarned) => {
    const { saveState, commitSave, pushToast } = get();
    const next = applyStageCompletion(
      saveState,
      { stageIndex: STAGE_MAP[stageId]?.index ?? 1, gold: goldEarned, exp: expEarned },
      PROGRESSION_CONFIG,
    );
    commitSave(next);
    if (next.commander.level > saveState.commander.level) {
      pushToast(t('commander.levelUpToast', { level: next.commander.level }), 'loot');
    }
  },

  setAppActive: (active) => {
    if (active) get().checkIdleRewards();
    get().touchLastActive();
  },

  handleBack: () => {
    const state = get();
    // Idle rewards and level-up choices must be answered, so Back does nothing there.
    if (state.idlePreview || state.draftOptions) return true;
    if (state.hubTab) {
      state.closeHub();
      return true;
    }
    if (state.shopOpen) {
      set({ shopOpen: false });
      return true;
    }
    if (state.activeMobileDrawer !== 'none') {
      set({ activeMobileDrawer: 'none' });
      return true;
    }
    return false;
  },

  touchLastActive: () => {
    if (get().idlePreview) return;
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
  // Must run before any other save, which would move the last-active time to now.
  useGameStore.getState().checkIdleRewards();

  const isPaused = (state: GameStoreState) => state.hubTab !== null || state.idlePreview !== null;

  const unsubscribers: Array<() => void> = [
    EventBus.on('game:ready', () => {
      useGameStore.setState({ runEnded: null, shopOpen: false, draftOptions: null, recentMerge: null });
      EventBus.emit('game:pauseChanged', { paused: isPaused(useGameStore.getState()) });
    }),
    useGameStore.subscribe((state, previous) => {
      if (isPaused(state) !== isPaused(previous)) {
        EventBus.emit('game:pauseChanged', { paused: isPaused(state) });
      }
    }),
    EventBus.on('meta:syncRequested', () => {
      EventBus.emit('save:updated', { saveState: useGameStore.getState().saveState });
    }),
    EventBus.on('run:stateChanged', ({ runState, synergies }) => {
      useGameStore.setState({ runState, synergies });
      const { saveState, commitSave } = useGameStore.getState();
      const inventory = releaseOrphanedEquipment(
        saveState.inventory,
        runState.roster.map((unit) => unit.instanceId),
      );
      if (inventory !== saveState.inventory) commitSave({ ...saveState, inventory });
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
      const { saveState, commitSave } = useGameStore.getState();
      commitSave({
        ...saveState,
        inventory: transferEquipmentOnMerge(saveState.inventory, event, ITEM_TEMPLATE_MAP),
      });
    }),
    EventBus.on('stage:completed', ({ stageId, goldEarned, expEarned }) => {
      useGameStore.getState().recordStageCompletion(stageId, goldEarned, expEarned);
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
    useGameStore.getState().setAppActive(document.visibilityState === 'visible');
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
