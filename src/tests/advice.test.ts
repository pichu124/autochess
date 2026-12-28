import { describe, expect, it } from 'vitest';
import { adviseAfterLoss, type LossFacts } from '../core/advice';
import { ADVICE_CONFIG, ADVICE_ORDER, t } from '../data';

const fine: LossFacts = {
  gold: 0,
  slots: 3,
  deployed: 3,
  benched: 0,
  bagGear: 0,
  tanks: 1,
  averageStar: 2,
  casts: 3,
  seconds: 40,
  firstFallSec: 30,
  talentPoints: 0,
  gateLost: false,
  openDangers: [],
};
const ids = (change: Partial<LossFacts>) => adviseAfterLoss({ ...fine, ...change }, ADVICE_CONFIG).map(({ id }) => id);

describe('advice after a loss', () => {
  it('says nothing special when nothing went wrong', () => {
    expect(ids({})).toEqual(['stronger']);
  });

  it.each([
    ['gate', { gateLost: true }],
    ['bench', { deployed: 2, benched: 1 }],
    ['gear', { bagGear: 2 }],
    ['casts', { casts: 0 }],
    ['front', { firstFallSec: 5, tanks: 0 }],
    ['frontPlace', { firstFallSec: 5, tanks: 2 }],
    ['gold', { gold: ADVICE_CONFIG.idleGold }],
    ['danger', { openDangers: ['healer' as const] }],
    ['slots', { deployed: 1 }],
    ['merge', { averageStar: 1 }],
    ['talents', { talentPoints: 2 }],
  ])('notices %s', (id, change) => {
    expect(ids(change)).toEqual([id]);
  });

  it('keeps to the few that matter most', () => {
    expect(ids({ bagGear: 3, casts: 0, gold: 99, talentPoints: 4, averageStar: 1 })).toEqual(['gear', 'casts']);
  });

  it('carries the numbers for its sentence', () => {
    expect(adviseAfterLoss({ ...fine, gold: 31 }, ADVICE_CONFIG)[0]).toEqual({ id: 'gold', values: { gold: 31 } });
    expect(adviseAfterLoss({ ...fine, openDangers: ['healer'] }, ADVICE_CONFIG)[0]).toEqual({ id: 'danger', values: {}, danger: 'healer' });
  });

  it('has a sentence for each', () => {
    for (const id of ADVICE_ORDER) expect(t(`advice.${id}`), id).not.toBe(`advice.${id}`);
  });
});
