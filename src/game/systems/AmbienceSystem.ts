import { audioOut } from './audioOut';
import type { PlaceAmbience } from '../../core/types';
import { AMBIENCE_CONFIG } from '../../data';
import { makeNoise, playLayer } from './soundLayers';

const TICK_MS = 500;
/** The wind never dies down completely. */
const CALM_SHARE = 0.3;

interface Surroundings {
  place: PlaceAmbience;
  out: GainNode;
  bed: GainNode;
  wind: AudioBufferSourceNode;
  noise: AudioBuffer;
  nextSwayAt: number;
  nextCallAt: number[];
}

/** Wind, birds, embers and cracking ice: what a land sounds like under its music. */
export class AmbienceSystem {
  private enabled = true;
  private isFighting = false;
  private placeId: string | null = null;
  private around: Surroundings | null = null;
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(
    private readonly getAudio: () => AudioContext | null,
    private readonly rng: () => number = Math.random,
    private readonly places: Readonly<Record<string, PlaceAmbience>> = AMBIENCE_CONFIG.places,
  ) {
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.leave();
  }

  /** A place without sounds of its own is silent. */
  setPlace(stageId: string): void {
    if (stageId === this.placeId) return;
    this.placeId = stageId;
    this.leave();
  }

  /** A fight is loud enough already. */
  setFighting(isFighting: boolean): void {
    if (isFighting === this.isFighting) return;
    this.isFighting = isFighting;
    const audio = this.getAudio();
    if (audio) this.around?.out.gain.setTargetAtTime(this.level, audio.currentTime, AMBIENCE_CONFIG.fadeSec / 4);
  }

  destroy(): void {
    clearInterval(this.timer);
    this.around?.wind.stop();
    this.around?.out.disconnect();
    this.around = null;
  }

  private get level(): number {
    return this.isFighting ? AMBIENCE_CONFIG.fightShare : 1;
  }

  private leave(): void {
    const { around } = this;
    const audio = this.getAudio();
    this.around = null;
    if (!around || !audio) return;
    const { fadeSec } = AMBIENCE_CONFIG;
    around.out.gain.setTargetAtTime(0, audio.currentTime, fadeSec / 4);
    around.wind.stop(audio.currentTime + fadeSec);
    setTimeout(() => around.out.disconnect(), fadeSec * 1000);
  }

  private tick(): void {
    const audio = this.getAudio();
    const place = this.placeId && this.places[this.placeId];
    if (!audio || audio.state !== 'running' || !this.enabled || !place) return;
    this.around ??= this.arrive(audio, place);
    const { around } = this;
    const now = audio.currentTime;

    if (now >= around.nextSwayAt) {
      const { gain, swaySec } = place.bed;
      around.bed.gain.setTargetAtTime(gain * (CALM_SHARE + this.rng() * (1 - CALM_SHARE)), now, swaySec / 3);
      around.nextSwayAt = now + swaySec * (0.6 + this.rng() * 0.8);
    }
    place.calls.forEach(({ everySec, layers }, i) => {
      if (now < around.nextCallAt[i]!) return;
      around.nextCallAt[i] = now + this.between(everySec);
      for (const layer of layers) playLayer(audio, layer, () => around.noise, around.out);
    });
  }

  private arrive(audio: AudioContext, place: PlaceAmbience): Surroundings {
    const now = audio.currentTime;
    const out = audio.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.setTargetAtTime(this.level, now, AMBIENCE_CONFIG.fadeSec / 3);
    out.connect(audioOut(audio));

    const bed = audio.createGain();
    bed.gain.setValueAtTime(place.bed.gain * CALM_SHARE, now);
    bed.connect(out);
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(place.bed.cutoff, now);
    filter.connect(bed);
    const noise = makeNoise(audio);
    const wind = audio.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    wind.connect(filter);
    wind.start(now);

    return { place, out, bed, wind, noise, nextSwayAt: now, nextCallAt: place.calls.map(({ everySec }) => now + this.between(everySec) / 2) };
  }

  private between([least, most]: [number, number]): number {
    return least + this.rng() * (most - least);
  }
}
