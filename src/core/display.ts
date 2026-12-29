import type { PaceState } from './types';

const BASE_WIDTH = 540;
const SCALES = [1, 1.5, 2] as const;

export interface DisplayInfo {
  /** Width of the game area in CSS pixels. */
  cssWidth: number;
  pixelRatio: number;
  /** The player's "sharp picture" setting. */
  sharp: boolean;
}

/** How many times larger than 540x960 to draw, so the picture matches the screen's real pixels. */
export function pickRenderScale({ cssWidth, pixelRatio, sharp }: DisplayInfo): number {
  const needed = (cssWidth * pixelRatio) / BASE_WIDTH;
  if (!sharp || !Number.isFinite(needed)) return 1;
  return SCALES.find((scale) => scale >= needed - 0.05) ?? 2;
}

/** Frames never come exactly on time; without some slack every third one would be waited for. */
const SLACK_MS = 4;

/** The shortest time between two pictures; 0 draws whenever the screen is ready. */
export function frameIntervalMs(state: PaceState, saver: boolean, pace: Readonly<Record<PaceState, number>>): number {
  const fps = saver ? pace[state] : 0;
  return fps > 0 ? 1000 / fps - SLACK_MS : 0;
}

/** Longer gaps are a tab in the background or a loading pause, not a slow device. */
const IGNORE_FRAME_MS = 250;

/** Watches frame times and reports once when the game stays below `minFps` for `windowMs`. */
export class FrameGuard {
  private elapsedMs = 0;
  private frames = 0;
  private done = false;

  constructor(
    private readonly minFps: number,
    private readonly windowMs: number,
  ) {}

  push(frameMs: number): boolean {
    if (this.done || frameMs > IGNORE_FRAME_MS) return false;
    this.elapsedMs += frameMs;
    this.frames += 1;
    if (this.elapsedMs < this.windowMs) return false;
    const fps = (this.frames * 1000) / this.elapsedMs;
    this.elapsedMs = 0;
    this.frames = 0;
    this.done = fps < this.minFps;
    return this.done;
  }
}
