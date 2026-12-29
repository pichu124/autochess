import { describe, expect, it } from 'vitest';
import { freeCells, mirrorMove, pickReflected } from '../core/mirror';
import type { BossAbility, UnitInstance } from '../core/types';
import { COMMANDERS, ENEMY_MAP, MIRROR_CONFIG, SCOUTING_CONFIG, STAGE_MAP, t } from '../data';

const unit = (id: string, star: 1 | 2 | 3, col: number, row: number, deployed = true): UnitInstance => ({
  instanceId: id, definitionId: 'phoenix', star, deployed, gridCol: col, gridRow: row,
});

describe('the mirror castle', () => {
  it('reflects the strongest of the squad, each in its own place', () => {
    const squad = [unit('a', 1, 0, 0), unit('b', 3, 2, 2), unit('c', 2, 1, 1), unit('bench', 3, 3, 0, false)];
    expect(pickReflected(squad, 2).map(({ instanceId }) => instanceId)).toEqual(['b', 'c']);
    expect(pickReflected(squad, 9)).toHaveLength(3);
    expect(pickReflected([], 2)).toEqual([]);
  });

  it('puts the servants where nobody stands, shooters behind', () => {
    const taken = [{ col: 1, row: 0 }, { col: 2, row: 0 }];
    const cells = freeCells(taken, [false, false, false, true]);
    expect(cells.slice(0, 2).every(({ row }) => row === 0)).toBe(true);
    expect(cells[2]!.row).toBe(1);
    expect(cells[3]!.row).toBe(2);
    const all = [...taken, ...cells].map(({ col, row }) => `${col},${row}`);
    expect(new Set(all).size).toBe(all.length);
  });

  it('answers every skill of every Commander with a move', () => {
    for (const { skills } of COMMANDERS) {
      const seen = skills.map((_, turn) => mirrorMove(skills, turn, MIRROR_CONFIG));
      expect(seen.map(({ skillId }) => skillId)).toEqual(skills);
      expect(mirrorMove(skills, skills.length, MIRROR_CONFIG)).toEqual(seen[0]);
      for (const { ability } of seen) {
        expect(ability).toBeDefined();
        expect(ability.kind).not.toBe('mimic');
        expect(ability.telegraphSec).toBeGreaterThanOrEqual(0.7);
        if (ability.kind === 'summon') expect(ENEMY_MAP[ability.archetypeId]).toBeDefined();
      }
      expect(new Set(seen.map(({ ability }) => ability.kind)).size).toBeGreaterThanOrEqual(3);
    }
  });

  it('has reflections in every camp, more of them further in, and a queen who mimics', () => {
    const { camps, boss } = STAGE_MAP['stage_7']!;
    const counts = camps.map(({ mirror = 0 }) => mirror);
    expect(counts.every((count) => count > 0)).toBe(true);
    expect([...counts].sort((a, b) => a - b)).toEqual(counts);
    const abilities: BossAbility[] = ENEMY_MAP[boss.archetypeId]!.bossConfig!.phases!.flatMap((phase) => phase.abilities);
    expect(abilities.some(({ kind }) => kind === 'mimic')).toBe(true);
    for (const id of ['mimic', 'mend'] as const) {
      expect(t(SCOUTING_CONFIG.dangers[id].tipKey)).not.toBe(SCOUTING_CONFIG.dangers[id].tipKey);
    }
  });
});
