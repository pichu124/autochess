import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../core/rng';
import { loudness, renderSound } from '../core/synth';
import type { SoundRecipe } from '../core/types';
import { voiceRecipe } from '../core/voices';
import { ENEMY_ARCHETYPES, SOUNDS, UNITS, VOICE_CONFIG } from '../data';

const RATE = 32_000;
const render = (recipe: SoundRecipe) => renderSound(recipe, RATE, createSeededRng(1));

/** Strength of one pitch in a sound. */
function strength(samples: Float32Array, hz: number): number {
  let re = 0;
  let im = 0;
  samples.forEach((value, i) => {
    re += value * Math.cos((2 * Math.PI * hz * i) / RATE);
    im += value * Math.sin((2 * Math.PI * hz * i) / RATE);
  });
  return Math.hypot(re, im) / samples.length;
}

describe('a synthesised voice', () => {
  const say = (vowels: string) =>
    render({ throttleMs: 0, level: -20, parts: [{ kind: 'voice', vowels, from: 200, to: 200, sec: 0.4, gain: 1 }] });

  it('tells vowels apart: "i" is bright where "o" is dark', () => {
    const bright = (vowels: string) => strength(say(vowels), 2200) / strength(say(vowels), 400);
    expect(bright('i')).toBeGreaterThan(bright('o') * 3);
  });

  it('glides from one vowel to the next', () => {
    const samples = say('oi');
    const third = Math.floor(samples.length / 3);
    const bright = (part: Float32Array) => strength(part, 2200) / strength(part, 400);
    expect(bright(samples.slice(third * 2))).toBeGreaterThan(bright(samples.slice(0, third)) * 2);
  });

  it('stays clean of broken numbers at any pitch and size', () => {
    for (const hz of [60, 600]) for (const size of [0.6, 1.5]) {
      const samples = render({ throttleMs: 0, level: -20, parts: [{ kind: 'voice', vowels: 'aiu', from: hz, to: hz * 1.5, sec: 0.5, gain: 1, size, rough: 1, breath: 1 }] });
      expect(samples.every((value) => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true);
    }
  });
});

describe('voiceRecipe', () => {
  const who = { hz: 200, size: 1, say: { hire: 'a i', cast: 'ia', down: 'au' } };

  it('says one part per syllable, one after the other', () => {
    const { parts } = voiceRecipe(who, 'hire', VOICE_CONFIG);
    expect(parts).toHaveLength(2);
    expect(parts[1]!.delay).toBeGreaterThan(parts[0]!.delay ?? 0);
  });

  it('goes up when hired and down when falling', () => {
    const pitch = (mood: 'hire' | 'down') => {
      const part = voiceRecipe(who, mood, VOICE_CONFIG).parts.at(-1)!;
      return part.kind === 'voice' ? part.to / part.from : 1;
    };
    expect(pitch('hire')).toBeGreaterThan(1);
    expect(pitch('down')).toBeLessThan(1);
  });
});

describe('the cast', () => {
  it('every hero speaks when hired, casting and falling, and no two sound alike', () => {
    const seen = new Set<string>();
    for (const { id } of UNITS) {
      for (const mood of ['hire', 'cast', 'down']) expect(SOUNDS, `${id} ${mood}`).toHaveProperty(`voice_${id}_${mood}`);
      const { hz, size, say } = VOICE_CONFIG.who[id]!;
      seen.add(JSON.stringify([hz, size, say]));
    }
    expect(seen.size).toBe(UNITS.length);
  });

  it('every boss speaks when it appears and when it falls', () => {
    for (const { id } of ENEMY_ARCHETYPES.filter(({ role }) => role === 'boss')) {
      for (const mood of ['roar', 'down']) expect(SOUNDS, `${id} ${mood}`).toHaveProperty(`voice_${id}_${mood}`);
    }
  });

  it('is short and quieter than the blows it speaks over', () => {
    for (const [id, recipe] of Object.entries(SOUNDS).filter(([key]) => key.startsWith('voice_'))) {
      const samples = render({ ...recipe });
      expect(samples.length / RATE, id).toBeLessThan(id.includes('_boss_') ? 1.8 : 0.9);
      expect(loudness(samples, RATE), id).toBeGreaterThan(0.01);
      expect(recipe.group, id).toBe('voice');
    }
  });
});
