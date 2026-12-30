import { describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { beatenBosses, dodgeStep, recordVillain, villainArchetype, villainMoves } from '../core/villain';
import type { UnitEffectiveStats } from '../core/types';
import { ENEMY_MAP, STAGES, VILLAIN_CONFIG as C, vi } from '../data';

const fighter = (patch: Partial<UnitEffectiveStats> = {}) => ({ hp: 1000, atk: 100, def: 0, attackSpeed: 1, range: 80, critChancePct: 0, critDamagePct: 150, damageReductionPct: 0, skillPowerPct: 0, ...patch }) as UnitEffectiveStats;
const save = (patch = {}) => ({ ...createDefaultSaveState(0), ...patch });

describe('playing the boss', () => {
  it('lends out only bosses that were beaten', () => {
    expect(beatenBosses(save(), STAGES)).toEqual([]);
    expect(beatenBosses(save({ highestStageCleared: 2 }), STAGES)).toEqual(['boss_mist_treant', 'boss_ruin_warden']);
  });

  it('gives every boss a slam and up to three different moves of its own, each with a name', () => {
    for (const id of beatenBosses(save({ highestStageCleared: 99 }), STAGES)) {
      const moves = villainMoves(ENEMY_MAP[id]!, C);
      const kinds = moves.map(({ kind }) => kind);
      expect(kinds[0], id).toBe('slam');
      expect(kinds.length, id).toBeGreaterThanOrEqual(3);
      expect(kinds.length, id).toBeLessThanOrEqual(4);
      expect(new Set(kinds).size, id).toBe(kinds.length);
      for (const { kind, cooldownSec } of moves) {
        expect(cooldownSec, kind).toBeGreaterThan(2);
        expect(vi).toHaveProperty([`villain.move.${kind}`]);
      }
    }
  });

  it('makes any boss a match for any squad', () => {
    const boss = ENEMY_MAP.boss_mist_treant!;
    const small = villainArchetype(boss, [fighter()], 0, C);
    const big = villainArchetype(boss, [fighter(), fighter()], 0, C);
    expect(big.hp / small.hp).toBeCloseTo(2, 2);
    expect(villainArchetype(boss, [fighter({ hp: 3000 })], 0, C).atk).toBeGreaterThan(small.atk * 2.5);
    expect(villainArchetype(boss, [fighter({ skillPowerPct: 50 })], 0, C).hp / small.hp).toBeCloseTo(1.5, 2);
    expect(villainArchetype({ ...boss, def: boss.def + 100 }, [fighter()], 0, C).hp).toBeLessThan(small.hp);
    expect(villainArchetype(boss, [fighter({ def: 100 })], 0, C).atk).toBeCloseTo(small.atk * 2, -1);
  });

  it('gets harder with every win, up to a limit', () => {
    const at = (wins: number) => villainArchetype(ENEMY_MAP.boss_mist_treant!, [fighter()], wins, C).hp;
    expect(at(1)).toBeLessThan(at(0));
    expect(at(500)).toBe(at(C.maxWinsCounted));
  });

  it('keeps their Commander away from the boss and inside the field', () => {
    const field = { width: 1000, height: 1000 };
    const step = dodgeStep({ x: 500, y: 500 }, { x: 500, y: 420 }, { x: 500, y: 520 }, field, 0, C);
    expect(step.y).toBeGreaterThan(0);
    expect(Math.hypot(step.x, step.y)).toBeLessThanOrEqual(1.0001);
    const cornered = dodgeStep({ x: 20, y: 500 }, { x: 120, y: 500 }, { x: 500, y: 500 }, field, 0, C);
    expect(cornered.x).toBeGreaterThanOrEqual(0);
  });

  it('pays less for every further win with the same boss and nothing for a defeat', () => {
    const lost = recordVillain(save(), 'boss_mist_treant', false, C);
    expect(lost).toMatchObject({ gems: 0, saveState: { villain: { wins: {} } } });
    const first = recordVillain(save(), 'boss_mist_treant', true, C);
    expect(first.gems).toBe(C.prizes[0]);
    expect(first.saveState.commander.gold).toBe(save().commander.gold + C.prizes[0]!);
    const second = recordVillain(first.saveState, 'boss_mist_treant', true, C);
    expect(second.gems).toBe(C.prizes[1]);
    const often = save({ villain: { wins: { boss_mist_treant: 60 } } });
    expect(recordVillain(often, 'boss_mist_treant', true, C).gems).toBe(C.prizes.at(-1));
  });

  it('survives saving, and ignores nonsense', () => {
    expect(migrateSaveState({ ...save(), villain: { wins: { boss_kraken: 3, boss_mist_treant: -4, x: 'a' } } }).villain).toEqual({ wins: { boss_kraken: 3 } });
    expect(migrateSaveState({ ...save(), villain: undefined }).villain).toEqual({ wins: {} });
  });
});
