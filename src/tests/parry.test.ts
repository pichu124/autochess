import { describe, expect, it } from 'vitest';
import { ParryWatch } from '../core/parry';
import { PARRY_CONFIG } from '../data';

const config = { windowSec: 0.3, lockSec: 1, stunSec: [2, 1.5, 1], restSec: 0, hintBelowWins: 9 };
const watch = () => new ParryWatch<string>(config);

describe('ParryWatch', () => {
  it('answers a blow that is about to land, and stuns whoever dealt it', () => {
    const parry = watch();
    parry.open('boss', 1);
    parry.tick(0.8);
    expect(parry.tap()).toEqual({ who: 'boss', stunSec: 2 });
  });

  it('misses when tapped too early, and then cannot try again right away', () => {
    const parry = watch();
    parry.open('boss', 1);
    expect(parry.tap()).toBe('early');
    parry.tick(0.8);
    expect(parry.tap()).toBeNull();
  });

  it('may try again once the pause is over', () => {
    const parry = watch();
    parry.open('boss', 1.2);
    parry.tap();
    parry.tick(1);
    expect(parry.tap()).toMatchObject({ who: 'boss' });
  });

  it('knows nothing of a tap while no blow is coming, or after it landed', () => {
    const parry = watch();
    expect(parry.tap()).toBeNull();
    parry.open('boss', 0.5);
    parry.tick(0.6);
    expect(parry.tap()).toBeNull();
  });

  it('answers each blow once and takes the first of two', () => {
    const parry = watch();
    parry.open('late', 0.25);
    parry.open('soon', 0.1);
    expect(parry.tap()).toMatchObject({ who: 'soon' });
    expect(parry.tap()).toMatchObject({ who: 'late' });
    expect(parry.tap()).toBeNull();
  });

  it('stuns for less each time in one fight, but never for nothing', () => {
    const parry = watch();
    const stuns = [1, 2, 3, 4].map(() => {
      parry.open('boss', 0.1);
      const hit = parry.tap();
      return hit && hit !== 'early' ? hit.stunSec : 0;
    });
    expect(stuns).toEqual([2, 1.5, 1, 1]);
    parry.reset();
    parry.open('boss', 0.1);
    expect(parry.tap()).toMatchObject({ stunSec: 2 });
  });

  it('rests after a parry: what lands meanwhile cannot be answered, and shows no ring', () => {
    const parry = new ParryWatch<string>({ ...config, restSec: 5 });
    parry.open('boss', 0.1);
    parry.tap();
    parry.open('during', 4.9);
    parry.open('after', 6);
    expect(parry.coming.map(({ who }) => who)).toEqual(['after']);
    parry.tick(4.8);
    expect(parry.tap()).toBeNull();
    parry.tick(1);
    expect(parry.tap()).toMatchObject({ who: 'after' });
  });

  it('tells how far along each coming blow is', () => {
    const parry = watch();
    parry.open('boss', 2);
    parry.tick(1.5);
    expect(parry.coming).toEqual([{ who: 'boss', leftSec: 0.5, share: 0.75, isOpen: false }]);
    parry.tick(0.3);
    expect(parry.coming[0]!.isOpen).toBe(true);
  });
});

it('gives a human time to react', () => {
  expect(PARRY_CONFIG.windowSec).toBeGreaterThanOrEqual(0.25);
  expect(PARRY_CONFIG.lockSec).toBeGreaterThan(PARRY_CONFIG.windowSec);
});
