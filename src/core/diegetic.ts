import type { DiegeticConfig } from './types';

interface Point {
  x: number;
  y: number;
}

/** How the lantern burns at this much health. */
export function lanternLook(hpPct: number, { steps, glowPx, glowAlpha, weakPct }: DiegeticConfig['lantern']): { color: string; glowPx: number; glowAlpha: number; isWeak: boolean } {
  const share = Math.max(0, Math.min(1, hpPct / 100));
  const between = ([low, high]: [number, number]) => low + (high - low) * share;
  const { color } = steps.filter(({ fromPct }) => hpPct >= fromPct).at(-1) ?? steps[0]!;
  return { color, glowPx: between(glowPx), glowAlpha: between(glowAlpha), isWeak: hpPct < weakPct };
}

/** How the orb of a skill looks while it cools down. */
export function orbLook(leftSec: number, totalSec: number, { coolSize, coolAlpha }: DiegeticConfig['orbs']): { isReady: boolean; size: number; alpha: number } {
  if (leftSec <= 0) return { isReady: true, size: 1, alpha: 1 };
  const done = 1 - Math.min(1, leftSec / Math.max(0.1, totalSec));
  return { isReady: false, size: coolSize + (0.85 - coolSize) * done, alpha: coolAlpha + (0.75 - coolAlpha) * done };
}

/** Steps of someone who walks ahead; whoever follows never leaves the way. */
export class Trail {
  private steps: Point[];

  constructor(
    start: Point,
    private readonly gapPx: number,
    private readonly stepPx: number,
  ) {
    this.steps = [{ x: start.x, y: start.y }];
  }

  push({ x, y }: Point): void {
    const last = this.steps.at(-1)!;
    if (Math.hypot(x - last.x, y - last.y) < this.stepPx) return;
    this.steps.push({ x, y });
    let length = 0;
    for (let i = this.steps.length - 1; i > 0; i -= 1) {
      const [near, far] = [this.steps[i]!, this.steps[i - 1]!];
      const step = Math.hypot(near.x - far.x, near.y - far.y);
      if (length + step >= this.gapPx) {
        const share = (this.gapPx - length) / step;
        this.steps = [{ x: near.x + (far.x - near.x) * share, y: near.y + (far.y - near.y) * share }, ...this.steps.slice(i)];
        return;
      }
      length += step;
    }
  }

  get end(): Point {
    return this.steps[0]!;
  }
}
