import { describe, expect, it } from 'vitest';
import { type PerfFrame, summarizePerf } from '../core/perf';

const frames = (count: number, frame: Partial<PerfFrame> = {}): PerfFrame[] =>
  Array.from({ length: count }, () => ({ ms: 16.7, logicMs: 3, drawMs: 4, inFight: false, ...frame }));

describe('measuring how smooth the game runs', () => {
  it('calls a steady 60 smooth, with nothing to blame', () => {
    const report = summarizePerf(frames(1800));
    expect(report).toMatchObject({ fps: 60, lowFps: 60, hitches: 0, verdict: 'smooth', heaviest: null, seconds: 30 });
    expect(report.fightFps).toBeNull();
  });

  it('tells fights from walks', () => {
    const report = summarizePerf([...frames(600), ...frames(300, { ms: 33.4, inFight: true })]);
    expect(report.walkFps).toBe(60);
    expect(report.fightFps).toBe(30);
  });

  it('names what costs the most when frames come late', () => {
    expect(summarizePerf(frames(300, { ms: 40, logicMs: 25, drawMs: 8 }))).toMatchObject({ verdict: 'slow', heaviest: 'logic' });
    expect(summarizePerf(frames(300, { ms: 40, logicMs: 6, drawMs: 26 })).heaviest).toBe('draw');
    // Little work in the game itself: the phone is busy painting.
    expect(summarizePerf(frames(300, { ms: 40, logicMs: 4, drawMs: 5 })).heaviest).toBe('screen');
  });

  it('counts hitches and the slowest hundredth, but not the time the app was away', () => {
    const report = summarizePerf([...frames(990), ...frames(10, { ms: 100 }), ...frames(1, { ms: 5000 })]);
    expect(report.hitches).toBe(10);
    expect(report.lowFps).toBe(10);
    expect(report.fps).toBeGreaterThan(55);
  });

  it('survives an empty log', () => {
    expect(summarizePerf([])).toMatchObject({ fps: 0, seconds: 0 });
  });
});
