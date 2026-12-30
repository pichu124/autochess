import { describe, expect, it } from 'vitest';
import { awakeModifiers, awakeningOf, feedCopies, starMarks } from '../core/awakening';
import { buyShopUnit, recruitUnit, sellUnit } from '../core/shop';
import type { UnitInstance } from '../core/types';
import { SHOP_CONFIG, UNIT_MAP, UNITS } from '../data';

const CONFIG = SHOP_CONFIG.awakening;
const ranger = 'forest_ranger';
const cost = UNIT_MAP[ranger]!.cost;
const needed = CONFIG.copiesByCost[`${cost}` as '1'];
const unit = (instanceId: string, star: 1 | 2 | 3 = 1, more: Partial<UnitInstance> = {}): UnitInstance => ({ instanceId, definitionId: ranger, star, deployed: false, ...more });
const feed = (roster: UnitInstance[]) => feedCopies(roster, UNIT_MAP, CONFIG);

describe('awakening a unit of three stars', () => {
  it('takes spare copies in, a merged one for three', () => {
    const { roster, merges } = feed([unit('top', 3, { deployed: true }), unit('a')]);
    expect(roster).toEqual([unit('top', 3, { deployed: true, fed: 1 })]);
    expect(merges[0]).toMatchObject({ resultInstanceId: 'top', consumedInstanceIds: ['top', 'a'], awakening: { fed: 1, needed, isAwake: false } });
    expect(feed([unit('top', 3), unit('b', 2)]).roster[0]!.fed).toBe(3);
  });

  it('wakes up once it has enough, and leaves the rest alone', () => {
    const spares = Array.from({ length: needed + 2 }, (_, i) => unit(`s${i}`));
    const { roster, merges } = feed([unit('top', 3), ...spares]);
    expect(awakeningOf(roster[0]!, UNIT_MAP, CONFIG)).toMatchObject({ isAwake: true });
    expect(roster).toHaveLength(3);
    expect(merges.at(-1)!.awakening!.isAwake).toBe(true);
    expect(feed(roster).merges).toEqual([]);
  });

  it('happens to one of each kind only', () => {
    const roster = [unit('top', 3, { fed: needed }), unit('twin', 3), unit('a')];
    expect(feed(roster).roster).toEqual(roster);
  });

  it('never takes a unit that stands on the field, nor other units', () => {
    const roster = [unit('top', 3), unit('a', 1, { deployed: true }), unit('w', 1, { definitionId: 'iron_vanguard' })];
    expect(feed(roster)).toEqual({ roster, merges: [], reassignedEquipment: [] });
  });

  it('needs fewer copies the more a unit costs', () => {
    const steps = Object.values(CONFIG.copiesByCost);
    expect([...steps].sort((a, b) => b - a)).toEqual(steps);
    for (const def of UNITS) expect(CONFIG.copiesByCost[`${def.cost}` as '1']).toBeGreaterThan(0);
  });

  it('takes more copies for each hero who is awake already, and nobody falls asleep again', () => {
    const others = UNITS.filter(({ id }) => id !== ranger).slice(0, 2);
    const awake = others.map(({ id, cost: price }, i) => unit(`o${i}`, 3, { definitionId: id, fed: CONFIG.copiesByCost[`${price}` as '1'] }));
    const neededWith = (friends: UnitInstance[]) => awakeningOf(feed([...friends, unit('top', 3), unit('a')]).roster.find(({ instanceId }) => instanceId === 'top')!, UNIT_MAP, CONFIG)!.needed;
    expect(neededWith([])).toBe(needed);
    expect(neededWith(awake.slice(0, 1))).toBeGreaterThan(needed);
    expect(neededWith(awake)).toBeGreaterThan(neededWith(awake.slice(0, 1)));
    const { roster } = feed([...awake, unit('top', 3), unit('a')]);
    for (const friend of awake) expect(roster).toContainEqual(friend);
  });

  it('tells a hero of three stars about it before the next copy comes', () => {
    const other = UNITS.find(({ id }) => id !== ranger)!;
    const { roster } = feed([unit('o', 3, { definitionId: other.id, fed: 99 }), unit('top', 3)]);
    expect(awakeningOf(roster[1]!, UNIT_MAP, CONFIG)!.needed).toBeGreaterThan(needed);
  });

  it('is stronger, and shows it', () => {
    const awake = unit('top', 3, { fed: needed });
    expect(awakeModifiers(awake, UNIT_MAP, CONFIG).atkPct).toBeGreaterThan(0);
    expect(awakeModifiers(unit('top', 3, { fed: needed - 1 }), UNIT_MAP, CONFIG)).toEqual({});
    expect(starMarks(awake, UNIT_MAP, CONFIG)).not.toBe(starMarks(unit('top', 3), UNIT_MAP, CONFIG));
  });
});

describe('spare copies in a run', () => {
  const shop = { slots: [{ slotIndex: 0, unitId: ranger, cost, sold: false }], rerollCost: 2 };
  const bench = Array.from({ length: SHOP_CONFIG.benchCapacity }, (_, i) => unit(`x${i}`, 1, { definitionId: UNITS.filter(({ id }) => id !== ranger)[i]!.id }));

  it('a bought copy goes straight in, also with a full bench', () => {
    const bought = buyShopUnit({ shop, slotIndex: 0, gold: 9, roster: [unit('top', 3, { deployed: true }), ...bench], unitDefs: UNIT_MAP, shopConfig: SHOP_CONFIG, idGenerator: () => 'new' });
    expect(bought.ok).toBe(true);
    expect(bought.roster).toHaveLength(bench.length + 1);
    expect(bought.roster[0]!.fed).toBe(1);
  });

  it('so does one that joins for free', () => {
    expect(recruitUnit([unit('top', 3, { deployed: true }), ...bench], ranger, UNIT_MAP, SHOP_CONFIG, () => 'new')!.roster[0]!.fed).toBe(1);
  });

  it('what was fed is paid back in part when it is sold', () => {
    const refund = (fed?: number) => sellUnit([unit('top', 3, { ...(fed && { fed }) })], 'top', UNIT_MAP, SHOP_CONFIG).refundGold;
    expect(refund(needed)).toBeGreaterThan(refund());
  });
});
