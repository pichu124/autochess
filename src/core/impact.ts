import type { HitStopKind, ImpactConfig, ImpactMaterial } from './types';

/** The short freeze that gives a heavy blow its weight. Times are real milliseconds, not game time. */
export class HitStop {
  private until = -Infinity;
  private last = -Infinity;
  private readonly config: ImpactConfig['stop'];

  constructor(config: ImpactConfig['stop']) {
    this.config = config;
  }

  hit(kind: HitStopKind, nowMs: number): void {
    // Blows close together share one stop, or a big fight would never move.
    if (kind !== 'boss' && nowMs - this.last < this.config.gapMs) return;
    this.last = nowMs;
    this.until = Math.max(this.until, nowMs + this.config.ms[kind]);
  }

  /** How fast game time runs right now. */
  scale(nowMs: number): number {
    return nowMs < this.until ? this.config.scale : 1;
  }
}

/** How far a blow knocks someone back, in world pixels. Only for show: they spring back to where they stand. */
export function blowPush(
  blow: { dealt: number; isCrit: boolean },
  foe: { radius: number; maxHp: number; isBoss: boolean },
  push: ImpactConfig['push'],
): number {
  if (foe.isBoss) return 0;
  const share = Math.min(1, blow.dealt / Math.max(1, foe.maxHp));
  const weight = Math.max(0.6, foe.radius / push.weightRadius);
  return Math.min(push.max, ((4 + share * push.perShare) * (blow.isCrit ? push.crit : 1)) / weight);
}

/** What someone breaks into. */
export function materialOf(id: string, frozen: boolean, config: ImpactConfig): ImpactMaterial {
  return config.materials[frozen ? 'ice' : (config.foes[id] ?? 'cloth')]!;
}
