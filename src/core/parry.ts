import type { ParryConfig } from './types';

interface Coming<Who> {
  who: Who;
  fullSec: number;
  leftSec: number;
}

/** Watches the blows that are on their way and judges a tap against them. */
export class ParryWatch<Who> {
  private blows: Coming<Who>[] = [];
  private lockSec = 0;
  private restSec = 0;
  private parried = 0;

  constructor(private readonly config: ParryConfig) {}

  /** A blow was announced that lands in so many seconds. */
  open(who: Who, sec: number): void {
    this.blows.push({ who, fullSec: sec, leftSec: sec });
  }

  tick(dtSec: number): void {
    this.lockSec = Math.max(0, this.lockSec - dtSec);
    this.restSec = Math.max(0, this.restSec - dtSec);
    for (const blow of this.blows) blow.leftSec -= dtSec;
    this.blows = this.blows.filter(({ leftSec }) => leftSec > 0);
  }

  /** `early` costs a moment in which no tap counts, so that tapping wildly does not pay; null means nothing happened. */
  tap(): { who: Who; stunSec: number } | 'early' | null {
    const next = [...this.blows].sort((a, b) => a.leftSec - b.leftSec)[0];
    if (!next || this.lockSec > 0 || this.restSec > 0) return null;
    if (next.leftSec > this.config.windowSec) {
      this.lockSec = this.config.lockSec;
      return 'early';
    }
    this.blows = this.blows.filter((blow) => blow !== next);
    const { stunSec } = this.config;
    const stun = stunSec[Math.min(this.parried, stunSec.length - 1)]!;
    this.parried += 1;
    this.restSec = this.config.restSec;
    return { who: next.who, stunSec: stun };
  }

  /** The blows that can still be answered. */
  get coming(): Array<{ who: Who; leftSec: number; share: number; isOpen: boolean }> {
    return this.blows.filter(({ leftSec }) => leftSec > this.restSec).map(({ who, fullSec, leftSec }) => ({
      who,
      leftSec,
      share: 1 - leftSec / fullSec,
      isOpen: leftSec <= this.config.windowSec && this.lockSec <= 0,
    }));
  }

  reset(): void {
    this.blows = [];
    this.lockSec = 0;
    this.restSec = 0;
    this.parried = 0;
  }
}
