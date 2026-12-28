import { describe, expect, it } from 'vitest';
import { combineGear, equipGear, gearEffects, gearModifiers, previewEquip, reclaimLostGear, rollFragment, unequipGear } from '../core/gear';
import { createSeededRng } from '../core/rng';
import type { UnitInstance } from '../core/types';
import { GEAR_CONFIG, GEAR_MAP } from '../data';
import { bakedUrl } from '../game/art/baked';

const unit = (id: string, gear?: string[]): UnitInstance => ({ instanceId: id, definitionId: 'iron_vanguard', star: 1, deployed: true, gear });

describe('gear data', () => {
  it('has a result for every pair of fragments, twins included', () => {
    const ids = GEAR_CONFIG.fragments.map((fragment) => fragment.id);
    const results = ids.flatMap((a, i) => ids.slice(i).map((b) => combineGear(a, b, GEAR_CONFIG)));
    expect(results).not.toContain(null);
    expect(new Set(results).size).toBe((ids.length * (ids.length + 1)) / 2);
  });

  it('has a picture for every piece', () => {
    for (const { iconKey } of [...GEAR_CONFIG.fragments, ...GEAR_CONFIG.crafted]) expect(bakedUrl(iconKey), iconKey).not.toBeNull();
  });

  it('gives every finished piece something a fragment does not have', () => {
    for (const piece of GEAR_CONFIG.crafted) expect(Object.keys(piece.effects).length, piece.id).toBeGreaterThan(0);
  });
});

describe('combining', () => {
  it('does not care about the order and refuses finished pieces', () => {
    expect(combineGear('blade', 'plate', GEAR_CONFIG)).toBe(combineGear('plate', 'blade', GEAR_CONFIG));
    expect(combineGear('thorn_mail', 'blade', GEAR_CONFIG)).toBeNull();
  });
});

describe('equipping', () => {
  it('moves one piece from the bag to the unit', () => {
    const res = equipGear([unit('a'), unit('b')], ['blade', 'blade'], 'b', 'blade', GEAR_CONFIG);
    expect(res.ok).toBe(true);
    expect(res.roster[1]!.gear).toEqual(['blade']);
    expect(res.roster[0]!.gear).toBeUndefined();
    expect(res.bag).toEqual(['blade']);
    expect(res.crafted).toBeNull();
  });

  it('forges two fragments on the same unit into a finished piece', () => {
    const res = equipGear([unit('a', ['great_sword', 'string'])], ['blade'], 'a', 'blade', GEAR_CONFIG);
    expect(res.roster[0]!.gear).toEqual(['great_sword', 'spread_bow']);
    expect(res.crafted).toBe('spread_bow');
    expect(res.bag).toEqual([]);
  });

  it('refuses a third piece, a missing piece and a missing unit', () => {
    const full = [unit('a', ['great_sword', 'thorn_mail'])];
    expect(equipGear(full, ['blade'], 'a', 'blade', GEAR_CONFIG)).toMatchObject({ ok: false, reason: 'slots_full', bag: ['blade'] });
    expect(equipGear(full, [], 'a', 'blade', GEAR_CONFIG)).toMatchObject({ ok: false, reason: 'not_in_bag' });
    expect(equipGear(full, ['blade'], 'zzz', 'blade', GEAR_CONFIG)).toMatchObject({ ok: false, reason: 'unit_not_found' });
  });

  it('tells beforehand what a fragment would become', () => {
    expect(previewEquip(unit('a', ['blade']), 'plate', GEAR_CONFIG)).toBe(combineGear('blade', 'plate', GEAR_CONFIG));
    expect(previewEquip(unit('a'), 'plate', GEAR_CONFIG)).toBe('plate');
    expect(previewEquip(unit('a', ['great_sword', 'thorn_mail']), 'plate', GEAR_CONFIG)).toBeNull();
  });

  it('takes a piece off again', () => {
    const res = unequipGear([unit('a', ['blade', 'thorn_mail'])], [], 'a', 'thorn_mail');
    expect(res.roster[0]!.gear).toEqual(['blade']);
    expect(res.bag).toEqual(['thorn_mail']);
  });

  it('returns the gear of units that were sold or merged away', () => {
    const before = [unit('a', ['blade']), unit('b', ['thorn_mail', 'string']), unit('c')];
    expect(reclaimLostGear(before, [before[0]!], ['heart'])).toEqual(['heart', 'thorn_mail', 'string']);
  });
});

describe('what gear does', () => {
  it('hands out stats and adds up effects', () => {
    const worn = unit('a', ['thorn_mail', 'thorn_mail']);
    expect(gearModifiers(worn, GEAR_MAP)).toHaveLength(2);
    const one = GEAR_CONFIG.crafted.find((piece) => piece.id === 'thorn_mail')!.effects.thornsPct!;
    expect(gearEffects(worn, GEAR_MAP).thornsPct).toBe(one * 2);
    expect(gearEffects(unit('b'), GEAR_MAP).thornsPct).toBe(0);
  });

  it('drops every kind of fragment', () => {
    const rng = createSeededRng(5);
    const seen = new Set(Array.from({ length: 200 }, () => rollFragment(GEAR_CONFIG, rng)));
    expect(seen.size).toBe(GEAR_CONFIG.fragments.length);
  });
});
