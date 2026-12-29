import type { RunRecord, RunState, SaveState } from './types';

interface RunSummary {
  victory: boolean;
  stageId: string;
  tier: number;
  campsCleared: number;
  totalCamps: number;
  challenge?: { dayKey: string; score: number };
}

export function runRecord(
  { commanderId, roster, tower, quick, workshop }: Pick<RunState, 'commanderId' | 'roster' | 'quick' | 'workshop'> & { tower?: { floor: number } },
  { victory, stageId, tier, campsCleared, totalCamps, challenge }: RunSummary,
  at: number,
): RunRecord {
  const units = roster
    .filter((unit) => unit.deployed)
    .map(({ definitionId, star }) => ({ id: definitionId, star }))
    .sort((a, b) => b.star - a.star);
  const base = { at, stageId, tier, victory, commanderId, units };
  if (tower) return { ...base, kind: 'tower', result: tower.floor - 1, total: 0 };
  if (challenge) return { ...base, kind: challenge.dayKey ? 'challenge' : 'duel', result: challenge.score, total: 0 };
  return { ...base, kind: quick ? 'quick' : workshop ? 'workshop' : 'stage', result: campsCleared, total: totalCamps };
}

const countUp = (counts: Record<string, number>, ids: Iterable<string>): Record<string, number> => {
  const next = { ...counts };
  for (const id of ids) next[id] = (next[id] ?? 0) + 1;
  return next;
};

/** The list is short, so totals are counted apart from it. */
export function recordRun(saveState: SaveState, run: RunRecord, kept: number): SaveState {
  const { runs, wins, units } = saveState.tally;
  // The tower only ends in defeat, which would spoil the share of wins.
  const isWinnable = run.kind !== 'tower';
  return {
    ...saveState,
    history: [run, ...saveState.history].slice(0, kept),
    tally: {
      runs: countUp(runs, isWinnable ? [run.commanderId] : []),
      wins: countUp(wins, isWinnable && run.victory ? [run.commanderId] : []),
      units: countUp(units, new Set(run.units.map(({ id }) => id))),
    },
  };
}

export function winRates({ tally }: Pick<SaveState, 'tally'>): Record<string, { runs: number; wins: number }> {
  return Object.fromEntries(Object.entries(tally.runs).map(([id, runs]) => [id, { runs, wins: tally.wins[id] ?? 0 }]));
}

export function favouriteUnits({ tally }: Pick<SaveState, 'tally'>, count: number): Array<{ id: string; runs: number }> {
  return Object.entries(tally.units)
    .map(([id, runs]) => ({ id, runs }))
    .sort((a, b) => b.runs - a.runs)
    .slice(0, count);
}
