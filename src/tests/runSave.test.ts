import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFogGrid, getFogExploredPercent, packFog, revealFogAtWorldPos, unpackFog } from '../core/fog';
import { RunStorage, hasRunProgress, parseRunSnapshot } from '../core/runSave';
import type { RunSnapshot, StorageLike } from '../core/types';
import { RUN_CONTENT } from '../data';
import { EventBus } from '../game/EventBus';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

vi.hoisted(() => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  });
});

function memory(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

function snapshot(change: Partial<RunSnapshot['runState']> = {}): RunSnapshot {
  return {
    version: 1,
    seed: 42,
    runState: {
      stageId: 'stage_2',
      commanderId: 'grove',
      tier: 1,
      gold: 31,
      runLevel: 3,
      runExp: 12,
      maxSquadSlots: 4,
      roster: [{ instanceId: 'a', definitionId: 'forest_ranger', star: 2, deployed: true, gridCol: 1, gridRow: 2 }],
      gearBag: [],
      relics: ['war_horn'],
      shop: { slots: [], rerollCost: 2 },
      skillLevels: {},
      squadBuffs: {},
      draftPickCounts: {},
      clearedCampIds: ['s2_camp_1'],
      openedChestIds: [],
      resolvedEventIds: [],
      bossDefeated: false,
      ...change,
    },
    commander: { x: 100, y: 200, hpPct: 60 },
    unitHp: { a: 40 },
    fog: '3,2',
    loot: [{ kind: 'gold', x: 1, y: 2, amount: 6 }],
    pendingRelics: 1,
    pendingDraftLevels: 0,
    phoenixUsed: false,
    nextUnitSeq: 9,
    shrines: { s2_shrine_1: 12 },
  };
}

describe('run snapshot', () => {
  it('comes back from storage unchanged', () => {
    const storage = new RunStorage(memory());
    storage.save(snapshot());
    expect(storage.load(RUN_CONTENT)).toEqual(snapshot());
    storage.save(null);
    expect(storage.load(RUN_CONTENT)).toBeNull();
  });

  it('is refused when broken or made for content that no longer exists', () => {
    const parse = (value: unknown) => parseRunSnapshot(JSON.stringify(value), RUN_CONTENT);
    expect(parseRunSnapshot('{oops', RUN_CONTENT)).toBeNull();
    expect(parse({ ...snapshot(), version: 0 })).toBeNull();
    expect(parse({ ...snapshot(), commander: null })).toBeNull();
    expect(parse(snapshot({ stageId: 'gone' }))).toBeNull();
    expect(parse(snapshot({ relics: ['gone'] }))).toBeNull();
    expect(parse(snapshot({ clearedCampIds: ['gone'] }))).toBeNull();
    expect(parse(snapshot({ roster: [] }))).toBeNull();
  });

  it('never resumes in the middle of a tower fight', () => {
    const tower = { floor: 4, bossId: null, fighting: true, bestBefore: 2, gold: 0, exp: 0 };
    const back = parseRunSnapshot(JSON.stringify(snapshot({ stageId: 'tower', clearedCampIds: [], tower })), RUN_CONTENT);
    expect(back?.runState.tower).toEqual({ ...tower, fighting: false });
  });

  it('is worth offering only once something has happened', () => {
    expect(hasRunProgress(snapshot())).toBe(true);
    const fresh = { clearedCampIds: [], runLevel: 1, runExp: 0, openedChestIds: [], resolvedEventIds: [] };
    expect(hasRunProgress(snapshot(fresh))).toBe(false);
    const tower = { floor: 2, bossId: null, fighting: false, bestBefore: 0, gold: 0, exp: 0 };
    expect(hasRunProgress(snapshot({ ...fresh, tower }))).toBe(true);
  });
});

describe('packed fog', () => {
  it('restores every explored tile', () => {
    const grid = createFogGrid(960, 960, 48);
    revealFogAtWorldPos(grid, 100, 100, 3);
    revealFogAtWorldPos(grid, 700, 500, 3);
    const copy = createFogGrid(960, 960, 48);
    unpackFog(copy, packFog(grid));
    expect(getFogExploredPercent(copy)).toBe(getFogExploredPercent(grid));
    expect(Array.from(copy.tiles, (tile) => tile > 0)).toEqual(Array.from(grid.tiles, (tile) => tile > 0));
  });

  it('ignores text that does not fit the map', () => {
    const grid = createFogGrid(96, 96, 48);
    unpackFog(grid, '0,900,x');
    expect(getFogExploredPercent(grid)).toBe(0);
  });
});

describe('unfinished run in the store', () => {
  afterEach(() => useGameStore.setState({ resumeOffer: null }));

  it('is offered once at the start, and pauses the game until answered', () => {
    const stop = bindGameEvents();
    let paused = false;
    const off = EventBus.on('game:pauseChanged', (event) => (paused = event.paused));
    EventBus.emit('run:checkpoint', { snapshot: snapshot() });
    expect(useGameStore.getState().takeSavedRun()?.seed).toBe(42);
    expect(useGameStore.getState().resumeOffer?.stageId).toBe('stage_2');
    expect(paused).toBe(true);
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().resumeOffer).toBeNull();
    expect(paused).toBe(false);
    EventBus.emit('run:checkpoint', { snapshot: null });
    expect(useGameStore.getState().takeSavedRun()).toBeNull();
    off();
    stop();
  });
});
