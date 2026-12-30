import type { Moment, MomentsConfig } from './types';

/** A clip being filmed: how long it runs and what was seen in it. */
export interface Clip {
  sec: number;
  score: number;
  /** When the last moment was seen, and the last foe fell. */
  lastSec: number;
  killSec: number;
  top: Moment | null;
  /** Films the end of a fight, so it waits for the last blow. */
  isLast: boolean;
}

export const newClip = (isLast = false): Clip => ({ isLast, sec: 0, score: 0, lastSec: -Infinity, killSec: -Infinity, top: null });

export const tickClip = (clip: Clip, sec: number): Clip => ({ ...clip, sec: clip.sec + sec });

export function seeMoment(clip: Clip, moment: Moment, { points, chainSec, chainBonus }: MomentsConfig): Clip {
  const isKill = moment.kind === 'kill';
  const chained = isKill && clip.sec - clip.killSec <= chainSec ? chainBonus : 0;
  return {
    ...clip,
    score: clip.score + points[moment.kind] + chained,
    lastSec: clip.sec,
    killSec: isKill ? clip.sec : clip.killSec,
    top: clip.top && points[clip.top.kind] >= points[moment.kind] ? clip.top : moment,
  };
}

/** Whether the clip goes on, is finished, or is not worth finishing. */
export function clipVerdict({ sec, score, lastSec, isLast }: Clip, { holdSec, quietSec, clipSec, maxSec, tailSec }: MomentsConfig): 'go' | 'keep' | 'drop' {
  if (isLast) return sec < holdSec ? 'go' : score > 0 ? 'keep' : 'drop';
  if (score === 0) return sec >= quietSec ? 'drop' : 'go';
  return sec >= maxSec || (sec >= clipSec && sec - lastSec >= tailSec) ? 'keep' : 'go';
}

export const isNearEnd = ({ bossHp, bossMaxHp }: { bossHp?: number | undefined; bossMaxHp?: number | undefined }, { nearEndPct }: MomentsConfig): boolean =>
  bossHp !== undefined && bossMaxHp !== undefined && bossHp * 100 <= bossMaxHp * nearEndPct;

export const isBetterClip = ({ score }: Clip, best: number | null): boolean => score > 0 && score >= (best ?? 0);

export const bestMime = (types: readonly string[], isSupported: (type: string) => boolean): string | null => types.find(isSupported) ?? null;
