import { RARITY_ORDER } from '../../core/equipment';
import { FEEL_CONFIG, SOUNDS, type SoundId } from '../../data';
import type { GameSettings, Rarity, SoundLayer } from '../../core/types';
import { EventBus } from '../EventBus';
import { MusicSystem } from './MusicSystem';

const SILENCE = 0.0001;
const ATTACK_SEC = 0.008;

/** Synthesises every sound from `feel.json`, so the game ships without audio files. */
export class SoundSystem {
  private audio: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private enabled = true;
  private readonly lastPlayed = new Map<SoundId, number>();

  constructor(
    private readonly createAudio: () => AudioContext = () => new AudioContext(),
    private readonly now: () => number = () => performance.now(),
  ) {}

  /** Null until the first touch. */
  get context(): AudioContext | null {
    return this.audio;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /** Browsers only allow audio after a touch or key press, so call this from one. */
  unlock(): void {
    try {
      this.audio ??= this.createAudio();
      if (this.audio.state === 'suspended') void this.audio.resume();
    } catch {
      this.audio = null;
    }
  }

  suspend(): void {
    void this.audio?.suspend();
  }

  destroy(): void {
    void this.audio?.close();
    this.audio = null;
    this.noise = null;
  }

  play(id: SoundId): void {
    if (!this.enabled || !this.audio) return;
    const def = SOUNDS[id];
    const now = this.now();
    if (now - (this.lastPlayed.get(id) ?? -Infinity) < def.throttleMs) return;
    this.lastPlayed.set(id, now);
    for (const layer of def.layers) this.playLayer(this.audio, layer);
  }

  private playLayer(audio: AudioContext, layer: SoundLayer): void {
    const start = audio.currentTime + (layer.delaySec ?? 0);
    const end = start + layer.durationSec;

    const volume = audio.createGain();
    volume.gain.setValueAtTime(SILENCE, start);
    volume.gain.exponentialRampToValueAtTime(layer.gain, start + ATTACK_SEC);
    volume.gain.exponentialRampToValueAtTime(SILENCE, end);
    volume.connect(audio.destination);

    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    if (layer.wave === 'noise') {
      const noise = audio.createBufferSource();
      noise.buffer = this.getNoise(audio);
      noise.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      noise.connect(filter);
      filter.connect(volume);
      source = noise;
      pitch = filter.frequency;
    } else {
      const tone = audio.createOscillator();
      tone.type = layer.wave;
      tone.connect(volume);
      source = tone;
      pitch = tone.frequency;
    }
    pitch.setValueAtTime(layer.from, start);
    pitch.exponentialRampToValueAtTime(layer.to, end);
    source.start(start);
    source.stop(end + 0.02);
  }

  private getNoise(audio: AudioContext): AudioBuffer {
    if (!this.noise) {
      this.noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}

export function isRareDrop(rarity: Rarity): boolean {
  return RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf(FEEL_CONFIG.rareDropMinRarity);
}

/** Connects game events to sounds. Returns a cleanup callback. */
export function bindSound(settings: GameSettings): () => void {
  const sound = new SoundSystem();
  const music = new MusicSystem(() => sound.context);
  sound.setEnabled(settings.sound);
  music.setEnabled(settings.music);
  music.setMood('explore');

  const unsubscribers = [
    EventBus.on('save:updated', ({ saveState }) => {
      sound.setEnabled(saveState.settings.sound);
      music.setEnabled(saveState.settings.music);
    }),
    EventBus.on('run:stateChanged', ({ runState }) => music.setPlace(runState.stageId)),
    EventBus.on('game:resetStage', () => music.setMood('explore')),
    EventBus.on('cinematic:bossIntro', () => music.setMood('boss')),
    EventBus.on('combat:ended', ({ victory, isBoss }) => {
      // The end of a run is left to its own fanfare.
      if (victory && !isBoss) music.setMood('explore');
      else music.setMood(null);
    }),
    EventBus.on('sfx:play', ({ id }) => sound.play(id)),
    EventBus.on('combat:started', ({ isBoss }) => {
      sound.play(isBoss ? 'enrage' : 'battle');
      music.setMood(isBoss ? 'boss' : 'fight');
    }),
    EventBus.on('tower:floorCleared', () => music.setMood('explore')),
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
    sound.destroy();
  };
}
