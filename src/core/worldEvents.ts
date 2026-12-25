import type { WorldEventChoice, WorldEventOutcome } from './types';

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
