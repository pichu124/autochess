import { describe, expect, it } from 'vitest';
import { comicOf, hasComic } from '../core/comic';
import type { RunBeat } from '../core/types';
import { COMIC_CONFIG as C, t } from '../data';

const fight = (camp: number, lowPct: number, fallen = 0): RunBeat => ({ kind: 'fight', camp, lowPct, fallen, heroId: 'frost_oracle', foeId: 'wolf' });
const start: RunBeat = { kind: 'start', unitIds: ['forest_ranger', 'bark_guardian'] };
const won = { victory: true, foe: 'boss_x' };

describe('the comic of a run', () => {
  it('has four pictures in order', () => {
    const panels = comicOf([start, fight(1, 90), fight(2, 20, 1), { kind: 'star', unitId: 'steel_gunner', star: 3 }], won, C);
    expect(panels.map(({ scene }) => scene)).toEqual(['start', 'danger', 'turn', 'end']);
    expect(panels[0]!.heroes).toEqual(['forest_ranger', 'bark_guardian']);
    expect(panels[1]).toMatchObject({ foe: 'wolf', vars: { camp: 2, pct: 20 } });
    expect(panels[2]).toMatchObject({ heroes: ['steel_gunner'] });
    expect(panels[3]).toMatchObject({ foe: 'boss_x', textKey: 'comic.end.won' });
  });

  it('takes the closest fight as the dangerous one; fallen heroes make it closer', () => {
    expect(comicOf([start, fight(1, 40), fight(2, 50, 3)], won, C)[1]!.vars['camp']).toBe(2);
    expect(comicOf([start, fight(1, 95), fight(2, 90)], won, C)[1]!.textKey).toBe('comic.danger.calm');
  });

  it('takes the rarest thing that happened as the turning point', () => {
    const beats: RunBeat[] = [start, fight(1, 50), { kind: 'star', unitId: 'a', star: 2 }, { kind: 'fused', unitId: 'a', otherId: 'b' }, { kind: 'wager', gold: 12 }];
    expect(comicOf(beats, won, C)[2]).toMatchObject({ textKey: 'comic.turn.fused', heroes: ['a', 'b'] });
  });

  it('still has a turning point when nothing special happened', () => {
    expect(comicOf([start, fight(1, 50)], won, C)[2]).toMatchObject({ textKey: 'comic.turn.hero', heroes: ['frost_oracle'] });
  });

  it('tells a lost run with whoever ended it', () => {
    expect(comicOf([start, fight(1, 50)], { victory: false, foe: 'wolf' }, C)[3]).toMatchObject({ foe: 'wolf', textKey: 'comic.end.lost' });
    expect(comicOf([start, fight(1, 50)], { victory: false }, C)[3]!.textKey).toBe('comic.end.midway');
  });

  it('needs at least one fight that was won', () => {
    expect(hasComic([start])).toBe(false);
    expect(hasComic(undefined)).toBe(false);
    expect(hasComic([start, fight(1, 50)])).toBe(true);
  });

  it('has words for everything it can show', () => {
    const keys = ['start', 'danger.calm', 'danger.close', 'danger.fallen', 'end.won', 'end.lost', 'end.midway', 'turn.hero', ...Object.keys(C.weights).map((kind) => `turn.${kind}`)];
    for (const key of keys) for (const part of ['', '.say']) expect(t(`comic.${key}${part}`), key + part).not.toBe(`comic.${key}${part}`);
  });
});
