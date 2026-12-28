import { describe, expect, it } from 'vitest';
import { armyFrom, decodeArmy, encodeArmy, foeArchetype, keepArmy, matchRecord, recordMatch, rosterOf } from '../core/army';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { UnitInstance } from '../core/types';
import { ARMY_CONFIG, ARMY_LISTS, UNITS, UNIT_MAP } from '../data';

const unit = (definitionId: string, star: 1 | 2 | 3, gridCol: number, gridRow: number, gear: string[] = [], deployed = true): UnitInstance => ({
  instanceId: `${definitionId}_${gridCol}${gridRow}`,
  definitionId,
  star,
  deployed,
  gridCol,
  gridRow,
  gear,
});
const [someGear, otherGear] = ARMY_LISTS.gear as [string, string];
const roster = [
  unit('iron_vanguard', 3, 1, 0, [someGear, otherGear]),
  unit('elder_stag', 1, 3, 2),
  unit('forest_ranger', 2, 0, 1, [otherGear]),
  unit('void_acolyte', 2, 2, 2, [], false),
];
const army = armyFrom(roster);
const code = encodeArmy(army, ARMY_LISTS);

describe('a squad as a code', () => {
  it('holds who fights, where, how grown and with what', () => {
    expect(army).toHaveLength(3);
    expect(decodeArmy(`Đấu với đội của tôi đi: ${code} nhé`, ARMY_LISTS)).toEqual(army);
    expect(code.length).toBeLessThan(30);
  });

  it('is read whatever the letters look like', () => {
    expect(decodeArmy(code.toLowerCase().replace(/-/g, ''), ARMY_LISTS)).toEqual(army);
  });

  it('works for the largest squad', () => {
    const full = Array.from({ length: 9 }, (_, i) => ({ ...army[0]!, col: i % 4, row: Math.floor(i / 4) }));
    expect(decodeArmy(encodeArmy(full, ARMY_LISTS), ARMY_LISTS)).toEqual(full);
  });

  it('is refused when mistyped or impossible', () => {
    const letters = [...code];
    for (const at of [3, 7, letters.length - 1]) {
      const wrong = letters.map((letter, i) => (i === at ? (letter === '7' ? '8' : '7') : letter)).join('');
      if (letters[at] !== '-') expect(decodeArmy(wrong, ARMY_LISTS), wrong).toBeNull();
    }
    expect(decodeArmy('chào bạn, hôm nay thế nào', ARMY_LISTS)).toBeNull();
    const twoOnOneCell = [army[0]!, { ...army[1]!, col: army[0]!.col, row: army[0]!.row }];
    expect(decodeArmy(encodeArmy(twoOnOneCell, ARMY_LISTS), ARMY_LISTS)).toBeNull();
  });

  it('turns back into units ready to fight', () => {
    const back = rosterOf(army, 'mine');
    expect(armyFrom(back)).toEqual(army);
    expect(new Set(back.map(({ instanceId }) => instanceId)).size).toBe(3);
  });
});

describe('a squad of a friend', () => {
  it('fights with the strength and the skill of each unit', () => {
    for (const def of UNITS) {
      const stats = { ...UNIT_MAP[def.id]!.baseStats, skillPowerPct: 0, manaRegenPct: 0, damageReductionPct: 0, hpRegenPctPerSec: 0 };
      const foe = foeArchetype(rosterOf([{ id: def.id, star: 2, col: 0, row: 0, gear: [] }], 'foe')[0]!, def, stats, 1.6, ARMY_CONFIG);
      expect(foe).toMatchObject({ id: `foe_${def.id}_2`, nameKey: def.nameKey, range: def.baseStats.range });
      expect(foe.hp).toBeGreaterThanOrEqual(stats.hp);
      expect(foe.behavior).toMatchObject({ kind: 'caster', effect: def.ultimate.effect });
      if (foe.behavior?.kind === 'caster') expect(foe.behavior.everySec).toBeGreaterThan(2);
    }
  });
});

describe('squads and matches in the save', () => {
  it('keeps the newest few squads, each once', () => {
    let save = createDefaultSaveState();
    const codes = Array.from({ length: ARMY_CONFIG.kept + 2 }, (_, i) => encodeArmy([{ ...army[0]!, col: i % 4, row: Math.floor(i / 4) }], ARMY_LISTS));
    for (const entry of codes) save = keepArmy(save, entry, ARMY_CONFIG);
    expect(save.armies).toEqual(codes.reverse().slice(0, ARMY_CONFIG.kept));
    expect(keepArmy(save, save.armies[2]!, ARMY_CONFIG).armies[0]).toBe(save.armies[2]);
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).armies).toEqual(save.armies);
  });

  it('counts wins against each friend', () => {
    let save = recordMatch(createDefaultSaveState(), code, false, ARMY_CONFIG);
    save = recordMatch(save, code, true, ARMY_CONFIG);
    expect(matchRecord(save, code)).toEqual({ code, wins: 1, tries: 2 });
    expect(matchRecord(migrateSaveState(JSON.parse(JSON.stringify(save))), code)).toEqual({ code, wins: 1, tries: 2 });
    expect(migrateSaveState({ matches: [3, { code: 5 }] }).matches).toEqual([]);
  });
});
