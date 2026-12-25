import { describe, expect, it } from 'vitest';
import { canAffordChoice, resolveEventChoice } from '../core/worldEvents';
import type { WorldEventChoice } from '../core/types';
import { WORLD_EVENTS, vi } from '../data';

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

describe('world event data', () => {
  it('has text for everything and always offers a way out', () => {
    const texts = vi as Record<string, string>;
    expect(new Set(WORLD_EVENTS.map((e) => e.id)).size).toBe(WORLD_EVENTS.length);
    for (const event of WORLD_EVENTS) {
      expect(texts[event.nameKey], event.nameKey).toBeTruthy();
      expect(texts[event.descriptionKey], event.descriptionKey).toBeTruthy();
      for (const c of event.choices) expect(texts[c.labelKey], c.labelKey).toBeTruthy();
      expect(event.choices.some((c) => c.leaves || (!c.goldCost && !c.hpCostPct))).toBe(true);
    }
  });
});
