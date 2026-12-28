import { describe, expect, it } from 'vitest';
import { carriedRun, continueRun, daysLeft, journeyFor, journeyOf, recordLeg, weekKeyOf } from '../core/journey';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { RunState } from '../core/types';
import { CHALLENGE_CONFIG, JOURNEY_CONFIG, RUN_CONTENT, STAGE_MAP, t } from '../data';

const week = '2026-12-28';
const journey = journeyFor(week, JOURNEY_CONFIG, CHALLENGE_CONFIG);
const run = {
  stageId: 'stage_1',
  commanderId: 'knight',
  gold: 12,
  runLevel: 6,
  runExp: 9,
  maxSquadSlots: 5,
  roster: [{ instanceId: 'a', definitionId: 'iron_vanguard', star: 2, deployed: true }],
  gearBag: [],
  relics: ['winter_crown'].filter((id) => RUN_CONTENT.relics.has(id)),
  shop: { slots: [], rerollCost: 1 },
  skillLevels: { rally_heal: 2 },
  squadBuffs: { atkPct: 20 },
  draftPickCounts: { x: 1 },
  clearedCampIds: ['s1_camp_1'],
  bossDefeated: true,
} as unknown as RunState;

describe('the journey of the week', () => {
  it('lasts from Monday to Sunday', () => {
    expect(weekKeyOf('2026-12-28')).toBe('2026-12-28');
    expect(weekKeyOf('2027-01-03')).toBe('2026-12-28');
    expect(weekKeyOf('2027-01-04')).toBe('2027-01-04');
    expect([daysLeft('2026-12-28'), daysLeft('2027-01-03')]).toEqual([7, 1]);
  });

  it('is the same for everyone and visits three different places', () => {
    expect(journeyFor(week, JOURNEY_CONFIG, CHALLENGE_CONFIG)).toEqual(journey);
    expect(new Set(journey.legs.map(({ stageId }) => stageId)).size).toBe(JOURNEY_CONFIG.legs.length);
    for (const { stageId } of journey.legs) expect(STAGE_MAP[stageId]).toBeDefined();
  });

  it('has another rule every week, and each comes up', () => {
    const rules = Array.from({ length: 20 }, (_, i) => journeyFor(weekKeyOf(new Date(Date.UTC(2027, 0, 4 + i * 7)).toISOString().slice(0, 10)), JOURNEY_CONFIG, CHALLENGE_CONFIG).ruleId);
    for (let i = 1; i < rules.length; i += 1) expect(rules[i]).not.toBe(rules[i - 1]);
    expect(new Set(rules).size).toBe(JOURNEY_CONFIG.rules.length);
    for (const { id } of JOURNEY_CONFIG.rules) for (const key of ['name', 'desc']) expect(t(`journey.rule.${id}.${key}`)).not.toBe(`journey.rule.${id}.${key}`);
  });
});

describe('going on to the next place', () => {
  const start = createDefaultSaveState();
  const first = recordLeg(start, { weekKey: week, leg: 0 }, carriedRun(run, 30, 40, JOURNEY_CONFIG), JOURNEY_CONFIG);

  it('keeps the squad, what it wears and the wounds', () => {
    const { progress } = first;
    expect(progress).toMatchObject({ weekKey: week, leg: 1, won: 0 });
    expect(progress.carry).toMatchObject({ gold: 42, hpPct: 40 + JOURNEY_CONFIG.restPct });
    const fresh = { ...run, stageId: 'stage_2', roster: [], runLevel: 1, gold: 10, clearedCampIds: [], bossDefeated: false } as RunState;
    expect(continueRun(fresh, progress.carry!)).toMatchObject({ stageId: 'stage_2', roster: run.roster, runLevel: 6, gold: 42, relics: run.relics, clearedCampIds: [], bossDefeated: false });
  });

  it('never heals above full health', () => {
    expect(carriedRun(run, 0, 95, JOURNEY_CONFIG).hpPct).toBe(100);
  });

  it('pays each place once a week, and the whole way extra', () => {
    let save = first.saveState;
    expect(first.gold).toBe(JOURNEY_CONFIG.legs[0]!.gold);
    for (const leg of [1, 2]) save = recordLeg(save, { weekKey: week, leg }, carriedRun(run, 0, 50, JOURNEY_CONFIG), JOURNEY_CONFIG).saveState;
    expect(save.journey).toMatchObject({ leg: 0, won: 1, carry: null });
    expect(save.stats['journeysWon']).toBe(1);
    const paid = JOURNEY_CONFIG.legs.reduce((sum, { gold }) => sum + gold, 0);
    expect(save.commander.gold).toBe(paid);
    const again = recordLeg(save, { weekKey: week, leg: 0 }, carriedRun(run, 0, 50, JOURNEY_CONFIG), JOURNEY_CONFIG);
    expect(again.gold).toBe(0);
    expect(again.saveState.stats['journeysWon']).toBe(1);
  });

  it('starts over when a new week begins', () => {
    expect(journeyOf(first.saveState, '2027-01-04')).toEqual({ weekKey: '2027-01-04', leg: 0, paid: 0, won: 0, carry: null });
    expect(journeyOf(first.saveState, week).leg).toBe(1);
  });

  it('survives a reload, and drops a squad this version does not know', () => {
    const back = migrateSaveState(JSON.parse(JSON.stringify(first.saveState)));
    expect(back.journey).toEqual(first.saveState.journey);
    expect(migrateSaveState({ journey: { weekKey: week, leg: 2, carry: { roster: 3 } } }).journey).toMatchObject({ leg: 0, carry: null });
  });
});
