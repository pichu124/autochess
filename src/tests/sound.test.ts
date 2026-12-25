import { beforeEach, describe, expect, it } from 'vitest';
import { FEEL_CONFIG, SOUNDS } from '../data';
import { SoundSystem } from '../game/systems/SoundSystem';

/** Counts started sources instead of making noise. */
class FakeAudio {
  started = 0;
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  private node() {
    const param = () => ({ value: 0, setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined });
    const node = {
      type: '', buffer: null, frequency: param(), gain: param(),
      connect: (next: unknown) => next,
      start: () => { this.started += 1; },
      stop: () => undefined,
    };
    return node;
  }
  createOscillator() { return this.node(); }
  createGain() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createBufferSource() { return this.node(); }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
  close() { return Promise.resolve(); }
}

let audio: FakeAudio;
let now: number;
let sound: SoundSystem;

beforeEach(() => {
  audio = new FakeAudio();
  now = 1000;
  sound = new SoundSystem(() => audio as unknown as AudioContext, () => now);
  sound.unlock();
});

describe('SoundSystem', () => {
  it('starts one source per layer of a sound', () => {
    sound.play('merge');
    expect(audio.started).toBe(SOUNDS.merge.layers.length);
  });

  it('stays silent when sound is off and before the first touch', () => {
    sound.setEnabled(false);
    sound.play('merge');
    const locked = new SoundSystem(() => audio as unknown as AudioContext, () => now);
    locked.play('merge');
    expect(audio.started).toBe(0);
  });

  it('does not stack the same sound within its throttle time', () => {
    sound.play('hit');
    sound.play('hit');
    expect(audio.started).toBe(SOUNDS.hit.layers.length);
    now += SOUNDS.hit.throttleMs;
    sound.play('hit');
    expect(audio.started).toBe(SOUNDS.hit.layers.length * 2);
  });

  it('survives a browser without audio', () => {
    const none = new SoundSystem(() => { throw new Error('no audio'); }, () => now);
    none.unlock();
    expect(() => none.play('hit')).not.toThrow();
  });
});

describe('feel data', () => {
  it('keeps every sound short and quiet enough to layer', () => {
    for (const [id, def] of Object.entries(SOUNDS)) {
      for (const layer of def.layers) {
        expect(layer.gain, id).toBeLessThanOrEqual(0.4);
        expect((layer.delaySec ?? 0) + layer.durationSec, id).toBeLessThanOrEqual(1.6);
        expect(layer.from, id).toBeGreaterThan(0);
        expect(layer.to, id).toBeGreaterThan(0);
      }
    }
  });

  it('orders shakes from light to heavy', () => {
    const { light, medium, heavy } = FEEL_CONFIG.shake;
    expect(light.intensity).toBeLessThan(medium.intensity);
    expect(medium.intensity).toBeLessThan(heavy.intensity);
  });
});
