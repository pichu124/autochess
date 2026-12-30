import type { RoomDefinition, SoundMaterial, SoundPart, SoundRecipe } from './types';

/**
 * Turns the recipes of `sounds.json` into samples. Blows are built like the real thing: a crack of noise, the
 * body of whatever was struck ringing in its own overtones, and a thump underneath.
 */

/** An envelope is this many e-folds down when a part ends: about -60 dB. */
const FALL = 6.9;
const FADE_OUT_SEC = 0.012;
const PEAK = 0.96;
/** How far above full strength a deep recording may be pushed before it is softened. */
const MOST_PUSH = 1.5;
/** Below this share of its peak a recording has not begun yet. */
const BEGIN_SHARE = 0.02;
/** What a phone's speaker leaves out. */
const PHONE_CUTOFF = 400;
const WINDOW_SEC = 0.05;

interface Body {
  /** Overtones as multiples of the base pitch. */
  modes: readonly number[];
  /** How much faster high overtones die than the base one. */
  damp: number;
  /** Share of `sec` the base tone rings. */
  ring: number;
}

const BODIES: Record<SoundMaterial, Body> = {
  metal: { modes: [1, 1.51, 2.76, 3.9, 5.4, 7.1, 8.93], damp: 0.35, ring: 1 },
  blade: { modes: [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.2, 6.7], damp: 0.25, ring: 1 },
  wood: { modes: [1, 2.57, 4.35, 6.1], damp: 1.1, ring: 0.4 },
  glass: { modes: [1, 2.32, 4.25, 6.63], damp: 0.5, ring: 0.9 },
  bell: { modes: [0.5, 1, 1.2, 1.5, 2, 2.67, 3, 4.1], damp: 0.6, ring: 1 },
  stone: { modes: [1, 1.62, 2.3, 3.14, 4.4], damp: 0.9, ring: 0.3 },
  drum: { modes: [1, 1.59, 2.14, 2.3, 2.65, 2.92], damp: 0.7, ring: 0.7 },
};

const lengthOf = (part: SoundPart) => (part.delay ?? 0) + part.sec + (part.kind === 'grains' ? part.span : 0);
const spread = (rng: () => number, amount: number) => 1 + (rng() * 2 - 1) * amount;

/** Rises for `attack` seconds, then dies away until `sec`. */
function envelope(time: number, sec: number, attack: number): number {
  if (time < attack) return time / attack;
  return Math.exp((-FALL * (time - attack)) / Math.max(1e-4, sec - attack));
}

function wave(kind: 'sine' | 'square' | 'saw' | 'triangle', phase: number): number {
  const turn = phase - Math.floor(phase);
  if (kind === 'sine') return Math.sin(2 * Math.PI * turn);
  if (kind === 'triangle') return 1 - 4 * Math.abs(turn - 0.5);
  // Rounded edges: hard ones alias into a whine.
  if (kind === 'square') return Math.tanh(4 * Math.sin(2 * Math.PI * turn));
  return 2 * turn - 1 - Math.max(0, (turn - 0.94) / 0.06) * 2;
}

function addTone(out: Float32Array, rate: number, part: Extract<SoundPart, { kind: 'tone' }>, rng: () => number): void {
  const { from, to, sec, gain, attack = 0.003, fall = 1, fm, vibrato, detune } = part;
  const start = Math.floor((part.delay ?? 0) * rate);
  const voices = detune ? [2 ** (-detune / 1200), 2 ** (detune / 1200)] : [1];
  for (const voice of voices) {
    let phase = rng();
    let modulator = 0;
    for (let i = 0; i < sec * rate; i += 1) {
      const time = i / rate;
      const glide = Math.min(1, time / (sec * fall));
      let hz = from * (to / from) ** glide * voice;
      if (vibrato) hz *= 2 ** ((Math.sin(2 * Math.PI * vibrato.hz * time) * vibrato.cents) / 1200);
      const loud = envelope(time, sec, attack);
      if (fm) {
        modulator += (hz * fm.ratio) / rate;
        hz += Math.sin(2 * Math.PI * modulator) * hz * fm.depth * loud;
      }
      phase += hz / rate;
      out[start + i]! += (wave(part.wave, phase) * loud * gain) / voices.length;
    }
  }
}

/** Noise through a state-variable filter whose cut-off glides. */
function addNoise(out: Float32Array, rate: number, part: Extract<SoundPart, { kind: 'noise' }>, rng: () => number): void {
  const { from, to, sec, gain, attack = 0.001, q = 0.8, filter, flutter } = part;
  const start = Math.floor((part.delay ?? 0) * rate);
  // Two integrators solved together stay stable at any setting.
  let first = 0;
  let second = 0;
  for (let i = 0; i < sec * rate; i += 1) {
    const time = i / rate;
    const hz = Math.min(rate * 0.45, from * (to / from) ** (time / sec));
    const g = Math.tan((Math.PI * hz) / rate);
    const input = rng() * 2 - 1;
    const band = (first + g * (input - second)) / (1 + g * (g + 1 / q));
    const low = second + g * band;
    first = 2 * band - first;
    second = 2 * low - second;
    const picked = filter === 'low' ? low : filter === 'high' ? input - band / q - low : band;
    const sway = flutter ? 1 - flutter.depth * (0.5 + 0.5 * Math.sin(2 * Math.PI * flutter.hz * time)) : 1;
    out[start + i]! += picked * envelope(time, sec, attack) * gain * sway;
  }
}

function strike(out: Float32Array, rate: number, at: number, material: SoundMaterial, hz: number, sec: number, gain: number, bright: number, rng: () => number): void {
  const { modes, damp, ring } = BODIES[material];
  const start = Math.floor(at * rate);
  modes.forEach((ratio, i) => {
    const pitch = hz * ratio * spread(rng, 0.012);
    if (pitch > rate * 0.45) return;
    const length = (sec * ring) / ratio ** damp;
    const loud = gain * bright ** i * spread(rng, 0.25);
    // Two samples back give the next one: far cheaper than a sine each time.
    const step = 2 * Math.cos((2 * Math.PI * pitch) / rate);
    const decay = Math.exp(-FALL / (length * rate));
    let last = 0;
    let now = Math.sin((2 * Math.PI * pitch) / rate);
    let level = loud;
    for (let n = 0; n < length * rate && start + n < out.length; n += 1) {
      out[start + n]! += now * level;
      const next = step * now - last;
      last = now;
      now = next;
      level *= decay;
    }
  });
}

/** Many small knocks after each other: splinters, embers, gravel, sparkles. */
function addGrains(out: Float32Array, rate: number, part: Extract<SoundPart, { kind: 'grains' }>, rng: () => number): void {
  const { count, span, hz: [lowest, highest], sec, gain, material, bright = 0.5 } = part;
  for (let i = 0; i < count; i += 1) {
    // Dense at first, thinning out.
    const share = ((i + rng()) / count) ** 1.6;
    const hz = lowest * (highest / lowest) ** rng();
    strike(out, rate, (part.delay ?? 0) + share * span, material, hz, sec * spread(rng, 0.4), gain * (1 - 0.7 * share) * spread(rng, 0.5), bright, rng);
  }
}

/** A plucked string: a burst of noise running round a loop that dulls it a little every turn. */
function addString(out: Float32Array, rate: number, part: Extract<SoundPart, { kind: 'string' }>, rng: () => number): void {
  const { hz, sec, gain, bright = 0.5 } = part;
  const start = Math.floor((part.delay ?? 0) * rate);
  const loop = Float32Array.from({ length: Math.max(2, Math.round(rate / hz)) }, () => rng() * 2 - 1);
  const loss = Math.exp(-FALL / (sec * hz));
  let last = 0;
  for (let i = 0; i < sec * rate; i += 1) {
    const at = i % loop.length;
    const value = loop[at]!;
    out[start + i]! += value * gain * Math.min(1, (sec * rate - i) / (0.1 * sec * rate));
    last = value * (0.5 + bright / 2) + last * (0.5 - bright / 2);
    loop[at] = last * loss;
  }
}

/** The three strongest resonances of the mouth for each vowel, in Hz. */
const VOWELS: Record<string, readonly [number, number, number]> = {
  a: [800, 1250, 2600],
  e: [500, 1900, 2600],
  i: [300, 2300, 3000],
  o: [470, 850, 2500],
  u: [340, 720, 2400],
};
const FORMANTS = [{ gain: 1, q: 7 }, { gain: 0.7, q: 9 }, { gain: 0.3, q: 9 }] as const;
const GROWL_HZ = 31;

/** A buzzing throat behind a mouth that changes shape. */
function addVoice(out: Float32Array, rate: number, part: Extract<SoundPart, { kind: 'voice' }>, rng: () => number): void {
  const { vowels, from, to, sec, gain, size = 1, rough = 0, breath = 0.12 } = part;
  const start = Math.floor((part.delay ?? 0) * rate);
  const shapes = [...vowels].map((letter) => VOWELS[letter]!);
  const state = FORMANTS.map(() => ({ first: 0, second: 0 }));
  const count = sec * rate;
  let phase = rng();
  for (let i = 0; i < count; i += 1) {
    const share = i / count;
    const wobble = 1 + 0.012 * Math.sin(2 * Math.PI * 6 * (i / rate));
    phase += (from * (to / from) ** share * wobble) / rate;
    const growl = 1 - rough * (0.45 + 0.45 * Math.sin((2 * Math.PI * GROWL_HZ * i) / rate));
    const input = wave('saw', phase) * growl + (rng() * 2 - 1) * (breath + rough * 0.25);
    const along = share * (shapes.length - 1);
    const left = Math.min(shapes.length - 1, Math.floor(along));
    const right = Math.min(shapes.length - 1, left + 1);
    let value = 0;
    FORMANTS.forEach(({ gain: loud, q }, n) => {
      const hz = Math.min(rate * 0.45, (shapes[left]![n]! + (shapes[right]![n]! - shapes[left]![n]!) * (along - left)) * size);
      const g = Math.tan((Math.PI * hz) / rate);
      const mouth = state[n]!;
      const band = (mouth.first + g * (input - mouth.second)) / (1 + g * (g + 1 / q));
      const low = mouth.second + g * band;
      mouth.first = 2 * band - mouth.first;
      mouth.second = 2 * low - mouth.second;
      value += (band / q) * loud * 3;
    });
    // Opens quickly, holds, closes softly.
    out[start + i]! += value * gain * Math.min(1, share / 0.08) * Math.min(1, (1 - share) / 0.35);
  }
}

function phoneFilter(samples: Float32Array, rate: number): Float32Array {
  const keep = Math.exp((-2 * Math.PI * PHONE_CUTOFF) / rate);
  const heard = new Float32Array(samples.length);
  let previous = 0;
  let value = 0;
  for (let i = 0; i < samples.length; i += 1) {
    value = keep * (value + samples[i]! - previous);
    previous = samples[i]!;
    heard[i] = value;
  }
  return heard;
}

/** RMS of the loudest moment. */
function loudest(samples: Float32Array, rate: number): number {
  const window = Math.max(1, Math.floor(rate * WINDOW_SEC));
  let sum = 0;
  let most = 0;
  for (let i = 0; i < samples.length; i += 1) {
    sum += samples[i]! ** 2;
    if (i >= window) sum -= samples[i - window]! ** 2;
    most = Math.max(most, sum);
  }
  return Math.sqrt(most / window);
}

/** How loud a sound is on a phone, at its loudest moment. */
export function loudness(samples: Float32Array, rate: number): number {
  return loudest(phoneFilter(samples, rate), rate);
}

/** Share of a sound's strength that a phone's speaker can play. */
export function midShare(samples: Float32Array, rate: number): number {
  return loudness(samples, rate) / Math.max(1e-9, loudest(samples, rate));
}

export function renderSound({ parts, drive = 1, level }: SoundRecipe, rate: number, rng: () => number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.ceil((Math.max(...parts.map(lengthOf)) + 0.01) * rate));
  for (const part of parts) {
    if (part.kind === 'tone') addTone(out, rate, part, rng);
    else if (part.kind === 'noise') addNoise(out, rate, part, rng);
    else if (part.kind === 'body') strike(out, rate, part.delay ?? 0, part.material, part.hz * spread(rng, 0.02), part.sec, part.gain, part.bright ?? 0.6, rng);
    else if (part.kind === 'grains') addGrains(out, rate, part, rng);
    else if (part.kind === 'voice') addVoice(out, rate, part, rng);
    else addString(out, rate, part, rng);
  }
  let peak = 1e-9;
  for (const value of out) peak = Math.max(peak, Math.abs(value));
  // Saturation makes a blow dense and warm.
  for (let i = 0; i < out.length; i += 1) out[i] = Math.tanh((out[i]! / peak) * drive);
  return settle(out, 10 ** (level / 20) / Math.max(1e-9, loudness(out, rate)), rate);
}

/** Brings a sound to its loudness in place, rounds off what is too strong and fades the end. */
function settle(out: Float32Array<ArrayBuffer>, scale: number, rate: number): Float32Array<ArrayBuffer> {
  const fade = Math.floor(FADE_OUT_SEC * rate);
  for (let i = 0; i < out.length; i += 1) {
    const value = out[i]! * scale * Math.min(1, (out.length - 1 - i) / fade);
    out[i] = Math.abs(value) < 0.6 ? value : Math.sign(value) * (0.6 + (PEAK - 0.6) * Math.tanh((Math.abs(value) - 0.6) / (PEAK - 0.6)));
  }
  return out;
}

/** Makes a recording start on the blow and as loud as the recipe it stands in for. */
export function tuneRecording(samples: Float32Array, rate: number, level: number): Float32Array<ArrayBuffer> {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  if (peak === 0) return new Float32Array(samples.length);
  const begin = samples.findIndex((value) => Math.abs(value) > peak * BEGIN_SHARE);
  const out = new Float32Array(samples.subarray(Math.max(0, begin - Math.floor(0.002 * rate))));
  return settle(out, Math.min(10 ** (level / 20) / Math.max(1e-9, loudness(out, rate)), MOST_PUSH / peak), rate);
}

/** What a place answers to a single clap, for the left and the right ear. */
export function makeRoom({ sec, tone }: RoomDefinition, rate: number, rng: () => number): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const side = () => {
    const out = new Float32Array(Math.ceil(sec * rate));
    const start = 1 - Math.exp((-2 * Math.PI * tone) / rate);
    let low = 0;
    let energy = 0;
    for (let i = 0; i < out.length; i += 1) {
      const share = i / out.length;
      // Walls swallow the high notes first.
      low += (rng() * 2 - 1 - low) * start * (1 - 0.7 * share);
      out[i] = low * Math.exp(-FALL * share) * Math.min(1, i / (0.006 * rate));
      energy += out[i]! ** 2;
    }
    const scale = 1 / Math.sqrt(energy);
    return out.map((value) => value * scale);
  };
  return [side(), side()];
}
