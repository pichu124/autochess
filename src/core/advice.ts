import type { AdviceConfig, AdviceId, DangerId } from './types';

/** How things stood when the run was lost. */
export interface LossFacts {
  gold: number;
  slots: number;
  deployed: number;
  benched: number;
  bagGear: number;
  tanks: number;
  averageStar: number;
  /** Skills of the Commander in the last fight. */
  casts: number;
  seconds: number;
  /** When the first unit fell; null when none did. */
  firstFallSec: number | null;
  talentPoints: number;
  gateLost: boolean;
  /** Moves of the enemies nobody in the squad deals well with. */
  openDangers: DangerId[];
}

export interface Advice {
  id: AdviceId;
  values: Record<string, number>;
  danger?: DangerId;
}

/** What to do better next time, the most useful first. */
export function adviseAfterLoss(facts: LossFacts, config: AdviceConfig): Advice[] {
  const { gold, slots, deployed, benched, bagGear, tanks, averageStar, casts, seconds, firstFallSec, talentPoints, gateLost, openDangers } = facts;
  const free = slots - deployed;
  const fellEarly = firstFallSec !== null && firstFallSec < seconds * config.earlyFallShare;
  const found: Array<Advice | false> = [
    gateLost && { id: 'gate', values: {} },
    free > 0 && benched > 0 && { id: 'bench', values: { free } },
    bagGear >= config.bagGear && { id: 'gear', values: { count: bagGear } },
    casts === 0 && seconds > config.quickFightSec && { id: 'casts', values: {} },
    fellEarly && { id: tanks < config.tanksWanted ? 'front' : 'frontPlace', values: { sec: Math.round(firstFallSec) } },
    gold >= config.idleGold && { id: 'gold', values: { gold } },
    openDangers[0] !== undefined && { id: 'danger', values: {}, danger: openDangers[0] },
    free > 0 && benched === 0 && { id: 'slots', values: { free } },
    averageStar < config.starsWanted && { id: 'merge', values: {} },
    talentPoints > 0 && { id: 'talents', values: { points: talentPoints } },
  ];
  const advice = found.filter((entry): entry is Advice => entry !== false).slice(0, config.shown);
  return advice.length > 0 ? advice : [{ id: 'stronger', values: {} }];
}
