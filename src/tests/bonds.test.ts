import { describe, expect, it } from 'vitest';
import { addBonds, bondModifiers, bondRank, chooseLook, lookOf } from '../core/bonds';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { BOND_CONFIG, UNITS, t } from '../data';

const pointsOf = (rank: number) => BOND_CONFIG.ranks[rank - 1]!.points;
const save = (points: number) => ({ ...createDefaultSaveState(), bonds: { iron_vanguard: points } });

describe('bonds', () => {
  it('rank up at the points in the data', () => {
    expect(bondRank(0, BOND_CONFIG)).toBe(0);
    BOND_CONFIG.ranks.forEach(({ points }, i) => {
      expect(bondRank(points - 1, BOND_CONFIG)).toBe(i);
      expect(bondRank(points, BOND_CONFIG)).toBe(i + 1);
    });
  });

  it('grow once for each kind of unit and tell who rose', () => {
    const { saveState, raised } = addBonds(save(pointsOf(1) - 1), ['iron_vanguard', 'iron_vanguard', 'frost_fox'], 1, BOND_CONFIG);
    expect(saveState.bonds).toEqual({ iron_vanguard: pointsOf(1), frost_fox: 1 });
    expect(raised).toEqual([{ unitId: 'iron_vanguard', rank: 1 }]);
  });

  it('add up a small bonus', () => {
    expect(bondModifiers(0, BOND_CONFIG)).toEqual({});
    expect(bondModifiers(pointsOf(5), BOND_CONFIG)).toEqual({ hpPct: 10, atkPct: 10 });
  });

  it('open looks one after the other', () => {
    expect(chooseLook(save(pointsOf(3) - 1), 'iron_vanguard', 'fresh', BOND_CONFIG).outfits).toEqual({});
    const fresh = chooseLook(save(pointsOf(3)), 'iron_vanguard', 'fresh', BOND_CONFIG);
    expect(lookOf(fresh, 'iron_vanguard', BOND_CONFIG)).toEqual({ id: 'fresh', dye: BOND_CONFIG.units['iron_vanguard']!.fresh });
    expect(chooseLook(fresh, 'iron_vanguard', 'gold', BOND_CONFIG)).toBe(fresh);
    expect(lookOf(chooseLook(fresh, 'iron_vanguard', null, BOND_CONFIG), 'iron_vanguard', BOND_CONFIG)).toBeNull();
    const gold = chooseLook(save(pointsOf(5)), 'iron_vanguard', 'gold', BOND_CONFIG);
    expect(lookOf(gold, 'iron_vanguard', BOND_CONFIG)?.dye).toEqual(BOND_CONFIG.looks.gold);
  });

  it('survive a reload, and old saves start at nothing', () => {
    expect(migrateSaveState(JSON.parse(JSON.stringify(save(7)))).bonds).toEqual({ iron_vanguard: 7 });
    expect(migrateSaveState({ bonds: { a: 'x' } }).bonds).toEqual({});
  });

  it('have two stories and a colour for every unit', () => {
    for (const { id } of UNITS) {
      expect(BOND_CONFIG.units[id], id).toBeDefined();
      for (const part of [1, 2]) expect(t(`bond.${id}.${part}`), id).not.toBe(`bond.${id}.${part}`);
    }
  });
});
