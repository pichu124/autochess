import type { FightReplay, ReplayActor, ReplayBlame, ReplayConfig, ReplaySpot } from './types';

/** Remembers the last seconds of a fight, and everyone who fell in it. */
export class FightRecorder {
  private cast: FightReplay['cast'] = {};
  private frames: FightReplay['frames'] = [];
  private lines: FightReplay['lines'] = [];
  private readonly falls: FightReplay['falls'] = [];
  private nextSec = 0;

  constructor(private readonly config: ReplayConfig) {}

  /** Whether the next moment is due, so that nothing is gathered for nothing. */
  isDue(sec: number): boolean {
    return sec >= this.nextSec;
  }

  watch(sec: number, actors: readonly ReplayActor[]): void {
    if (!this.isDue(sec)) return;
    this.nextSec = sec + this.config.everySec - 1e-6;
    this.keep(sec, actors);
  }

  said(sec: number, id: string, text: string): void {
    this.lines.push({ sec, id, text });
  }

  fell(sec: number, id: string, by: ReplayBlame): void {
    this.falls.push({ sec, id, by });
  }

  finish(sec: number, actors: readonly ReplayActor[]): FightReplay {
    this.keep(sec, actors);
    const fromSec = this.frames[0]!.sec;
    return { fromSec, toSec: sec, cast: this.cast, frames: this.frames, falls: this.falls, lines: this.lines.filter((line) => line.sec >= fromSec) };
  }

  private keep(sec: number, actors: readonly ReplayActor[]): void {
    const spots = actors.map(({ id, x, y, hp, maxHp, ...looks }) => {
      this.cast[id] ??= looks;
      return { id, x, y, hpPct: Math.max(0, (100 * hp) / Math.max(1, maxHp)) };
    });
    const from = sec - this.config.keepSec - 1e-6;
    this.frames = [...this.frames.filter((frame) => frame.sec >= from && frame.sec < sec), { sec, spots }];
    this.lines = this.lines.filter((line) => line.sec >= from);
  }
}

/** Where everyone stands at a moment, moving smoothly between two that were kept. */
export function spotsAt({ frames }: FightReplay, sec: number): ReplaySpot[] {
  const after = frames.findIndex((frame) => frame.sec > sec);
  const a = frames[after === -1 ? frames.length - 1 : Math.max(0, after - 1)]!;
  const b = after > 0 ? frames[after]! : a;
  const share = b === a ? 0 : (sec - a.sec) / (b.sec - a.sec);
  return a.spots.map((spot) => {
    const next = b.spots.find(({ id }) => id === spot.id) ?? spot;
    return { ...spot, x: spot.x + (next.x - spot.x) * share, y: spot.y + (next.y - spot.y) * share };
  });
}

const MARGIN = 45;

/** The part of the map that holds everyone the whole time, never closer than `minViewPx`. */
export function replayBounds({ frames }: FightReplay, { minViewPx }: ReplayConfig): { left: number; right: number; top: number; bottom: number } {
  const spots = frames.flatMap((frame) => frame.spots);
  const reach = (values: number[]): [number, number] => {
    const [from, to] = [Math.min(...values) - MARGIN, Math.max(...values) + MARGIN];
    const more = Math.max(0, minViewPx - (to - from)) / 2;
    return [from - more, to + more];
  };
  const [left, right] = reach(spots.map(({ x }) => x));
  const [top, bottom] = reach(spots.map(({ y }) => y));
  return { left, right, top, bottom };
}
