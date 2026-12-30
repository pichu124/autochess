import { audioOut } from './audioOut';
import { makeRoom, renderSound, tuneRecording } from '../../core/synth';
import { createSeededRng } from '../../core/rng';
import { MUSIC_CONFIG, SOUND_MAP, SOUNDS, type SoundId, WEATHER_CONFIG } from '../../data';
import { trackFor } from '../../core/music';
import type { GameSettings, MusicMood } from '../../core/types';
import { EventBus } from '../EventBus';
import { RECORDINGS } from '../recordings';
import { AmbienceSystem } from './AmbienceSystem';
import { MusicSystem } from './MusicSystem';
import SynthWorker from './synth.worker?worker&inline';

/** Samples a second; blows have little to say above half of this. */
const RATE = 32_000;
const WARM_UP_MS = 60;

interface Voice {
  common: boolean;
  endsAt: number;
}

/** Makes every sound from `sounds.json`, puts the recordings of the fight over them once they are here, and mixes them. */
export class SoundSystem {
  private audio: AudioContext | null = null;
  private mix: { out: AudioNode; send: GainNode; room: ConvolverNode | null; roomLevel: GainNode } | null = null;
  private enabled = true;
  private talkative = true;
  private placeId: string | null = null;
  private readonly takes = new Map<string, AudioBuffer>();
  /** By sound, or by group for those that wait for each other. */
  private readonly lastPlayed = new Map<string, number>();
  private readonly history = new Map<SoundId, number[]>();
  private readonly climbs = new Map<SoundId, { step: number; at: number }>();
  private voices: Voice[] = [];
  private worker: Worker | null = null;
  private warmUp: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly createAudio: () => AudioContext = () => new AudioContext({ latencyHint: 'interactive' }),
    private readonly now: () => number = () => performance.now(),
    /** Asks the music to step back. */
    private readonly duck: (share: number, sec: number) => void = () => undefined,
    private readonly recordings: Readonly<Record<string, string>> = RECORDINGS,
    private readonly load: (url: string) => Promise<ArrayBuffer> = async (url) => (await fetch(url)).arrayBuffer(),
  ) {}

  /** Null until the first touch. */
  get context(): AudioContext | null {
    return this.audio;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  setVoices(enabled: boolean): void {
    this.talkative = enabled;
  }

  /** Browsers only allow audio after a touch or key press, so call this from one. */
  unlock(): void {
    try {
      if (!this.audio) {
        this.audio = this.createAudio();
        this.mix = this.buildMix(this.audio);
        this.furnish();
        this.prepare();
        void this.fetchRecordings(this.audio);
      }
      if (this.audio.state === 'suspended') void this.audio.resume();
    } catch {
      this.audio = null;
    }
  }

  suspend(): void {
    void this.audio?.suspend();
  }

  destroy(): void {
    clearTimeout(this.warmUp);
    this.worker?.terminate();
    void this.audio?.close();
    this.audio = null;
    this.mix = null;
    this.takes.clear();
  }

  /** A cave answers differently from a snowfield. */
  setPlace(placeId: string): void {
    if (placeId === this.placeId) return;
    this.placeId = placeId;
    this.furnish();
  }

  /** Which takes of a sound were heard, oldest first. */
  takesPlayed(id: SoundId): readonly number[] {
    return this.history.get(id) ?? [];
  }

  /** `side` runs from -1 (left) to 1 (right). */
  play(id: SoundId, side = 0): void {
    const { audio, mix } = this;
    if (!this.enabled || !audio || !mix) return;
    const def = SOUNDS[id];
    if (def.group === 'voice' && !this.talkative) return;
    const now = this.now();
    const turn = def.group ?? id;
    if (now - (this.lastPlayed.get(turn) ?? -Infinity) < def.throttleMs) return;
    this.voices = this.voices.filter(({ endsAt }) => endsAt > now);
    const { common = false, spread = 0, room = 0 } = def;
    if (this.voices.length >= SOUND_MAP.voices || (common && this.voices.filter((voice) => voice.common).length >= SOUND_MAP.commonVoices)) return;
    this.lastPlayed.set(turn, now);

    const buffer = this.take(audio, id, this.nextTake(id));
    const semitones = this.climb(id, now) + (Math.random() * 2 - 1) * spread;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(2 ** (semitones / 12), audio.currentTime);
    const volume = audio.createGain();
    volume.gain.setValueAtTime(1, audio.currentTime);
    source.connect(volume);
    // Old phones cannot place a sound; they hear it in the middle.
    const panner = audio.createStereoPanner?.();
    panner?.pan.setValueAtTime(side, audio.currentTime);
    const placed = panner ? volume.connect(panner) : volume;
    placed.connect(mix.out);
    if (room > 0) {
      const echo = audio.createGain();
      echo.gain.setValueAtTime(room, audio.currentTime);
      placed.connect(echo);
      echo.connect(mix.send);
      source.onended = () => echo.disconnect();
    }
    source.start();
    this.voices.push({ common, endsAt: now + buffer.duration * 1000 });
    if (def.duck) this.duck(def.duck.share, def.duck.sec);
  }

  private nextTake(id: SoundId): number {
    const played = this.history.get(id) ?? [];
    const last = played[played.length - 1];
    const others = Array.from({ length: SOUNDS[id].takes ?? 1 }, (_, i) => i).filter((i) => i !== last);
    const next = others[Math.floor(Math.random() * others.length)] ?? 0;
    this.history.set(id, [...played.slice(-20), next]);
    return next;
  }

  private climb(id: SoundId, now: number): number {
    const { climb } = SOUNDS[id];
    if (!climb) return 0;
    const before = this.climbs.get(id);
    const step = before && now - before.at <= climb.withinMs ? Math.min(before.step + 1, climb.steps.length - 1) : 0;
    this.climbs.set(id, { step, at: now });
    return climb.steps[step]!;
  }

  private take(audio: AudioContext, id: SoundId, take: number): AudioBuffer {
    const key = `${id}.${take}`;
    let buffer = this.takes.get(key);
    if (!buffer) {
      buffer = this.toBuffer(audio, renderSound(SOUNDS[id], RATE, createSeededRng(take + 1)));
      this.takes.set(key, buffer);
    }
    return buffer;
  }

  /** Makes every take beside the game; without a worker, one by one in between. */
  private prepare(): void {
    const jobs = (Object.keys(SOUNDS) as SoundId[])
      .flatMap((id) => Array.from({ length: SOUNDS[id].takes ?? 1 }, (_, take) => ({ key: `${id}.${take}`, id, take, recipe: SOUNDS[id] })))
      .sort((a, b) => a.take - b.take);
    const oneByOne = () => {
      const job = jobs.shift();
      if (!job || !this.audio) return;
      this.take(this.audio, job.id, job.take);
      this.warmUp = setTimeout(oneByOne, WARM_UP_MS);
    };
    try {
      const worker = new SynthWorker();
      this.worker = worker;
      let left = jobs.length;
      worker.onmessage = ({ data }: MessageEvent<{ key: string; samples: Float32Array<ArrayBuffer> }>) => {
        if (this.audio && !this.takes.has(data.key)) this.takes.set(data.key, this.toBuffer(this.audio, data.samples));
        left -= 1;
        if (left === 0) worker.terminate();
      };
      worker.onerror = () => {
        worker.terminate();
        oneByOne();
      };
      worker.postMessage({ jobs: jobs.map(({ key, take, recipe }) => ({ key, take, recipe })), rate: RATE });
    } catch {
      oneByOne();
    }
  }

  /** One after the other, first takes first, so the game keeps the line and the phone its breath. */
  private async fetchRecordings(audio: AudioContext): Promise<void> {
    const files = Object.entries(this.recordings).sort(([a], [b]) => Number(a.split('.')[1]) - Number(b.split('.')[1]));
    for (const [key, url] of files) {
      if (this.audio !== audio) return;
      try {
        const file = await audio.decodeAudioData(await this.load(url));
        const samples = tuneRecording(file.getChannelData(0), file.sampleRate, SOUNDS[key.split('.')[0] as SoundId].level);
        const buffer = audio.createBuffer(1, samples.length, file.sampleRate);
        buffer.copyToChannel(samples, 0);
        this.takes.set(key, buffer);
      } catch {
        // The made sound stays.
      }
    }
  }

  private toBuffer(audio: AudioContext, samples: Float32Array<ArrayBuffer>): AudioBuffer {
    const buffer = audio.createBuffer(1, samples.length, RATE);
    buffer.copyToChannel(samples, 0);
    return buffer;
  }

  /** Everything runs through one limiter, so ten blows at once are dense rather than distorted. */
  private buildMix(audio: AudioContext) {
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-12, 0);
    limiter.knee.setValueAtTime(8, 0);
    limiter.ratio.setValueAtTime(8, 0);
    limiter.attack.setValueAtTime(0.002, 0);
    limiter.release.setValueAtTime(0.16, 0);
    const master = audio.createGain();
    master.gain.setValueAtTime(SOUND_MAP.gain, 0);
    limiter.connect(master);
    master.connect(audioOut(audio));
    const send = audio.createGain();
    const roomLevel = audio.createGain();
    roomLevel.connect(limiter);
    return { out: limiter, send, room: null, roomLevel };
  }

  private furnish(): void {
    const { audio, mix } = this;
    const def = SOUND_MAP.rooms[this.placeId ?? ''] ?? SOUND_MAP.rooms['tower'];
    if (!audio || !mix || !def || !this.placeId) return;
    const [left, right] = makeRoom(def, audio.sampleRate, createSeededRng(7));
    const buffer = audio.createBuffer(2, left.length, audio.sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    const room = audio.createConvolver();
    room.normalize = false;
    room.buffer = buffer;
    mix.send.disconnect();
    mix.room?.disconnect();
    mix.send.connect(room);
    room.connect(mix.roomLevel);
    mix.roomLevel.gain.setValueAtTime(def.mix, audio.currentTime);
    mix.room = room;
  }
}

const WEATHER_SOUNDS = Object.fromEntries(WEATHER_CONFIG.kinds.flatMap(({ id, sound }) => (sound ? [[id, sound]] : [])));

/** Connects game events to sounds. Returns a cleanup callback. */
export function bindSound(settings: GameSettings): () => void {
  const sound: SoundSystem = new SoundSystem(undefined, undefined, (share, sec) => music.duck(share, sec));
  const music = new MusicSystem(() => sound.context);
  sound.setPlace('stage_1');
  sound.setEnabled(settings.sound);
  sound.setVoices(settings.voices);
  music.setEnabled(settings.music);
  const ambience = new AmbienceSystem(() => sound.context);
  ambience.setEnabled(settings.sound);
  const sky = new AmbienceSystem(() => sound.context, Math.random, WEATHER_SOUNDS);
  sky.setEnabled(settings.sound);

  let place = 'stage_1';
  let bossId: string | undefined;
  let mood: MusicMood | null = 'explore';
  let atHome = false;
  const tune = () => music.play(atHome ? trackFor('village', { stageId: place }, MUSIC_CONFIG) : mood && trackFor(mood, { stageId: place, bossId }, MUSIC_CONFIG));
  const setMood = (next: MusicMood | null) => {
    mood = next;
    ambience.setFighting(next === 'fight' || next === 'boss');
    sky.setFighting(next === 'fight' || next === 'boss');
    tune();
  };
  tune();

  const unsubscribers = [
    EventBus.on('save:updated', ({ saveState }) => {
      sound.setEnabled(saveState.settings.sound);
      sound.setVoices(saveState.settings.voices);
      music.setEnabled(saveState.settings.music);
      ambience.setEnabled(saveState.settings.sound);
      sky.setEnabled(saveState.settings.sound);
    }),
    EventBus.on('run:stateChanged', ({ runState }) => {
      place = runState.stageId;
      ambience.setPlace(place);
      sound.setPlace(place);
      tune();
    }),
    EventBus.on('village:visited', ({ open }) => {
      atHome = open;
      tune();
    }),
    EventBus.on('weather:changed', ({ weatherId }) => sky.setPlace(weatherId ?? 'none')),
    EventBus.on('game:resetStage', () => setMood('explore')),
    EventBus.on('cinematic:bossIntro', ({ bossId: next }) => {
      bossId = next ?? bossId;
      setMood('boss');
    }),
    EventBus.on('combat:ended', ({ victory, isBoss }) => {
      // The end of a run is left to its own fanfare.
      if (victory && !isBoss) setMood('explore');
      else setMood(null);
    }),
    EventBus.on('sfx:play', ({ id, side }) => sound.play(id, side)),
    EventBus.on('combat:started', ({ isBoss, bossId: next }) => {
      bossId = next ?? bossId;
      sound.play(isBoss ? 'roar' : 'battle');
      setMood(isBoss ? 'boss' : 'fight');
    }),
    EventBus.on('tower:floorCleared', () => setMood('explore')),
    EventBus.on('loot:pickedUp', ({ gold, exp }) => {
      if (gold > 0) sound.play('coin');
      if (exp > 0) sound.play('exp');
    }),
    EventBus.on('draft:opened', () => sound.play('levelUp')),
    EventBus.on('shop:merged', () => sound.play('merge')),
    EventBus.on('world:chestOpened', () => sound.play('chest')),
    EventBus.on('world:shrineUsed', () => sound.play('heal')),
    EventBus.on('event:opened', () => sound.play('mystery')),
    EventBus.on('run:ended', ({ victory }) => sound.play(victory ? 'victory' : 'defeat')),
  ];

  const unlock = () => sound.unlock();
  const onClick = (event: MouseEvent) => {
    if ((event.target as Element | null)?.closest('button')) sound.play('tap');
  };
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') sound.suspend();
    else sound.unlock();
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
  document.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    for (const unsubscribe of unsubscribers) unsubscribe();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    document.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
    music.destroy();
    ambience.destroy();
    sky.destroy();
    sound.destroy();
  };
}
