import { RARITY_ORDER } from '../../core/equipment';
import { FEEL_CONFIG, MUSIC_CONFIG, SOUNDS, type SoundId, WEATHER_CONFIG } from '../../data';
import { trackFor } from '../../core/music';
import type { GameSettings, MusicMood, Rarity } from '../../core/types';
import { EventBus } from '../EventBus';
import { AmbienceSystem } from './AmbienceSystem';
import { MusicSystem } from './MusicSystem';
import { makeNoise, playLayer } from './soundLayers';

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
    for (const layer of def.layers) playLayer(this.audio, layer, () => this.getNoise(this.audio!));
  }

  private getNoise(audio: AudioContext): AudioBuffer {
    this.noise ??= makeNoise(audio);
    return this.noise;
  }
}

export function isRareDrop(rarity: Rarity): boolean {
  return RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf(FEEL_CONFIG.rareDropMinRarity);
}

const WEATHER_SOUNDS = Object.fromEntries(WEATHER_CONFIG.kinds.flatMap(({ id, sound }) => (sound ? [[id, sound]] : [])));

/** Connects game events to sounds. Returns a cleanup callback. */
export function bindSound(settings: GameSettings): () => void {
  const sound = new SoundSystem();
  const music = new MusicSystem(() => sound.context);
  sound.setEnabled(settings.sound);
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
      music.setEnabled(saveState.settings.music);
      ambience.setEnabled(saveState.settings.sound);
      sky.setEnabled(saveState.settings.sound);
    }),
    EventBus.on('run:stateChanged', ({ runState }) => {
      place = runState.stageId;
      ambience.setPlace(place);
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
    EventBus.on('sfx:play', ({ id }) => sound.play(id)),
    EventBus.on('combat:started', ({ isBoss, bossId: next }) => {
      bossId = next ?? bossId;
      sound.play(isBoss ? 'enrage' : 'battle');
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
