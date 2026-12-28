import { describe, expect, it } from 'vitest';
import { favouriteUnits, recordRun, runRecord, winRates } from '../core/history';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { RunRecord } from '../core/types';
import { PROGRESSION_CONFIG } from '../data';

const KEPT = PROGRESSION_CONFIG.historyKept;
const run = (change: Partial<RunRecord> = {}): RunRecord => ({
  at: 1000,
  kind: 'stage',
  stageId: 'stage_1',
  tier: 0,
  victory: true,
  commanderId: 'knight',
  result: 4,
  total: 4,
  units: [{ id: 'iron_vanguard', star: 2 }],
  ...change,
});

describe('history of runs', () => {
  it('is written from the end of a run', () => {
    const runState = {
      commanderId: 'mage',
      roster: [
        { instanceId: 'a', definitionId: 'frost_fox', star: 1 as const, deployed: true },
        { instanceId: 'b', definitionId: 'ice_bear', star: 3 as const, deployed: true },
        { instanceId: 'c', definitionId: 'mush_shaman', star: 3 as const, deployed: false },
      ],
    };
    const summary = { victory: false, stageId: 'stage_2', tier: 1, campsCleared: 3, totalCamps: 6 };
    const base = { at: 5, stageId: 'stage_2', tier: 1, victory: false, commanderId: 'mage', units: [{ id: 'ice_bear', star: 3 }, { id: 'frost_fox', star: 1 }] };
    expect(runRecord(runState, summary, 5)).toEqual({ ...base, kind: 'stage', result: 3, total: 6 });
    expect(runRecord(runState, { ...summary, challenge: { dayKey: '2026-12-28', score: 640 } }, 5)).toEqual({ ...base, kind: 'challenge', result: 640, total: 0 });
    expect(runRecord(runState, { ...summary, challenge: { dayKey: '', score: 640 } }, 5)).toEqual({ ...base, kind: 'duel', result: 640, total: 0 });
    expect(runRecord({ ...runState, tower: { floor: 8 } }, summary, 5)).toEqual({ ...base, kind: 'tower', result: 7, total: 0 });
  });

  it('keeps the newest runs but counts all of them', () => {
    let save = createDefaultSaveState();
    for (let at = 1; at <= KEPT + 5; at++) save = recordRun(save, run({ at }), KEPT);
    expect(save.history.map(({ at }) => at)).toEqual(Array.from({ length: KEPT }, (_, i) => KEPT + 5 - i));
    expect(winRates(save)).toEqual({ knight: { runs: KEPT + 5, wins: KEPT + 5 } });
  });

  it('counts wins per Commander, leaving out the tower nobody can win', () => {
    let save = createDefaultSaveState();
    save = recordRun(save, run(), KEPT);
    save = recordRun(save, run({ victory: false }), KEPT);
    save = recordRun(save, run({ commanderId: 'mage', kind: 'duel' }), KEPT);
    save = recordRun(save, run({ kind: 'tower', victory: false }), KEPT);
    expect(winRates(save)).toEqual({ knight: { runs: 2, wins: 1 }, mage: { runs: 1, wins: 1 } });
  });

  it('counts a unit once per run and puts the most used first', () => {
    let save = createDefaultSaveState();
    const twice = [{ id: 'frost_fox', star: 1 as const }, { id: 'frost_fox', star: 1 as const }];
    save = recordRun(save, run({ units: twice }), KEPT);
    save = recordRun(save, run(), KEPT);
    save = recordRun(save, run(), KEPT);
    expect(favouriteUnits(save, 5)).toEqual([{ id: 'iron_vanguard', runs: 2 }, { id: 'frost_fox', runs: 1 }]);
    expect(favouriteUnits(save, 1)).toHaveLength(1);
  });

  it('survives a reload, and drops what is damaged', () => {
    const save = recordRun(createDefaultSaveState(), run(), KEPT);
    const loaded = migrateSaveState(JSON.parse(JSON.stringify(save)));
    expect(loaded.history).toEqual(save.history);
    expect(loaded.tally).toEqual(save.tally);
    expect(migrateSaveState({ history: [3, { at: 1 }], tally: 'x' })).toMatchObject({ history: [], tally: { runs: {}, wins: {}, units: {} } });
  });
});
