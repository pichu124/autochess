import { describe, expect, it } from 'vitest';
import { advanceSong, judgeBeat, pulseSec, songBonus, startSong, tickSong } from '../core/rhythm';
import { COMMANDERS, MUSIC_CONFIG, RHYTHM_CONFIG as config } from '../data';

describe('the beat', () => {
  it('is slow enough to press on, for every tune, and stays on the beat of the tune', () => {
    for (const { bpm } of Object.values(MUSIC_CONFIG.tracks)) {
      const pulse = pulseSec(bpm, config);
      expect(pulse).toBeGreaterThanOrEqual(config.minPulseSec);
      expect(Number.isInteger(Math.round((pulse / (60 / bpm)) * 1000) / 1000)).toBe(true);
    }
  });

  it('judges a press by how far it is from the nearest beat, early or late', () => {
    const pulse = 1;
    expect(judgeBeat(3, pulse, config)).toBe('perfect');
    expect(judgeBeat(3 + config.perfectSec * 0.9, pulse, config)).toBe('perfect');
    expect(judgeBeat(3 - config.goodSec * 0.95, pulse, config)).toBe('good');
    expect(judgeBeat(3.5, pulse, config)).toBe('off');
    expect(judgeBeat(-0.02, pulse, config)).toBe('perfect');
  });

  it('leaves plenty of room to miss, or it would mean nothing', () => {
    for (const { bpm } of Object.values(MUSIC_CONFIG.tracks)) expect((config.goodSec * 2) / pulseSec(bpm, config)).toBeLessThan(0.5);
  });
});

describe('the song', () => {
  it('builds up with every skill on the beat, up to a limit', () => {
    let song = startSong();
    for (let i = 1; i <= config.maxCombo + 2; i += 1) {
      song = advanceSong(song, 'good', config);
      expect(song.combo).toBe(Math.min(i, config.maxCombo));
    }
    expect(songBonus(song, config).damagePct).toBe(config.damagePctPerCombo * config.maxCombo);
    expect(songBonus(song, config).hastePct).toBe(config.hastePctPerCombo * config.maxCombo);
  });

  it('gives a perfect press two steps', () => {
    expect(advanceSong(startSong(), 'perfect', config).combo).toBe(2);
  });

  it('takes nothing away for a skill off the beat', () => {
    const song = advanceSong(startSong(), 'good', config);
    expect(advanceSong(song, 'off', config)).toBe(song);
  });

  it('dies away once nobody plays', () => {
    const song = advanceSong(startSong(), 'perfect', config);
    expect(tickSong(song, config.holdSec - 0.1, config).combo).toBe(2);
    const quiet = tickSong(song, config.holdSec + 0.1, config);
    expect(quiet.combo).toBe(0);
    expect(songBonus(quiet, config)).toEqual({ damagePct: 0, hastePct: 0 });
    expect(tickSong(quiet, 1, config)).toBe(quiet);
  });

  it('belongs to one Commander only', () => {
    expect(COMMANDERS.filter(({ rhythm }) => rhythm).map(({ id }) => id)).toEqual(['bard']);
  });
});
