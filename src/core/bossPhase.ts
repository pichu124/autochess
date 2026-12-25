import type { BossAbility, BossPhaseConfig } from './types';

export interface BossPhaseState {
  enraged: boolean;
  nextMoveSec: number;
  lastIndex: number;
}

export function createBossPhaseState(): BossPhaseState {
  return { enraged: false, nextMoveSec: 0, lastIndex: -1 };
}

/**
 * Advances a boss's second phase. Moves come in random order without repeating the last one.
 * `cooldownMult` below 1 makes the boss act more often.
 */
export function tickBossPhase(
  state: BossPhaseState,
  config: BossPhaseConfig,
  dtSec: number,
  hpPct: number,
  cooldownMult = 1,
  rng: () => number = Math.random,
): { enraged: boolean; ability: BossAbility | null } {
  if (!state.enraged) {
    if (hpPct > config.hpPct) return { enraged: false, ability: null };
    state.enraged = true;
    state.nextMoveSec = config.firstDelaySec;
    return { enraged: true, ability: null };
  }

  state.nextMoveSec -= dtSec;
  if (state.nextMoveSec > 0) return { enraged: false, ability: null };
  state.nextMoveSec += config.intervalSec * cooldownMult;

  const choices = config.abilities
    .map((_, index) => index)
    .filter((index) => index !== state.lastIndex || config.abilities.length === 1);
  state.lastIndex = choices[Math.min(choices.length - 1, Math.floor(rng() * choices.length))] ?? 0;
  return { enraged: false, ability: config.abilities[state.lastIndex] ?? null };
}

export interface Lane {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
}

/** Whether a point is on the strip that starts at (x, y) and runs along `angle`. */
export function isInsideLane(point: { x: number; y: number }, lane: Lane): boolean {
  const dx = point.x - lane.x;
  const dy = point.y - lane.y;
  const along = dx * Math.cos(lane.angle) + dy * Math.sin(lane.angle);
  const across = Math.abs(dy * Math.cos(lane.angle) - dx * Math.sin(lane.angle));
  return along >= 0 && along <= lane.length && across <= lane.width / 2;
}

/** Evenly spread directions; every odd wave is turned to fill the gaps of the one before. */
export function ringAngles(count: number, wave: number): number[] {
  const step = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i) => step * (i + (wave % 2) / 2));
}
