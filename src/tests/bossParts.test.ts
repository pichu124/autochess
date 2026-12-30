import { describe, expect, it } from 'vitest';
import { bossParts, hitParts, lostMoves, weakPct } from '../core/bossParts';
import { createBossPhaseState, tickBossPhase } from '../core/bossPhase';
import { huntArchetype } from '../core/hunt';
import type { BossAbility, BossPartsConfig } from '../core/types';
import { BOSS_PARTS_CONFIG, ENEMY_ARCHETYPES, HUNT_CONFIG, t } from '../data';

const config: BossPartsConfig = {
  orderedBodyPct: 60,
  strayPct: 20,
  stunSec: 1.5,
  goldPct: 10,
  parts: {
    dragon: [
      { id: 'wing', hpPct: 10, x: 0, y: 0, stops: ['charge'] },
      { id: 'scales', hpPct: 20, x: 0, y: 0, weakPct: 25 },
    ],
  },
};
const dragon = () => bossParts('dragon', 1000, config);

describe('parts of a boss', () => {
  it('have a share of its health, and most foes have none', () => {
    expect(dragon().map(({ hp }) => hp)).toEqual([100, 200]);
    expect(bossParts('slime', 1000, config)).toEqual([]);
  });

  it('take the whole blow of a hero who was sent there, and the body takes less of it', () => {
    const parts = dragon();
    expect(hitParts(parts, 50, 'scales', config)).toEqual({ bodyMult: 0.6, broken: null });
    expect(parts.map(({ hp }) => hp)).toEqual([100, 150]);
  });

  it('are only scratched by other blows, one part at a time', () => {
    const parts = dragon();
    expect(hitParts(parts, 50, null, config).bodyMult).toBe(1);
    expect(parts.map(({ hp }) => hp)).toEqual([90, 200]);
  });

  it('break once', () => {
    const parts = dragon();
    expect(hitParts(parts, 500, 'wing', config).broken?.id).toBe('wing');
    expect(hitParts(parts, 500, 'wing', config)).toEqual({ bodyMult: 1, broken: null });
    expect(parts.map(({ hp }) => hp)).toEqual([0, 100]);
  });

  it('take a move or a guard with them', () => {
    const parts = dragon();
    expect([lostMoves(parts).size, weakPct(parts)]).toEqual([0, 0]);
    hitParts(parts, 100, 'wing', config);
    expect([[...lostMoves(parts)], weakPct(parts)]).toEqual([['charge'], 0]);
    hitParts(parts, 200, 'scales', config);
    expect(weakPct(parts)).toBe(25);
  });
});

describe('a boss that lost a move', () => {
  const charge: BossAbility = { kind: 'charge', telegraphSec: 1, width: 1, length: 1, damageMult: 1 };
  const mend: BossAbility = { kind: 'mend', telegraphSec: 1, healPct: 1 };
  const phase = (abilities: BossAbility[]) => [{ hpPct: 100, firstDelaySec: 0, intervalSec: 1, abilities }];
  const next = (abilities: BossAbility[]) => {
    const state = createBossPhaseState();
    const act = () => tickBossPhase(state, phase(abilities), 1, 100, 1, () => 0, new Set(['charge'])).ability;
    act();
    return [act(), act(), act()];
  };

  it('uses the ones it has left, over and over', () => {
    expect(next([charge, mend])).toEqual([mend, mend, mend]);
  });

  it('does nothing special when none are left', () => {
    expect(next([charge])).toEqual([null, null, null]);
  });
});

describe('the parts in the game', () => {
  const bosses = ENEMY_ARCHETYPES.filter(({ role }) => role === 'boss');

  it.each(bosses.map((boss) => [boss.id, boss] as const))('%s has parts that matter', (id, boss) => {
    const parts = BOSS_PARTS_CONFIG.parts[id] ?? [];
    expect(parts.length).toBeGreaterThanOrEqual(2);
    const moves = new Set(boss.bossConfig!.phases!.flatMap(({ abilities }) => abilities.map(({ kind }) => kind)));
    for (const part of parts) {
      expect(t(`part.${id}.${part.id}`)).not.toMatch(/^part\./);
      expect(part.stops?.length || part.weakPct).toBeTruthy();
      for (const kind of part.stops ?? []) expect(moves).toContain(kind);
    }
    const stopped = new Set(parts.flatMap(({ stops = [] }) => stops));
    for (const { abilities } of boss.bossConfig!.phases!) expect(abilities.some(({ kind }) => !stopped.has(kind))).toBe(true);
  });

  it('can be broken within a hunt, whose boss has the health of a week', () => {
    const boss = bosses[0]!;
    const hunted = huntArchetype(boss, HUNT_CONFIG.bosses[0]!, 2, 0, HUNT_CONFIG, 260000);
    expect(hunted.partsHp).toBeLessThan(40000);
  });
});
