import type { BossAbility, BossPhaseConfig } from './types';

export interface BossPhaseState {
  /** Index of the phase the boss is in; -1 while calm. */
  phase: number;
  nextMoveSec: number;
  lastIndex: number;
}

export function createBossPhaseState(): BossPhaseState {
  return { phase: -1, nextMoveSec: 0, lastIndex: -1 };
}

/**
 * Advances a boss through its phases. Moves come in random order without repeating the last one.
 * `entered` is the phase that just began.
 * `cooldownMult` below 1 makes the boss act more often. Moves in `lost` never come.
 */
export function tickBossPhase(
  state: BossPhaseState,
  phases: readonly BossPhaseConfig[],
  dtSec: number,
  hpPct: number,
  cooldownMult = 1,
  rng: () => number = Math.random,
  lost: ReadonlySet<BossAbility['kind']> = new Set(),
): { entered: number | null; ability: BossAbility | null } {
  const reached = phases.reduce((last, phase, index) => (hpPct <= phase.hpPct ? index : last), -1);
  if (reached > state.phase) {
    state.phase = reached;
    state.nextMoveSec = phases[reached]!.firstDelaySec;
    state.lastIndex = -1;
    return { entered: reached, ability: null };
  }
  const config = phases[state.phase];
  if (!config) return { entered: null, ability: null };

  state.nextMoveSec -= dtSec;
  if (state.nextMoveSec > 0) return { entered: null, ability: null };
  state.nextMoveSec += config.intervalSec * cooldownMult;

  const left = config.abilities.map((_, index) => index).filter((index) => !lost.has(config.abilities[index]!.kind));
  const choices = left.filter((index) => index !== state.lastIndex || left.length === 1);
  const chosen = choices[Math.min(choices.length - 1, Math.floor(rng() * choices.length))];
  if (chosen === undefined) return { entered: null, ability: null };
  state.lastIndex = chosen;
  return { entered: null, ability: config.abilities[chosen]! };
}

/** Directions a beam passes through, one after the other, with `middle` halfway. */
export function sweepAngles(middle: number, arcDeg: number, beams: number): number[] {
  const arc = (arcDeg * Math.PI) / 180;
  return Array.from({ length: beams }, (_, i) => middle - arc / 2 + (arc * i) / Math.max(1, beams - 1));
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
