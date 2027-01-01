import { afterTaleFight, type TaleNews } from '../../core/tales';
import { canStep, isWhole, rollRoute, stopsOf } from '../../core/route';
import { isFeatureOpen } from '../../core/features';
import { create } from 'zustand';
import { addStat, claimAchievement, countFeats, newlyDone, winKey } from '../../core/achievements';
import { challengeFor, recordChallenge } from '../../core/challenge';
import { addPathPoints, choosePath } from '../../core/paths';
import { chooseCommander } from '../../core/commanders';
import { foeDamagePct, recordFoe } from '../../core/bestiary';
import { masteryOf } from '../../core/mastery';
import { markSeen, sceneFor } from '../../core/story';
import { answerReforge, buyDecor, buyFeast, buyGood, buyOutfit, openShards, reforge, takeFeast } from '../../core/market';
import { chooseOutfit } from '../../core/outfits';
import { recordItems, recordUnits } from '../../core/collection';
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
import { puzzleFor, recordPuzzle, triesLeftFor } from '../../core/puzzle';
import { cupArmy, cupPrize, finishRound, startCup } from '../../core/cup';
import { avenge, nemesisAfterLoss } from '../../core/nemesis';
import { choosePet, patPet, petLevel, walkPet } from '../../core/pets';
import { build, houseLevel, withVillage } from '../../core/village';
import { recordForge } from '../../core/forge';
import { beatenBosses, recordVillain } from '../../core/villain';
import { huntArmies, huntFor, huntOf, recordHunt, triesLeft } from '../../core/hunt';
import { rollLoot } from '../../core/loot';
import { calculateIdleRewards, claimIdleRewards, isIdleWorthShowing } from '../../core/idle';
import { afterSale } from '../../core/sale';
import { applyStageCompletion, isStageUnlocked, upgradePassiveTalent } from '../../core/progression';
import type { PerfReport } from '../../core/perf';
import { LocalStorageSaveAdapter } from '../../core/saveManager';
import { activeSeason, claimSeasonQuest, recordSeason } from '../../core/seasons';
import { claimQuest, getDailyQuests, getDayKey, isQuestDone, recordQuestProgress, refreshDaily } from '../../core/quests';
import { decodeSave } from '../../core/saveCode';
import { recordRunResult } from '../../core/resolve';
import { regionSlot, RunStorage, hasRunProgress, isSquadKnown } from '../../core/runSave';
import { addBonds, chooseLook } from '../../core/bonds';
import { duelRecord, recordDuel } from '../../core/duel';
import { recordRun, runRecord } from '../../core/history';
import { armyFrom, encodeArmy, keepArmy, recordMatch } from '../../core/army';
import { discoverDuo } from '../../core/duos';
import { discoverReaction } from '../../core/reactions';
import { choosePlan, removePlan, savePlan } from '../../core/plans';
import { applyQuickRun, quickStages } from '../../core/quickRun';
import { decodeMap, encodeMap, isPlayable, recordMap } from '../../core/workshop';
import { chooseTalent, companionLevel, forgetTalents, joinCompanion, learnAlong, toggleAlong } from '../../core/companions';
import { isRegionOpen, winRegion } from '../../core/region';
import { journeyFor, journeyOf, recordLeg, weekKeyOf } from '../../core/journey';
import { VETERAN_FIGHTS, seeFeature } from '../../core/features';
import { recordSecret } from '../../core/secrets';
import { applyTowerFloor } from '../../core/tower';
import { getHighestSelectableTier, getIdleStageIndex } from '../../core/tiers';
import { getTutorialStep } from '../../core/tutorial';
import { addToast, dropToast } from '../../core/toasts';
import type {
  Duel,
  SquadMatch,
  CupState,
  ArmyUnit,
  VillainRun,
  ForgeRun,
  BossDesign,
  FeatureId,
  FightReport,
  FightReplay,
  DraftOption,
  PickOffer,
  RouteMap,
  CoopRun,
  GameSettings,
  IdleRewardPreview,
  ItemInstance,
  MergeEvent,
  QuestMetric,
  RunSnapshot,
  RegionTalk,
  RunState,
  SaveState,
  ScoutReport,
  StatSheet,
  SynergyStatus,
  TutorialSignal,
  UnitLookId,
  UnitInstance,
} from '../../core/types';
import {
  ROUTE_CONFIG,
  TALE_CONFIG,
  FEATURES,
  MARKET_CONFIG,
  ITEM_TEMPLATES,
  ACHIEVEMENTS,
  BOND_CONFIG,
  CHALLENGE_CONFIG,
  FEAT_LIMITS,
  COMMANDERS,
  ENHANCE_CONFIG,
  FUSION_CONFIG,
  IDLE_CONFIG,
  ITEM_RARITIES,
  ITEM_TEMPLATE_MAP,
  LOOT_RULES,
  PASSIVE_TALENTS,
  PROGRESSION_CONFIG,
  QUEST_CONFIG,
  SEASON_CONFIG,
  RUN_CONTENT,
  COMPANION_CONFIG,
  REGION_MAP,
  REGIONS,
  ENEMY_MAP,
  BESTIARY_CONFIG,
  BOSS_PARTS_CONFIG,
  ORDERS_CONFIG,
  REACTION_CONFIG,
  PARRY_CONFIG,
  PATH_CONFIG,
  STAGE_MAP,
  STORY,
  TOWER_CONFIG,
  VILLAGE_CONFIG,
  PET_CONFIG,
  CUP_CONFIG,
  CUP_CONTENT,
  NEMESIS_CONFIG,
  WEATHER_CONFIG,
  HUNT_CONFIG,
  HUNT_STAGE,
  VILLAIN_CONFIG,
  VILLAIN_STAGE,
  FORGE_STAGE,
  FORGE_CONFIG,
  TOWER_STAGE,
  ARENA_STAGE,
  PUZZLE_CONFIG,
  JOURNEY_CONFIG,
  DUO_CONFIG,
  PLAN_CONFIG,
  ARMY_CONFIG,
  ARMY_LISTS,
  STAGES,
  TIER_CONFIG,
  TUTORIAL_STEPS,
  FIRST_RUN_CONFIG,
  NEWCOMER_CONFIG,
  SHOP_CONFIG,
  UNIT_MAP,
  WORLD_EVENT_MAP,
  t,
  WORKSHOP_CONFIG,
} from '../../data';
import { EventBus, type GameEvents } from '../../game/EventBus';

export type MobileDrawerTab = 'none' | 'synergy' | 'inventory';
export type ModeId = 'challenge' | 'puzzle' | 'hunt' | 'journey' | 'friends';
export type HubTab = 'equipment' | 'talents' | 'stages' | 'quests' | 'collection';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'loot' | 'heal' | 'warning';
  at: number;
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
  secondsLeft?: number;
}

export interface ActiveSkillBuffs {
  hasteRemainingSec: number;
  hastePct: number;
  vortexRemainingSec: number;
}

export type RunEndedSummary = GameEvents['run:ended'];

const saveAdapter = new LocalStorageSaveAdapter();
const runStorage = new RunStorage();
const regionStorage = (regionId: string) => new RunStorage(undefined, regionSlot(regionId));
const nextIdleItemId = createUniqueIdGenerator('idle');
const nextMarketItemId = createUniqueIdGenerator('market');
const nextFusedItemId = createUniqueIdGenerator('fused');
const nextQuestItemId = createUniqueIdGenerator('quest');
/** How far the Commander walks before the movement hint counts as understood. */
const TUTORIAL_MOVE_DISTANCE = 60;
let saleTimer: ReturnType<typeof setTimeout> | undefined;

interface GameStoreState {
  saveState: SaveState;
  runState: RunState | null;
  synergies: SynergyStatus[];
  telemetry: ExplorationTelemetry;
  combatStatus: CombatStatus;
  /** Where the defence of the gate stands, in a stage that has one. */
  siege: GameEvents['siege:status'] | null;
  activeBuffs: ActiveSkillBuffs;
  runEnded: RunEndedSummary | null;
  /** An unfinished run brought back from last time, until the player answers. */
  resumeOffer: RunState | null;
  regionTalk: RegionTalk | null;
  /** Of the last fight, until the next one starts. */
  fightReport: FightReport | null;
  /** The end of the fight just lost. */
  fightReplay: FightReplay | null;
  replayOpen: boolean;
  reportOpen: boolean;
  shopOpen: boolean;
  /** The squad board; the game waits while it is open. */
  formationOpen: boolean;
  draftOptions: DraftOption[] | null;
  pickOffers: PickOffer[] | null;
  relicOptions: string[] | null;
  settingsOpen: boolean;
  /** Set while the game is measured, and until the outcome is put away. */
  perf: { secondsLeft: number; report: PerfReport | null; device: string } | null;
  startPerf: () => void;
  closePerf: () => void;
  villageOpen: boolean;
  /** The player has to choose between two saves. */
  choosingSave: boolean;
  setSettingsOpen: (open: boolean) => void;
  /** Keeps the squad on the board as one to build again. */
  savePlan: () => void;
  removePlan: (code: string) => void;
  choosePlan: (code: string | null) => void;
  /** Plays the same thing again from the start. */
  restartRun: () => void;
  /** The scene being told, and which of its panels. */
  story: { sceneId: string; panel: number } | null;
  tellStory: (sceneId: string) => void;
  nextPanel: () => void;
  skipStory: () => void;
  /** The unit that must choose its way. */
  evolving: UnitInstance | null;
  activeEventId: string | null;
  /** The fight the player is studying; the game waits. */
  scout: ScoutReport | null;
  statSheet: StatSheet | null;
  /** Seconds left to win a bet on speed; null while there is none. */
  wagerLeft: number | null;
  weatherId: string | null;
  /** What the sea of the stage is doing. */
  tide: { isHigh: boolean; sec: number } | null;
  lava: { sec: number; meters: number; isNear: boolean } | null;
  weatherOpen: boolean;
  /** Name of the boss being introduced. */
  bossIntro: string | null;
  recentMerge: MergeEvent | null;
  /** The best moment of the run on video. */
  clip: GameEvents['clip:ready'] | null;
  /** Only while the player is the boss. */
  villainStatus: GameEvents['villain:status'] | null;
  skillCooldowns: Record<string, { remainingSec: number; totalSec: number }>;
  toasts: ToastMessage[];
  /** Messages that wait for a place. */
  waiting: ToastMessage[];
  activeMobileDrawer: MobileDrawerTab;
  hubTab: HubTab | null;
  selectedItemId: string | null;
  idlePreview: IdleRewardPreview | null;
  /** Code of a duel the player was invited to. */
  duelOffer: string | null;
  /** Steps of tales to be told once the run is over. */
  taleNews: TaleNews[];
  closeTale: () => void;
  /** The map shown before a run, with the lanes chosen so far. */
  routeOffer: { stageId: string; tier: number; map: RouteMap; path: number[] } | null;
  /** Goes to a lane, on the next rung unless told which. Choosing a rung again forgets those after it. */
  stepRoute: (lane: number, rung?: number) => void;
  takeRoute: () => void;
  skipRoute: () => void;
  closeRoute: () => void;
  packOffer: string | null;
  /** Skills used in the fight going on, or in the last one. */
  castsInFight: number;
  seeFeature: (id: FeatureId) => void;
  /** Opens every feature for a player who does not want lessons. */
  knowEverything: () => void;
  openHub: (tab: HubTab, itemId?: string) => void;
  /** The mode to show when the list of modes opens. */
  modeShown: ModeId | null;
  openMode: (mode: ModeId) => void;
  closeHub: () => void;
  /** Back to the village once the page is closed. */
  hubInVillage: boolean;
  /** The way into the camp: the village, or the plain pages before there is one. */
  goHome: () => void;
  enterFromVillage: (tab: HubTab) => void;
  openVillage: () => void;
  closeVillage: () => void;
  buyGood: (goodId: string) => void;
  /** Keeps a purchase and names it; nothing happens when the save is the same. */
  commitPurchase: (next: SaveState, name: string) => void;
  openShards: () => void;
  buyDecor: (decorId: string) => void;
  buyOutfit: (outfitId: string) => void;
  buyFeast: (feastId: string) => void;
  reforge: (itemId: string) => void;
  answerReforge: (take: boolean) => void;
  buildHouse: (houseId: string) => void;
  /** Takes a pet along, or leaves it home again. */
  takePet: (petId: string) => void;
  pat: (petId: string) => void;
  selectItem: (itemId: string | null) => void;
  equipInventoryItem: (itemId: string, targetId: string) => void;
  unequipInventoryItem: (itemId: string) => void;
  enhanceInventoryItem: (itemId: string) => void;
  fuseInventoryItem: (itemId: string) => void;
  upgradeTalent: (talentId: string) => void;
  toggleSetting: (key: keyof GameSettings) => void;
  /** Switches to today's quests if the day changed. */
  refreshQuests: () => void;
  trackQuest: (metric: QuestMetric, amount?: number) => void;
  trackSeason: (metric: QuestMetric, amount: number) => void;
  claimQuestReward: (questId: string) => void;
  claimSeasonReward: (questId: string) => void;
  signalTutorial: (signal: TutorialSignal) => void;
  skipTutorial: () => void;
  /** The unfinished run to start with, if any; also opens the question about it. */
  takeSavedRun: () => RunSnapshot | null;
  /** How far the player is in the valley, even while another run is played. */
  savedRegion: (regionId: string) => RunState | null;
  startRegion: (regionId: string, fresh?: boolean) => void;
  companionsOpen: boolean;
  setCompanionsOpen: (open: boolean) => void;
  toggleCompanion: (id: string) => void;
  chooseCompanionTalent: (id: string, talentId: string) => void;
  forgetCompanionTalents: (id: string) => void;
  closeResumeOffer: () => void;
  /** Starts a run; without a tier it keeps the one of the current run. */
  startStage: (stageId: string, tier?: number) => void;
  /** Starts the challenge of a day, today unless told otherwise. */
  startChallenge: (dayKey?: string) => void;
  startDuel: (duel: Duel) => void;
  /** A run of a few minutes on a cleared stage. */
  startQuick: () => void;
  /** Goes on with the journey of this week, or begins it. */
  startJourney: () => void;
  startMatch: (match: SquadMatch) => void;
  puzzleOpen: boolean;
  /** What the last try at the puzzle paid. */
  puzzleGems: number;
  openPuzzle: () => void;
  closePuzzle: () => void;
  tryPuzzle: (dayKey: string, army: ArmyUnit[]) => void;
  cupOpen: boolean;
  /** What the cup that just ended paid. */
  cupGems: number;
  startCup: () => void;
  openCup: () => void;
  /** Keeps the cup for later. */
  leaveCup: () => void;
  changeCup: (cup: CupState) => void;
  fightCup: () => void;
  /** Plays a map somebody made. */
  startMap: (code: string) => void;
  keepDraft: (code: string) => void;
  offerMap: (code: string) => void;
  mapOffer: string | null;
  /** Fights the boss of the week with one of the player's last squads. */
  startHunt: (army?: ArmyUnit[]) => void;
  startVillain: (run: VillainRun) => void;
  startForge: (run: ForgeRun) => void;
  /** Keeps the boss being built. */
  draftBoss: (design: BossDesign) => void;
  /** Shows the boss a friend built. */
  offerBoss: (code: string) => void;
  bossOffer: string | null;
  startCoop: (run: CoopRun) => void;
  /** Shows the squad of a friend. */
  offerArmy: (code: string) => void;
  armyOffer: string | null;
  /** Shows an invitation to a duel. */
  offerDuel: (code: string) => void;
  offerPack: (code: string) => void;
  chooseCommander: (id: string) => void;
  choosePath: (commanderId: string, pathId: string) => void;
  checkIdleRewards: () => void;
  claimIdle: () => void;
  /** Adds to a lifetime counter. */
  addStat: (key: string) => void;
  claimAchievement: (id: string) => void;
  chooseOutfit: (commanderId: string, outfitId: string) => void;
  chooseLook: (unitId: string, look: UnitLookId | null) => void;
  commitSave: (next: SaveState) => void;
  /** Replaces the progress with the one in a save code. Returns false, changing nothing, for a bad code. */
  restoreSave: (code: string) => boolean;
  setActiveMobileDrawer: (tab: MobileDrawerTab) => void;
  setShopOpen: (open: boolean) => void;
  /** A unit that is sold, unless the player takes it back in time. The scene hears of it only then. */
  pendingSale: { unitId: string } | null;
  sellUnit: (unitId: string) => void;
  /** Does the waiting sale now. */
  settleSale: () => void;
  undoSale: () => void;
  setFormationOpen: (open: boolean) => void;
  setReportOpen: (open: boolean) => void;
  setReplayOpen: (open: boolean) => void;
  pushToast: (text: string, tone: ToastMessage['tone']) => void;
  dismissToast: (id: number) => void;
  addInventoryItem: (item: ItemInstance) => void;
  recordStageCompletion: (
    stageId: string,
    tier: number,
    goldEarned: number,
    expEarned: number,
  ) => void;
  touchLastActive: () => void;
  /** Tracks the app going to background and coming back, for idle rewards. */
  setAppActive: (active: boolean) => void;
  /** Closes the topmost panel. Returns false when there is nothing to close. */
  handleBack: () => boolean;
}

let nextToastId = 1;

/** Each message leaves a while after it came up, not after it was sent. */
function timeToasts(before: readonly ToastMessage[], { toasts, dismissToast }: GameStoreState): void {
  if (typeof window === 'undefined') return;
  for (const { id } of toasts) if (!before.some((toast) => toast.id === id)) window.setTimeout(() => dismissToast(id), NEWCOMER_CONFIG.toasts.showMs);
}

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
  siege: null,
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
  duelOffer: null,
  routeOffer: null,
  taleNews: [],
  closeTale: () => set(({ taleNews }) => ({ taleNews: taleNews.slice(1) })),
  packOffer: null,
  armyOffer: null,
  mapOffer: null,
  bossOffer: null,
  castsInFight: 0,
  resumeOffer: null,
  pendingSale: null,
  regionTalk: null,
  companionsOpen: false,
  fightReport: null,
  fightReplay: null,
  replayOpen: false,
  reportOpen: false,
  shopOpen: false,
  formationOpen: false,
  draftOptions: null,
  pickOffers: null,
  relicOptions: null,
  evolving: null,
  story: null,
  settingsOpen: false,
  perf: null,
  villageOpen: false,
  hubInVillage: false,
  choosingSave: false,
  activeEventId: null,
  scout: null,
  statSheet: null,
  wagerLeft: null,
  weatherId: null,
  tide: null,
  lava: null,
  weatherOpen: false,
  bossIntro: null,
  recentMerge: null,
  clip: null,
  villainStatus: null,
  skillCooldowns: {},
  toasts: [],
  waiting: [],
  activeMobileDrawer: 'none',
  hubTab: null,
  modeShown: null,
  selectedItemId: null,
  idlePreview: null,

  /**
   * Persists and announces a new save. While idle rewards wait to be claimed the last-active
   * time stays frozen, so closing the app before claiming does not lose them.
   */
  restoreSave: (code) => {
    const { saveState, commitSave } = get();
    const restored = decodeSave(code, Date.now());
    if (!restored) return false;
    commitSave({ ...restored, settings: saveState.settings });
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: STAGES[0]!.id, tier: 0 });
    return true;
  },

  addStat: (key) => get().commitSave(addStat(get().saveState, key)),

  claimAchievement: (id) => {
    const next = claimAchievement(get().saveState, id, ACHIEVEMENTS);
    if (next) get().commitSave(next);
  },

  chooseOutfit: (commanderId, outfitId) => {
    get().commitSave(chooseOutfit(get().saveState, commanderId, outfitId, ACHIEVEMENTS));
  },

  chooseLook: (unitId, look) => get().commitSave(chooseLook(get().saveState, unitId, look, BOND_CONFIG)),

  commitSave: (next) => {
    const done = newlyDone(get().saveState, next, ACHIEVEMENTS);
    const saveState: SaveState = {
      ...next,
      collection: recordItems(next.collection, next.inventory),
      lastActiveTimestamp: get().idlePreview
        ? get().saveState.lastActiveTimestamp
        : Date.now(),
    };
    saveAdapter.save(saveState);
    set({ saveState });
    EventBus.emit('save:updated', { saveState });
    for (const { nameKey } of done) get().pushToast(t('achievement.doneToast', { name: t(nameKey) }), 'loot');
  },

  openHub: (tab, itemId) =>
    set((state) => ({
      hubTab: tab,
      // Going from page to page keeps the way back.
      hubInVillage: state.hubTab !== null && state.hubInVillage,
      modeShown: null,
      selectedItemId: itemId ?? state.selectedItemId,
      shopOpen: false,
      activeMobileDrawer: 'none',
    })),

  openMode: (mode) => {
    get().openHub('stages');
    set({ modeShown: mode });
  },

  closeHub: () => {
    const { hubInVillage, openVillage } = get();
    set({ hubTab: null, selectedItemId: null, hubInVillage: false });
    if (hubInVillage) openVillage();
  },

  goHome: () => {
    const { saveState, openHub, openVillage } = get();
    if (isFeatureOpen('village', saveState, FEATURES)) openVillage();
    else openHub(isFeatureOpen('goals', saveState, FEATURES) ? 'quests' : 'equipment');
  },

  enterFromVillage: (tab) => {
    get().closeVillage();
    get().openHub(tab);
    set({ hubInVillage: true });
  },

  openVillage: () => {
    set({ villageOpen: true });
    EventBus.emit('village:visited', { open: true });
  },
  closeVillage: () => {
    set({ villageOpen: false });
    EventBus.emit('village:visited', { open: false });
  },

  buyGood: (goodId) => {
    const { saveState } = get();
    const next = buyGood(saveState, goodId, weekKeyOf(getDayKey(Date.now())), MARKET_CONFIG, ITEM_TEMPLATES, nextMarketItemId);
    const item = next.inventory.at(-1);
    get().commitPurchase(next, next.market.shards > saveState.market.shards ? t('market.shard') : item ? t(ITEM_TEMPLATE_MAP[item.templateId]!.nameKey) : '');
  },

  openShards: () => {
    const next = openShards(get().saveState, MARKET_CONFIG, ITEM_TEMPLATES, nextMarketItemId);
    get().commitPurchase(next, t(ITEM_TEMPLATE_MAP[next.inventory.at(-1)?.templateId ?? '']?.nameKey ?? 'market.shard'));
  },

  buyDecor: (decorId) => get().commitPurchase(buyDecor(get().saveState, decorId, MARKET_CONFIG), t(`decor.${decorId}`)),
  buyOutfit: (outfitId) => get().commitPurchase(buyOutfit(get().saveState, outfitId, MARKET_CONFIG), t(`outfit.${outfitId}`)),
  buyFeast: (feastId) => get().commitPurchase(buyFeast(get().saveState, feastId, MARKET_CONFIG), t(`feast.${feastId}`)),

  commitPurchase: (next, name) => {
    const { saveState, commitSave, pushToast } = get();
    if (next === saveState) return;
    commitSave(next);
    pushToast(t('market.bought', { name }), 'loot');
  },

  reforge: (itemId) => {
    const { saveState, commitSave } = get();
    const next = reforge(saveState, itemId, weekKeyOf(getDayKey(Date.now())), MARKET_CONFIG);
    if (next !== saveState) commitSave(next);
  },
  answerReforge: (take) => get().commitSave(answerReforge(get().saveState, take)),

  takePet: (petId) => {
    const { saveState, commitSave } = get();
    commitSave(choosePet(saveState, saveState.pet.chosen === petId ? null : petId, PET_CONFIG));
  },

  pat: (petId) => {
    const { saveState, commitSave, pushToast } = get();
    const next = patPet(saveState, petId, getDayKey(Date.now()), PET_CONFIG);
    if (next === saveState) return;
    commitSave(next);
    const level = petLevel(next.pet.love[petId]!, PET_CONFIG);
    if (level > petLevel(saveState.pet.love[petId] ?? 0, PET_CONFIG)) pushToast(t('pet.levelUp', { name: t(`pet.${petId}.name`), level }), 'loot');
  },

  buildHouse: (houseId) => {
    const { saveState, commitSave, pushToast } = get();
    const next = build(saveState, houseId, VILLAGE_CONFIG);
    if (next === saveState) return;
    commitSave(next);
    pushToast(t('village.built', { name: t(`village.house.${houseId}.name`), level: houseLevel(next, houseId) }), 'loot');
  },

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
    const result = enhanceItem(target, saveState.commander.gold, withVillage(saveState, VILLAGE_CONFIG, ENHANCE_CONFIG, IDLE_CONFIG).enhance);
    if (!result.ok) return;
    commitSave({
      ...saveState,
      commander: { ...saveState.commander, gold: result.gold },
      inventory: saveState.inventory.map((entry) =>
        entry.instanceId === itemId ? result.item : entry,
      ),
    });
    get().trackQuest('itemsEnhanced');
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

  setReportOpen: (open) => set({ reportOpen: open }),

  setReplayOpen: (open) => set({ replayOpen: open }),

  toggleSetting: (key) => {
    const { saveState, commitSave } = get();
    const settings = { ...saveState.settings, [key]: !saveState.settings[key] };
    commitSave({ ...saveState, settings });
  },

  refreshQuests: () => {
    const { saveState, commitSave } = get();
    const daily = refreshDaily(saveState.daily, getDayKey(Date.now()));
    if (daily !== saveState.daily) commitSave({ ...saveState, daily });
  },

  trackQuest: (metric, amount = 1) => {
    get().addStat(metric);
    get().trackSeason(metric, amount);
    get().refreshQuests();
    const { saveState, commitSave, pushToast } = get();
    const daily = recordQuestProgress(saveState.daily, metric, amount, QUEST_CONFIG);
    if (daily === saveState.daily) return;
    commitSave({ ...saveState, daily });
    const quest = getDailyQuests(daily.dayKey, QUEST_CONFIG).find((q) => q.metric === metric);
    if (quest && isQuestDone(daily, quest)) {
      pushToast(t('quest.doneToast', { name: t(quest.nameKey, { target: quest.target }) }), 'loot');
    }
  },

  trackSeason: (metric, amount) => {
    const { saveState, commitSave, pushToast } = get();
    const today = getDayKey(Date.now());
    const next = recordSeason(saveState, metric, amount, today, SEASON_CONFIG);
    if (next === saveState) return;
    commitSave(next);
    const { def } = activeSeason(today, SEASON_CONFIG)!;
    const quest = def.quests.find((entry) => entry.metric === metric)!;
    if (next.season.progress[quest.id] === quest.target) {
      pushToast(t('quest.doneToast', { name: t(`season.${def.id}.${quest.id}`, { target: quest.target }) }), 'loot');
    }
  },

  claimSeasonReward: (questId) => {
    const { saveState, commitSave, pushToast } = get();
    const claimed = claimSeasonQuest(saveState, questId, getDayKey(Date.now()), SEASON_CONFIG);
    if (!claimed) return;
    commitSave(claimed.saveState);
    EventBus.emit('sfx:play', { id: claimed.outfitId ? 'rareDrop' : 'coin' });
    if (claimed.outfitId) pushToast(t('season.outfitWon', { name: t(`outfit.${claimed.outfitId}`) }), 'loot');
  },

  claimQuestReward: (questId) => {
    get().refreshQuests();
    const { saveState, commitSave, pushToast } = get();
    const claimed = claimQuest(saveState.daily, questId, QUEST_CONFIG);
    if (!claimed) return;
    const { commander } = saveState;
    const bonus = claimed.completedAll
      ? rollLoot(saveState.luck, getIdleStageIndex(saveState, IDLE_CONFIG), LOOT_RULES, nextQuestItemId, Math.random, QUEST_CONFIG.allDoneMinRarity)
      : null;
    commitSave({
      ...saveState,
      daily: claimed.daily,
      commander: { ...commander, gold: commander.gold + claimed.gold },
      inventory: bonus ? [...saveState.inventory, bonus.item] : saveState.inventory,
      luck: bonus?.luck ?? saveState.luck,
    });
    EventBus.emit('sfx:play', { id: bonus ? 'rareDrop' : 'coin' });
    if (bonus) {
      const template = ITEM_TEMPLATE_MAP[bonus.item.templateId];
      pushToast(
        t('quest.allDone', {
          rarity: t(ITEM_RARITIES[bonus.item.rarity].nameKey),
          name: template ? t(template.nameKey) : bonus.item.templateId,
        }),
        'loot',
      );
    }
  },

  signalTutorial: (signal) => {
    const { saveState, commitSave, skipTutorial } = get();
    if (saveState.tutorialDone || saveState.tutorialSeen.includes(signal)) return;
    const seen = [...saveState.tutorialSeen, signal];
    commitSave({ ...saveState, tutorialSeen: seen });
    if (!getTutorialStep(TUTORIAL_STEPS, seen)) skipTutorial();
  },

  skipTutorial: () => {
    const { saveState, commitSave } = get();
    if (!saveState.tutorialDone) commitSave({ ...saveState, tutorialDone: true });
  },

  seeFeature: (id) => get().commitSave(seeFeature(get().saveState, id)),

  knowEverything: () => {
    const { saveState, runState, commitSave, startStage } = get();
    commitSave({ ...saveState, tutorialDone: true, fightsWon: VETERAN_FIGHTS });
    if (runState?.first) startStage('stage_1');
    // Straight into the game; the way is for later runs.
    get().skipRoute();
  },

  takeSavedRun: () => {
    const { settings, regions } = get().saveState;
    if (settings.rpg && regions.at && REGION_MAP[regions.at]) return regionStorage(regions.at).load(RUN_CONTENT);
    const snapshot = runStorage.load(RUN_CONTENT);
    if (!snapshot || !hasRunProgress(snapshot)) return null;
    set({ resumeOffer: snapshot.runState });
    return snapshot;
  },

  closeResumeOffer: () => set({ resumeOffer: null }),

  setSettingsOpen: (open) => set({ settingsOpen: open }),

  startPerf: () => {
    set({ settingsOpen: false, hubTab: null });
    EventBus.emit('perf:start');
  },

  closePerf: () => set({ perf: null }),

  restartRun: () => {
    const { runState, saveState, startDuel, startChallenge, startJourney, startStage } = get();
    set({ settingsOpen: false });
    const duel = runState?.challenge?.duel;
    if (duel) startDuel({ ...duel, target: Math.max(duel.target ?? 0, duelRecord(saveState, duel)?.target ?? 0) });
    else if (runState?.challenge) startChallenge();
    else if (runState?.journey) startJourney();
    else if (runState?.first) startStage('stage_1');
    else if (runState?.region) get().startRegion(runState.stageId, true);
    else if (runState?.quick) get().startQuick();
    else if (runState?.workshop) get().startMap(runState.workshop);
    else if (runState?.villain) get().startVillain(runState.villain);
    else if (runState?.forge) get().startForge(runState.forge);
    else if (runState?.coop) get().openMode('friends');
    else if (runState?.hunt) get().startHunt(runState.hunt.army);
    else startStage(runState?.stageId ?? 'stage_1');
  },

  tellStory: (sceneId) => set({ story: { sceneId, panel: 0 } }),

  nextPanel: () => {
    const { story, skipStory } = get();
    if (!story) return;
    const panels = STORY.find(({ id }) => id === story.sceneId)?.panels.length ?? 0;
    if (story.panel + 1 < panels) set({ story: { ...story, panel: story.panel + 1 } });
    else skipStory();
  },

  skipStory: () => {
    const { story, saveState, commitSave } = get();
    if (!story) return;
    set({ story: null });
    commitSave(markSeen(saveState, story.sceneId));
  },

  chooseCommander: (id) => {
    get().commitSave(chooseCommander(get().saveState, id, COMMANDERS));
  },

  choosePath: (commanderId, pathId) => {
    get().commitSave(choosePath(get().saveState, commanderId, pathId, PATH_CONFIG));
  },

  startStage: (stageId, tier = get().runState?.tier ?? 0) => {
    const { saveState, runState, startMatch } = get();
    if (stageId === ARENA_STAGE.id) {
      // Again is for practice: a ranked fight only counts once.
      if (runState?.match) startMatch({ mine: runState.match.mine, foe: runState.match.foe });
      return;
    }
    if (stageId === TOWER_STAGE.id) {
      if (saveState.highestStageCleared < TOWER_CONFIG.unlockStage) return;
      set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
      EventBus.emit('game:resetStage', { stageId, tier: 0 });
      return;
    }
    const stage = STAGE_MAP[stageId];
    if (!stage || !isStageUnlocked(stage.index, saveState.highestStageCleared)) return;
    if (tier > getHighestSelectableTier(saveState, STAGES.length, TIER_CONFIG)) return;
    if (isFeatureOpen('route', saveState, FEATURES)) {
      set({ routeOffer: { stageId, tier, map: rollRoute(ROUTE_CONFIG, Math.random), path: [] } });
      return;
    }
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId, tier });
  },

  stepRoute: (lane, rung) => {
    const { routeOffer } = get();
    if (!routeOffer) return;
    const path = routeOffer.path.slice(0, rung);
    if (canStep(path, lane, ROUTE_CONFIG)) set({ routeOffer: { ...routeOffer, path: [...path, lane] } });
  },

  takeRoute: () => {
    const { routeOffer } = get();
    if (!routeOffer || !isWhole(routeOffer.path, ROUTE_CONFIG)) return;
    const { stageId, tier, map, path } = routeOffer;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, routeOffer: null });
    EventBus.emit('game:resetStage', { stageId, tier, route: stopsOf(map, path, STAGE_MAP[stageId]!.camps.length) });
  },

  skipRoute: () => {
    const { routeOffer } = get();
    if (!routeOffer) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, routeOffer: null });
    EventBus.emit('game:resetStage', { stageId: routeOffer.stageId, tier: routeOffer.tier });
  },

  closeRoute: () => set({ routeOffer: null }),

  startChallenge: (dayKey = getDayKey(Date.now())) => {
    if (get().saveState.highestStageCleared < CHALLENGE_CONFIG.unlockStage) return;
    const challenge = challengeFor(dayKey, CHALLENGE_CONFIG);
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: challenge.stageId, tier: 0, challenge });
  },

  startDuel: (duel) => {
    if (get().saveState.highestStageCleared < CHALLENGE_CONFIG.unlockStage) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, duelOffer: null });
    EventBus.emit('game:resetStage', { stageId: duel.stageId, tier: 0, challenge: { dayKey: '', ...duel } });
  },

  savedRegion: (regionId) => regionStorage(regionId).load(RUN_CONTENT)?.runState ?? null,

  setCompanionsOpen: (open) => set({ companionsOpen: open }),
  toggleCompanion: (id) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, companions: toggleAlong(saveState.companions, id, COMPANION_CONFIG) });
  },
  chooseCompanionTalent: (id, talentId) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, companions: chooseTalent(saveState.companions, id, talentId, COMPANION_CONFIG) });
  },
  forgetCompanionTalents: (id) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, companions: forgetTalents(saveState.companions, id) });
  },

  startRegion: (regionId, fresh = false) => {
    const region = REGION_MAP[regionId];
    if (!region || !isRegionOpen(region, get().saveState.regions)) return;
    // Like any other run this one takes the place of what was played before; only the regions wait.
    runStorage.save(null);
    if (!get().saveState.regionsSeen) get().commitSave({ ...get().saveState, regionsSeen: true });
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: regionId, tier: 0, resume: fresh ? null : regionStorage(regionId).load(RUN_CONTENT) });
  },

  startQuick: () => {
    const { saveState } = get();
    const places = quickStages(STAGES, saveState.highestStageCleared);
    const stage = places[Math.floor(Math.random() * places.length)];
    if (!stage) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: stage.id, tier: saveState.highestTierCleared, quick: true });
  },

  startJourney: () => {
    const { saveState } = get();
    if (saveState.highestStageCleared < JOURNEY_CONFIG.unlockStage) return;
    const weekKey = weekKeyOf(getDayKey(Date.now()));
    const progress = journeyOf(saveState, weekKey);
    const isKnown = progress.carry ? isSquadKnown(progress.carry, RUN_CONTENT) : progress.leg === 0;
    const leg = isKnown ? progress.leg : 0;
    if (!isKnown) get().commitSave({ ...saveState, journey: { ...progress, leg: 0, carry: null } });
    const { stageId } = journeyFor(weekKey, JOURNEY_CONFIG, CHALLENGE_CONFIG).legs[leg]!;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId, tier: 0, journey: { weekKey, leg } });
  },

  startMap: (code) => {
    const map = decodeMap(code, WORKSHOP_CONFIG);
    if (!map || !isPlayable(map)) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, mapOffer: null });
    // Written anew, so the same map always counts as the same.
    EventBus.emit('game:resetStage', { stageId: WORKSHOP_CONFIG.places[map.place]!.id, tier: 0, workshop: encodeMap(map, WORKSHOP_CONFIG) });
  },

  keepDraft: (draft) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, workshop: { ...saveState.workshop, draft } });
  },

  puzzleOpen: false,
  puzzleGems: 0,
  openPuzzle: () => set({ puzzleOpen: true, puzzleGems: 0, hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null }),
  closePuzzle: () => {
    set({ puzzleOpen: false });
    get().openHub('stages');
  },
  tryPuzzle: (dayKey, army) => {
    if (triesLeftFor(get().saveState, dayKey, PUZZLE_CONFIG) === 0) return;
    set({ puzzleOpen: false });
    get().startMatch({ mine: encodeArmy(army, ARMY_LISTS), foe: puzzleFor(dayKey, PUZZLE_CONFIG, ARMY_LISTS).foe, puzzle: dayKey });
  },
  cupOpen: false,
  cupGems: 0,

  startCup: () => {
    get().changeCup(startCup(Math.random, CUP_CONTENT));
    get().openCup();
  },

  openCup: () => set({ cupOpen: true, hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null }),

  leaveCup: () => {
    set({ cupOpen: false });
    get().openHub('stages');
  },

  changeCup: (cup) => get().commitSave({ ...get().saveState, cup }),

  fightCup: () => {
    const { cup } = get().saveState;
    const foe = cup?.rivals.find(({ id }) => id === cup.foe);
    if (!cup || !foe || cup.place !== null) return;
    set({ cupOpen: false });
    get().startMatch({ mine: encodeArmy(cupArmy(cup.me, CUP_CONTENT), ARMY_LISTS), foe: encodeArmy(cupArmy(foe, CUP_CONTENT), ARMY_LISTS), cup: true });
  },

  startMatch: (match) => {
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, armyOffer: null });
    EventBus.emit('game:resetStage', { stageId: ARENA_STAGE.id, tier: 0, match });
  },

  startVillain: (villain) => {
    if (!beatenBosses(get().saveState, STAGES).includes(villain.bossId)) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null, villainStatus: null });
    EventBus.emit('game:resetStage', { stageId: VILLAIN_STAGE.id, tier: 0, villain });
  },

  startCoop: (coop) => {
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: HUNT_STAGE.id, tier: 0, coop });
  },

  startHunt: (army = huntArmies(get().saveState.armies, HUNT_CONFIG, ARMY_LISTS)[0]!) => {
    const { saveState } = get();
    const dayKey = getDayKey(Date.now());
    const weekKey = weekKeyOf(dayKey);
    if (saveState.highestStageCleared < HUNT_CONFIG.unlockStage || triesLeft(huntOf(saveState, weekKey, HUNT_CONFIG), dayKey, HUNT_CONFIG) === 0) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: HUNT_STAGE.id, tier: 0, hunt: { weekKey, dayKey, bossId: huntFor(weekKey, HUNT_CONFIG).id, army } });
  },

  offerArmy: (code) => {
    get().openHub('stages');
    set({ armyOffer: code });
  },

  startForge: (forge) => {
    if (get().saveState.highestStageCleared < FORGE_CONFIG.unlockStage) return;
    set({ hubTab: null, selectedItemId: null, runEnded: null, resumeOffer: null });
    EventBus.emit('game:resetStage', { stageId: FORGE_STAGE.id, tier: 0, forge });
  },

  draftBoss: (draft) => {
    const { saveState, commitSave } = get();
    commitSave({ ...saveState, forge: { ...saveState.forge, draft } });
  },

  offerBoss: (code) => {
    get().openHub('stages');
    set({ bossOffer: code });
  },

  offerMap: (code) => {
    get().openHub('stages');
    set({ mapOffer: code });
  },

  offerPack: (code) => {
    get().openHub('stages');
    set({ packOffer: code });
  },

  offerDuel: (code) => {
    get().openHub('stages');
    set({ duelOffer: code });
  },

  checkIdleRewards: () => {
    const { saveState } = get();
    const preview = calculateIdleRewards(
      saveState.lastActiveTimestamp,
      Date.now(),
      getIdleStageIndex(saveState, IDLE_CONFIG),
      withVillage(saveState, VILLAGE_CONFIG, ENHANCE_CONFIG, IDLE_CONFIG).idle,
      { rules: LOOT_RULES, luck: saveState.luck },
      nextIdleItemId,
    );
    const isWorth = isIdleWorthShowing(preview, IDLE_CONFIG);
    set({ idlePreview: isWorth ? preview : null });
    if (preview.eligible && !isWorth) get().commitSave(claimIdleRewards(saveState, preview, PROGRESSION_CONFIG, Date.now()));
  },

  claimIdle: () => {
    const { idlePreview, saveState, commitSave } = get();
    if (!idlePreview) return;
    set({ idlePreview: null });
    commitSave(claimIdleRewards(saveState, idlePreview, PROGRESSION_CONFIG, Date.now()));
  },

  setActiveMobileDrawer: (tab) => set({ activeMobileDrawer: tab }),

  setShopOpen: (open) => {
    if (!open) get().settleSale();
    set({ shopOpen: open });
  },

  sellUnit: (unitId) => {
    get().settleSale();
    const { runState, combatStatus } = get();
    if (combatStatus.active || !runState || !afterSale(runState, unitId, UNIT_MAP, SHOP_CONFIG)) {
      EventBus.emit('shop:sellRequested', { unitId });
      return;
    }
    set({ pendingSale: { unitId } });
    saleTimer = setTimeout(() => get().settleSale(), SHOP_CONFIG.undoSec * 1000);
  },

  settleSale: () => {
    const { pendingSale } = get();
    clearTimeout(saleTimer);
    if (!pendingSale) return;
    set({ pendingSale: null });
    EventBus.emit('shop:sellRequested', pendingSale);
  },

  undoSale: () => {
    clearTimeout(saleTimer);
    set({ pendingSale: null });
  },

  savePlan: () => {
    const { runState, saveState, commitSave, pushToast } = get();
    const army = armyFrom(runState?.roster ?? []);
    if (army.length === 0) return;
    commitSave(savePlan(saveState, encodeArmy(army.map((unit) => ({ ...unit, gear: [] })), ARMY_LISTS), PLAN_CONFIG));
    pushToast(t('plan.saved'), 'loot');
  },

  removePlan: (code) => get().commitSave(removePlan(get().saveState, code)),

  choosePlan: (code) => get().commitSave(choosePlan(get().saveState, code)),

  setFormationOpen: (open) =>
    set(
      open && !get().combatStatus.active
        ? { formationOpen: true, shopOpen: false, activeMobileDrawer: 'none' }
        : { formationOpen: false },
    ),

  pushToast: (text, tone) => {
    const before = get();
    set(addToast(before, { id: nextToastId++, text, tone, at: Date.now() }, NEWCOMER_CONFIG.toasts));
    timeToasts(before.toasts, get());
  },

  dismissToast: (id) => {
    const before = get();
    set(dropToast(before, id, Date.now(), NEWCOMER_CONFIG.toasts));
    timeToasts(before.toasts, get());
  },

  addInventoryItem: (item) => {
    const current = get().saveState;
    if (current.inventory.some((entry) => entry.instanceId === item.instanceId)) {
      return;
    }
    get().commitSave({ ...current, inventory: [...current.inventory, item] });
  },

  recordStageCompletion: (stageId, tier, goldEarned, expEarned) => {
    const { saveState, commitSave, pushToast } = get();
    const stageIndex = STAGE_MAP[stageId]?.index ?? 1;
    const next = applyStageCompletion(
      saveState,
      {
        stageIndex,
        tier,
        isLastStage: stageIndex === STAGES.length,
        gold: goldEarned,
        exp: expEarned,
      },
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
    if (active) get().refreshQuests();
  },

  handleBack: () => {
    const state = get();
    // Idle rewards, level-up cards and relics must be answered, so Back does nothing there.
    if (state.idlePreview && !state.resumeOffer) return true;
    if (state.story) {
      state.skipStory();
      return true;
    }
    if (state.runEnded && state.taleNews.length > 0) {
      state.closeTale();
      return true;
    }
    if (state.routeOffer) {
      state.closeRoute();
      return true;
    }
    if (state.resumeOffer) {
      state.closeResumeOffer();
      return true;
    }
    if (state.settingsOpen) {
      set({ settingsOpen: false });
      return true;
    }
    if (state.companionsOpen) {
      set({ companionsOpen: false });
      return true;
    }
    if (state.villageOpen) {
      state.closeVillage();
      return true;
    }
    if (state.draftOptions || state.relicOptions || state.pickOffers || state.evolving) return true;
    if (state.regionTalk) {
      EventBus.emit('region:answered', { choiceId: null });
      return true;
    }
    if (state.activeEventId) {
      const wayOut = WORLD_EVENT_MAP[state.activeEventId]?.choices.find((choice) => choice.leaves);
      if (wayOut) EventBus.emit('event:choiceSelected', { choiceId: wayOut.id });
      return true;
    }
    if (state.hubTab) {
      state.closeHub();
      return true;
    }
    if (state.reportOpen) {
      set({ reportOpen: false });
      return true;
    }
    if (state.statSheet) {
      set({ statSheet: null });
      return true;
    }
    if (state.scout) {
      set({ scout: null });
      return true;
    }
    if (state.formationOpen) {
      set({ formationOpen: false });
      return true;
    }
    if (state.shopOpen) {
      state.setShopOpen(false);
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
  /** What the last place of the journey paid. */
  let legGold = 0;
  // Must run before any other save, which would move the last-active time to now.
  useGameStore.getState().checkIdleRewards();
  useGameStore.getState().refreshQuests();

  const track = (metric: QuestMetric) => useGameStore.getState().trackQuest(metric);
  const teach = (signal: TutorialSignal) => useGameStore.getState().signalTutorial(signal);

  const isPaused = (state: GameStoreState) =>
    state.routeOffer !== null ||
    state.hubTab !== null || state.idlePreview !== null || state.resumeOffer !== null || state.formationOpen || state.reportOpen || state.scout !== null || state.statSheet !== null || state.regionTalk !== null || state.companionsOpen || state.story !== null || state.settingsOpen || state.villageOpen || state.choosingSave || Boolean(state.perf?.report);
  /** Whatever has not been told yet. */
  const tell = (stageId: string, when: 'start' | 'end') => {
    const { saveState, tellStory } = useGameStore.getState();
    const scene = sceneFor(STORY, stageId, when, saveState.storySeen);
    if (scene) tellStory(scene.id);
  };

  const unsubscribers: Array<() => void> = [
    EventBus.on('lava:changed', ({ lava }) => useGameStore.setState({ lava })),
    EventBus.on('tide:changed', ({ tide }) => useGameStore.setState({ tide })),
    EventBus.on('weather:changed', ({ weatherId }) => {
      useGameStore.setState({ weatherId, weatherOpen: false });
      const isUsual = !weatherId || weatherId === WEATHER_CONFIG.kinds[0]!.id;
      if (!isUsual) useGameStore.getState().pushToast(t('weather.today', { name: t(`weather.${weatherId}.name`), desc: t(`weather.${weatherId}.desc`) }), 'info');
    }),
    EventBus.on('companion:joined', ({ id }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      // Who stays says so in person.
      const { companions, isNew } = joinCompanion(saveState.companions, id, COMPANION_CONFIG);
      commitSave({ ...saveState, companions });
      if (!isNew) pushToast(t('companion.again', { name: t(`companion.${id}.name`) }), 'loot');
    }),
    EventBus.on('companion:learned', ({ exp }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      if (saveState.companions.along.length === 0) return;
      const { companions, leveled } = learnAlong(saveState.companions, exp, COMPANION_CONFIG);
      commitSave({ ...saveState, companions });
      for (const id of leveled) pushToast(t('companion.leveled', { name: t(`companion.${id}.name`), level: companionLevel(companions.known[id]!.exp, COMPANION_CONFIG).level }), 'loot');
    }),
    EventBus.on('region:talk', ({ talk }) => useGameStore.setState({ regionTalk: talk, shopOpen: false, activeMobileDrawer: 'none' })),
    EventBus.on('game:ready', ({ stageId, isCampaign }) => {
      const { saveState: known, commitSave: keep } = useGameStore.getState();
      const at = REGION_MAP[stageId] ? stageId : null;
      if (known.regions.at !== at) keep({ ...known, regions: { ...known.regions, at } });
      useGameStore.setState({
        runEnded: null,
        pendingSale: null,
        fightReport: null,
        fightReplay: null,
        replayOpen: false,
        reportOpen: false,
        shopOpen: false,
        formationOpen: false,
        scout: null,
        statSheet: null,
        draftOptions: null,
        relicOptions: null,
        pickOffers: null,
        evolving: null,
        activeEventId: null,
        regionTalk: null,
        companionsOpen: false,
        bossIntro: null,
        siege: null,
        recentMerge: null,
        story: null,
      });
      if (isCampaign) tell(stageId, 'start');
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
      const collection = recordUnits(saveState.collection, runState.roster);
      if (inventory !== saveState.inventory || collection !== saveState.collection) {
        commitSave({ ...saveState, inventory, collection });
      }
    }),
    EventBus.on('exploration:telemetry', (telemetry) => {
      useGameStore.setState({ telemetry });
      const { runState } = useGameStore.getState();
      const spawn = runState?.first ? FIRST_RUN_CONFIG.spawn : STAGE_MAP[runState?.stageId ?? '']?.spawnPoint;
      const walked = spawn
        ? Math.hypot(telemetry.commanderX - spawn.x, telemetry.commanderY - spawn.y)
        : 0;
      if (walked > TUTORIAL_MOVE_DISTANCE) teach('moved');
    }),
    EventBus.on('combat:status', (combatStatus) => {
      if (combatStatus.active) useGameStore.getState().settleSale();
      useGameStore.setState({ combatStatus });
    }),
    EventBus.on('siege:status', (siege) => {
      useGameStore.setState({ siege });
    }),
    EventBus.on('skill:buffUpdated', (activeBuffs) => {
      useGameStore.setState({ activeBuffs });
    }),
    EventBus.on('clip:ready', (clip) => {
      useGameStore.setState({ clip });
    }),
    EventBus.on('game:resetStage', () => {
      useGameStore.setState({ clip: null });
    }),
    EventBus.on('villain:status', (villainStatus) => {
      useGameStore.setState({ villainStatus });
    }),
    EventBus.on('combat:started', ({ isBoss, bossId }) => {
      if (useGameStore.getState().runState?.villain) return;
      teach(isBoss ? 'boss' : 'fought');
      if (isBoss && useGameStore.getState().saveState.fightsWon < PARRY_CONFIG.hintBelowWins) useGameStore.getState().pushToast(t('parry.hint'), 'info');
      const { saveState, runState, pushToast } = useGameStore.getState();
      const parts = (bossId && !runState?.first && !runState?.forge && !saveState.foes[bossId] && BOSS_PARTS_CONFIG.parts[bossId]) || [];
      if (parts.length > 0) pushToast(t('part.hint', { parts: parts.map(({ id }) => t(`part.${bossId}.${id}`)).join(', ') }), 'info');
      if (ORDERS_CONFIG.hintAtWins.includes(useGameStore.getState().saveState.fightsWon)) useGameStore.getState().pushToast(t('order.hint'), 'info');
    }),
    EventBus.on('combat:ended', (outcome) => {
      const { victory, isBoss } = outcome;
      const { runState: run } = useGameStore.getState();
      if (run?.match || run?.villain || run?.forge) return;
      if (victory) track(isBoss ? 'bossesBeaten' : 'campsCleared');
      if (victory) {
        const { saveState, runState, commitSave, pushToast } = useGameStore.getState();
        const fought = (runState?.roster ?? []).filter((unit) => unit.deployed).map((unit) => unit.definitionId);
        const grown = addBonds(saveState, fought, isBoss ? BOND_CONFIG.bossPoints : BOND_CONFIG.campPoints, BOND_CONFIG);
        // What opens after so many fights waits until the first run is over.
        commitSave({ ...grown.saveState, fightsWon: grown.saveState.fightsWon + (runState?.first ? 0 : 1) });
        if (runState) {
          const { bossPoints, campPoints } = PATH_CONFIG;
          const learned = addPathPoints(useGameStore.getState().saveState, runState.commanderId, isBoss ? bossPoints : campPoints, PATH_CONFIG);
          commitSave(learned.saveState);
          if (learned.opened !== null) pushToast(t('path.opened', { step: learned.opened, name: t(`commander.${runState.commanderId}.name`) }), 'loot');
        }
        const rows = useGameStore.getState().fightReport?.rows ?? [];
        const heroes = rows
          .filter(({ definitionId }) => fought.includes(definitionId))
          .map(({ id, definitionId: unitId, dealt, taken, healed }) => ({ unitId, isStanding: outcome.standing?.includes(id) ?? false, dealt, taken, healed }));
        const told = afterTaleFight(useGameStore.getState().saveState, { isBoss, heroes }, TALE_CONFIG, BOND_CONFIG);
        if (told.saveState !== useGameStore.getState().saveState) commitSave(told.saveState);
        for (const { unitId, step } of told.news) pushToast(t('tale.toast', { name: t(UNIT_MAP[unitId]!.nameKey), step }), 'loot');
        if (told.news.length > 0) useGameStore.setState(({ taleNews }) => ({ taleNews: [...taleNews, ...told.news] }));
        for (const { unitId, rank } of grown.raised) pushToast(t('bond.raised', { name: t(UNIT_MAP[unitId]!.nameKey), rank }), 'loot');
      }
      for (const feat of countFeats(outcome, FEAT_LIMITS)) useGameStore.getState().addStat(feat);
    }),
    EventBus.on('world:chestOpened', () => track('chestsOpened')),
    EventBus.on('draft:selected', () => track('draftsPicked')),
    EventBus.on('formation:changed', ({ formation }) => {
      const { saveState, commitSave } = useGameStore.getState();
      commitSave({ ...saveState, formation });
      teach('arranged');
    }),
    EventBus.on('shop:visited', () => useGameStore.getState().setShopOpen(true)),
    EventBus.on('feast:eaten', ({ feastId }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const eaten = takeFeast(saveState, MARKET_CONFIG);
      if (!eaten || eaten.feast.id !== feastId) return;
      commitSave(eaten.saveState);
      pushToast(t('market.feast.eaten', { name: t(`feast.${feastId}`) }), 'loot');
    }),
    EventBus.on('loot:luck', ({ luck }) => {
      const { saveState, commitSave } = useGameStore.getState();
      commitSave({ ...saveState, luck });
    }),
    EventBus.on('foe:defeated', ({ archetypeId }) => {
      const foe = ENEMY_MAP[archetypeId];
      if (!foe) return;
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const result = recordFoe(saveState, foe, BESTIARY_CONFIG);
      commitSave(result.saveState);
      if (result.rank !== null) {
        const pct = foeDamagePct(foe, result.saveState.foes[foe.id]!, BESTIARY_CONFIG);
        pushToast(t('bestiary.rankUp', { name: t(foe.nameKey), pct }), 'loot');
      }
    }),
    EventBus.on('quest:progress', ({ metric }) => {
      track(metric);
      if (metric === 'skillsCast') {
        teach('cast');
        useGameStore.setState(({ castsInFight }) => ({ castsInFight: castsInFight + 1 }));
      }
    }),
    EventBus.on('run:won', (summary) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      if (summary.journey) {
        const { carry, ...place } = summary.journey;
        const result = carry && recordLeg(saveState, place, carry, JOURNEY_CONFIG);
        if (result) commitSave(result.saveState);
        legGold = result?.gold ?? 0;
        return;
      }
      if (!summary.region && !summary.quick) return;
      const regions = summary.region ? winRegion(saveState.regions, summary.region.id, summary.region.carry, REGIONS) : saveState.regions;
      const next = applyQuickRun({ ...saveState, regions }, summary.gold, summary.commanderExp, PROGRESSION_CONFIG);
      commitSave(next);
      if (next.commander.level > saveState.commander.level) pushToast(t('commander.levelUpToast', { level: next.commander.level }), 'loot');
    }),
    EventBus.on('run:ended', (summary) => {
      useGameStore.setState({ runEnded: summary, pendingSale: null, shopOpen: false, draftOptions: null, relicOptions: null, pickOffers: null, evolving: null });
      const ended = useGameStore.getState();
      if (summary.match?.cup) {
        const { cup } = ended.saveState;
        if (!cup || cup.place !== null) return;
        const next = finishRound(cup, summary.victory, summary.match.foesLeft ?? 0, Math.random, CUP_CONTENT);
        const paid = next.place !== null && cupPrize(ended.saveState, next.place, getDayKey(Date.now()), CUP_CONFIG);
        ended.commitSave({ ...(paid ? paid.saveState : ended.saveState), cup: next });
        useGameStore.setState({ runEnded: null, cupOpen: true, cupGems: paid ? paid.gems : 0 });
        return;
      }
      if (summary.match?.puzzle) {
        const { saveState, gems } = recordPuzzle(ended.saveState, summary.match.puzzle, summary.victory, PUZZLE_CONFIG);
        ended.commitSave(saveState);
        useGameStore.setState({ runEnded: null, puzzleOpen: true, puzzleGems: gems });
        return;
      }
      if (summary.match) {
        if (!summary.match.ladder) ended.commitSave(recordMatch(ended.saveState, summary.match.foe, summary.victory, ARMY_CONFIG));
        return;
      }
      if (summary.coop) return;
      if (summary.forge) {
        if (!summary.victory) return;
        const { design, seconds } = summary.forge;
        const { gems, best, saveState } = recordForge(ended.saveState, design, seconds, getDayKey(Date.now()), FORGE_CONFIG);
        ended.commitSave(saveState);
        useGameStore.setState({ runEnded: { ...summary, forge: { ...summary.forge, gems, best } } });
        return;
      }
      if (summary.villain) {
        const { gems, saveState } = recordVillain(ended.saveState, summary.villain.bossId, summary.victory, VILLAIN_CONFIG);
        ended.commitSave(saveState);
        useGameStore.setState({ runEnded: { ...summary, villain: { ...summary.villain, gems } } });
        return;
      }
      if (summary.hunt) {
        const { damage, ...place } = summary.hunt;
        let { luck } = ended.saveState;
        const { gold, marks, items, saveState } = recordHunt(ended.saveState, place, damage, HUNT_CONFIG, (minRarity) => {
          const drop = rollLoot(luck, getIdleStageIndex(ended.saveState, IDLE_CONFIG), LOOT_RULES, nextIdleItemId, Math.random, minRarity);
          luck = drop.luck;
          return drop.item;
        });
        ended.commitSave({ ...saveState, luck });
        useGameStore.setState({ runEnded: { ...summary, gold, hunt: { ...summary.hunt, marks, items } } });
        return;
      }
      if (summary.felledBy) ended.commitSave({ ...ended.saveState, nemesis: nemesisAfterLoss(ended.saveState.nemesis, summary.felledBy, Math.random, NEMESIS_CONFIG) });
      if (!summary.challenge) {
        const { saveState, commitSave, pushToast } = useGameStore.getState();
        const next = walkPet(saveState, summary.victory, PET_CONFIG);
        const { chosen, love } = next.pet;
        if (chosen !== null) {
          commitSave(next);
          const level = petLevel(love[chosen]!, PET_CONFIG);
          if (level > petLevel(saveState.pet.love[chosen] ?? 0, PET_CONFIG)) pushToast(t('pet.levelUp', { name: t(`pet.${chosen}.name`), level }), 'loot');
        }
      }
      const army = armyFrom(ended.runState?.roster ?? []);
      if (army.length >= ARMY_CONFIG.minUnits) ended.commitSave(keepArmy(useGameStore.getState().saveState, encodeArmy(army, ARMY_LISTS), ARMY_CONFIG));
      if (ended.runState) {
        const record = runRecord(ended.runState, summary, Date.now());
        ended.commitSave(recordRun(useGameStore.getState().saveState, record, PROGRESSION_CONFIG.historyKept));
      }
      if (summary.challenge) {
        const { dayKey, score, duel } = summary.challenge;
        const state = useGameStore.getState();
        if (!dayKey && duel) {
          state.commitSave(recordDuel(state.saveState, duel, score, CHALLENGE_CONFIG));
          useGameStore.setState({ runEnded: { ...summary, gold: 0, commanderExp: 0 } });
          return;
        }
        const result = recordChallenge(state.saveState, dayKey, score, summary.victory, CHALLENGE_CONFIG);
        state.commitSave(result.gold > 0 ? addStat(result.saveState, 'challengesWon') : result.saveState);
        useGameStore.setState({ runEnded: { ...summary, gold: result.gold, commanderExp: 0, challenge: { ...summary.challenge, isRecord: result.isRecord } } });
        return;
      }
      if (summary.journey) {
        useGameStore.setState({ runEnded: { ...summary, gold: summary.victory ? legGold : 0, commanderExp: 0 } });
        return;
      }
      // Paid when the boss fell.
      if (summary.region || summary.quick) return;
      if (summary.workshop) {
        const { saveState, commitSave } = useGameStore.getState();
        commitSave(recordMap(saveState, summary.workshop, summary.victory, WORKSHOP_CONFIG));
        useGameStore.setState({ runEnded: { ...summary, gold: 0, commanderExp: 0 } });
        return;
      }
      if (summary.stageId === TOWER_STAGE.id) return;
      const { saveState, commitSave } = useGameStore.getState();
      const { stageId, tier, victory } = summary;
      if (victory) tell(stageId, 'end');
      commitSave({ ...saveState, losses: recordRunResult(saveState.losses, stageId, tier, victory, PROGRESSION_CONFIG.resolve) });
    }),
    EventBus.on('draft:opened', ({ options }) => {
      useGameStore.setState({ draftOptions: options, relicOptions: null, pickOffers: null, evolving: null, shopOpen: false, activeMobileDrawer: 'none' });
    }),
    EventBus.on('evolution:opened', ({ unit }) => {
      useGameStore.setState({ evolving: unit, draftOptions: null, relicOptions: null, pickOffers: null, shopOpen: false, activeMobileDrawer: 'none' });
    }),
    EventBus.on('pick:opened', ({ offers }) => {
      useGameStore.setState({ pickOffers: offers, relicOptions: null, draftOptions: null, evolving: null, shopOpen: false, activeMobileDrawer: 'none' });
    }),
    EventBus.on('relic:opened', ({ options }) => {
      useGameStore.setState({ relicOptions: options, draftOptions: null, pickOffers: null, evolving: null, shopOpen: false, activeMobileDrawer: 'none' });
    }),
    EventBus.on('draft:closed', () => {
      useGameStore.setState({ draftOptions: null, relicOptions: null, pickOffers: null, evolving: null });
    }),
    EventBus.on('event:opened', ({ eventId }) => {
      useGameStore.setState({
        activeEventId: eventId,
        shopOpen: false,
        activeMobileDrawer: 'none',
      });
    }),
    EventBus.on('cinematic:bossIntro', ({ bossName }) => {
      useGameStore.setState(bossName ? { bossIntro: bossName, shopOpen: false, activeMobileDrawer: 'none' } : { bossIntro: null });
    }),
    EventBus.on('wager:updated', (state) => useGameStore.setState({ wagerLeft: state && state.left })),
    EventBus.on('stats:opened', ({ sheet }) => useGameStore.setState({ statSheet: sheet })),
    EventBus.on('scout:opened', ({ report }) => useGameStore.setState({ scout: report, shopOpen: false, activeMobileDrawer: 'none' })),
    EventBus.on('event:closed', () => {
      useGameStore.setState({ activeEventId: null });
    }),
    EventBus.on('shop:merged', ({ event }) => {
      useGameStore.setState({ recentMerge: event });
      const { saveState, commitSave } = useGameStore.getState();
      commitSave({
        ...saveState,
        inventory: transferEquipmentOnMerge(saveState.inventory, event, ITEM_TEMPLATE_MAP),
      });
      if (event.awakening) return;
      track('unitsMerged');
      teach('merged');
      const unit = UNIT_MAP[event.definitionId];
      const mastery = unit && masteryOf(unit, event.toStar);
      if (mastery) {
        const text = t('mastery.toast', { unit: t(unit.nameKey), name: t(mastery.nameKey) });
        useGameStore.getState().pushToast(text, 'loot');
      }
    }),
    EventBus.on('run:checkpoint', ({ snapshot }) => {
      const run = snapshot?.runState ?? useGameStore.getState().runState;
      (run?.region ? regionStorage(run.stageId) : runStorage).save(snapshot);
    }),
    EventBus.on('nemesis:slain', () => {
      const { saveState, commitSave } = useGameStore.getState();
      commitSave(avenge(saveState, NEMESIS_CONFIG).saveState);
    }),
    EventBus.on('secret:beaten', ({ stageId }) => {
      const { saveState, commitSave } = useGameStore.getState();
      commitSave(recordSecret(saveState, stageId));
    }),
    EventBus.on('stage:completed', ({ stageId, tier, goldEarned, expEarned }) => {
      const { recordStageCompletion, runState } = useGameStore.getState();
      recordStageCompletion(stageId, tier, goldEarned, expEarned);
      if (runState) useGameStore.getState().addStat(winKey(runState.commanderId));
    }),
    EventBus.on('duo:cast', ({ duoId }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const next = discoverDuo(saveState, duoId, DUO_CONFIG);
      if (!next) return;
      commitSave(next);
      pushToast(t('duo.found', { name: t(`duo.${duoId}.name`), gold: DUO_CONFIG.foundGold }), 'loot');
    }),
    EventBus.on('reaction:made', ({ id }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const next = discoverReaction(saveState, id, REACTION_CONFIG);
      if (!next) return;
      commitSave(next);
      pushToast(t('reaction.found', { name: t(`reaction.${id}.name`), gold: REACTION_CONFIG.foundGold }), 'loot');
    }),
    EventBus.on('combat:started', () => useGameStore.setState({ fightReport: null, fightReplay: null, replayOpen: false, reportOpen: false, castsInFight: 0 })),
    EventBus.on('perf:progress', ({ secondsLeft }) => useGameStore.setState({ perf: { secondsLeft, report: null, device: '' } })),
    EventBus.on('perf:done', ({ report, device }) => useGameStore.setState({ perf: { secondsLeft: 0, report, device } })),
    EventBus.on('combat:report', ({ report, replay }) => useGameStore.setState({ fightReport: report, fightReplay: replay ?? null })),
    EventBus.on('tower:floorCleared', ({ floor }) => {
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const next = applyTowerFloor(saveState, floor, TOWER_CONFIG, PROGRESSION_CONFIG);
      commitSave(next);
      if (next.commander.level > saveState.commander.level) {
        pushToast(t('commander.levelUpToast', { level: next.commander.level }), 'loot');
      }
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
