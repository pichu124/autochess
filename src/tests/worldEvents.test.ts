import { describe, expect, it } from 'vitest';
import { arriveFollowUps, canAffordChoice, offeredEvents, resolveEventChoice } from '../core/worldEvents';
import type { WorldEventChoice } from '../core/types';
import { recruitUnit } from '../core/shop';
import { CAMPFIRE_CONFIG, ENEMY_MAP, SHOP_CONFIG, UNIT_MAP, UNITS, WORLD_EVENTS, WORLD_EVENT_MAP, vi } from '../data';

const choice = (overrides: Partial<WorldEventChoice>): WorldEventChoice => ({
  id: 'x',
  labelKey: 'x',
  ...overrides,
});

describe('world event choices', () => {
  it('needs enough run gold', () => {
    expect(canAffordChoice(choice({ goldCost: 30 }), 29)).toBe(false);
    expect(canAffordChoice(choice({ goldCost: 30 }), 30)).toBe(true);
    expect(canAffordChoice(choice({}), 0)).toBe(true);
  });

  it('refuses a blood price that would kill the Commander', () => {
    expect(canAffordChoice(choice({ hpCostPct: 30 }), 0, 30)).toBe(false);
    expect(canAffordChoice(choice({ hpCostPct: 30 }), 0, 31)).toBe(true);
  });

  it('charges the cost and pays the reward', () => {
    const outcome = resolveEventChoice(
      choice({ goldCost: 30, hpCostPct: 20, reward: { exp: 60, healPct: 10 } }),
      () => 0,
    );
    expect(outcome).toEqual({
      success: true,
      goldDelta: -30,
      hpCostPct: 20,
      reward: { exp: 60, healPct: 10 },
    });
  });

  it('gives the penalty instead of the reward when a gamble fails', () => {
    const gamble = choice({ successPct: 50, reward: { gold: 100 }, failHpCostPct: 35 });
    expect(resolveEventChoice(gamble, () => 0.49)).toMatchObject({ success: true, hpCostPct: 0, goldDelta: 100 });
    expect(resolveEventChoice(gamble, () => 0.5)).toMatchObject({ success: false, hpCostPct: 35, goldDelta: 0, reward: {} });
  });
});

describe('events that lead to others', () => {
  const later = [
    { id: 'a', eventId: 'merchant_returns', dueAtCamps: 2 },
    { id: 'b', eventId: 'wolf_mother', dueAtCamps: 3 },
  ];

  it('come once enough camps have fallen, and then stay where they came', () => {
    const early = arriveFollowUps(later, 1, { x: 5, y: 6 });
    expect(early.arrived).toEqual([]);
    expect(early.followUps).toEqual(later);

    const due = arriveFollowUps(later, 2, { x: 5, y: 6 });
    expect(due.arrived).toEqual([{ id: 'a', eventId: 'merchant_returns', x: 5, y: 6 }]);
    expect(arriveFollowUps(due.followUps, 2, { x: 9, y: 9 }).arrived).toEqual([]);
  });

  it('come side by side when two are due at once', () => {
    const { arrived } = arriveFollowUps(later, 9, { x: 100, y: 0 });
    expect(arrived).toHaveLength(2);
    expect(arrived[0]!.x).not.toBe(arrived[1]!.x);
  });

  it('are never found by chance, and always follow from some choice or the way itself', () => {
    const offered = offeredEvents(WORLD_EVENTS);
    const promised = WORLD_EVENTS.flatMap(({ choices }) => choices.flatMap(({ reward }) => reward?.followUp?.eventId ?? [])).concat(CAMPFIRE_CONFIG.eventId);
    for (const id of promised) {
      expect(WORLD_EVENT_MAP[id], id).toBeDefined();
      expect(offered.some((event) => event.id === id), id).toBe(false);
    }
    expect(new Set(promised).size + offered.length).toBe(WORLD_EVENTS.length);
    expect(offered.length).toBeGreaterThanOrEqual(14);
  });
});

describe('a unit that joins for free', () => {
  const ids = () => 'new';
  const bench = (n: number, definitionId: string) =>
    Array.from({ length: n }, (_, i) => ({ instanceId: `u${i}`, definitionId, star: 1 as const, deployed: false }));

  it('goes to the bench, or merges with two like it', () => {
    const joined = recruitUnit([], 'frost_fox', UNIT_MAP, SHOP_CONFIG, ids);
    expect(joined?.roster).toMatchObject([{ definitionId: 'frost_fox', star: 1 }]);
    const merged = recruitUnit(bench(2, 'frost_fox'), 'frost_fox', UNIT_MAP, SHOP_CONFIG, ids);
    expect(merged?.roster).toMatchObject([{ star: 2 }]);
  });

  it('finds no room on a full bench', () => {
    expect(recruitUnit(bench(SHOP_CONFIG.benchCapacity, 'void_acolyte'), 'frost_fox', UNIT_MAP, SHOP_CONFIG, ids)).toBeNull();
  });
});

describe('world event data', () => {
  it('names enemies and unit costs that exist', () => {
    for (const { choices } of WORLD_EVENTS) {
      for (const { fight, reward, successPct } of choices) {
        for (const { archetypeId } of fight ?? []) expect(ENEMY_MAP).toHaveProperty([archetypeId]);
        if (reward?.unitCost) expect(UNITS.some(({ cost }) => cost === reward.unitCost)).toBe(true);
        // Winning the fight is the gamble.
        if (fight) expect(successPct).toBeUndefined();
      }
    }
  });

  it('has text for everything and always offers a way out', () => {
    const texts = vi as Record<string, string>;
    expect(new Set(WORLD_EVENTS.map((e) => e.id)).size).toBe(WORLD_EVENTS.length);
    for (const event of WORLD_EVENTS) {
      expect(texts[event.nameKey], event.nameKey).toBeTruthy();
      expect(texts[event.descriptionKey], event.descriptionKey).toBeTruthy();
      for (const c of event.choices) {
        expect(texts[c.labelKey], c.labelKey).toBeTruthy();
        if (c.resultKey) expect(texts[c.resultKey], c.resultKey).toBeTruthy();
      }
      expect(event.choices.some((c) => c.leaves || (!c.goldCost && !c.hpCostPct && !c.fight))).toBe(true);
    }
  });
});
