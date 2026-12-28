import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { barNotes, chordNotes, noteHz, trackBars } from '../core/music';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { MUSIC_CONFIG, STAGES, TOWER_STAGE } from '../data';
import { MusicSystem } from '../game/systems/MusicSystem';

const MOODS = ['explore', 'fight', 'boss'] as const;

describe('notes', () => {
  it('turn names into pitches', () => {
    expect(noteHz('A4')).toBeCloseTo(440);
    expect(noteHz('A3')).toBeCloseTo(220);
    expect(noteHz('C4')).toBeCloseTo(261.63, 1);
    expect(noteHz('Bb3')).toBeCloseTo(noteHz('A#3'));
    expect(noteHz('A4', 12)).toBeCloseTo(880);
  });

  it('spell chords from the root up', () => {
    expect(chordNotes('C')).toEqual([0, 4, 7]);
    expect(chordNotes('Dm')).toEqual([2, 5, 9]);
    expect(chordNotes('Bdim')).toEqual([11, 14, 17]);
  });
});

describe('music data', () => {
  it.each(MOODS)('%s fills every bar exactly and stays in a comfortable range', (mood) => {
    const track = MUSIC_CONFIG.tracks[mood];
    for (const bar of track.melody.bars) {
      if (!bar) continue;
      const steps = bar.split(' ').reduce((sum, token) => sum + Number(token.split('/')[1]), 0);
      expect(steps, bar).toBe(16);
    }
    for (const voice of [...track.voices, ...track.drums]) expect(voice.pattern, voice.pattern).toHaveLength(16);
    expect(track.melody.bars.length % track.chords.length).toBe(0);

    for (let bar = 0; bar < trackBars(track); bar += 1) {
      for (const note of barNotes(track, bar)) {
        expect(note.step + note.steps).toBeLessThanOrEqual(16);
        if (note.kind !== 'tone') continue;
        expect(note.hz).toBeGreaterThan(50);
        expect(note.hz).toBeLessThan(1400);
      }
    }
  });

  it('gets faster as the danger grows, and has a key for every stage', () => {
    const [explore, fight, boss] = MOODS.map((mood) => MUSIC_CONFIG.tracks[mood].bpm);
    expect(explore!).toBeLessThan(fight!);
    expect(fight!).toBeLessThan(boss!);
    for (const { id } of [...STAGES, TOWER_STAGE]) expect(MUSIC_CONFIG.transpose[id], id).toBeTypeOf('number');
  });

  it('repeats the same way after the last bar', () => {
    const track = MUSIC_CONFIG.tracks.fight;
    expect(barNotes(track, trackBars(track))).toEqual(barNotes(track, 0));
  });
});

class FakeParam {
  value = 0;
  ramps: Array<[number, number]> = [];
  setValueAtTime(value: number, at: number) { this.ramps.push([value, at]); return this; }
  linearRampToValueAtTime(value: number, at: number) { this.ramps.push([value, at]); return this; }
  exponentialRampToValueAtTime(value: number, at: number) { this.ramps.push([value, at]); return this; }
  cancelScheduledValues() { return this; }
  setTargetAtTime(value: number, at: number) { this.ramps.push([value, at]); return this; }
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  detune = new FakeParam();
  threshold = new FakeParam();
  ratio = new FakeParam();
  Q = new FakeParam();
  type = '';
  buffer: unknown = null;
  connected = true;
  connect() {}
  disconnect() { this.connected = false; }
  start(at: number) { starts.push(at); }
  stop() {}
}
let starts: number[] = [];
let buses: FakeNode[] = [];
class FakeAudio {
  state = 'running';
  currentTime = 0;
  sampleRate = 100;
  destination = {};
  createGain() { const node = new FakeNode(); buses.push(node); return node; }
  createOscillator() { return new FakeNode(); }
  createBufferSource() { return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createDynamicsCompressor() { return new FakeNode(); }
  createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
}

describe('MusicSystem', () => {
  let audio: FakeAudio;
  let music: MusicSystem;
  const play = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.1) {
      audio.currentTime += 0.1;
      vi.advanceTimersByTime(100);
    }
  };
  beforeEach(() => {
    vi.useFakeTimers();
    starts = [];
    buses = [];
    audio = new FakeAudio();
    music = new MusicSystem(() => audio as unknown as AudioContext);
  });
  afterEach(() => {
    music.destroy();
    vi.useRealTimers();
  });

  it('plays only once a mood is set, and never schedules into the past', () => {
    play(1);
    expect(starts).toEqual([]);
    music.setMood('explore');
    play(6);
    expect(starts.length).toBeGreaterThan(10);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(1);
  });

  it('stays silent while switched off, and stops when switched off', () => {
    music.setEnabled(false);
    music.setMood('fight');
    play(3);
    expect(starts).toEqual([]);
    music.setEnabled(true);
    play(3);
    expect(starts.length).toBeGreaterThan(0);
    music.setEnabled(false);
    play(1);
    const before = starts.length;
    play(5);
    expect(starts.length).toBe(before);
  });

  it('does not restart when the mood stays the same', () => {
    music.setMood('fight');
    play(2);
    const made = music.startedTracks;
    music.setMood('fight');
    play(1);
    expect(music.startedTracks).toBe(made);
    music.setMood('boss');
    play(1);
    expect(music.startedTracks).toBe(made + 1);
  });

  it('skips ahead after a long pause instead of playing a burst', () => {
    music.setMood('fight');
    play(2);
    audio.currentTime += 60;
    starts = [];
    play(0.5);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(62);
    expect(starts.length).toBeLessThan(80);
  });
});

describe('music setting', () => {
  it('is on by default and follows the sound switch of older saves', () => {
    expect(createDefaultSaveState(0).settings.music).toBe(true);
    expect(migrateSaveState({ settings: { sound: false } }).settings.music).toBe(false);
    expect(migrateSaveState({ settings: { sound: true, music: false } }).settings.music).toBe(false);
    expect(migrateSaveState({ settings: {} }).settings.music).toBe(true);
  });
});
