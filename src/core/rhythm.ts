import type { BeatVerdict, RhythmConfig, SongState } from './types';

/** Time between two beats to press on: one, two or four beats of the tune, so a thumb can follow. */
export function pulseSec(bpm: number, { minPulseSec }: RhythmConfig): number {
  let pulse = 60 / bpm;
  while (pulse < minPulseSec) pulse *= 2;
  return pulse;
}

/** `sinceBeatSec` counts from any beat. */
export function judgeBeat(sinceBeatSec: number, pulse: number, { perfectSec, goodSec }: RhythmConfig): BeatVerdict {
  const into = ((sinceBeatSec % pulse) + pulse) % pulse;
  const away = Math.min(into, pulse - into);
  if (away <= perfectSec) return 'perfect';
  return away <= goodSec ? 'good' : 'off';
}

export function startSong(): SongState {
  return { combo: 0, quietSec: 0 };
}

/** A skill off the beat still works as ever, so it costs nothing either. */
export function advanceSong(song: SongState, verdict: BeatVerdict, { maxCombo }: RhythmConfig): SongState {
  if (verdict === 'off') return song;
  return { combo: Math.min(maxCombo, song.combo + (verdict === 'perfect' ? 2 : 1)), quietSec: 0 };
}

export function tickSong(song: SongState, dtSec: number, { holdSec }: RhythmConfig): SongState {
  if (song.combo === 0) return song;
  const quietSec = song.quietSec + dtSec;
  return quietSec > holdSec ? startSong() : { ...song, quietSec };
}

/** What the whole squad gains while the song lasts. */
export function songBonus({ combo }: SongState, { damagePctPerCombo, hastePctPerCombo }: RhythmConfig): { damagePct: number; hastePct: number } {
  return { damagePct: combo * damagePctPerCombo, hastePct: combo * hastePctPerCombo };
}
