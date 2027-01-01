import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isIdleWorthShowing } from '../core/idle';
import { afterSale } from '../core/sale';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { RunState, UnitInstance } from '../core/types';
import { IDLE_CONFIG, SHOP_CONFIG, UNIT_MAP, UNITS } from '../data';
import { EventBus } from '../game/EventBus';
import { useGameStore } from '../ui/store/useGameStore';

const unit = (instanceId: string, more: Partial<UnitInstance> = {}): UnitInstance => ({ instanceId, definitionId: UNITS[0]!.id, star: 1, deployed: true, ...more }) as UnitInstance;
const run = (roster: UnitInstance[]) => ({ gold: 5, roster, gearBag: ['a'], maxSquadSlots: 2 }) as unknown as RunState;

describe('a sale', () => {
  const before = run([unit('1', { star: 2, gear: ['g1', 'g2'] }), unit('2'), unit('3', { deployed: false })]);

  it('pays, brings the gear back and sends the next one in', () => {
    const { run: after, refund } = afterSale(before, '1', UNIT_MAP, SHOP_CONFIG)!;
    expect(refund).toBeGreaterThan(0);
    expect(after.gold).toBe(5 + refund);
    expect(after.gearBag).toEqual(['a', 'g1', 'g2']);
    expect(after.roster.map(({ instanceId, deployed }) => [instanceId, deployed])).toEqual([['2', true], ['3', true]]);
  });

  it('leaves the run it began with alone, and the last unit where it is', () => {
    const copy = structuredClone(before);
    afterSale(before, '1', UNIT_MAP, SHOP_CONFIG);
    expect(before).toEqual(copy);
    expect(afterSale(run([unit('1')]), '1', UNIT_MAP, SHOP_CONFIG)).toBeNull();
    expect(afterSale(before, 'nobody', UNIT_MAP, SHOP_CONFIG)).toBeNull();
  });
});

describe('taking a sale back', () => {
  const store = () => useGameStore.getState();
  const sold: string[] = [];
  let off = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    sold.length = 0;
    off = EventBus.on('shop:sellRequested', ({ unitId }) => void sold.push(unitId));
    useGameStore.setState({ shopOpen: true, pendingSale: null, runState: run([unit('1', { star: 2, gear: ['g1'] }), unit('2')]), combatStatus: { ...store().combatStatus, active: false } });
  });
  afterEach(() => {
    store().undoSale();
    off();
    vi.useRealTimers();
  });

  it('works for four seconds and then the sale is done once', () => {
    const before = store().runState;
    store().sellUnit('1');
    vi.advanceTimersByTime(3900);
    store().undoSale();
    vi.advanceTimersByTime(9000);
    expect(sold).toEqual([]);
    expect(store().runState).toBe(before);
    store().sellUnit('1');
    vi.advanceTimersByTime(4000);
    expect(sold).toEqual(['1']);
    expect(store().pendingSale).toBeNull();
  });

  it('ends with the next sale, and when the shop closes', () => {
    store().sellUnit('1');
    store().sellUnit('2');
    expect(sold).toEqual(['1']);
    store().undoSale();
    store().sellUnit('2');
    store().setShopOpen(false);
    expect(sold).toEqual(['1', '2']);
  });

  it('is not there during a fight', () => {
    useGameStore.setState({ combatStatus: { ...store().combatStatus, active: true } });
    store().sellUnit('1');
    expect(sold).toEqual(['1']);
    expect(store().pendingSale).toBeNull();
  });
});

describe('gains of the time away', () => {
  it('are only shown when they are worth a window', () => {
    const gains = { eligible: true, clampedMinutes: 60, gold: 10, commanderExp: 5, lootChests: 0 };
    expect(isIdleWorthShowing(gains, IDLE_CONFIG)).toBe(true);
    expect(isIdleWorthShowing({ ...gains, clampedMinutes: 9 }, IDLE_CONFIG)).toBe(false);
    expect(isIdleWorthShowing({ ...gains, gold: 0, commanderExp: 0 }, IDLE_CONFIG)).toBe(false);
    expect(isIdleWorthShowing({ ...gains, eligible: false }, IDLE_CONFIG)).toBe(false);
  });
});

describe('the mark on the four lands', () => {
  it('is there until one was visited, also for old saves', () => {
    expect(createDefaultSaveState().regionsSeen).toBe(false);
    const { regionsSeen: _, ...old } = createDefaultSaveState();
    expect(migrateSaveState(old).regionsSeen).toBe(false);
    expect(migrateSaveState({ ...old, regions: { at: 'valley', wins: { valley: 1 }, carry: {} } }).regionsSeen).toBe(true);
    expect(migrateSaveState({ ...old, regionsSeen: true }).regionsSeen).toBe(true);
  });
});
