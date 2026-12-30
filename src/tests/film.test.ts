import { describe, expect, it } from 'vitest';
import { filmFrame, type FilmClips, type FilmState } from '../core/film';
import { BAKED_FILMS, filmUrl } from '../game/art/films';
import { BOSS_PARTS_CONFIG, RIG_CONFIG, UNITS } from '../data';

const clips: FilmClips = { idle: [0, 4], walk: [4, 8], windup: [12, 3], strike: [15, 6], ultimate: [21, 7], hurt: [28, 2], fall: [30, 5], cheer: [35, 5] };
const still: FilmState = { timeSec: 0, walk: 0, stepPhase: 0, action: null, hurt: null };

describe('filmFrame', () => {
  it('breathes while standing, round and round', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => filmFrame(clips, { ...still, timeSec: i * 0.1 })));
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
  });

  it('takes one whole walk per two steps, also when the phase has run on for long', () => {
    const at = (phase: number) => filmFrame(clips, { ...still, walk: 1, stepPhase: phase });
    expect(at(0)).toBe(4);
    expect(at(Math.PI)).toBe(8);
    expect(at(Math.PI * 2 * 50 + 0.01)).toBe(4);
  });

  it('stands when it hardly moves', () => {
    expect(filmFrame(clips, { ...still, walk: 0.1, stepPhase: 2 })).toBeLessThan(4);
  });

  it('plays an action from the first picture to the last and holds that', () => {
    const at = (progress: number) => filmFrame(clips, { ...still, walk: 1, action: { clip: 'strike', progress } });
    expect(at(0)).toBe(15);
    expect(at(0.5)).toBe(18);
    expect(at(1)).toBe(20);
    expect(at(3)).toBe(20);
  });

  it('shows being hit only when it is doing nothing else', () => {
    const hurt = { progress: 0.1 };
    expect(filmFrame(clips, { ...still, hurt })).toBe(28);
    expect(filmFrame(clips, { ...still, hurt, action: { clip: 'strike', progress: 0 } })).toBe(15);
  });

  it('uses the nearest thing for clips that were never filmed', () => {
    expect(filmFrame(clips, { ...still, action: { clip: 'command', progress: 0 } })).toBe(35);
    expect(filmFrame(clips, { ...still, action: { clip: 'roar', progress: 0 } })).toBe(21);
  });
});

describe('films rendered in Blender', () => {
  it.each(Object.entries(BAKED_FILMS))('%s has every clip and a place on the sheet for every picture', (key, film) => {
    expect(RIG_CONFIG.profiles[key]).toBeDefined();
    expect(Object.keys(film.clips).sort()).toEqual(Object.keys(clips).sort());
    const count = Object.values(film.clips).reduce((sum, [, n]) => sum + n, 0);
    const stars = UNITS.some((u) => u.visual.textureKey === key) ? ['1', '2', '3'] : ['1'];
    expect(Object.keys(film.frames)).toEqual(stars);
    for (const [star, frames] of Object.entries(film.frames)) {
      expect(frames).toHaveLength(count);
      expect(filmUrl(key, Number(star))).toBeTruthy();
      for (const [, , w, h, left, top] of frames) {
        expect(left).toBeGreaterThan(0);
        expect(top).toBeGreaterThan(0);
        expect(left + w).toBeLessThan(film.cell);
        expect(top + h).toBeLessThan(film.cell);
      }
    }
  });

  it('exist for every hero, boss and commander', () => {
    const bosses = Object.keys(BOSS_PARTS_CONFIG.parts).map((id) => `enemy_${id}`);
    const heroes = UNITS.map(({ visual }) => visual.textureKey);
    expect(Object.keys(BAKED_FILMS)).toEqual(expect.arrayContaining([...heroes, ...bosses, 'commander', 'commander_grove', 'commander_frost', 'commander_bard', 'commander_shadow']));
  });
});
