import { describe, expect, it } from 'vitest';
import { arrangeFormation, isCovered, pickCrowdedRow, placeUnit } from '../core/formation';
import { computeGridSlotPosition } from '../core/combat';
import { migrateSaveState } from '../core/saveManager';
import type { UnitInstance } from '../core/types';
import { UNIT_MAP } from '../data';

const unit = (instanceId: string, definitionId: string, extra: Partial<UnitInstance> = {}): UnitInstance => ({
  instanceId,
  definitionId,
  star: 1,
  deployed: true,
  ...extra,
});
const cellOf = (roster: UnitInstance[], id: string) => {
  const found = roster.find((u) => u.instanceId === id)!;
  return [found.gridCol, found.gridRow];
};

describe('arrangeFormation', () => {
  it('puts fighters in front and shooters at the back when nobody has chosen', () => {
    const roster = arrangeFormation(
      [unit('a', 'iron_vanguard'), unit('b', 'bark_guardian'), unit('c', 'forest_ranger')],
      UNIT_MAP,
    );
    expect(cellOf(roster, 'a')).toEqual([1, 0]);
    expect(cellOf(roster, 'b')).toEqual([2, 0]);
    expect(cellOf(roster, 'c')).toEqual([1, 2]);
  });

  it('gives a full squad twelve different cells', () => {
    const many = Array.from({ length: 12 }, (_, i) => unit(`u${i}`, i % 2 ? 'forest_ranger' : 'iron_vanguard'));
    const cells = arrangeFormation(many, UNIT_MAP).map((u) => `${u.gridCol},${u.gridRow}`);
    expect(new Set(cells).size).toBe(12);
  });

  it('keeps chosen cells, and gives the second unit on a taken cell another one', () => {
    const roster = arrangeFormation(
      [
        unit('a', 'forest_ranger', { gridCol: 0, gridRow: 0 }),
        unit('b', 'iron_vanguard', { gridCol: 0, gridRow: 0 }),
        unit('c', 'iron_vanguard', { gridCol: 9, gridRow: -1 }),
      ],
      UNIT_MAP,
    );
    expect(cellOf(roster, 'a')).toEqual([0, 0]);
    expect(cellOf(roster, 'b')).toEqual([1, 0]);
    expect(cellOf(roster, 'c')).toEqual([2, 0]);
  });

  it('starts new units where the player last put that kind, if it is free', () => {
    const preferred = { iron_vanguard: { col: 3, row: 1 } };
    const roster = arrangeFormation([unit('a', 'iron_vanguard'), unit('b', 'iron_vanguard')], UNIT_MAP, preferred);
    expect(cellOf(roster, 'a')).toEqual([3, 1]);
    expect(cellOf(roster, 'b')).toEqual([1, 0]);
  });

  it('frees the cell of a unit on the bench', () => {
    const roster = arrangeFormation(
      [unit('a', 'iron_vanguard', { deployed: false, gridCol: 1, gridRow: 0 }), unit('b', 'iron_vanguard')],
      UNIT_MAP,
    );
    expect(cellOf(roster, 'a')).toEqual([undefined, undefined]);
    expect(cellOf(roster, 'b')).toEqual([1, 0]);
  });
});

describe('placeUnit', () => {
  const roster = [
    unit('a', 'iron_vanguard', { gridCol: 1, gridRow: 0 }),
    unit('b', 'forest_ranger', { gridCol: 1, gridRow: 2 }),
    unit('c', 'void_acolyte', { deployed: false }),
  ];

  it('moves to a free cell and swaps with whoever stands there', () => {
    expect(cellOf(placeUnit(roster, 'a', { col: 3, row: 1 }, 3).roster, 'a')).toEqual([3, 1]);
    const swapped = placeUnit(roster, 'a', { col: 1, row: 2 }, 3).roster;
    expect(cellOf(swapped, 'a')).toEqual([1, 2]);
    expect(cellOf(swapped, 'b')).toEqual([1, 0]);
  });

  it('brings a bench unit in when there is room, or in exchange for the one standing there', () => {
    const added = placeUnit(roster, 'c', { col: 0, row: 2 }, 3);
    expect(added.ok).toBe(true);
    expect(added.roster.find((u) => u.instanceId === 'c')).toMatchObject({ deployed: true, gridCol: 0, gridRow: 2 });

    expect(placeUnit(roster, 'c', { col: 0, row: 2 }, 2)).toMatchObject({ ok: false, reason: 'squad_full' });
    const traded = placeUnit(roster, 'c', { col: 1, row: 0 }, 2).roster;
    expect(traded.find((u) => u.instanceId === 'c')).toMatchObject({ deployed: true, gridCol: 1, gridRow: 0 });
    expect(traded.find((u) => u.instanceId === 'a')!.deployed).toBe(false);
  });

  it('refuses unknown units and cells off the board', () => {
    expect(placeUnit(roster, 'nope', { col: 0, row: 0 }, 3).ok).toBe(false);
    expect(placeUnit(roster, 'a', { col: 4, row: 0 }, 3).ok).toBe(false);
  });
});

describe('what a position is worth', () => {
  const at = (col: number, row: number) => computeGridSlotPosition(500, 500, 'player', col, row);

  it('covers a unit that has an ally ahead in its column', () => {
    expect(isCovered(at(1, 2), [at(1, 0)])).toBe(true);
    expect(isCovered(at(1, 2), [at(2, 0)])).toBe(false);
    expect(isCovered(at(1, 0), [at(1, 2)])).toBe(false);
    expect(isCovered(at(1, 0), [at(1, 0)])).toBe(false);
  });

  it('finds the row with the most units, and none when nobody is on a row', () => {
    const rows = [0, 1, 2].map((row) => at(0, row).y);
    expect(pickCrowdedRow([at(0, 0), at(1, 2), at(3, 2)], rows, 54)).toBe(2);
    expect(pickCrowdedRow([{ x: 0, y: 5000 }], rows, 54)).toBe(-1);
  });
});

describe('saved formation', () => {
  it('keeps good cells and drops bad ones', () => {
    const save = migrateSaveState({
      formation: { iron_vanguard: { col: 2, row: 1 }, void_acolyte: { col: 7, row: 0 }, moss_colossus: 'x' },
    });
    expect(save.formation).toEqual({ iron_vanguard: { col: 2, row: 1 } });
    expect(migrateSaveState({}).formation).toEqual({});
  });
});
