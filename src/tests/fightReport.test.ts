import { describe, expect, it } from 'vitest';
import { COMMANDER_ROW, FightTally, isHeroRow } from '../core/fightReport';

const meta = { isBoss: false, victory: true, seconds: 12 };

describe('companions in the report', () => {
  it('have a row of their own but are never the best of the squad', () => {
    const tally = new FightTally();
    tally.join('a', 'forest_ranger', 1);
    tally.join('companion_la', 'companion_la', 2);
    tally.add('a', 'dealt', 10);
    tally.add('companion_la', 'dealt', 90);
    expect(tally.best()).toBe('a');
    expect(tally.report({} as never).rows.map(({ id }) => id)).toEqual(['companion_la', 'a']);
    expect(isHeroRow('companion_la') || isHeroRow(COMMANDER_ROW)).toBe(false);
    expect(isHeroRow('a')).toBe(true);
  });
});

describe('FightTally', () => {
  it('adds up what each unit dealt, took and healed, best damage first', () => {
    const tally = new FightTally();
    tally.join('a', 'iron_vanguard', 1);
    tally.join('b', 'forest_ranger', 2);
    tally.add('a', 'dealt', 40.4);
    tally.add('b', 'dealt', 100);
    tally.add('b', 'dealt', 20);
    tally.add('a', 'taken', 300);
    tally.add('a', 'healed', 15);
    expect(tally.report(meta)).toEqual({
      ...meta,
      rows: [
        { id: 'b', definitionId: 'forest_ranger', star: 2, dealt: 120, taken: 0, healed: 0 },
        { id: 'a', definitionId: 'iron_vanguard', star: 1, dealt: 40, taken: 300, healed: 15 },
      ],
    });
  });

  it('lists the Commander only when they did something, and always last on a tie', () => {
    const tally = new FightTally();
    tally.join('a', 'iron_vanguard', 1);
    expect(tally.report(meta).rows.map((row) => row.id)).toEqual(['a']);
    tally.add(COMMANDER_ROW, 'healed', 50);
    expect(tally.report(meta).rows.map((row) => row.id)).toEqual(['a', COMMANDER_ROW]);
  });

  it('keeps the numbers of a unit that joins again after a merge, with its new star', () => {
    const tally = new FightTally();
    tally.join('a', 'iron_vanguard', 1);
    tally.add('a', 'dealt', 10);
    tally.join('a', 'iron_vanguard', 2);
    expect(tally.report(meta).rows[0]).toMatchObject({ star: 2, dealt: 10 });
  });

  it('ignores unknown units and empty amounts', () => {
    const tally = new FightTally();
    tally.add('ghost', 'dealt', 10);
    tally.add(COMMANDER_ROW, 'dealt', 0);
    tally.add(COMMANDER_ROW, 'dealt', -5);
    expect(tally.report(meta).rows).toEqual([]);
  });
});
