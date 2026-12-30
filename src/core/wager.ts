import { createSeededRng } from './rng';
import type { FightRating, Wager, WagerConfig, WagerKind, WagerOffer } from './types';

/** What happened in a fight that was bet on. */
export interface WagerFacts {
  victory: boolean;
  seconds: number;
  fallen: number;
  /** The least health the Commander had, in percent. */
  lowestHpPct: number;
  skillsUsed: number;
}

/** The bets for one camp. Looking again does not change them. */
export function offerWagers(seed: number, campId: string, rating: FightRating, { offered, seconds, kinds }: WagerConfig): WagerOffer[] {
  const rng = createSeededRng([...campId].reduce((sum, letter) => Math.imul(sum ^ letter.charCodeAt(0), 16_777_619), seed));
  const left = Object.keys(kinds) as WagerKind[];
  return Array.from({ length: offered }, () => {
    const [kind] = left.splice(Math.floor(rng() * left.length), 1);
    return { kind: kind!, ...(kind === 'fast' && { seconds: seconds[rating] }) };
  });
}

/** Null when the player cannot pay it. */
export function stakeFor(gold: number, campsCleared: number, { stake: { base, perCamp } }: WagerConfig): number | null {
  const stake = base + campsCleared * perCamp;
  return gold >= stake ? stake : null;
}

export const wagerPrize = ({ kind, stake }: Pick<Wager, 'kind' | 'stake'>, { kinds }: WagerConfig): number => Math.round(stake * kinds[kind]);

export function wagerWon({ kind, seconds = 0 }: WagerOffer, facts: WagerFacts, { unhurtPct }: WagerConfig): boolean {
  if (!facts.victory) return false;
  if (kind === 'fast') return facts.seconds <= seconds;
  if (kind === 'nobody') return facts.fallen === 0;
  if (kind === 'unhurt') return facts.lowestHpPct >= unhurtPct;
  return facts.skillsUsed === 0;
}

/** What comes back after the fight; null when it was not about this camp. */
export function settleWager(wager: Wager | undefined, campId: string, facts: WagerFacts, config: WagerConfig): { won: boolean; gold: number } | null {
  if (wager?.campId !== campId) return null;
  const won = wagerWon(wager, facts, config);
  return { won, gold: won ? wager.stake + wagerPrize(wager, config) : 0 };
}
