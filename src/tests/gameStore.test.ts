import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMMANDER_TARGET_ID } from '../core/equipment';
import { createDefaultSaveState } from '../core/saveManager';
import type { RouteStop, ItemInstance, RunState, SaveState } from '../core/types';
import { getDailyQuests, getDayKey } from '../core/quests';
import { challengeFor } from '../core/challenge';
import { CHALLENGE_CONFIG, IDLE_CONFIG, QUEST_CONFIG, STAGES, TOWER_STAGE, TUTORIAL_STEPS, FIRST_RUN_CONFIG } from '../data';
import { EventBus } from '../game/EventBus';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const NOW = 1_800_000_000_000;
const HOUR = 60 * 60_000;

function item(instanceId: string, overrides: Partial<ItemInstance> = {}): ItemInstance {
  return {
    instanceId,
    templateId: 'iron_blade',
    rarity: 'common',
    enhanceLevel: 0,
    equippedBy: null,
    ...overrides,
  };
}

function seed(overrides: Partial<SaveState> = {}, commander: Partial<SaveState['commander']> = {}): void {
  const base = createDefaultSaveState(NOW);
  useGameStore.setState({
    saveState: { ...base, ...overrides, commander: { ...base.commander, ...commander } },
    idlePreview: null,
    hubTab: null,
    toasts: [],
    waiting: [],
  });
}

function makeRun(unitIds: string[]): RunState {
  return {
    stageId: 'stage_1',
    commanderId: 'knight',
    tier: 0,
    gold: 0,
    runLevel: 1,
    runExp: 0,
    maxSquadSlots: 3,
    roster: unitIds.map((instanceId) => ({
      instanceId,
      definitionId: 'forest_ranger',
      star: 1,
      deployed: true,
    })),
    gearBag: [],
    relics: [],
    shop: { slots: [], rerollCost: 2 },
    skillLevels: {},
    squadBuffs: {},
    draftPickCounts: {},
    clearedCampIds: [],
    openedChestIds: [],
    resolvedEventIds: [],
    bossDefeated: false,
  };
}

let unbind: () => void = () => undefined;

describe('relic choice', () => {
  it('shows the relics offered until one is chosen, and Back cannot skip it', () => {
    const stop = bindGameEvents();
    EventBus.emit('relic:opened', { options: ['hasty_coin', 'war_horn'] });
    expect(useGameStore.getState().relicOptions).toEqual(['hasty_coin', 'war_horn']);
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().relicOptions).not.toBeNull();
    EventBus.emit('draft:closed');
    expect(useGameStore.getState().relicOptions).toBeNull();
    stop();
  });
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  seed();
});

afterEach(() => {
  unbind();
  unbind = () => undefined;
  vi.useRealTimers();
});

describe('idle rewards flow', () => {
  it('offers rewards after an hour away and pays them once', () => {
    seed({ lastActiveTimestamp: NOW - HOUR });
    useGameStore.getState().checkIdleRewards();
    expect(useGameStore.getState().idlePreview?.gold).toBe(60 * IDLE_CONFIG.baseGoldPerMinute);

    useGameStore.getState().claimIdle();
    useGameStore.getState().claimIdle();
    const state = useGameStore.getState();
    expect(state.idlePreview).toBeNull();
    expect(state.saveState.commander.gold).toBe(60 * IDLE_CONFIG.baseGoldPerMinute);
    expect(state.saveState.lastActiveTimestamp).toBe(NOW);
  });

  it('does not offer rewards for less than a minute away', () => {
    seed({ lastActiveTimestamp: NOW - 30_000 });
    useGameStore.getState().checkIdleRewards();
    expect(useGameStore.getState().idlePreview).toBeNull();
  });

  it('keeps the away time when the player leaves again without claiming', () => {
    seed({ lastActiveTimestamp: NOW - HOUR });
    useGameStore.getState().checkIdleRewards();
    useGameStore.getState().touchLastActive();
    useGameStore.getState().addInventoryItem(item('loot'));
    expect(useGameStore.getState().saveState.lastActiveTimestamp).toBe(NOW - HOUR);
  });
});

describe('equipment actions', () => {
  it('spends Commander gold to enhance an item', () => {
    seed({ inventory: [item('a')] }, { gold: 30 });
    useGameStore.getState().enhanceInventoryItem('a');
    const { saveState } = useGameStore.getState();
    expect(saveState.inventory[0]?.enhanceLevel).toBe(1);
    expect(saveState.commander.gold).toBe(5);
  });

  it('leaves the item and gold alone when gold is short', () => {
    seed({ inventory: [item('a')] }, { gold: 10 });
    useGameStore.getState().enhanceInventoryItem('a');
    const { saveState } = useGameStore.getState();
    expect(saveState.inventory[0]?.enhanceLevel).toBe(0);
    expect(saveState.commander.gold).toBe(10);
  });

  it('fuses three copies and selects the new item', () => {
    seed({ inventory: [item('a'), item('b'), item('c')] });
    useGameStore.getState().fuseInventoryItem('a');
    const { saveState, selectedItemId } = useGameStore.getState();
    expect(saveState.inventory).toHaveLength(1);
    expect(saveState.inventory[0]?.rarity).toBe('uncommon');
    expect(selectedItemId).toBe(saveState.inventory[0]?.instanceId);
  });

  it('announces equipment changes so the running scene can apply them', () => {
    seed({ inventory: [item('a')] });
    const seen: Array<string | null | undefined> = [];
    const off = EventBus.on('save:updated', ({ saveState }) => seen.push(saveState.inventory[0]?.equippedBy));
    useGameStore.getState().equipInventoryItem('a', COMMANDER_TARGET_ID);
    useGameStore.getState().unequipInventoryItem('a');
    off();
    expect(seen).toEqual([COMMANDER_TARGET_ID, null]);
  });
});

describe('game event wiring', () => {
  it('banks commander EXP and gold when a stage is completed', () => {
    unbind = bindGameEvents();
    EventBus.emit('stage:completed', { stageId: 'stage_1', tier: 0, goldEarned: 50, expEarned: 160 });
    expect(useGameStore.getState().saveState.commander).toMatchObject({ gold: 50, level: 2, talentPoints: 1 });
  });

  it('hands gear to the merged unit and returns gear of missing units to the bag', () => {
    seed({
      inventory: [
        item('kept', { equippedBy: 'u2' }),
        item('lost', { templateId: 'steel_plate', equippedBy: 'sold' }),
      ],
    });
    unbind = bindGameEvents();
    EventBus.emit('shop:merged', {
      event: {
        definitionId: 'forest_ranger',
        fromStar: 1,
        toStar: 2,
        consumedInstanceIds: ['u1', 'u2', 'u3'],
        resultInstanceId: 'u1',
      },
    });
    EventBus.emit('run:stateChanged', { runState: makeRun(['u1']), synergies: [] });
    expect(useGameStore.getState().saveState.inventory.map((entry) => entry.equippedBy)).toEqual(['u1', null]);
  });

  it('announces the new ultimate of a 3-star unit', () => {
    seed();
    unbind = bindGameEvents();
    const merge = (toStar: 2 | 3) =>
      EventBus.emit('shop:merged', {
        event: { definitionId: 'forest_ranger', fromStar: (toStar - 1) as 1 | 2, toStar, consumedInstanceIds: [], resultInstanceId: 'u1' },
      });
    merge(2);
    expect(useGameStore.getState().toasts).toHaveLength(0);
    merge(3);
    expect(useGameStore.getState().toasts[0]?.text).toContain('Cơn Mưa Mũi Tên');
  });

  it('pauses the game while a hub tab or idle reward is on screen', () => {
    unbind = bindGameEvents();
    const seen: boolean[] = [];
    const off = EventBus.on('game:pauseChanged', ({ paused }) => seen.push(paused));
    useGameStore.getState().openHub('equipment');
    useGameStore.getState().openHub('talents');
    useGameStore.getState().closeHub();
    off();
    expect(seen).toEqual([true, false]);
  });

  it('answers a scene that asks for the current save', () => {
    seed({}, { gold: 77 });
    unbind = bindGameEvents();
    let gold = -1;
    const off = EventBus.on('save:updated', ({ saveState }) => {
      gold = saveState.commander.gold;
    });
    EventBus.emit('meta:syncRequested');
    off();
    expect(gold).toBe(77);
  });
});

describe('stage selection', () => {
  it('starts an unlocked stage and refuses a locked one', () => {
    const started: string[] = [];
    const off = EventBus.on('game:resetStage', ({ stageId }) => started.push(stageId));
    useGameStore.getState().startStage('stage_2');
    seed({ highestStageCleared: 1 });
    useGameStore.getState().startStage('stage_2');
    off();
    expect(started).toEqual(['stage_2']);
  });
});

describe('the way before a run', () => {
  const open = () => {
    seed({ highestStageCleared: 1, fightsWon: 60 });
    const started: Array<RouteStop[] | undefined> = [];
    unbind = EventBus.on('game:resetStage', ({ route }) => started.push(route));
    useGameStore.getState().startStage('stage_2');
    return started;
  };

  it('is chosen first, step by step, and then taken along', () => {
    const started = open();
    expect(started).toEqual([]);
    const { map } = useGameStore.getState().routeOffer!;
    const { stepRoute, takeRoute } = useGameStore.getState();
    takeRoute();
    expect(started).toEqual([]);
    for (const lane of [0, 2, 1, 1]) stepRoute(lane);
    expect(useGameStore.getState().routeOffer!.path).toEqual([0, 1, 1]);
    takeRoute();
    expect(started[0]!.map(({ kind }) => kind)).toEqual([map[0]![0], map[1]![1], map[2]![1]]);
    expect(useGameStore.getState().routeOffer).toBeNull();
  });

  it('can be changed from any rung, skipped, or left', () => {
    const started = open();
    const { stepRoute, skipRoute, closeRoute } = useGameStore.getState();
    for (const lane of [0, 1, 2]) stepRoute(lane);
    stepRoute(1, 0);
    expect(useGameStore.getState().routeOffer!.path).toEqual([1]);
    skipRoute();
    expect(started).toEqual([undefined]);
    useGameStore.getState().startStage('stage_2');
    closeRoute();
    expect(useGameStore.getState().routeOffer).toBeNull();
    expect(started).toHaveLength(1);
  });
});

describe('difficulty tiers', () => {
  const startedTiers = () => {
    const started: number[] = [];
    unbind = EventBus.on('game:resetStage', ({ tier }) => started.push(tier));
    return started;
  };

  it('refuses a tier that is not open yet', () => {
    const started = startedTiers();
    useGameStore.getState().startStage('stage_1', 1);
    seed({ highestStageCleared: STAGES.length });
    useGameStore.getState().startStage('stage_1', 1);
    useGameStore.getState().startStage('stage_1', 2);
    expect(started).toEqual([1]);
  });

  it('replays at the tier of the current run unless told otherwise', () => {
    seed({ highestStageCleared: STAGES.length, highestTierCleared: 3 });
    useGameStore.setState({ runState: { ...makeRun([]), tier: 3 } });
    const started = startedTiers();
    useGameStore.getState().startStage('stage_1');
    useGameStore.getState().startStage('stage_1', 0);
    useGameStore.setState({ runState: null });
    expect(started).toEqual([3, 0]);
  });

  it('records the tier when the last stage falls', () => {
    seed({ highestStageCleared: STAGES.length });
    unbind = bindGameEvents();
    EventBus.emit('stage:completed', { stageId: 'stage_1', tier: 1, goldEarned: 0, expEarned: 0 });
    expect(useGameStore.getState().saveState.highestTierCleared).toBe(0);
    EventBus.emit('stage:completed', { stageId: STAGES.at(-1)!.id, tier: 1, goldEarned: 0, expEarned: 0 });
    expect(useGameStore.getState().saveState.highestTierCleared).toBe(1);
  });

  it('pays more idle gold after clearing tiers', () => {
    const idleGold = (highestTierCleared: number) => {
      seed({ highestStageCleared: STAGES.length, highestTierCleared, lastActiveTimestamp: NOW - HOUR });
      useGameStore.getState().checkIdleRewards();
      return useGameStore.getState().idlePreview?.gold ?? 0;
    };
    expect(idleGold(3)).toBeGreaterThan(idleGold(0));
  });
});

describe('daily quests', () => {
  const today = () => getDailyQuests(getDayKey(NOW), QUEST_CONFIG);

  it('counts game events and pays the claimed quest', () => {
    unbind = bindGameEvents();
    const quest = today()[0]!;
    useGameStore.getState().trackQuest(quest.metric, quest.target);
    useGameStore.getState().claimQuestReward(quest.id);
    useGameStore.getState().claimQuestReward(quest.id);
    expect(useGameStore.getState().saveState.commander.gold).toBe(quest.rewardGold);
  });

  it('adds a bonus item when all three are claimed', () => {
    unbind = bindGameEvents();
    for (const quest of today()) {
      useGameStore.getState().trackQuest(quest.metric, quest.target);
      useGameStore.getState().claimQuestReward(quest.id);
    }
    expect(useGameStore.getState().saveState.inventory).toHaveLength(1);
  });

  it('drops yesterday when the game comes back to the front', () => {
    unbind = bindGameEvents();
    const quest = today()[0]!;
    useGameStore.getState().trackQuest(quest.metric, 1);
    vi.setSystemTime(NOW + 24 * HOUR);
    useGameStore.getState().setAppActive(true);
    expect(useGameStore.getState().saveState.daily).toMatchObject({ progress: {}, claimed: [] });
  });
});

describe('collection book', () => {
  it('remembers fielded units and picked up items', () => {
    unbind = bindGameEvents();
    EventBus.emit('run:stateChanged', { runState: makeRun(['u1']), synergies: [] });
    useGameStore.getState().addInventoryItem(item('x', { rarity: 'rare' }));
    expect(useGameStore.getState().saveState.collection).toEqual({
      units: { forest_ranger: 1 },
      items: { iron_blade: 'rare' },
    });
  });
});

describe('tutorial', () => {
  it('ends by itself once every step was done', () => {
    unbind = bindGameEvents();
    for (const step of TUTORIAL_STEPS) useGameStore.getState().signalTutorial(step.signal);
    expect(useGameStore.getState().saveState.tutorialDone).toBe(true);
  });

  it('follows what the player does in the game', () => {
    unbind = bindGameEvents();
    EventBus.emit('run:stateChanged', { runState: makeRun(['u1']), synergies: [] });
    EventBus.emit('exploration:telemetry', { ...useGameStore.getState().telemetry, commanderX: 720, commanderY: 1500 });
    EventBus.emit('combat:started', { campId: 'c', isBoss: false });
    EventBus.emit('quest:progress', { metric: 'skillsCast' });
    EventBus.emit('shop:merged', { event: { definitionId: 'forest_ranger', fromStar: 1, toStar: 2, consumedInstanceIds: [], resultInstanceId: 'u1' } });
    EventBus.emit('combat:started', { campId: 'b', isBoss: true });
    expect(useGameStore.getState().saveState.tutorialDone).toBe(false);
    EventBus.emit('formation:changed', { formation: {} });
    expect(useGameStore.getState().saveState.tutorialDone).toBe(true);
  });

  it('knows where the first run begins', () => {
    unbind = bindGameEvents();
    const { x, y } = FIRST_RUN_CONFIG.spawn;
    EventBus.emit('run:stateChanged', { runState: { ...makeRun(['u1']), quick: true, first: true }, synergies: [] });
    EventBus.emit('exploration:telemetry', { ...useGameStore.getState().telemetry, commanderX: x, commanderY: y });
    expect(useGameStore.getState().saveState.tutorialSeen).not.toContain('moved');
    EventBus.emit('exploration:telemetry', { ...useGameStore.getState().telemetry, commanderX: x, commanderY: y - 100 });
    expect(useGameStore.getState().saveState.tutorialSeen).toContain('moved');
  });

  it('counts no fights towards new features during the first run', () => {
    unbind = bindGameEvents();
    EventBus.emit('run:stateChanged', { runState: { ...makeRun(['u1']), quick: true, first: true }, synergies: [] });
    EventBus.emit('combat:ended', { campId: 'c', victory: true, isBoss: false, seconds: 9, alliesFallen: 0 } as never);
    expect(useGameStore.getState().saveState.fightsWon).toBe(0);
  });

  it('leads whoever knows the game from the first run to the first stage', () => {
    unbind = bindGameEvents();
    const started: string[] = [];
    const off = EventBus.on('game:resetStage', ({ stageId }) => started.push(stageId));
    EventBus.emit('run:stateChanged', { runState: { ...makeRun(['u1']), quick: true, first: true }, synergies: [] });
    useGameStore.getState().knowEverything();
    off();
    expect(started).toEqual(['stage_1']);
    expect(useGameStore.getState().saveState.tutorialDone).toBe(true);
  });

  it('can be skipped', () => {
    useGameStore.getState().skipTutorial();
    expect(useGameStore.getState().saveState.tutorialDone).toBe(true);
  });
});

describe('squad board', () => {
  it('stops the game while open and closes with Back', () => {
    unbind = bindGameEvents();
    const paused: boolean[] = [];
    const off = EventBus.on('game:pauseChanged', (event) => paused.push(event.paused));
    useGameStore.getState().setFormationOpen(true);
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().formationOpen).toBe(false);
    expect(paused).toEqual([true, false]);
    off();
  });

  it('stops the game while the player reads the numbers of the squad, until Back', () => {
    unbind = bindGameEvents();
    const paused: boolean[] = [];
    const off = EventBus.on('game:pauseChanged', (event) => paused.push(event.paused));
    const stats = { hp: 900, atk: 55, def: 22, moveSpeed: 210, magnetRadius: 95, skillPowerPct: 0, hpRegenPctPerSec: 0, damageReductionPct: 0 };
    EventBus.emit('stats:opened', { sheet: { focus: 'commander', commander: { id: 'knight', hp: 900, stats }, units: [] } });
    expect(useGameStore.getState().statSheet?.focus).toBe('commander');
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().statSheet).toBeNull();
    expect(paused).toEqual([true, false]);
    off();
  });

  it('stops the game while the player studies a camp, until Back or the fight', () => {
    unbind = bindGameEvents();
    const paused: boolean[] = [];
    const off = EventBus.on('game:pauseChanged', (event) => paused.push(event.paused));
    EventBus.emit('scout:opened', { report: { title: 'Trại 1', enemies: [{ archetypeId: 'mist_slime', count: 2 }], rating: 'easy' } });
    expect(useGameStore.getState().scout?.title).toBe('Trại 1');
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().scout).toBeNull();
    expect(paused).toEqual([true, false]);
    off();
  });

  it('stays shut during a fight', () => {
    const { combatStatus } = useGameStore.getState();
    useGameStore.setState({ combatStatus: { ...combatStatus, active: true } });
    useGameStore.getState().setFormationOpen(true);
    expect(useGameStore.getState().formationOpen).toBe(false);
    useGameStore.setState({ combatStatus });
  });

  it('remembers the chosen cells', () => {
    unbind = bindGameEvents();
    EventBus.emit('formation:changed', { formation: { iron_vanguard: { col: 3, row: 1 } } });
    expect(useGameStore.getState().saveState.formation).toEqual({ iron_vanguard: { col: 3, row: 1 } });
  });
});

describe('settings', () => {
  it('saves a switched setting and tells the running game', () => {
    const seen: boolean[] = [];
    unbind = EventBus.on('save:updated', ({ saveState }) => seen.push(saveState.settings.sound));
    useGameStore.getState().toggleSetting('sound');
    useGameStore.getState().toggleSetting('sound');
    expect(seen).toEqual([false, true]);
    expect(useGameStore.getState().saveState.settings.shake).toBe(true);
  });
});

describe('world events', () => {
  it('shows an event until the scene closes it', () => {
    unbind = bindGameEvents();
    EventBus.emit('event:opened', { eventId: 'blood_altar' });
    expect(useGameStore.getState().activeEventId).toBe('blood_altar');
    EventBus.emit('event:closed');
    expect(useGameStore.getState().activeEventId).toBeNull();
  });

  it('lets Back walk away only from events that can be left', () => {
    const chosen: string[] = [];
    unbind = EventBus.on('event:choiceSelected', ({ choiceId }) => chosen.push(choiceId));
    useGameStore.setState({ activeEventId: 'blood_altar' });
    expect(useGameStore.getState().handleBack()).toBe(true);
    useGameStore.setState({ activeEventId: 'old_sage' });
    expect(useGameStore.getState().handleBack()).toBe(true);
    useGameStore.setState({ activeEventId: null });
    expect(chosen).toEqual(['leave']);
  });
});

describe('Android back button', () => {
  it('closes the topmost panel one press at a time, then lets the app go to background', () => {
    const { openHub, setShopOpen, handleBack } = useGameStore.getState();
    openHub('equipment');
    setShopOpen(true);
    expect(handleBack()).toBe(true);
    expect(useGameStore.getState().hubTab).toBeNull();
    expect(useGameStore.getState().shopOpen).toBe(true);
    expect(handleBack()).toBe(true);
    expect(useGameStore.getState().shopOpen).toBe(false);
    expect(handleBack()).toBe(false);
  });

  it('closes an open side drawer', () => {
    useGameStore.getState().setActiveMobileDrawer('synergy');
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().activeMobileDrawer).toBe('none');
  });

  it('never skips an unclaimed idle reward', () => {
    seed({ lastActiveTimestamp: NOW - HOUR });
    useGameStore.getState().checkIdleRewards();
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().idlePreview).not.toBeNull();
  });
});

describe('app presence', () => {
  it('records when the app goes to background and offers rewards on return', () => {
    useGameStore.getState().setAppActive(false);
    vi.setSystemTime(NOW + HOUR);
    useGameStore.getState().setAppActive(true);
    expect(useGameStore.getState().idlePreview?.clampedMinutes).toBe(60);
  });

  it('restarts the away clock when the player returns within a minute', () => {
    useGameStore.getState().setAppActive(false);
    vi.setSystemTime(NOW + 30_000);
    useGameStore.getState().setAppActive(true);
    expect(useGameStore.getState().saveState.lastActiveTimestamp).toBe(NOW + 30_000);
  });
});

describe('endless tower', () => {
  it('opens once the first stage is cleared, always without a tier', () => {
    const started: Array<{ stageId?: string; tier?: number }> = [];
    const stop = EventBus.on('game:resetStage', (event) => started.push(event));
    seed({ highestStageCleared: 0 });
    useGameStore.getState().startStage(TOWER_STAGE.id);
    expect(started).toEqual([]);
    seed({ highestStageCleared: STAGES.length, highestTierCleared: 3 });
    useGameStore.getState().startStage(TOWER_STAGE.id, 2);
    expect(started).toEqual([{ stageId: TOWER_STAGE.id, tier: 0 }]);
    stop();
  });

  it('saves the record floor by floor', () => {
    seed({ highestStageCleared: 1 });
    const unbind = bindGameEvents();
    EventBus.emit('tower:floorCleared', { floor: 1 });
    EventBus.emit('tower:floorCleared', { floor: 2 });
    unbind();
    expect(useGameStore.getState().saveState.towerBest).toBe(2);
    expect(useGameStore.getState().saveState.commander.gold).toBeGreaterThan(0);
  });
});

describe('fight report', () => {
  const report = { isBoss: false, victory: true, seconds: 9, rows: [] };

  it('waits after a fight, opens on request, pauses the game and closes with Back', () => {
    const unbind = bindGameEvents();
    const pauses: boolean[] = [];
    const stop = EventBus.on('game:pauseChanged', ({ paused }) => pauses.push(paused));
    seed();
    EventBus.emit('combat:report', { report });
    expect(useGameStore.getState()).toMatchObject({ fightReport: report, reportOpen: false });
    useGameStore.getState().setReportOpen(true);
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().reportOpen).toBe(false);
    expect(pauses).toEqual([true, false]);
    EventBus.emit('combat:started', { campId: 'x', isBoss: false });
    expect(useGameStore.getState().fightReport).toBeNull();
    stop();
    unbind();
  });
});

describe('daily challenge', () => {
  const day = getDayKey(NOW);
  let unbind: () => void;
  beforeEach(() => {
    unbind = bindGameEvents();
  });
  afterEach(() => {
    unbind();
    useGameStore.setState({ runState: null, runEnded: null });
  });

  it("starts today's challenge once the first stage is beaten", () => {
    const started = vi.fn();
    const off = EventBus.on('game:resetStage', started);
    seed();
    useGameStore.getState().startChallenge(day);
    expect(started).not.toHaveBeenCalled();
    seed({ highestStageCleared: CHALLENGE_CONFIG.unlockStage });
    useGameStore.getState().startChallenge(day);
    const challenge = challengeFor(day, CHALLENGE_CONFIG);
    expect(started).toHaveBeenCalledWith({ stageId: challenge.stageId, tier: 0, challenge });
    off();
  });

  it('notes a freed region when the boss falls, so closing the game during the cheer loses nothing', () => {
    seed();
    const win = {
      victory: true, stageId: 'region_1', tier: 0, gold: 300, commanderExp: 0, campsCleared: 9, totalCamps: 9,
      region: { id: 'region_1', carry: { gold: 40, runLevel: 6, roster: [{ instanceId: 'a', definitionId: 'forest_ranger', star: 2, deployed: true }] } as never },
    };
    const before = useGameStore.getState().saveState.commander.gold;
    EventBus.emit('run:won', win);
    expect(useGameStore.getState().saveState.regions).toMatchObject({ at: 'region_2', wins: { region_1: 1 } });
    expect(useGameStore.getState().saveState.commander.gold).toBe(before + 300);
    EventBus.emit('run:ended', win);
    expect(useGameStore.getState().saveState.regions.wins).toEqual({ region_1: 1 });
    expect(useGameStore.getState().saveState.commander.gold).toBe(before + 300);
    expect(useGameStore.getState().runEnded).toMatchObject({ gold: 300 });
  });

  it('scores a finished try and leaves the campaign alone', () => {
    seed({ highestStageCleared: 1 });
    EventBus.emit('run:ended', {
      victory: true, stageId: 'stage_2', tier: 0, gold: 0, commanderExp: 380, campsCleared: 5, totalCamps: 5,
      challenge: { dayKey: day, score: 900 },
    });
    const { saveState, runEnded } = useGameStore.getState();
    expect(saveState.challenge).toMatchObject({ best: 900, tries: 1, won: true });
    expect(saveState.commander.gold).toBe(CHALLENGE_CONFIG.firstWinGold);
    expect(saveState.highestStageCleared).toBe(1);
    expect(runEnded?.commanderExp).toBe(0);
    expect(runEnded?.challenge).toMatchObject({ score: 900, isRecord: true });
  });

  it('plays a duel again and again without touching the challenge of the day', () => {
    const duel = { seed: 5, stageId: 'stage_1', ruleId: 'glass', target: 300 };
    const started = vi.fn();
    const off = EventBus.on('game:resetStage', started);
    seed({ highestStageCleared: 1 });
    useGameStore.getState().startDuel(duel);
    expect(started).toHaveBeenCalledWith({ stageId: 'stage_1', tier: 0, challenge: { dayKey: '', ...duel } });
    off();
    EventBus.emit('run:ended', {
      victory: true, stageId: 'stage_1', tier: 0, gold: 50, commanderExp: 90, campsCleared: 4, totalCamps: 4,
      challenge: { dayKey: '', score: 700, duel },
    });
    const { saveState, runEnded } = useGameStore.getState();
    expect(saveState.duels).toEqual([{ ...duel, best: 700, tries: 1 }]);
    expect(saveState.challenge.tries).toBe(0);
    expect(saveState.commander.gold).toBe(0);
    expect(runEnded).toMatchObject({ gold: 0, commanderExp: 0 });
  });

  it('writes every finished run in the history', () => {
    seed({ highestStageCleared: 1 });
    const roster = [{ instanceId: 'a', definitionId: 'frost_fox', star: 2 as const, deployed: true }];
    useGameStore.setState({ runState: { commanderId: 'knight', roster } as unknown as RunState });
    EventBus.emit('run:ended', { victory: true, stageId: 'stage_1', tier: 0, gold: 5, commanderExp: 9, campsCleared: 4, totalCamps: 4 });
    const { history, tally } = useGameStore.getState().saveState;
    expect(history).toMatchObject([{ kind: 'stage', victory: true, commanderId: 'knight', units: [{ id: 'frost_fox', star: 2 }] }]);
    expect(tally).toEqual({ runs: { knight: 1 }, wins: { knight: 1 }, units: { frost_fox: 1 } });
  });

  it('does not make a stage easier after a lost challenge', () => {
    seed({ highestStageCleared: 1 });
    EventBus.emit('run:ended', {
      victory: false, stageId: 'stage_1', tier: 0, gold: 0, commanderExp: 0, campsCleared: 1, totalCamps: 4,
      challenge: { dayKey: day, score: 100 },
    });
    expect(useGameStore.getState().saveState.losses).toEqual({});
  });
});

describe('achievements', () => {
  let unbind: () => void;
  beforeEach(() => {
    unbind = bindGameEvents();
  });
  afterEach(() => {
    unbind();
    useGameStore.setState({ runState: null, runEnded: null });
  });

  it('counts deeds and feats, and announces a finished one', () => {
    seed({ tutorialDone: true });
    EventBus.emit('combat:ended', { campId: 'x', victory: true, isBoss: true, fallen: 0, squadSize: 5 });
    const { saveState, toasts } = useGameStore.getState();
    expect(saveState.stats).toMatchObject({ bossesBeaten: 1, flawlessBosses: 1 });
    expect(saveState.stats['smallSquadBosses']).toBeUndefined();
    expect(toasts.some((toast) => toast.text.includes('Khởi Đầu Rực Rỡ'))).toBe(true);
  });

  it('remembers with whom a stage was won', () => {
    seed();
    useGameStore.setState({ runState: { ...makeRun(['forest_ranger']), commanderId: 'grove' } });
    EventBus.emit('stage:completed', { stageId: 'stage_1', tier: 0, goldEarned: 1, expEarned: 1 });
    expect(useGameStore.getState().saveState.stats).toEqual({ win_grove: 1 });
  });

  it('counts a won challenge once a day', () => {
    seed({ highestStageCleared: 1 });
    const win = { victory: true, stageId: 'stage_1', tier: 0, gold: 0, commanderExp: 0, campsCleared: 4, totalCamps: 4, challenge: { dayKey: getDayKey(NOW), score: 900 } };
    EventBus.emit('run:ended', win);
    EventBus.emit('run:ended', win);
    expect(useGameStore.getState().saveState.stats['challengesWon']).toBe(1);
  });

  it('gives gold and an outfit that can then be worn', () => {
    seed({ towerBest: 10 });
    useGameStore.getState().chooseOutfit('knight', 'jade');
    expect(useGameStore.getState().saveState.outfits).toEqual({});
    useGameStore.getState().claimAchievement('tower_10');
    useGameStore.getState().chooseOutfit('knight', 'jade');
    expect(useGameStore.getState().saveState.outfits).toEqual({ knight: 'jade' });
    expect(useGameStore.getState().saveState.commander.gold).toBeGreaterThan(0);
  });
});
