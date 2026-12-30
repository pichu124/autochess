import { describe, expect, it } from 'vitest';
import { campfireAt, campfireModifiers, campfirePair, sitDown } from '../core/campfire';
import type { UnitInstance } from '../core/types';
import { offeredEvents } from '../core/worldEvents';
import { CAMPFIRE_CONFIG as C, DUO_CONFIG, STAGES, UNITS, WORLD_EVENTS, WORLD_EVENT_MAP, vi } from '../data';

const unit = (definitionId: string, star: 1 | 2 | 3 = 1, deployed = true): UnitInstance => ({ instanceId: `${definitionId}_${star}`, definitionId, star, deployed, gear: [] });

describe('the campfire', () => {
  it('burns in the middle of a stage, never before the first camp or after the last', () => {
    for (const { camps } of STAGES) {
      expect(campfireAt(camps.length)).toBeGreaterThan(0);
      expect(campfireAt(camps.length)).toBeLessThan(camps.length);
    }
    expect(campfireAt(6)).toBe(3);
  });

  it('is never just found on the way', () => {
    expect(WORLD_EVENT_MAP[C.eventId]).toBeDefined();
    expect(offeredEvents(WORLD_EVENTS).some(({ id }) => id === C.eventId)).toBe(false);
  });

  it('brings the pair together that has a move of its own', () => {
    const roster = [unit('ice_bear', 3), unit('iron_vanguard'), unit('phoenix', 2), unit('steel_gunner')];
    expect(campfirePair(roster, DUO_CONFIG.duos)).toEqual(['iron_vanguard', 'steel_gunner']);
  });

  it('else the two strongest on the field, and nobody talks alone', () => {
    expect(campfirePair([unit('mush_shaman'), unit('ice_bear', 3), unit('phoenix', 2), unit('frost_fox', 3, false)], DUO_CONFIG.duos)).toEqual(['ice_bear', 'phoenix']);
    expect(campfirePair([unit('ice_bear'), unit('ice_bear', 2)], DUO_CONFIG.duos)).toBeNull();
  });

  it('trains one hero, whatever star it grows to', () => {
    const sat = sitDown({ kind: 'train', unitId: 'phoenix' }, [unit('phoenix'), unit('ice_bear')], DUO_CONFIG.duos);
    expect(sat).toEqual({ kind: 'train', unitIds: ['phoenix'] });
    expect(campfireModifiers(sat, 'phoenix', ['phoenix'], C)).toEqual(C.train);
    expect(campfireModifiers(sat, 'ice_bear', ['phoenix', 'ice_bear'], C)).toEqual({});
    expect(sitDown({ kind: 'train', unitId: 'frost_fox' }, [unit('phoenix')], DUO_CONFIG.duos)).toBeNull();
  });

  it('makes two heroes stronger only while both are on the field', () => {
    const sat = sitDown({ kind: 'pals' }, [unit('phoenix'), unit('ice_bear')], DUO_CONFIG.duos);
    expect(sat).toEqual({ kind: 'pals', unitIds: ['phoenix', 'ice_bear'] });
    expect(campfireModifiers(sat, 'phoenix', ['phoenix', 'ice_bear'], C)).toEqual(C.pals);
    expect(campfireModifiers(sat, 'phoenix', ['phoenix'], C)).toEqual({});
  });

  it('gives nothing lasting for a rest', () => {
    const sat = sitDown({ kind: 'rest' }, [unit('phoenix')], DUO_CONFIG.duos);
    expect(sat).toEqual({ kind: 'rest', unitIds: [] });
    expect(campfireModifiers(sat, 'phoenix', ['phoenix'], C)).toEqual({});
  });

  it('has something to say for everybody', () => {
    for (const { id } of UNITS) for (const part of ['ask', 'say']) expect((vi as Record<string, string>)[`fire.${id}.${part}`], `${id}.${part}`).toBeTruthy();
  });
});
