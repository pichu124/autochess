import type { VoiceMood, WeaponSounds } from '../core/types';
import { SOUND_MAP, SOUNDS, type SoundId } from '../data';
import { EventBus } from './EventBus';

const listener = { x: 0, reach: 1 };

/** What the camera shows: its middle, and how far its edges are from there. */
export function setListener(x: number, reach: number): void {
  listener.x = x;
  listener.reach = Math.max(1, reach);
}

/** Where a spot in the world is heard, from -1 (left) to 1 (right). */
export function sideOf(x: number): number {
  return Math.max(-1, Math.min(1, (x - listener.x) / listener.reach)) * SOUND_MAP.width;
}

/** Plays a sound; with `x`, at that spot of the world. Ids may come from data files. */
export function sfx(id: string, x?: number): void {
  EventBus.emit('sfx:play', { id: id as SoundId, side: x === undefined ? 0 : sideOf(x) });
}

/** Lets a hero or boss call out. Whoever has no voice stays silent. */
export function say(who: string, mood: VoiceMood, x?: number): void {
  const id = `voice_${who}_${mood}`;
  if (id in SOUNDS) sfx(id, x);
}

export function weaponOf(id: string): WeaponSounds {
  return SOUND_MAP.units[id] ?? SOUND_MAP.foes[id] ?? SOUND_MAP.foes['*']!;
}

export function ultimateSound(unitId: string): string | null {
  return SOUND_MAP.ultimates[unitId] ?? null;
}
