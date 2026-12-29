import type { MusicConfig, MusicMood, MusicNote, MusicTrack } from './types';

export const STEPS_PER_BAR = 16;

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHAPES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], sus2: [0, 2, 7], sus4: [0, 5, 7] };
const NAME = /^([A-G])([#b]?)(.*)$/;

function split(name: string): { pitch: number; rest: string } {
  const [, letter, accidental, rest] = NAME.exec(name) ?? [];
  if (!letter) throw new Error(`Not a note: ${name}`);
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return { pitch: LETTERS[letter]! + shift, rest: rest ?? '' };
}

/** Semitones counted from C0. */
const semitoneHz = (semitone: number): number => 440 * 2 ** ((semitone - 57) / 12);

/** Pitch of a note such as "Bb3", moved up by some semitones. */
export function noteHz(name: string, transpose = 0): number {
  const { pitch, rest } = split(name);
  return semitoneHz(pitch + Number(rest) * 12 + transpose);
}

/** The three notes of a chord such as "Dm", in semitones above C. */
export function chordNotes(name: string): number[] {
  const { pitch, rest } = split(name);
  const shape = SHAPES[rest];
  if (!shape) throw new Error(`Unknown chord: ${name}`);
  return shape.map((step) => pitch + step);
}

const FIRST_LAND = 'stage_1';
const FIRST_BOSS = 'boss_mist_treant';

/** Which tune belongs to this moment. */
export function trackFor(mood: MusicMood, { stageId, bossId = FIRST_BOSS }: { stageId: string; bossId?: string }, { places, tracks }: MusicConfig): string {
  if (mood === 'village') return 'village';
  if (mood === 'boss') return tracks[bossId] ? bossId : FIRST_BOSS;
  return (places[stageId] ?? places[FIRST_LAND]!)[mood];
}

/** Bars until the track starts over. */
export function trackBars(track: MusicTrack): number {
  return Math.max(track.chords.length, track.melody.bars.length);
}

/**
 * Everything that sounds in one bar. A voice pattern has a character per sixteenth: a digit picks a note of the chord
 * (3 to 5 the same an octave up), "+" strikes the whole chord, "-" holds and "." rests.
 */
export function barNotes(track: MusicTrack, barIndex: number): MusicNote[] {
  const bar = barIndex % trackBars(track);
  const chord = chordNotes(track.chords[bar % track.chords.length]!);
  const notes: MusicNote[] = [];

  for (const { sound, octave, pattern } of track.voices) {
    for (let step = 0; step < STEPS_PER_BAR; step += 1) {
      const mark = pattern[step]!;
      if (mark === '.' || mark === '-') continue;
      let steps = 1;
      while (pattern[step + steps] === '-') steps += 1;
      const picks = mark === '+' ? [0, 1, 2] : [Number(mark)];
      for (const pick of picks) {
        const semitone = chord[pick % 3]! + 12 * (octave + Math.floor(pick / 3));
        notes.push({ kind: 'tone', step, steps, hz: semitoneHz(semitone), sound });
      }
    }
  }

  const { sound, bars } = track.melody;
  let step = 0;
  for (const token of (bars[bar % bars.length] ?? '').split(' ')) {
    const [name = '-', length = '0'] = token.split('/');
    if (name && name !== '-') {
      notes.push({ kind: 'tone', step, steps: Number(length), hz: noteHz(name), sound });
    }
    step += Number(length);
  }

  for (const { kind, pattern } of track.drums) {
    for (let at = 0; at < STEPS_PER_BAR; at += 1) {
      if (pattern[at] === '.') continue;
      notes.push({ kind, step: at, steps: 1, loud: pattern[at] === 'X' });
    }
  }
  return notes;
}
