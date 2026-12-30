import { beforeEach, describe, expect, it } from 'vitest';
import { FEEL_CONFIG, ENEMY_MAP, SOUND_MAP, SOUNDS, STAGES, SUMMONS, UNITS, ACTIVE_SKILLS } from '../data';
import { MELEE_RANGE } from '../core/formation';
import { RECORDINGS } from '../game/recordings';
import { SoundSystem } from '../game/systems/SoundSystem';
import { setListener, sideOf, ultimateSound, weaponOf } from '../game/sfx';

interface Started { rate: number; gain: number; pan: number; length: number }

/** Remembers what was started instead of making noise. */
class FakeAudio {
  started: Started[] = [];
  rooms = 0;
  state = 'running';
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  private param(value = 0) {
    const param = { value, setValueAtTime: (next: number) => { param.value = next; }, setTargetAtTime: () => undefined, linearRampToValueAtTime: () => undefined };
    return param;
  }
  private node(extra: object = {}) {
    const node = { next: null as unknown, connect: (next: unknown) => ((node.next ??= next), next), disconnect: () => undefined, ...extra };
    return node;
  }
  createGain() { return this.node({ gain: this.param(1) }); }
  createStereoPanner() { return this.node({ pan: this.param() }); }
  createDynamicsCompressor() { return this.node({ threshold: this.param(), ratio: this.param(), attack: this.param(), release: this.param(), knee: this.param() }); }
  createConvolver() { this.rooms += 1; return this.node({ buffer: null }); }
  createBufferSource() {
    const source = this.node({ buffer: null as { length: number } | null, playbackRate: this.param(1), onended: null, stop: () => undefined }) as never as {
      next: { gain: { value: number }; next: { pan: { value: number } } }; buffer: { length: number }; playbackRate: { value: number }; start: () => void; onended: (() => void) | null;
    };
    source.start = () => this.started.push({ rate: source.playbackRate.value, gain: source.next.gain.value, pan: source.next.next.pan.value, length: source.buffer.length });
    return source;
  }
  createBuffer(_channels: number, length: number) { return { length, duration: length / 32000, copyToChannel: () => undefined }; }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
  close() { return Promise.resolve(); }
}

let audio: FakeAudio;
let now: number;
let ducked: number;
let sound: SoundSystem;

beforeEach(() => {
  audio = new FakeAudio();
  now = 1000;
  ducked = 0;
  sound = new SoundSystem(() => audio as unknown as AudioContext, () => now, () => { ducked += 1; });
  sound.unlock();
});

describe('SoundSystem', () => {
  it('stays silent when sound is off and before the first touch', () => {
    sound.setEnabled(false);
    sound.play('merge');
    new SoundSystem(() => audio as unknown as AudioContext, () => now).play('merge');
    expect(audio.started).toHaveLength(0);
  });

  it('does not stack the same sound within its throttle time', () => {
    sound.play('hitBlade');
    sound.play('hitBlade');
    expect(audio.started).toHaveLength(1);
    now += SOUNDS.hitBlade.throttleMs;
    sound.play('hitBlade');
    expect(audio.started).toHaveLength(2);
  });

  it('lets one voice speak at a time, and none when voices are off', () => {
    sound.play('voice_frost_fox_cast');
    sound.play('voice_ice_bear_down');
    expect(audio.started).toHaveLength(1);
    now += SOUNDS.voice_frost_fox_cast.throttleMs;
    sound.setVoices(false);
    sound.play('voice_ice_bear_down');
    expect(audio.started).toHaveLength(1);
    sound.setVoices(true);
    sound.play('voice_ice_bear_down');
    expect(audio.started).toHaveLength(2);
  });

  it('never plays the same take of a blow twice in a row, and shifts its pitch', () => {
    for (let i = 0; i < 12; i += 1) {
      now += 5000;
      sound.play('hitBlade');
    }
    expect(new Set(audio.started.map(({ rate }) => rate)).size).toBeGreaterThan(8);
    expect(sound.takesPlayed('hitBlade').every((take, i, all) => take !== all[i - 1])).toBe(true);
  });

  it('puts a sound on the side where it happens', () => {
    sound.play('kill', -0.5);
    expect(audio.started[0]!.pan).toBeCloseTo(-0.5);
  });

  it('climbs with kills in quick succession and starts over after a pause', () => {
    const { climb, spread = 0 } = SOUNDS.kill;
    for (let i = 0; i < 4; i += 1) {
      sound.play('kill');
      now += 200;
    }
    now += climb!.withinMs + 1;
    sound.play('kill');
    const semitones = audio.started.map(({ rate }) => 12 * Math.log2(rate));
    [0, 1, 2, 3].forEach((i) => expect(Math.abs(semitones[i]! - climb!.steps[i]!)).toBeLessThanOrEqual(spread + 0.01));
    expect(Math.abs(semitones[4]!)).toBeLessThanOrEqual(spread + 0.01);
  });

  it('drops everyday blows first when too much happens at once', () => {
    const common = (Object.keys(SOUNDS) as Array<keyof typeof SOUNDS>).filter((id) => SOUNDS[id].common);
    expect(common.length).toBeGreaterThan(SOUND_MAP.commonVoices);
    for (const id of common) sound.play(id);
    expect(audio.started.length).toBe(SOUND_MAP.commonVoices);
    sound.play('boom');
    expect(audio.started.length).toBe(SOUND_MAP.commonVoices + 1);
  });

  it('lets the music step back for the big moments only', () => {
    sound.play('coin');
    expect(ducked).toBe(0);
    sound.play('boom');
    expect(ducked).toBe(1);
  });

  it('gives each place its own echo', () => {
    sound.setPlace('stage_1');
    sound.setPlace('stage_1');
    sound.setPlace('stage_3');
    expect(audio.rooms).toBe(2);
  });

  it('survives a browser without audio', () => {
    const none = new SoundSystem(() => { throw new Error('no audio'); }, () => now);
    none.unlock();
    expect(() => none.play('boom')).not.toThrow();
  });
});

describe('who sounds like what', () => {
  it('every unit, helper and skill has a sound that exists', () => {
    for (const { id } of [...UNITS, ...SUMMONS]) expect(SOUND_MAP.units, id).toHaveProperty(id);
    for (const { id } of UNITS) expect(SOUNDS, id).toHaveProperty(ultimateSound(id)!);
    for (const skill of ACTIVE_SKILLS) if (skill.effect !== 'meteor_stun') expect(SOUNDS, skill.id).toHaveProperty(skill.sfx!);
    for (const { shot, hit } of [...Object.values(SOUND_MAP.units), ...Object.values(SOUND_MAP.foes)]) for (const id of [hit, shot]) if (id) expect(SOUNDS).toHaveProperty(id);
    for (const id of Object.keys(SOUND_MAP.foes)) if (id !== '*') expect(ENEMY_MAP).toHaveProperty(id);
  });

  it('whoever fights from afar has a shot, and nobody else', () => {
    for (const unit of UNITS) expect(weaponOf(unit.id).shot !== undefined, unit.id).toBe(unit.baseStats.range > MELEE_RANGE);
  });

  it('strangers fall back to a plain blow', () => {
    expect(weaponOf('nobody').hit).toBe('foeHit');
    expect(ultimateSound('nobody')).toBeNull();
  });

  it('every stage has a room', () => {
    for (const { id } of STAGES) expect(SOUND_MAP.rooms).toHaveProperty(id);
  });

  it('hears left and right from what the camera shows', () => {
    setListener(500, 200);
    expect(sideOf(500)).toBe(0);
    expect(sideOf(400)).toBeCloseTo(-0.5 * SOUND_MAP.width);
    expect(sideOf(5000)).toBe(SOUND_MAP.width);
  });
});

describe('feel data', () => {
  it('orders shakes from light to heavy', () => {
    const { light, medium, heavy } = FEEL_CONFIG.shake;
    expect(light.intensity).toBeLessThan(medium.intensity);
    expect(medium.intensity).toBeLessThan(heavy.intensity);
  });
});

describe('recordings', () => {
  const file = (length: number) => ({ numberOfChannels: 1, sampleRate: 32000, length, duration: length / 32000, getChannelData: () => Float32Array.from({ length }, (_, i) => Math.sin(i / 6) * Math.exp(-i / 900)) });
  const withFiles = (load: (url: string) => Promise<ArrayBuffer>) => {
    const speaker = Object.assign(new FakeAudio(), { decodeAudioData: () => Promise.resolve(file(7000)) });
    const made = new SoundSystem(() => speaker as unknown as AudioContext, () => now, () => undefined, { 'boom.0': 'a', 'boom.1': 'b', 'boom.2': 'c' }, load);
    made.unlock();
    return { speaker, made };
  };

  it('are played instead of the made sound once they are here', async () => {
    const { speaker, made } = withFiles(() => Promise.resolve(new ArrayBuffer(4)));
    await new Promise((done) => setTimeout(done, 20));
    made.play('boom');
    expect(speaker.started[0]!.length).toBeGreaterThan(6900);
    expect(speaker.started[0]!.length).toBeLessThanOrEqual(7000);
  });

  it('are missed by nobody when they cannot be fetched', async () => {
    const { speaker, made } = withFiles(() => Promise.reject(new Error('offline')));
    await new Promise((done) => setTimeout(done, 20));
    made.play('boom');
    expect(speaker.started).toHaveLength(1);
  });

  it('exist for every take of a sound that has any', () => {
    const names = Object.keys(RECORDINGS);
    expect(names.length).toBeGreaterThan(0);
    const ids = new Set(names.map((name) => name.split('.')[0]!)) as Set<keyof typeof SOUNDS>;
    const all = [...ids].flatMap((id) => Array.from({ length: SOUNDS[id].takes ?? 1 }, (_, take) => `${id}.${take}`));
    expect(names.sort()).toEqual(all.sort());
  });
});
