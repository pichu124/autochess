import { describe, expect, it } from 'vitest';
import { activeDuos, discoverDuo, findDuo, standTogether } from '../core/duos';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { UnitInstance } from '../core/types';
import { DUO_CONFIG, UNITS, UNIT_MAP, t } from '../data';

const at = (definitionId: string, gridCol: number, gridRow: number, star: 1 | 2 | 3 = 1): UnitInstance => ({
  instanceId: `${definitionId}${gridCol}${gridRow}`,
  definitionId,
  star,
  deployed: true,
  gridCol,
  gridRow,
});

describe('pairs that fight together', () => {
  it('need neighbouring cells, corners included', () => {
    expect(standTogether(at('frost_fox', 1, 1), at('flame_dancer', 2, 2))).toBe(true);
    expect(standTogether(at('frost_fox', 0, 0), at('flame_dancer', 2, 0))).toBe(false);
  });

  it('are found from either side, and only with the partner beside', () => {
    const fox = at('frost_fox', 1, 0);
    const dancer = at('flame_dancer', 1, 1);
    expect(findDuo(fox, [fox, dancer], DUO_CONFIG.duos)).toMatchObject({ duo: { id: 'steam' }, partner: dancer });
    expect(findDuo(dancer, [fox, dancer], DUO_CONFIG.duos)).toMatchObject({ duo: { id: 'steam' }, partner: fox });
    expect(findDuo(fox, [fox, { ...dancer, gridCol: 3 }], DUO_CONFIG.duos)).toBeNull();
    expect(findDuo(fox, [fox], DUO_CONFIG.duos)).toBeNull();
  });

  it('are listed for a squad', () => {
    const squad = [at('frost_fox', 1, 0), at('flame_dancer', 1, 1), at('phoenix', 3, 3), at('elder_stag', 0, 0)];
    expect(activeDuos(squad, DUO_CONFIG.duos).map(({ id }) => id)).toEqual(['steam']);
  });

  it('are noted once, with a reward for finding them', () => {
    const save = createDefaultSaveState();
    const found = discoverDuo(save, 'steam', DUO_CONFIG)!;
    expect(found.duosFound).toEqual(['steam']);
    expect(found.commander.gold).toBe(save.commander.gold + DUO_CONFIG.foundGold);
    expect(discoverDuo(found, 'steam', DUO_CONFIG)).toBeNull();
    expect(discoverDuo(save, 'nothing', DUO_CONFIG)).toBeNull();
    expect(migrateSaveState(JSON.parse(JSON.stringify(found))).duosFound).toEqual(['steam']);
    expect(migrateSaveState({}).duosFound).toEqual([]);
  });

  it('leave nobody out, and each has a name and a description', () => {
    const paired = DUO_CONFIG.duos.flatMap(({ units }) => units);
    expect([...paired].sort()).toEqual(UNITS.map(({ id }) => id).sort());
    for (const { id, units } of DUO_CONFIG.duos) {
      expect(units.every((unit) => UNIT_MAP[unit])).toBe(true);
      for (const key of ['name', 'desc']) expect(t(`duo.${id}.${key}`)).not.toBe(`duo.${id}.${key}`);
    }
  });
});
