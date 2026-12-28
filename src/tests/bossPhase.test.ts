import { describe, expect, it } from 'vitest';
import { createBossPhaseState, isInsideLane, ringAngles, tickBossPhase } from '../core/bossPhase';
import { createSeededRng } from '../core/rng';
import type { BossAbility, BossPhaseConfig } from '../core/types';
import { ENEMY_MAP, STAGES } from '../data';

const ring: BossAbility = {
  kind: 'bullet_ring', telegraphSec: 1, bullets: 8, waves: 1, waveGapSec: 0.4, speed: 100, range: 300, bulletRadius: 8, damageMult: 1,
};
const charge: BossAbility = { kind: 'charge', telegraphSec: 1, width: 80, length: 300, damageMult: 1 };
const FIRST: BossPhaseConfig = { hpPct: 50, firstDelaySec: 1, intervalSec: 4, abilities: [ring, charge] };
const PHASE = [FIRST];

describe('tickBossPhase', () => {
  it('stays calm above half health and enrages exactly once', () => {
    const state = createBossPhaseState();
    expect(tickBossPhase(state, PHASE, 10, 51)).toEqual({ entered: null, ability: null });
    expect(tickBossPhase(state, PHASE, 0.1, 50).entered).toBe(0);
    expect(tickBossPhase(state, PHASE, 0.1, 40).entered).toBeNull();
  });

  it('uses its first move after the opening delay, then one per interval', () => {
    const state = createBossPhaseState();
    tickBossPhase(state, PHASE, 0, 50);
    expect(tickBossPhase(state, PHASE, 0.9, 50).ability).toBeNull();
    expect(tickBossPhase(state, PHASE, 0.2, 50).ability).not.toBeNull();
    expect(tickBossPhase(state, PHASE, 3.8, 50).ability).toBeNull();
    expect(tickBossPhase(state, PHASE, 0.2, 50).ability).not.toBeNull();
  });

  it('acts more often with a shorter cooldown', () => {
    const state = createBossPhaseState();
    tickBossPhase(state, PHASE, 0, 50, 0.5);
    tickBossPhase(state, PHASE, 1, 50, 0.5);
    expect(tickBossPhase(state, PHASE, 2.1, 50, 0.5).ability).not.toBeNull();
  });

  it('never repeats a move twice in a row', () => {
    const state = createBossPhaseState();
    const rng = createSeededRng(5);
    tickBossPhase(state, PHASE, 0, 50, 1, rng);
    const kinds = Array.from({ length: 12 }, () => tickBossPhase(state, PHASE, 4, 50, 1, rng).ability?.kind);
    kinds.slice(1).forEach((kind, i) => expect(kind).not.toBe(kinds[i]));
  });
});

describe('several phases', () => {
  const last: BossPhaseConfig = { hpPct: 25, firstDelaySec: 0.5, intervalSec: 2, abilities: [charge] };

  it('enters each phase once, in order, and only uses the moves of the current one', () => {
    const state = createBossPhaseState();
    const phases = [{ ...FIRST, abilities: [ring] }, last];
    expect(tickBossPhase(state, phases, 0.1, 49).entered).toBe(0);
    expect(tickBossPhase(state, phases, 1.1, 40).ability?.kind).toBe('bullet_ring');
    expect(tickBossPhase(state, phases, 0.1, 25)).toEqual({ entered: 1, ability: null });
    expect(tickBossPhase(state, phases, 0.1, 24).entered).toBeNull();
    expect(tickBossPhase(state, phases, 0.6, 24).ability?.kind).toBe('charge');
    expect(tickBossPhase(state, phases, 2, 24).ability?.kind).toBe('charge');
  });

  it('goes straight to the last phase when one blow skips over the others', () => {
    const state = createBossPhaseState();
    expect(tickBossPhase(state, [FIRST, last], 0.1, 10).entered).toBe(1);
  });
});

describe('boss move geometry', () => {
  it('hits only what stands inside the charge lane', () => {
    const lane = { x: 0, y: 0, angle: Math.PI / 2, length: 300, width: 80 };
    expect(isInsideLane({ x: 0, y: 150 }, lane)).toBe(true);
    expect(isInsideLane({ x: 39, y: 299 }, lane)).toBe(true);
    expect(isInsideLane({ x: 45, y: 150 }, lane)).toBe(false);
    expect(isInsideLane({ x: 0, y: -20 }, lane)).toBe(false);
    expect(isInsideLane({ x: 0, y: 320 }, lane)).toBe(false);
  });

  it('spreads bullets evenly and turns every second wave into the gaps', () => {
    const first = ringAngles(4, 0);
    const second = ringAngles(4, 1);
    expect(first).toHaveLength(4);
    expect(first[1]! - first[0]!).toBeCloseTo(Math.PI / 2);
    expect(second[0]! - first[0]!).toBeCloseTo(Math.PI / 4);
  });
});

describe('boss phase data', () => {
  it('gives every stage boss telegraphed moves in phases that follow each other', () => {
    for (const stage of STAGES) {
      const phases = ENEMY_MAP[stage.boss.archetypeId]?.bossConfig?.phases ?? [];
      expect(phases.length, stage.id).toBeGreaterThan(0);
      expect(phases.map((phase) => phase.hpPct)).toEqual(phases.map((phase) => phase.hpPct).sort((a, b) => b - a));
      for (const { abilities } of phases) {
        expect(abilities.length).toBeGreaterThanOrEqual(2);
        for (const ability of abilities) {
          expect(ability.telegraphSec).toBeGreaterThanOrEqual(0.7);
          if (ability.kind === 'summon') expect(ENEMY_MAP[ability.archetypeId]).toBeDefined();
        }
      }
    }
  });

  it('gives the boss of the third stage three stages of its own: calm, and two phases', () => {
    const phases = ENEMY_MAP[STAGES[2]!.boss.archetypeId]!.bossConfig!.phases!;
    expect(phases).toHaveLength(2);
    expect(phases[1]!.abilities.some((ability) => ability.kind === 'eruption')).toBe(true);
    expect(phases[1]!.intervalSec).toBeLessThan(phases[0]!.intervalSec);
  });
});
