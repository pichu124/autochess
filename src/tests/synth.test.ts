import { describe, expect, it } from 'vitest';
import { loudness, makeRoom, midShare, renderSound, tuneRecording } from '../core/synth';
import { createSeededRng } from '../core/rng';
import type { SoundRecipe } from '../core/types';
import { SOUNDS } from '../data';

const RATE = 32_000;
const dB = (value: number) => 20 * Math.log10(value);
const recipe = (change: Partial<SoundRecipe> = {}): SoundRecipe => ({
  throttleMs: 0,
  level: -20,
  parts: [{ kind: 'tone', wave: 'sine', from: 800, to: 800, sec: 0.4, gain: 1 }],
  ...change,
});
const render = (def: SoundRecipe, seed = 1) => renderSound(def, RATE, createSeededRng(seed));

/** Upward zero crossings a second. */
function pitchOf(samples: Float32Array, from: number, to: number): number {
  let crossings = 0;
  for (let i = Math.floor(from * RATE) + 1; i < to * RATE; i += 1) if (samples[i - 1]! < 0 && samples[i]! >= 0) crossings += 1;
  return crossings / (to - from);
}

describe('the synthesiser', () => {
  it('is as long as its longest part, delay included', () => {
    const { length } = render(recipe({ parts: [{ kind: 'tone', wave: 'sine', from: 400, to: 400, sec: 0.2, gain: 1, delay: 0.3 }] }));
    expect(length / RATE).toBeCloseTo(0.5, 1);
  });

  it('glides from one pitch to the other', () => {
    const samples = render(recipe({ parts: [{ kind: 'tone', wave: 'sine', from: 1000, to: 250, sec: 0.6, gain: 1 }] }));
    expect(pitchOf(samples, 0, 0.05)).toBeGreaterThan(850);
    expect(pitchOf(samples, 0.45, 0.6)).toBeLessThan(400);
  });

  it('brings every sound to its level, whatever its parts add up to', () => {
    for (const gain of [0.05, 1, 6]) {
      const samples = render(recipe({ level: -22, parts: [{ kind: 'noise', filter: 'band', from: 1500, to: 900, sec: 0.3, gain }] }));
      expect(dB(loudness(samples, RATE))).toBeCloseTo(-22, 0);
    }
  });

  it('plays the same twice from one seed and a little different from another', () => {
    const def = recipe({ parts: [{ kind: 'body', material: 'metal', hz: 500, sec: 0.3, gain: 1 }] });
    expect(render(def, 4)).toEqual(render(def, 4));
    expect(render(def, 4)).not.toEqual(render(def, 5));
  });

  it('lets metal ring longer than wood', () => {
    const tail = (material: 'metal' | 'wood') => {
      const samples = render(recipe({ parts: [{ kind: 'body', material, hz: 500, sec: 0.5, gain: 1 }] }));
      return loudness(samples.slice(RATE * 0.2), RATE) / loudness(samples, RATE);
    };
    expect(tail('metal')).toBeGreaterThan(tail('wood') * 3);
  });

  it('keeps noise steady however high and wide its filter is set', () => {
    for (const q of [0.5, 0.7, 2.5]) {
      const samples = render(recipe({ parts: [{ kind: 'noise', filter: 'band', from: 9000, to: 4000, sec: 0.3, gain: 1, q }] }));
      const early = loudness(samples.slice(0, RATE * 0.1), RATE);
      const later = loudness(samples.slice(RATE * 0.1, RATE * 0.2), RATE);
      expect(later / early, String(q)).toBeGreaterThan(0.05);
      expect(later / early, String(q)).toBeLessThan(0.8);
    }
  });

  it('makes a room that dies away on both sides', () => {
    const [left, right] = makeRoom({ sec: 1, tone: 3000, mix: 0.3 }, RATE, createSeededRng(3));
    expect(left).not.toEqual(right);
    expect(loudness(left.slice(RATE * 0.6), RATE)).toBeLessThan(loudness(left.slice(0, RATE * 0.2), RATE) / 5);
  });
});

describe('every sound of the game', () => {
  it.each(Object.entries(SOUNDS))('%s is clean, short and heard on a phone', (_id, def) => {
    for (let take = 0; take < (def.takes ?? 1); take += 1) {
      const samples = render(def, take + 1);
      let peak = 0;
      for (const value of samples) {
        if (!Number.isFinite(value)) throw new Error("broken sample");
        peak = Math.max(peak, Math.abs(value));
      }
      expect(peak).toBeLessThanOrEqual(1);
      // Ends in silence, so nothing clicks.
      expect(Math.abs(samples[samples.length - 1]!)).toBeLessThan(0.002);
      expect(samples.length / RATE).toBeLessThanOrEqual(2.6);
      // A phone's speaker plays next to nothing below 400 Hz.
      expect(midShare(samples, RATE)).toBeGreaterThan(0.12);
      expect(dB(loudness(samples, RATE))).toBeGreaterThan(def.level - 3);
    }
  });
});

describe('a recorded sound', () => {
  const RATE_HERE = 32000;
  const knock = (gain: number, silence = 0, sec = 0.4) =>
    Float32Array.from({ length: Math.round((silence + sec) * RATE_HERE) }, (_, i) => {
      const at = i / RATE_HERE - silence;
      return at < 0 ? 0 : gain * Math.exp(-at * 9) * Math.sin(2 * Math.PI * 900 * at);
    });

  it('starts at once, however long the file keeps quiet first', () => {
    const tuned = tuneRecording(knock(0.5, 0.05), RATE_HERE, -24);
    expect(tuned.findIndex((value) => Math.abs(value) > 0.01)).toBeLessThan(0.006 * RATE_HERE);
    expect(tuned.length).toBeLessThan(0.41 * RATE_HERE);
  });

  it('is as loud as the recipe asks, whatever the file was', () => {
    for (const gain of [0.05, 0.9]) expect(20 * Math.log10(loudness(tuneRecording(knock(gain), RATE_HERE, -24), RATE_HERE))).toBeCloseTo(-24, 0);
  });

  it('is never pushed until it breaks, and ends softly', () => {
    const deep = Float32Array.from({ length: RATE_HERE }, (_, i) => 0.8 * Math.sin((2 * Math.PI * 40 * i) / RATE_HERE));
    const tuned = tuneRecording(deep, RATE_HERE, -10);
    expect(Math.max(...tuned.map(Math.abs))).toBeLessThan(1);
    expect(Math.abs(tuned.at(-1)!)).toBeLessThan(0.01);
  });

  it('stays silent when the file is empty', () => {
    expect([...tuneRecording(new Float32Array(100), RATE_HERE, -20)].every((value) => value === 0)).toBe(true);
  });
});
