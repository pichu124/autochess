import type { PacingConfig, StageDefinition, WorldEventPoint } from './types';

interface Beat {
  x: number;
  y: number;
  /** Two beats of the same kind in a row are nothing new. */
  kind: string;
  reach: number;
  sec: number;
}

export interface LayoutPace {
  /** Seconds of play between two things of a different kind. */
  waits: number[];
  repeats: number;
  /** Stops that lie so close together that there is no walk between them. */
  clumps: number;
  /** The lower the better. */
  score: number;
}

/** Plays the map in the head of someone who always goes to the nearest thing. */
export function layoutPace(
  { spawnPoint, camps, chests, shrines }: Pick<StageDefinition, 'spawnPoint' | 'camps' | 'chests' | 'shrines'>,
  events: readonly WorldEventPoint[],
  config: PacingConfig,
): LayoutPace {
  const stop = (kind: string) => ({ x, y }: { x: number; y: number }): Beat => ({ x, y, kind, reach: 0, sec: config.stopSec });
  let left: Beat[] = [
    ...camps.map(({ x, y, aggroRadius, enemies }) => ({ x, y, kind: `fight_${enemies[0]?.archetypeId}`, reach: aggroRadius, sec: config.fightSec })),
    ...chests.map(stop('chest')),
    ...shrines.map(stop('shrine')),
    ...events.map(stop('event')),
  ];

  const waits: number[] = [];
  let at: { x: number; y: number } = spawnPoint;
  let [repeats, clumps, waited, last] = [0, 0, 0, ''];
  const far = (beat: Beat) => Math.hypot(beat.x - at.x, beat.y - at.y);
  while (left.length > 0) {
    const next = left.reduce((best, beat) => (far(beat) < far(best) ? beat : best));
    const px = far(next);
    waited += Math.max(0, px - next.reach) / config.speed;
    if (px < config.clumpPx) clumps += 1;
    if (next.kind === last) repeats += 1;
    else {
      waits.push(waited);
      waited = 0;
    }
    waited += next.sec;
    last = next.kind;
    at = next;
    left = left.filter((beat) => beat !== next);
  }
  const late = waits.reduce((sum, sec) => sum + Math.max(0, sec - config.everySec), 0);
  return { waits, repeats, clumps, score: late + repeats * config.repeatCost + clumps * config.clumpCost };
}
