import type { SoundRecipe, VoiceConfig, VoiceDefinition, VoiceMood } from './types';

const semitones = (steps: number) => 2 ** (steps / 12);

/** What someone calls out: made-up syllables, with the tune of the moment and the throat of the speaker. */
export function voiceRecipe({ hz, size, rough, breath, say }: VoiceDefinition, mood: VoiceMood, { moods, throttleMs }: VoiceConfig, isBoss = false): SoundRecipe {
  const { first, last, glide, sec, gapSec, level, bossLevel } = moods[mood];
  const words = (say[mood] ?? 'a').split(' ');
  // Big creatures speak slowly.
  const pace = isBoss ? 1.7 : 1;
  return {
    throttleMs,
    group: 'voice',
    level: isBoss ? bossLevel : level,
    room: isBoss ? 0.4 : 0.12,
    spread: 0.6,
    drive: 1.3 + (rough ?? 0),
    parts: words.map((vowels, i) => {
      const step = words.length > 1 ? first + ((last - first) * i) / (words.length - 1) : last;
      // The last syllable is drawn out.
      const long = i === words.length - 1 ? 1.5 : 1;
      return {
        kind: 'voice',
        vowels,
        from: hz * semitones(step),
        to: hz * semitones(step + glide),
        sec: sec * pace * long,
        gain: 1,
        delay: i * (sec + gapSec) * pace,
        size,
        rough,
        breath,
      };
    }),
  };
}
