import { describe, expect, it } from 'vitest';
import { allowedUnits, challengeFor, challengeRule, challengeScore, challengeStage, recordChallenge, starterUnits } from '../core/challenge';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { CHALLENGE_CONFIG as C, PROGRESSION_CONFIG, STAGE_MAP, UNITS, vi } from '../data';

describe('daily challenge', () => {
  it('is the same for everyone on one day', () => {
    expect(challengeFor('2026-12-28', C)).toEqual(challengeFor('2026-12-28', C));
  });

  it('changes from day to day and uses every rule and stage', () => {
    const days = Array.from({ length: 120 }, (_, i) => challengeFor(`2027-0${1 + Math.floor(i / 28)}-${String((i % 28) + 1).padStart(2, '0')}`, C));
    expect(new Set(days.map((d) => d.seed)).size).toBeGreaterThan(100);
    expect(new Set(days.map((d) => d.ruleId)).size).toBe(C.rules.length);
    expect(new Set(days.map((d) => d.stageId)).size).toBe(C.stages.length);
  });

  it('does not repeat the rule of the day before', () => {
    for (let day = 1; day < 28; day += 1) {
      const [a, b] = [day, day + 1].map((d) => challengeFor(`2027-03-${String(d).padStart(2, '0')}`, C).ruleId);
      expect(a).not.toBe(b);
    }
  });

  it('decides the strength of every stage itself', () => {
    for (const { id, statScale } of C.stages) {
      const stage = challengeStage(STAGE_MAP[id]!, C);
      expect([stage.enemyStatScale, stage.campRamp, stage.bossStatMult]).toEqual([statScale, C.campRamp, C.bossStatMult]);
    }
  });

  it('limits who can be bought, and never to nobody', () => {
    for (const rule of C.rules) {
      const units = allowedUnits(UNITS, rule);
      expect(units.length, rule.id).toBeGreaterThanOrEqual(4);
      const starters = starterUnits(PROGRESSION_CONFIG.starterUnits, UNITS, rule);
      expect(starters).toHaveLength(Math.min(3, rule.maxSlots ?? 3));
      for (const id of starters) expect(units.some((unit) => unit.id === id)).toBe(true);
    }
    const cheap = allowedUnits(UNITS, { ...C.rules[0]!, maxUnitCost: 1, classes: undefined });
    expect(cheap.every((unit) => unit.cost === 1)).toBe(true);
    expect(starterUnits(PROGRESSION_CONFIG.starterUnits, UNITS, null)).toEqual(PROGRESSION_CONFIG.starterUnits);
  });

  it('scores progress, health and speed', () => {
    const base = { camps: 3, victory: false, hpPct: 0, seconds: 100 };
    const lost = challengeScore(base, C.score);
    expect(lost).toBe(3 * C.score.camp);
    const won = challengeScore({ ...base, victory: true, hpPct: 50 }, C.score);
    expect(won).toBeGreaterThan(lost + C.score.boss);
    expect(challengeScore({ ...base, victory: true, hpPct: 50, seconds: 50 }, C.score)).toBeGreaterThan(won);
    expect(challengeScore({ ...base, victory: true, seconds: 99999 }, C.score)).toBe(3 * C.score.camp + C.score.boss);
  });

  it('keeps the best score of the day and of all time', () => {
    let save = createDefaultSaveState(1);
    save = recordChallenge(save, '2026-12-28', 500, false, C).saveState;
    expect(save.challenge).toEqual({ dayKey: '2026-12-28', best: 500, tries: 1, won: false, bestEver: 500 });
    save = recordChallenge(save, '2026-12-28', 300, false, C).saveState;
    expect(save.challenge).toMatchObject({ best: 500, tries: 2 });
    save = recordChallenge(save, '2026-12-29', 200, false, C).saveState;
    expect(save.challenge).toEqual({ dayKey: '2026-12-29', best: 200, tries: 1, won: false, bestEver: 500 });
  });

  it('counts a run finished after midnight for its own day only', () => {
    const today = recordChallenge(createDefaultSaveState(1), '2026-12-29', 200, false, C).saveState;
    expect(recordChallenge(today, '2026-12-28', 900, false, C).saveState.challenge).toMatchObject({ dayKey: '2026-12-29', best: 200, bestEver: 900 });
  });

  it('pays for the first win of the day only', () => {
    const first = recordChallenge(createDefaultSaveState(1), '2026-12-28', 900, true, C);
    expect(first.gold).toBe(C.firstWinGold);
    expect(first.saveState.commander.gold).toBe(C.firstWinGold);
    const again = recordChallenge(first.saveState, '2026-12-28', 950, true, C);
    expect(again.gold).toBe(0);
    expect(again.isRecord).toBe(true);
  });

  it('survives saving', () => {
    const save = recordChallenge(createDefaultSaveState(1), '2026-12-28', 900, true, C).saveState;
    expect(migrateSaveState(JSON.parse(JSON.stringify(save)), 1).challenge).toEqual(save.challenge);
    expect(migrateSaveState({ ...save, challenge: 'x' }, 1).challenge).toEqual(createDefaultSaveState(1).challenge);
  });

  it('explains every rule', () => {
    for (const { id } of C.rules) {
      expect(challengeRule(id, C)?.id).toBe(id);
      expect(vi).toHaveProperty([`challenge.rule.${id}.name`]);
      expect(vi).toHaveProperty([`challenge.rule.${id}.desc`]);
    }
  });
});
