export interface PerfFrame {
  /** Since the frame before. */
  ms: number;
  /** Spent on the rules of the game. */
  logicMs: number;
  /** Spent on telling the screen what to draw. */
  drawMs: number;
  inFight: boolean;
}

export interface PerfReport {
  seconds: number;
  fps: number;
  /** The slowest hundredth of the frames. */
  lowFps: number;
  fightFps: number | null;
  walkFps: number | null;
  /** Frames long enough to be felt. */
  hitches: number;
  logicMs: number;
  drawMs: number;
  verdict: 'smooth' | 'fair' | 'slow';
  /** What to work on; `screen` is the time the phone itself needs to paint. */
  heaviest: 'logic' | 'draw' | 'screen' | null;
}

/** The app was in the background. */
const AWAY_MS = 1000;
const HITCH_MS = 50;
const SMOOTH_FPS = 55;
const FAIR_FPS = 40;

const total = (frames: readonly PerfFrame[], key: 'ms' | 'logicMs' | 'drawMs') => frames.reduce((sum, frame) => sum + frame[key], 0);
const fpsOf = (frames: readonly PerfFrame[]) => (frames.length === 0 ? 0 : Math.round((frames.length * 1000) / total(frames, 'ms')));

export function summarizePerf(log: readonly PerfFrame[]): PerfReport {
  const frames = log.filter(({ ms }) => ms > 0 && ms < AWAY_MS);
  const count = Math.max(1, frames.length);
  const slowest = [...frames].sort((a, b) => b.ms - a.ms).slice(0, Math.ceil(frames.length / 100));
  const fights = frames.filter(({ inFight }) => inFight);
  const walks = frames.filter(({ inFight }) => !inFight);
  const fps = fpsOf(frames);
  const verdict = fps >= SMOOTH_FPS ? 'smooth' : fps >= FAIR_FPS ? 'fair' : 'slow';
  const costs = {
    logic: total(frames, 'logicMs') / count,
    draw: total(frames, 'drawMs') / count,
    screen: (total(frames, 'ms') - total(frames, 'logicMs') - total(frames, 'drawMs')) / count,
  };
  const [heaviest] = (Object.keys(costs) as Array<keyof typeof costs>).sort((a, b) => costs[b] - costs[a]);

  return {
    seconds: Math.round(total(frames, 'ms') / 1000),
    fps,
    lowFps: fpsOf(slowest),
    fightFps: fights.length > 0 ? fpsOf(fights) : null,
    walkFps: walks.length > 0 ? fpsOf(walks) : null,
    hitches: frames.filter(({ ms }) => ms >= HITCH_MS).length,
    logicMs: Math.round(costs.logic * 10) / 10,
    drawMs: Math.round(costs.draw * 10) / 10,
    verdict,
    heaviest: verdict === 'smooth' ? null : heaviest!,
  };
}
