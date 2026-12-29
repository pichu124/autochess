import { describe, expect, it } from 'vitest';
import { FightRecorder, replayBounds, spotsAt } from '../core/replay';
import type { ReplayActor } from '../core/types';
import { REPLAY_CONFIG, t } from '../data';

const actor = (id: string, x: number, hp: number, isFoe = false): ReplayActor => ({
  id, x, y: 100, hp, maxHp: 100, isFoe, nameKey: `n.${id}`, textureKey: id, color: '#fff', star: 1, size: 40,
});
const CONFIG = { ...REPLAY_CONFIG, keepSec: 2, everySec: 0.1 };

describe('the end of a lost fight', () => {
  const record = () => {
    const recorder = new FightRecorder(CONFIG);
    for (let i = 0; i <= 50; i += 1) {
      const sec = i / 10;
      if (i === 5) recorder.fell(sec, 'early', { nameKey: 'n.wolf', move: 'hit' });
      if (i === 10 || i === 45) recorder.said(sec, 'hero', `cast ${i}`);
      if (i === 40) recorder.fell(sec, 'hero', { nameKey: 'n.boss', move: 'slam' });
      recorder.watch(sec, [actor('hero', i, i < 40 ? 100 - i : 0), ...(i < 48 ? [actor('wolf', 200, 50, true)] : [])]);
    }
    return recorder.finish(5, [actor('hero', 50, 0)]);
  };

  it('keeps only the last seconds, but every fall', () => {
    const replay = record();
    expect(replay.toSec).toBe(5);
    expect(replay.fromSec).toBeCloseTo(3, 1);
    expect(replay.frames.length).toBeLessThanOrEqual(22);
    expect(replay.falls.map(({ id }) => id)).toEqual(['early', 'hero']);
    expect(replay.falls[1]!.by).toEqual({ nameKey: 'n.boss', move: 'slam' });
    expect(replay.lines.map(({ text }) => text)).toEqual(['cast 45']);
  });

  it('shows where everyone stood at any moment', () => {
    const replay = record();
    const spots = spotsAt(replay, 3.55);
    expect(spots.find(({ id }) => id === 'hero')!.x).toBeCloseTo(35.5, 0);
    expect(spotsAt(replay, 4.9).map(({ id }) => id)).toEqual(['hero']);
    expect(spotsAt(replay, -3)).toEqual(spotsAt(replay, replay.fromSec));
    expect(spotsAt(replay, 99)[0]).toMatchObject({ x: 50, hpPct: 0 });
  });

  it('fits everyone in the picture', () => {
    const { left, right, top, bottom } = replayBounds(record(), CONFIG);
    expect(left).toBeLessThan(30);
    expect(right).toBeGreaterThan(200);
    expect(bottom).toBeGreaterThan(top);
  });

  it('has a name for every way to fall', () => {
    for (const move of REPLAY_CONFIG.moves) expect(t(`replay.move.${move}`)).not.toBe(`replay.move.${move}`);
  });
});

it('keeps some room around a tight group', () => {
  const recorder = new FightRecorder(CONFIG);
  const { left, right, top, bottom } = replayBounds(recorder.finish(1, [actor('hero', 300, 10)]), CONFIG);
  expect(right - left).toBe(CONFIG.minViewPx);
  expect(bottom - top).toBe(CONFIG.minViewPx);
  expect((left + right) / 2).toBe(300);
});
