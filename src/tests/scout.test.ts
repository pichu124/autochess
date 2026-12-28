import { describe, expect, it } from 'vitest';
import { countSpawns, dangersOf, fightPower, rateFight } from '../core/scout';
import { ENEMY_ARCHETYPES, ENEMY_MAP, SCOUTING_CONFIG, SYNERGY_MAP, vi } from '../data';

const fighter = (hp: number, atk: number) => ({ hp, atk, def: 0, attackSpeed: 1 });

describe('scouting a camp', () => {
  it('names the dangerous moves an enemy has', () => {
    expect(dangersOf(ENEMY_MAP['mist_slime']!)).toEqual([]);
    expect(dangersOf(ENEMY_MAP['spore_bomb']!)).toEqual(['exploder']);
    expect(dangersOf(ENEMY_MAP['moss_witch']!)).toEqual(['ranged', 'healer']);
    expect(dangersOf(ENEMY_MAP['gold_champion']!)).toEqual(['slam', 'charge']);
  });

  it('names a boss move once, though it comes back in a later phase', () => {
    const moves = dangersOf(ENEMY_MAP['boss_crystal_dragon']!);
    expect(new Set(moves).size).toBe(moves.length);
    expect(moves).toContain('eruption');
  });

  it('explains every danger there is, with classes that exist', () => {
    for (const enemy of ENEMY_ARCHETYPES) {
      for (const danger of dangersOf(enemy)) {
        const { nameKey, tipKey, counters } = SCOUTING_CONFIG.dangers[danger];
        expect(vi, danger).toHaveProperty([nameKey]);
        expect(vi, danger).toHaveProperty([tipKey]);
        for (const id of counters) expect(SYNERGY_MAP).toHaveProperty([id]);
      }
    }
  });

  it('adds up the same enemy from several groups, in order', () => {
    const groups = [{ archetypeId: 'a', count: 2 }, { archetypeId: 'b', count: 1 }, { archetypeId: 'a', count: 1 }];
    expect(countSpawns(groups)).toEqual([{ archetypeId: 'a', count: 3 }, { archetypeId: 'b', count: 1 }]);
  });

  it('rates a fight by how both sides compare', () => {
    const squad = [fighter(1000, 100), fighter(1000, 100)];
    expect(fightPower(squad)).toBeGreaterThan(fightPower(squad.slice(1)) * 1.9);
    expect(rateFight([fighter(200, 20)], squad, SCOUTING_CONFIG)).toBe('easy');
    expect(rateFight([fighter(90000, 900)], squad, SCOUTING_CONFIG)).toBe('hard');
    expect(rateFight(squad, [], SCOUTING_CONFIG)).toBe('hard');
  });
});
