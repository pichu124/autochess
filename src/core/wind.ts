import type { WindConfig } from './types';

/** Which way it blows: 1 to the right, -1 to the left, 0 not at all. */
export function gustAt(wind: WindConfig | undefined, timeSec: number): -1 | 0 | 1 {
  if (!wind) return 0;
  const cycle = wind.calmSec + wind.gustSec;
  if (timeSec % cycle < wind.calmSec) return 0;
  return Math.floor(timeSec / cycle) % 2 === 0 ? 1 : -1;
}

/** Whether the wind carries a shot past its target. The longer the way, the likelier. */
export function missesInWind(wind: WindConfig, gust: number, distance: number, rng: () => number): boolean {
  if (gust === 0) return false;
  return rng() * 100 < wind.missPct * Math.min(1, distance / wind.fullRange);
}
