import type { SaveState, SecretDefinition, SecretMetric, SecretProgress } from './types';

/** What the player notices: something moves half way there, and the boss itself at the goal. */
export type SecretNews = 'stirs' | 'wakes' | null;

/** `count` is how far the deed has come in this run, not what was added. */
export function advanceSecret(
  progress: SecretProgress | undefined,
  secret: SecretDefinition,
  metric: SecretMetric,
  count: number,
): { progress: SecretProgress; news: SecretNews } {
  const before = progress ?? { count: 0 };
  if (metric !== secret.metric || before.at || before.beaten) return { progress: before, news: null };
  if (count >= secret.goal) return { progress: { ...before, count }, news: 'wakes' };
  const stirs = count >= secret.goal / 2 && !before.stirred;
  return { progress: { ...before, count, ...(stirs && { stirred: true }) }, news: stirs ? 'stirs' : null };
}

interface Point {
  x: number;
  y: number;
}

const DIRECTIONS = 16;

/** A free spot at some distance from the player, as far as possible from everything in `taken`. */
export function secretSpot(
  from: Point,
  map: { width: number; height: number },
  taken: readonly Point[],
  { distance, margin }: { distance: number; margin: number },
): Point {
  let best = from;
  let bestRoom = -1;
  for (let i = 0; i < DIRECTIONS; i += 1) {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    const spot = {
      x: Math.min(map.width - margin, Math.max(margin, from.x + Math.cos(angle) * distance)),
      y: Math.min(map.height - margin, Math.max(margin, from.y + Math.sin(angle) * distance)),
    };
    // Being pushed back by the edge of the map counts against a spot as well.
    const room = Math.min(...[from, ...taken].map((point) => Math.hypot(point.x - spot.x, point.y - spot.y)));
    if (room > bestRoom) [best, bestRoom] = [spot, room];
  }
  return best;
}

export function recordSecret(saveState: SaveState, stageId: string): SaveState {
  if (saveState.secretsBeaten.includes(stageId)) return saveState;
  return { ...saveState, secretsBeaten: [...saveState.secretsBeaten, stageId] };
}
