import { describe, expect, it } from 'vitest';
import { offerWagers, settleWager, stakeFor, wagerWon, type WagerFacts } from '../core/wager';
import { WAGER_CONFIG as C, t } from '../data';

const facts = (more: Partial<WagerFacts> = {}): WagerFacts => ({ victory: true, seconds: 5, fallen: 0, lowestHpPct: 100, skillsUsed: 0, ...more });

describe('a bet before a fight', () => {
  it('offers two different ones, the same whenever the camp is looked at', () => {
    for (let camp = 0; camp < 8; camp += 1) {
      const offers = offerWagers(77, `s1_camp_${camp}`, 'fair', C);
      expect(offers).toHaveLength(C.offered);
      expect(new Set(offers.map(({ kind }) => kind)).size).toBe(C.offered);
      expect(offerWagers(77, `s1_camp_${camp}`, 'fair', C)).toEqual(offers);
    }
  });

  it('gives less time for an easy fight', () => {
    expect(C.seconds.easy).toBeLessThan(C.seconds.fair);
    expect(C.seconds.fair).toBeLessThan(C.seconds.hard);
  });

  it('asks for more gold later in a run, but never for more than there is', () => {
    expect(stakeFor(100, 0, C)).toBe(C.stake.base);
    expect(stakeFor(100, 3, C)).toBe(C.stake.base + 3 * C.stake.perCamp);
    expect(stakeFor(C.stake.base - 1, 0, C)).toBeNull();
  });

  it('is won only by winning the fight the way that was promised', () => {
    expect(wagerWon({ kind: 'fast', seconds: 10 }, facts({ seconds: 9.9 }), C)).toBe(true);
    expect(wagerWon({ kind: 'fast', seconds: 10 }, facts({ seconds: 10.1 }), C)).toBe(false);
    expect(wagerWon({ kind: 'nobody' }, facts({ fallen: 1 }), C)).toBe(false);
    expect(wagerWon({ kind: 'nobody' }, facts(), C)).toBe(true);
    expect(wagerWon({ kind: 'unhurt' }, facts({ lowestHpPct: C.unhurtPct - 1 }), C)).toBe(false);
    expect(wagerWon({ kind: 'unhurt' }, facts({ lowestHpPct: C.unhurtPct }), C)).toBe(true);
    expect(wagerWon({ kind: 'handsOff' }, facts({ skillsUsed: 1 }), C)).toBe(false);
    expect(wagerWon({ kind: 'handsOff' }, facts(), C)).toBe(true);
    for (const kind of ['nobody', 'unhurt', 'handsOff'] as const) expect(wagerWon({ kind }, facts({ victory: false }), C)).toBe(false);
  });

  it('pays the stake back with the prize, and only for its own camp', () => {
    const wager = { campId: 'c1', stake: 8, kind: 'nobody' as const };
    expect(settleWager(wager, 'c1', facts(), C)).toEqual({ won: true, gold: 8 + Math.round(8 * C.kinds.nobody) });
    expect(settleWager(wager, 'c1', facts({ fallen: 2 }), C)).toEqual({ won: false, gold: 0 });
    expect(settleWager(wager, 'c2', facts(), C)).toBeNull();
    expect(settleWager(undefined, 'c1', facts(), C)).toBeNull();
  });

  it('has words for every kind', () => {
    for (const kind of Object.keys(C.kinds)) expect(t(`wager.${kind}`)).not.toBe(`wager.${kind}`);
  });
});
