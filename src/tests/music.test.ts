import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { barNotes, chordNotes, noteHz, trackBars, trackFor } from '../core/music';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { AMBIENCE_CONFIG, ENEMY_MAP, MUSIC_CONFIG, STAGE_MAP, STAGES } from '../data';
import { AmbienceSystem } from '../game/systems/AmbienceSystem';
import { MusicSystem } from '../game/systems/MusicSystem';

const TRACKS = Object.keys(MUSIC_CONFIG.tracks);
const BOSSES = Object.values(ENEMY_MAP).filter(({ role }) => role === 'boss').map(({ id }) => id);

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
  it.each(TRACKS)('%s fills every bar exactly and stays in a comfortable range', (id) => {
    const track = MUSIC_CONFIG.tracks[id]!;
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

  it.each(TRACKS)('%s sings in tune with its chords and uses sounds that exist', (id) => {
    const track = MUSIC_CONFIG.tracks[id]!;
    track.melody.bars.forEach((bar, i) => {
      const [first] = bar.split('/');
      if (!first || first === '-') return;
      const pitch = Math.round(12 * Math.log2(noteHz(first) / noteHz('C0'))) % 12;
      expect(chordNotes(track.chords[i % track.chords.length]!).map((note) => note % 12), `bar ${i + 1}`).toContain(pitch);
    });
    for (const { sound } of [...track.voices, track.melody]) expect(MUSIC_CONFIG.sounds[sound], sound).toBeDefined();
    for (const { kind } of track.drums) expect(MUSIC_CONFIG.drums[kind], kind).toBeDefined();
  });

  it('has its own tune for every land and every boss, faster as the danger grows', () => {
    const lands = STAGES.flatMap(({ id }) => [trackFor('explore', { stageId: id }, MUSIC_CONFIG), trackFor('fight', { stageId: id }, MUSIC_CONFIG)]);
    const bosses = BOSSES.map((bossId) => trackFor('boss', { stageId: 'stage_1', bossId }, MUSIC_CONFIG));
    expect(new Set([...lands, ...bosses]).size).toBe(STAGES.length * 2 + BOSSES.length);
    const bpm = (id: string) => MUSIC_CONFIG.tracks[id]!.bpm;
    for (const { id, boss, secret } of STAGES) {
      const [explore, fight] = (['explore', 'fight'] as const).map((mood) => bpm(trackFor(mood, { stageId: id }, MUSIC_CONFIG)));
      expect(explore!).toBeLessThan(fight!);
      for (const bossId of [boss.archetypeId, secret!.bossId]) expect(bpm(`${bossId}`)).toBeGreaterThan(fight!);
    }
    for (const stageId of [...Object.keys(STAGE_MAP), 'unknown'])
      for (const mood of ['explore', 'fight', 'boss', 'village'] as const) expect(MUSIC_CONFIG.tracks[trackFor(mood, { stageId }, MUSIC_CONFIG)]).toBeDefined();
  });

  it('repeats the same way after the last bar', () => {
    const track = MUSIC_CONFIG.tracks['fight_forest']!;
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
    music.play('explore_forest');
    play(6);
    expect(starts.length).toBeGreaterThan(10);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(1);
  });

  it('stays silent while switched off, and stops when switched off', () => {
    music.setEnabled(false);
    music.play('fight_forest');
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
    music.play('fight_forest');
    play(2);
    const made = music.startedTracks;
    music.play('fight_forest');
    play(1);
    expect(music.startedTracks).toBe(made);
    music.play('boss_mist_treant');
    play(1);
    expect(music.startedTracks).toBe(made + 1);
  });

  it('skips ahead after a long pause instead of playing a burst', () => {
    music.play('fight_forest');
    play(2);
    audio.currentTime += 60;
    starts = [];
    play(0.5);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(62);
    expect(starts.length).toBeLessThan(80);
  });
});

describe('AmbienceSystem', () => {
  let audio: FakeAudio;
  let ambience: AmbienceSystem;
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.5) {
      audio.currentTime += 0.5;
      vi.advanceTimersByTime(500);
    }
  };
  beforeEach(() => {
    vi.useFakeTimers();
    starts = [];
    buses = [];
    audio = new FakeAudio();
    ambience = new AmbienceSystem(() => audio as unknown as AudioContext);
  });
  afterEach(() => {
    ambience.destroy();
    vi.useRealTimers();
  });

  it('has a voice for every land', () => {
    for (const { id } of STAGES) expect(AMBIENCE_CONFIG.places[id]!.calls.length, id).toBeGreaterThan(1);
  });

  it('lets the land be heard now and then, and is still when switched off', () => {
    ambience.setPlace('stage_4');
    wait(40);
    const heard = starts.length;
    expect(heard).toBeGreaterThan(5);
    ambience.setEnabled(false);
    wait(40);
    expect(starts.length).toBe(heard);
  });

  it('goes on without a restart in the same land, and steps back in a fight', () => {
    ambience.setPlace('stage_1');
    wait(1);
    const [bed] = buses;
    ambience.setPlace('stage_1');
    ambience.setFighting(true);
    wait(1);
    expect(bed!.connected).toBe(true);
    expect(bed!.gain.ramps.at(-1)![0]).toBeCloseTo(AMBIENCE_CONFIG.fightShare);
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
