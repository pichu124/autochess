import { describe, expect, it } from 'vitest';
import { HitStop, blowPush, materialOf } from '../core/impact';
import { ENEMY_ARCHETYPES, IMPACT_CONFIG, SOUNDS } from '../data';

const { stop } = IMPACT_CONFIG;

describe('HitStop', () => {
  it('nearly freezes the fight for a moment and then lets go', () => {
    const hits = new HitStop(stop);
    expect(hits.scale(0)).toBe(1);
    hits.hit('crit', 1000);
    expect(hits.scale(1000)).toBe(stop.scale);
    expect(hits.scale(1000 + stop.ms.crit - 1)).toBe(stop.scale);
    expect(hits.scale(1000 + stop.ms.crit)).toBe(1);
  });

  it('does not stutter when blows rain down', () => {
    const hits = new HitStop(stop);
    let frozen = 0;
    for (let now = 0; now < 5000; now += 10) {
      hits.hit('crit', now);
      if (hits.scale(now) < 1) frozen += 10;
    }
    expect(frozen / 5000).toBeLessThan(0.15);
  });

  it('always stops for a boss, even right after another stop', () => {
    const hits = new HitStop(stop);
    hits.hit('crit', 0);
    hits.hit('boss', 5);
    expect(hits.scale(stop.ms.crit + 10)).toBe(stop.scale);
  });
});

describe('blowPush', () => {
  const foe = { radius: 16, maxHp: 100, isBoss: false };

  it('pushes further the harder the blow, up to a limit', () => {
    const light = blowPush({ dealt: 5, isCrit: false }, foe, IMPACT_CONFIG.push);
    const heavy = blowPush({ dealt: 40, isCrit: false }, foe, IMPACT_CONFIG.push);
    expect(heavy).toBeGreaterThan(light);
    expect(blowPush({ dealt: 9999, isCrit: true }, foe, IMPACT_CONFIG.push)).toBe(IMPACT_CONFIG.push.max);
  });

  it('pushes further on a crit, less when the foe is big, and never moves a boss', () => {
    const blow = { dealt: 20, isCrit: false };
    const usual = blowPush(blow, foe, IMPACT_CONFIG.push);
    expect(blowPush({ ...blow, isCrit: true }, foe, IMPACT_CONFIG.push)).toBeGreaterThan(usual);
    expect(blowPush(blow, { ...foe, radius: 32 }, IMPACT_CONFIG.push)).toBeLessThan(usual);
    expect(blowPush(blow, { ...foe, isBoss: true }, IMPACT_CONFIG.push)).toBe(0);
  });
});

describe('materials', () => {
  it('every foe is made of something that can break', () => {
    for (const { id } of ENEMY_ARCHETYPES) expect(IMPACT_CONFIG.materials[IMPACT_CONFIG.foes[id]!], id).toBeDefined();
  });

  it('every breaking sound exists', () => {
    for (const { sound } of Object.values(IMPACT_CONFIG.materials)) if (sound) expect(Object.keys(SOUNDS)).toContain(sound);
  });

  it('a frozen foe shatters as ice, someone from a player army falls like cloth', () => {
    expect(materialOf('forest_wolf', true, IMPACT_CONFIG)).toBe(IMPACT_CONFIG.materials.ice);
    expect(materialOf('stone_golem', false, IMPACT_CONFIG)).toBe(IMPACT_CONFIG.materials.stone);
    expect(materialOf('mirrored_unit', false, IMPACT_CONFIG)).toBe(IMPACT_CONFIG.materials.cloth);
  });
});
