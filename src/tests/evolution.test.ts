import { describe, expect, it } from 'vitest';
import { armyFrom, decodeArmy, encodeArmy, rosterOf } from '../core/army';
import { chooseEvolution, evolutionOf, nextToEvolve, unitColor, unitEffects, unitModifiers } from '../core/evolution';
import { masteryOf, ultimateFor } from '../core/mastery';
import type { StarLevel, UnitInstance } from '../core/types';
import { ARMY_LISTS, EVOLUTIONS, GEAR_MAP, UNITS, UNIT_MAP, vi } from '../data';

const unit = (definitionId: string, star: StarLevel, evolution?: string): UnitInstance => ({
  instanceId: `${definitionId}_${star}`,
  definitionId,
  star,
  deployed: true,
  gridCol: 0,
  gridRow: 0,
  ...(evolution && { evolution }),
});

describe('evolution data', () => {
  it('gives every unit two ways that differ, each with a name and a story', () => {
    expect(Object.keys(EVOLUTIONS).sort()).toEqual(UNITS.map(({ id }) => id).sort());
    for (const { id } of UNITS) {
      const ways = EVOLUTIONS[id]!;
      expect(ways, id).toHaveLength(2);
      expect(ways[0]!.id).not.toBe(ways[1]!.id);
      for (const way of ways) {
        expect(vi).toHaveProperty([`evolution.${id}.${way.id}.name`]);
        expect(Object.keys(way.modifiers).length + Object.keys(way.effects ?? {}).length + Object.keys(way.mastery ?? {}).length, way.id).toBeGreaterThan(1);
        for (const key of Object.keys(way.modifiers)) expect(vi).toHaveProperty([`panel.inventory.stat.${key}`]);
        for (const key of Object.keys(way.effects ?? {})) expect(vi).toHaveProperty([`gear.fx.${key}`]);
        // What changes in the ultimate has no number to show, so it needs words.
        expect(`evolution.${id}.${way.id}.ult` in vi, way.id).toBe(way.mastery !== undefined);
      }
    }
  });
});

describe('the look of a way', () => {
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  it('tells the two ways of a unit apart by colour', () => {
    for (const [id, ways] of Object.entries(EVOLUTIONS)) {
      const [one, two] = ways!.map(({ color }) => rgb(color));
      expect(Math.hypot(...one!.map((c, i) => c - two![i]!)), id).toBeGreaterThan(110);
    }
  });

  it('colours the unit only once it has chosen', () => {
    const own = UNIT_MAP['iron_vanguard']!.visual.accentColor;
    expect(unitColor(unit('iron_vanguard', 2), own, EVOLUTIONS)).toBe(own);
    expect(unitColor(unit('iron_vanguard', 3), own, EVOLUTIONS)).toBe(own);
    expect(unitColor(unit('iron_vanguard', 3, 'retort'), own, EVOLUTIONS)).toBe(EVOLUTIONS['iron_vanguard']![1]!.color);
  });
});

describe('choosing a way', () => {
  const first = EVOLUTIONS['iron_vanguard']![0]!;
  const second = EVOLUTIONS['iron_vanguard']![1]!;

  it('is offered to the first 3-star unit without one', () => {
    const roster = [unit('iron_vanguard', 2), unit('elder_stag', 3, EVOLUTIONS['elder_stag']![0]!.id), unit('iron_vanguard', 3)];
    expect(nextToEvolve(roster, EVOLUTIONS)).toBe(roster[2]);
    expect(nextToEvolve(roster.slice(0, 2), EVOLUTIONS)).toBeNull();
  });

  it('is kept by the unit, and never changed again', () => {
    const roster = chooseEvolution([unit('iron_vanguard', 3), unit('iron_vanguard', 2)], 'iron_vanguard_3', second.id, EVOLUTIONS);
    expect(roster.map(({ evolution }) => evolution)).toEqual([second.id, undefined]);
    expect(chooseEvolution(roster, 'iron_vanguard_3', first.id, EVOLUTIONS)).toEqual(roster);
  });

  it('refuses a unit that is not ready and a way it does not have', () => {
    const roster = [unit('iron_vanguard', 2), unit('elder_stag', 3)];
    expect(chooseEvolution(roster, 'iron_vanguard_2', first.id, EVOLUTIONS)).toEqual(roster);
    expect(chooseEvolution(roster, 'elder_stag_3', 'nonsense', EVOLUTIONS)).toEqual(roster);
  });
});

describe('an evolved unit', () => {
  const [bastion, thorns] = EVOLUTIONS['iron_vanguard']!;

  it('adds the numbers of its way to those of its gear', () => {
    const plain = unit('iron_vanguard', 3);
    const grown = { ...unit('iron_vanguard', 3, thorns!.id), gear: ['thorn_mail'] };
    expect(evolutionOf(plain, EVOLUTIONS)).toBeNull();
    expect(unitModifiers(plain, GEAR_MAP, EVOLUTIONS)).toEqual([]);
    expect(unitModifiers(grown, GEAR_MAP, EVOLUTIONS)).toEqual([GEAR_MAP['thorn_mail']!.modifiers, thorns!.modifiers]);
    expect(unitEffects(grown, GEAR_MAP, EVOLUTIONS).thornsPct).toBe(45 + thorns!.effects!.thornsPct!);
    expect(unitEffects(unit('iron_vanguard', 3, bastion!.id), GEAR_MAP, EVOLUTIONS).thornsPct).toBe(0);
  });

  it('casts its 3-star ultimate with the changes of its way', () => {
    const panther = UNIT_MAP['thorn_panther']!;
    const way = EVOLUTIONS['thorn_panther']!.find(({ mastery }) => mastery?.change?.bleedPct)!;
    const best = ultimateFor(panther, 3, way);
    expect(best.bleedPct).toBe(way.mastery!.change!.bleedPct);
    expect(best.count).toBe(panther.ultimate.mastery!.change!.count);
    expect(masteryOf(panther, 3, way)!.huntMax).toBe(way.mastery!.huntMax ?? panther.ultimate.mastery!.huntMax);
    expect(masteryOf(panther, 2, way)).toBeNull();
  });
});

describe('the code of a squad', () => {
  it('holds the way of each unit, and old codes still read', () => {
    const roster = [
      { ...unit('iron_vanguard', 3, EVOLUTIONS['iron_vanguard']![1]!.id), gear: ARMY_LISTS.gear.slice(0, 2) },
      { ...unit('elder_stag', 3), gridCol: 1 },
    ];
    const army = armyFrom(roster);
    const read = decodeArmy(encodeArmy(army, ARMY_LISTS), ARMY_LISTS)!;
    expect(read).toEqual(army);
    expect(rosterOf(read, 'foe').map(({ evolution }) => evolution)).toEqual(roster.map(({ evolution }) => evolution));
  });
});
