import type { BuzzConfig, BuzzKind } from './types';

export interface Buzz {
  pattern: number[];
  level: number;
  /** When it is over. */
  until: number;
}

/** The buzz to play now, or null while one at least as strong is still going. */
export function nextBuzz(playing: Buzz | null, kind: BuzzKind, nowMs: number, config: BuzzConfig): Buzz | null {
  const { pattern, level } = config[kind];
  if (playing && nowMs <= playing.until && playing.level >= level) return null;
  return { pattern, level, until: nowMs + pattern.reduce((sum, ms) => sum + ms, 0) };
}
