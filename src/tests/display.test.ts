import { describe, expect, it } from 'vitest';
import { FrameGuard, pickRenderScale } from '../core/display';

describe('pickRenderScale', () => {
  it('draws at double size on a sharp phone screen', () => {
    expect(pickRenderScale({ cssWidth: 390, pixelRatio: 3, sharp: true })).toBe(2);
  });
  it('does not waste work on an ordinary screen', () => {
    expect(pickRenderScale({ cssWidth: 540, pixelRatio: 1, sharp: true })).toBe(1);
    expect(pickRenderScale({ cssWidth: 300, pixelRatio: 1, sharp: true })).toBe(1);
  });
  it('uses the in-between size when that is enough', () => {
    expect(pickRenderScale({ cssWidth: 360, pixelRatio: 2, sharp: true })).toBe(1.5);
  });
  it('stays at the base size when the player saves power, or nothing is known', () => {
    expect(pickRenderScale({ cssWidth: 390, pixelRatio: 3, sharp: false })).toBe(1);
    expect(pickRenderScale({ cssWidth: 0, pixelRatio: Number.NaN, sharp: true })).toBe(1);
  });
});

describe('FrameGuard', () => {
  const run = (guard: FrameGuard, frameMs: number, count: number) => {
    let tripped = false;
    for (let i = 0; i < count; i += 1) tripped = guard.push(frameMs) || tripped;
    return tripped;
  };

  it('reports a device that stays slow', () => {
    expect(run(new FrameGuard(40, 3000), 33, 120)).toBe(true);
  });
  it('ignores a smooth game, a short hiccup and a tab left in the background', () => {
    const guard = new FrameGuard(40, 3000);
    expect(run(guard, 16.7, 400)).toBe(false);
    expect(run(guard, 60, 10)).toBe(false);
    expect(run(guard, 16.7, 400)).toBe(false);
    expect(run(guard, 5000, 3)).toBe(false);
  });
  it('reports only once', () => {
    const guard = new FrameGuard(40, 3000);
    run(guard, 33, 200);
    expect(run(guard, 33, 400)).toBe(false);
  });
});
