import type { FollowUp, WorldEventChoice, WorldEventDefinition, WorldEventOutcome, WorldEventPoint } from './types';

const SIDE_BY_SIDE = 110;

/** A choice needs its gold, and enough health that paying in blood leaves the Commander alive. */
export function canAffordChoice(choice: WorldEventChoice, gold: number, hpPct = 100): boolean {
  return gold >= (choice.goldCost ?? 0) && hpPct > (choice.hpCostPct ?? 0);
}

/** Works out what a choice costs and pays. Gambles roll `successPct` once. */
export function resolveEventChoice(
  choice: WorldEventChoice,
  rng: () => number = Math.random,
): WorldEventOutcome {
  const success = choice.successPct === undefined || rng() * 100 < choice.successPct;
  const { gold = 0, ...reward } = success ? (choice.reward ?? {}) : {};
  return {
    success,
    goldDelta: gold - (choice.goldCost ?? 0),
    hpCostPct: (choice.hpCostPct ?? 0) + (success ? 0 : (choice.failHpCostPct ?? 0)),
    reward,
  };
}

/** Those a player may come across; the others only follow from a choice. */
export function offeredEvents(events: readonly WorldEventDefinition[]): WorldEventDefinition[] {
  return events.filter(({ weight }) => weight > 0);
}

/** Gives a place to every promised event that is due and has none yet. */
export function arriveFollowUps(
  followUps: readonly FollowUp[],
  campsCleared: number,
  near: { x: number; y: number },
): { followUps: FollowUp[]; arrived: WorldEventPoint[] } {
  const arrived: WorldEventPoint[] = [];
  const next = followUps.map((entry) => {
    if (entry.at || entry.dueAtCamps > campsCleared) return entry;
    const at = { x: near.x + arrived.length * SIDE_BY_SIDE, y: near.y };
    arrived.push({ id: entry.id, eventId: entry.eventId, ...at });
    return { ...entry, at };
  });
  return { followUps: next, arrived };
}
