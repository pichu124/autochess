import { describe, expect, it } from 'vitest';
import { decodeArmy, encodeArmy } from '../core/army';
import { guardStat, leagueOf, nextLeague, payLeague, pickFoes } from '../core/ladder';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ARMY_CONFIG, ARMY_LISTS, LADDER_CONFIG, t } from '../data';

const config = LADDER_CONFIG;
const army = encodeArmy(config.house[0]!.army, ARMY_LISTS);
const player = (id: string, points: number, code = army) => ({ id, name: id, army: code, points });

describe('leagues', () => {
  it('rise with the points', () => {
    expect(leagueOf(0, config)).toBe(config.leagues[0]);
    const [, second] = config.leagues;
    expect(leagueOf(second!.from - 1, config)).toBe(config.leagues[0]);
    expect(leagueOf(second!.from, config)).toBe(second);
    expect(leagueOf(99999, config)).toBe(config.leagues.at(-1));
  });

  it('tell what comes next, until the last one', () => {
    expect(nextLeague(0, config)).toBe(config.leagues[1]);
    expect(nextLeague(99999, config)).toBeNull();
  });
});

describe('a squad that holds its place', () => {
  it('is stronger the more points it has', () => {
    expect(guardStat(600, config)).toBe(1);
    expect(guardStat(config.guard.from, config)).toBe(1);
    expect(guardStat(config.guard.from + 500, config)).toBeCloseTo(1 + (5 * config.guard.pctPer100) / 100);
  });
});

describe('the squads to choose from', () => {
  it('are other players first', () => {
    const foes = pickFoes([player('a', 1000), player('b', 1100), player('c', 900)], 1000, config, ARMY_LISTS);
    expect(foes.map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });

  it('are filled up with squads of the game that are about as strong', () => {
    const foes = pickFoes([player('a', 1000)], 1000, config, ARMY_LISTS);
    expect(foes).toHaveLength(config.offered);
    const house = foes.filter(({ id }) => id !== 'a');
    for (const { id, points, army: code, name } of house) {
      expect(id).toBe(`h${points}`);
      expect(Math.abs(points - 1000)).toBeLessThanOrEqual(200);
      expect(decodeArmy(code, ARMY_LISTS)).not.toBeNull();
      expect(t(name)).not.toBe(name);
    }
    expect(new Set(foes.map(({ id }) => id)).size).toBe(foes.length);
  });

  it('leave out squads this version cannot read', () => {
    expect(pickFoes([player('a', 1000, 'DZZZZ-ZZZZZ')], 1000, config, ARMY_LISTS).map(({ id }) => id)).not.toContain('a');
  });
});

describe('the prize of last week', () => {
  const save = createDefaultSaveState();
  const thisWeek = '2026-12-28';

  it('is paid once', () => {
    const top = config.leagues.at(-1)!;
    const paid = payLeague(save, thisWeek, 99999, config)!;
    expect(paid.league).toBe(top);
    expect(paid.saveState.commander.gold).toBe(save.commander.gold + top.gold);
    expect(payLeague(paid.saveState, thisWeek, 99999, config)).toBeNull();
    expect(payLeague(paid.saveState, '2027-01-04', 0, config)!.league).toBe(config.leagues[0]);
  });

  it('is nothing for those who did not fight', () => {
    expect(payLeague(save, thisWeek, null, config)).toBeNull();
  });

  it('is remembered in the save, and old saves have none', () => {
    const paid = payLeague(save, thisWeek, 0, config)!.saveState;
    expect(migrateSaveState(JSON.parse(JSON.stringify(paid))).ladder).toEqual({ paidWeek: thisWeek });
    expect(migrateSaveState({ ...save, ladder: 'x' }).ladder).toEqual({ paidWeek: '' });
  });
});

describe('the squads of the game', () => {
  it('get stronger step by step and are all fit to fight', () => {
    const points = config.house.map((squad) => squad.points);
    expect(points).toEqual([...points].sort((a, b) => a - b));
    for (const { army: squad, points: worth } of config.house) {
      expect(squad.length).toBeGreaterThanOrEqual(ARMY_CONFIG.minUnits);
      expect(decodeArmy(encodeArmy(squad, ARMY_LISTS), ARMY_LISTS)).toHaveLength(squad.length);
      expect(worth).toBeGreaterThanOrEqual(700);
      expect(worth).toBeLessThanOrEqual(1600);
    }
  });
});
