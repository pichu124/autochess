import type { RigClipId } from './types';

/** What a filmed character can be doing. */
export type FilmClipId = 'idle' | 'walk' | 'windup' | 'strike' | 'ultimate' | 'hurt' | 'fall' | 'cheer';

/** Where each clip starts on the strip and how many pictures it has. */
export type FilmClips = Record<FilmClipId, readonly [first: number, count: number]>;

export type FilmAction = 'windup' | 'strike' | Exclude<RigClipId, 'hurt'>;

export interface FilmState {
  timeSec: number;
  /** 0 = standing, 1 = full stride. */
  walk: number;
  stepPhase: number;
  action: { clip: FilmAction; progress: number } | null;
  hurt: { progress: number } | null;
}

const IDLE_SEC = 2.4;
/** Slower than this it slides along standing up. */
const WALKING = 0.25;
/** Clips only the jointed puppets have. */
const STAND_IN: Partial<Record<FilmAction, FilmClipId>> = { command: 'cheer', roar: 'ultimate' };

/** The picture to show right now. */
export function filmFrame(clips: FilmClips, { timeSec, walk, stepPhase, action, hurt }: FilmState): number {
  const once = ([first, count]: FilmClips[FilmClipId], progress: number) => first + Math.min(count - 1, Math.floor(progress * count));
  const round = ([first, count]: FilmClips[FilmClipId], turns: number) => first + Math.floor((turns - Math.floor(turns)) * count);
  if (action) return once(clips[STAND_IN[action.clip] ?? (action.clip as FilmClipId)], action.progress);
  if (hurt) return once(clips.hurt, hurt.progress);
  if (walk > WALKING) return round(clips.walk, stepPhase / (Math.PI * 2));
  return round(clips.idle, timeSec / IDLE_SEC);
}
