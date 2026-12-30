import { describe, expect, it } from 'vitest';
import { cupArmy, cupBuy, cupLevelPrice, cupLevelUp, cupPlace, cupPrize, cupReroll, cupSell, cupSlots, finishRound, livingRivals, startCup, teamPower, type CupState } from '../core/cup';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { CUP_CONFIG as C, CUP_CONTENT as D, SYNERGY_MAP, UNIT_MAP, t } from '../data';

const fresh = (seed = 1) => startCup(createSeededRng(seed), D);
const rich = (state: CupState): CupState => ({ ...state, me: { ...state.me, gold: 200 } });

/** Buys whatever fits, like somebody in a hurry. */
const shop = (state: CupState): CupState => state.shop.slots.reduce((now, { slotIndex }) => cupBuy(now, slotIndex, D), state);

describe('the start of a cup', () => {
  it('has eight teams with full health, and nobody has fought yet', () => {
    const cup = fresh();
    expect(cup.rivals).toHaveLength(C.rivals.length);
    expect(C.rivals).toHaveLength(7);
    expect([cup.me, ...cup.rivals].every(({ hp }) => hp === C.hp)).toBe(true);
    expect(cup).toMatchObject({ round: 1, place: null, last: null });
    expect(cup.rivals.map(({ id }) => id)).toContain(cup.foe);
    expect(cup.me.roster).toEqual([]);
  });

  it('gives every rival somebody to send', () => {
    for (const rival of fresh(4).rivals) expect(cupArmy(rival, D).length).toBeGreaterThan(0);
  });
});

describe('between two rounds', () => {
  it('buys onto the field while there is room, then onto the bench', () => {
    const cup = shop(rich(fresh()));
    expect(cup.me.roster.filter(({ deployed }) => deployed)).toHaveLength(cupSlots(cup.me, C));
    expect(cup.me.roster.some(({ deployed }) => !deployed)).toBe(true);
    const cells = cupArmy(cup.me, D).map(({ col, row }) => `${col},${row}`);
    expect(new Set(cells).size).toBe(cells.length);
    expect(cup.me.gold).toBeLessThan(200);
  });

  it('cannot buy without gold', () => {
    const cup = { ...fresh(), me: { ...fresh().me, gold: 0 } };
    expect(cupBuy(cup, 0, D)).toBe(cup);
    expect(cupReroll(cup, () => 0.5, D)).toBe(cup);
  });

  it('sells, and brings somebody from the bench to a cell', () => {
    const cup = shop(rich(fresh()));
    const [benched] = cup.me.roster.filter(({ deployed }) => !deployed);
    const [out] = cup.me.roster.filter(({ deployed }) => deployed);
    const sold = cupSell(cup, out!.instanceId, D);
    expect(sold.me.gold).toBeGreaterThan(cup.me.gold);
    const placed = cupPlace(sold, benched!.instanceId, { col: 3, row: 2 }, D);
    expect(placed.me.roster.find(({ instanceId }) => instanceId === benched!.instanceId)).toMatchObject({ deployed: true, gridCol: 3, gridRow: 2 });
    expect(cupPlace(cup, benched!.instanceId, null, D).me.roster.find(({ instanceId }) => instanceId === benched!.instanceId)!.deployed).toBe(false);
  });

  it('has room for one more after a level, which gets cheaper every round', () => {
    const cup = rich(fresh());
    const price = cupLevelPrice(cup.me, C)!;
    const grown = cupLevelUp(cup, D);
    expect(cupSlots(grown.me, C)).toBe(cupSlots(cup.me, C) + 1);
    expect(grown.me.gold).toBe(200 - price);
    expect(cupLevelPrice(finishRound(cup, true, 0, () => 0.5, D).me, C)).toBe(price - C.levelDrop);
    let top = grown;
    for (let i = 0; i < 20; i += 1) top = cupLevelUp(rich(top), D);
    expect(cupLevelPrice(top.me, C)).toBeNull();
  });
});

describe('after a round', () => {
  it('hurts the loser, more in later rounds and with more foes standing', () => {
    const cup = fresh();
    const lost = finishRound(cup, false, 3, () => 0.5, D);
    expect(lost.me.hp).toBe(C.hp - C.damage.base - C.damage.perRound - 3 * C.damage.perSurvivor);
    expect(lost.last).toMatchObject({ foe: cup.foe, won: false, damage: C.hp - lost.me.hp });
    expect(finishRound({ ...cup, round: 6 }, false, 3, () => 0.5, D).me.hp).toBeLessThan(lost.me.hp);
    const won = finishRound(cup, true, 0, () => 0.5, D);
    expect(won.me.hp).toBe(C.hp);
    expect(won.rivals.find(({ id }) => id === cup.foe)!.hp).toBeLessThan(C.hp);
    expect(won.round).toBe(2);
    expect(won.me.gold).toBeGreaterThan(cup.me.gold);
  });

  it('never sends the same foe twice while there are others', () => {
    let cup = fresh();
    const rng = createSeededRng(5);
    for (let i = 0; i < 5; i += 1) {
      const before = cup.foe;
      cup = finishRound(cup, true, 0, rng, D);
      if (cup.place !== null) break;
      if (livingRivals(cup).length > 1) expect(cup.foe).not.toBe(before);
    }
  });

  it('ends with a place for the player: last standing is first', () => {
    const cup = fresh();
    const alone = { ...cup, rivals: cup.rivals.map((rival) => ({ ...rival, hp: rival.id === cup.foe ? 1 : 0 })) };
    expect(finishRound(alone, true, 0, () => 0.5, D).place).toBe(1);
    expect(finishRound({ ...cup, me: { ...cup.me, hp: 1 } }, false, 1, () => 0.5, D).place).toBe(8);
    expect(finishRound({ ...alone, me: { ...alone.me, hp: 1 } }, false, 1, () => 0.5, D).place).toBe(2);
  });

  it('is over in a reasonable number of rounds, whoever wins', () => {
    for (let seed = 1; seed <= 12; seed += 1) {
      const rng = createSeededRng(seed);
      let cup = fresh(seed);
      while (cup.place === null && cup.round < 40) cup = finishRound(cup, true, 0, rng, D);
      expect(cup.place).toBe(1);
      expect(cup.round).toBeGreaterThanOrEqual(7);
      expect(cup.round).toBeLessThanOrEqual(16);
    }
  });
});

describe('the rivals', () => {
  it('grow stronger from round to round', () => {
    const rng = createSeededRng(3);
    let cup = fresh(3);
    const power = () => livingRivals(cup).reduce((sum, rival) => sum + teamPower(rival, D), 0) / livingRivals(cup).length;
    const early = power();
    for (let i = 0; i < 5; i += 1) cup = finishRound(cup, true, 0, rng, D);
    expect(power()).toBeGreaterThan(early * 1.8);
  });

  it('like families that exist, and have a name and a face', () => {
    for (const { id, likes, face } of C.rivals) {
      expect(t(`cup.rival.${id}`)).not.toBe(`cup.rival.${id}`);
      expect(UNIT_MAP[face]).toBeDefined();
      for (const like of likes) expect((SYNERGY_MAP as Record<string, unknown>)[like]).toBeDefined();
    }
  });
});

describe('the prize', () => {
  const save = createDefaultSaveState(0);

  it('is larger for a better place and paid a few times a day', () => {
    const first = cupPrize(save, 1, 'd1', C);
    expect(first.gems).toBe(C.prizes[0]);
    expect(cupPrize(save, 4, 'd1', C).gems).toBeLessThan(first.gems);
    let now = first.saveState;
    for (let i = 1; i < C.paidPerDay; i += 1) now = cupPrize(now, 1, 'd1', C).saveState;
    const extra = cupPrize(now, 1, 'd1', C);
    expect(extra.gems).toBe(0);
    expect(extra.saveState.cups).toMatchObject({ wins: C.paidPerDay + 1, best: 1 });
    expect(cupPrize(extra.saveState, 1, 'd2', C).gems).toBe(C.prizes[0]);
  });

  it('survives the storage together with a cup that is not over', () => {
    const cup = shop(rich(fresh()));
    const back = migrateSaveState(JSON.parse(JSON.stringify({ ...save, cup })));
    expect(back.cup).toEqual(JSON.parse(JSON.stringify(cup)));
    expect(migrateSaveState({ ...save, cup: { round: 'x' } }).cup).toBeNull();
    expect(migrateSaveState({ ...save, cup: undefined, cups: undefined })).toMatchObject({ cup: null, cups: { best: 0, wins: 0 } });
  });
});
