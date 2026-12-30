import { audioOut } from './audioOut';
import { STEPS_PER_BAR, barNotes } from '../../core/music';
import type { DrumSound, MusicNote, MusicTone, MusicTrack } from '../../core/types';
import { MUSIC_CONFIG } from '../../data';
import { beatClock } from '../beat';

const TICK_MS = 100;
/** Notes are handed to the browser this far ahead, so a busy frame cannot make the beat stumble. */
const LOOKAHEAD_SEC = 0.35;
const START_DELAY_SEC = 0.06;
const SILENCE = 0.0001;

interface PlayingTrack {
  track: MusicTrack;
  bus: GainNode;
  bar: number;
  barStart: number;
  step: number;
  notes: MusicNote[];
}

/** Plays the scores in `music.json`, crossfading whenever another one is asked for. */
export class MusicSystem {
  /** How many times a track was begun. */
  startedTracks = 0;
  private enabled = true;
  private wanted: string | null = null;
  private playing: PlayingTrack | null = null;
  private master: AudioNode | null = null;
  private stepBack: GainNode | null = null;
  private masterOf: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private readonly timer: ReturnType<typeof setInterval>;

  constructor(private readonly getAudio: () => AudioContext | null) {
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.fadeOut();
  }

  /** `null` fades to silence. */
  play(trackId: string | null): void {
    if (trackId === this.wanted) return;
    this.wanted = trackId;
    this.fadeOut();
  }

  /** Steps back by `share` for a big moment and swells again after `sec`. */
  duck(share: number, sec: number): void {
    const audio = this.getAudio();
    if (!audio || !this.stepBack || this.masterOf !== audio) return;
    const { gain } = this.stepBack;
    const now = audio.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(1 - share, now, 0.02);
    gain.setTargetAtTime(1, now + sec, 0.25);
  }

  destroy(): void {
    clearInterval(this.timer);
    this.playing?.bus.disconnect();
    this.playing = null;
  }

  private fadeOut(): void {
    const { playing } = this;
    const audio = this.getAudio();
    this.playing = null;
    if (!playing || !audio) return;
    const { gain } = playing.bus;
    gain.cancelScheduledValues(audio.currentTime);
    gain.setTargetAtTime(SILENCE, audio.currentTime, MUSIC_CONFIG.fadeSec / 4);
    setTimeout(() => playing.bus.disconnect(), MUSIC_CONFIG.fadeSec * 1000 + LOOKAHEAD_SEC * 1000);
  }

  private tick(): void {
    const audio = this.getAudio();
    if (!audio || audio.state !== 'running' || !this.enabled || !this.wanted) return;
    this.playing ??= this.begin(audio, MUSIC_CONFIG.tracks[this.wanted]!);
    this.schedule(audio, this.playing);
  }

  private begin(audio: AudioContext, track: MusicTrack): PlayingTrack {
    this.startedTracks += 1;
    const bus = audio.createGain();
    bus.gain.setValueAtTime(SILENCE, audio.currentTime);
    bus.gain.linearRampToValueAtTime(MUSIC_CONFIG.gain * track.gain, audio.currentTime + MUSIC_CONFIG.fadeSec / 2);
    bus.connect(this.getMaster(audio));
    const barStart = audio.currentTime + START_DELAY_SEC;
    return { track, bus, bar: 0, barStart, step: 0, notes: barNotes(track, 0) };
  }

  private schedule(audio: AudioContext, playing: PlayingTrack): void {
    const stepSec = 60 / playing.track.bpm / 4;
    const until = audio.currentTime + LOOKAHEAD_SEC;
    const lateSec = audio.outputLatency || audio.baseLatency || 0;
    // The app slept: pick the tune up from here rather than rushing through what was missed.
    if (playing.barStart + playing.step * stepSec < audio.currentTime) {
      playing.barStart = audio.currentTime + START_DELAY_SEC - playing.step * stepSec;
    }
    beatClock.sync(playing.track.bpm, performance.now() / 1000 + playing.barStart - audio.currentTime + lateSec);
    for (;;) {
      const at = playing.barStart + playing.step * stepSec;
      if (at >= until) return;
      for (const note of playing.notes) {
        if (note.step !== playing.step) continue;
        if (note.kind === 'tone') this.playTone(audio, playing.bus, MUSIC_CONFIG.sounds[note.sound]!, note.hz, at, note.steps * stepSec);
        else this.playDrum(audio, playing.bus, MUSIC_CONFIG.drums[note.kind], at, note.loud);
      }
      playing.step += 1;
      if (playing.step < STEPS_PER_BAR) continue;
      playing.step = 0;
      playing.bar += 1;
      playing.barStart += STEPS_PER_BAR * stepSec;
      playing.notes = barNotes(playing.track, playing.bar);
    }
  }

  private playTone(audio: AudioContext, bus: GainNode, tone: MusicTone, hz: number, at: number, seconds: number): void {
    const held = at + Math.max(seconds, tone.attackSec);
    const end = held + tone.releaseSec;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(SILENCE, at);
    volume.gain.linearRampToValueAtTime(tone.gain, at + tone.attackSec);
    if (!tone.decay) volume.gain.setValueAtTime(tone.gain, held);
    volume.gain.exponentialRampToValueAtTime(SILENCE, end);
    volume.connect(bus);

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(tone.cutoff, at);
    filter.connect(volume);

    // Two slightly mistuned voices sound wider than one.
    for (const cents of tone.detune ? [-tone.detune, tone.detune] : [0]) {
      const oscillator = audio.createOscillator();
      oscillator.type = tone.wave;
      oscillator.frequency.setValueAtTime(hz, at);
      oscillator.detune.setValueAtTime(cents, at);
      oscillator.connect(filter);
      oscillator.start(at);
      oscillator.stop(end + 0.02);
    }
  }

  private playDrum(audio: AudioContext, bus: GainNode, drum: DrumSound, at: number, loud: boolean): void {
    const end = at + drum.durationSec;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(drum.gain * (loud ? 1 : 0.6), at);
    volume.gain.exponentialRampToValueAtTime(SILENCE, end);
    volume.connect(bus);

    if (drum.noise !== undefined) {
      const source = audio.createBufferSource();
      source.buffer = this.getNoise(audio);
      const filter = audio.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(drum.noise, at);
      source.connect(filter);
      filter.connect(volume);
      source.start(at);
      source.stop(end + 0.02);
      return;
    }
    const oscillator = audio.createOscillator();
    oscillator.frequency.setValueAtTime(drum.from, at);
    oscillator.frequency.exponentialRampToValueAtTime(drum.to, end);
    oscillator.connect(volume);
    oscillator.start(at);
    oscillator.stop(end + 0.02);
  }

  /** Keeps chords, bass and drums together from ever clipping. */
  private getMaster(audio: AudioContext): AudioNode {
    if (!this.master || this.masterOf !== audio) {
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-14, 0);
      limiter.ratio.setValueAtTime(6, 0);
      this.stepBack = audio.createGain();
      limiter.connect(this.stepBack);
      this.stepBack.connect(audioOut(audio));
      this.master = limiter;
      this.masterOf = audio;
      this.noise = null;
    }
    return this.master;
  }

  private getNoise(audio: AudioContext): AudioBuffer {
    if (!this.noise) {
      this.noise = audio.createBuffer(1, Math.ceil(audio.sampleRate / 2), audio.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}
