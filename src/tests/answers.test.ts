import { describe, expect, it } from 'vitest';
import { answerTo, campsToAnswer, habitsOf, heatAfter, heatStat, waryAfter, waryMost, withAnswer } from '../core/answers';
import type { FightReportRow } from '../core/types';
import { ANSWER_CONFIG as C, ENEMY_MAP, STAGE_MAP } from '../data';

const row = (id: string, dealt: number, healed = 0, taken = 100): FightReportRow => ({ id, definitionId: id, star: 1, dealt, taken, healed });
const near = { range: 64 };
const far = { range: 220 };

describe('what the foes learn from a fight', () => {
  it('sees one hero doing nearly all the work', () => {
    const habits = habitsOf([row('a', 900), row('b', 60), row('c', 40)], [near, far, near], C);
    expect(habits[0]).toBe('carry');
    expect(habitsOf([row('a', 300), row('b', 300), row('c', 300)], [near, far, near], C)).toEqual([]);
  });

  it('leaves out the Commander, and squads too small to share', () => {
    expect(habitsOf([row('commander', 900), row('a', 100), row('b', 100), row('c', 100)], [near, far, near], C)).toEqual([]);
    expect(habitsOf([row('a', 900), row('b', 1)], [near, far], C)).toEqual([]);
  });

  it('sees squads that only shoot, only crowd or live from healing', () => {
    const even = [row('a', 100), row('b', 100), row('c', 100), row('d', 100)];
    expect(habitsOf(even, [far, far, far, near], C)).toContain('ranged');
    expect(habitsOf(even, [near, near, near, near], C)).toContain('close');
    expect(habitsOf(even.map((r) => ({ ...r, healed: 80 })), [near, far, near, far], C)).toContain('healing');
  });
});

describe('winning without a scratch', () => {
  it('makes the foes ahead stronger, up to a point', () => {
    let heat = 0;
    for (let i = 0; i < 20; i += 1) heat = heatAfter(heat, 0, C.heat);
    expect(heat).toBe(C.heat.most);
    expect(heatStat(heat, C.heat)).toBeCloseTo(1 + (C.heat.most * C.heat.statPct) / 100);
    expect(heatStat(undefined, C.heat)).toBe(1);
  });

  it('cools down after a hard fight, and stays after a fair one', () => {
    const { easyPct, hardPct } = C.heat;
    expect(heatAfter(2, hardPct, C.heat)).toBe(1);
    expect(heatAfter(0, 100, C.heat)).toBe(0);
    expect(heatAfter(2, (easyPct + hardPct) / 2, C.heat)).toBe(2);
  });
});

describe('the answer to it', () => {
  it('is another one than last time when there is a choice', () => {
    expect(answerTo(['carry', 'ranged'], [])).toBe('carry');
    expect(answerTo(['carry', 'ranged'], ['carry'])).toBe('ranged');
    expect(answerTo(['carry'], ['carry'])).toBe('carry');
    expect(answerTo([], ['carry'])).toBeNull();
  });

  it('takes the place of one foe of the biggest group', () => {
    const camp = [{ archetypeId: 'ember_imp', count: 1 }, { archetypeId: 'crystal_crab', count: 2 }];
    const next = withAnswer(camp, 'carry', C);
    expect(next).toEqual([{ archetypeId: 'ember_imp', count: 1 }, { archetypeId: 'crystal_crab', count: 1 }, { archetypeId: C.habits.carry.foe, count: 1 }]);
    expect(camp[1]!.count).toBe(2);
    expect(withAnswer(camp, undefined, C)).toBe(camp);
  });

  it('stands beside a foe who is alone, such as the big one before a gate', () => {
    const alone = [{ archetypeId: 'boss_crystal_dragon', count: 1 }];
    expect(withAnswer(alone, 'ranged', C)).toEqual([...alone, { archetypeId: C.habits.ranged.foe, count: 1 }]);
  });

  it('waits in the nearest camps that are still quiet, from the third stage on', () => {
    const stage = STAGE_MAP['stage_3']!;
    const at = stage.camps[0]!;
    const camps = campsToAnswer(stage, [at.id], {}, at, C);
    expect(camps).toHaveLength(C.campsAhead);
    expect(camps).not.toContain(at.id);
    expect(campsToAnswer(stage, [at.id], { [camps[0]!]: 'carry' }, at, C)).not.toContain(camps[0]);
    expect(campsToAnswer(STAGE_MAP['stage_2']!, [], {}, at, C)).toEqual([]);
    const siege = STAGE_MAP['stage_4']!;
    expect(campsToAnswer(siege, [siege.camps[0]!.id], {}, at, C)).toEqual([siege.camps[1]!.id]);
  });

  it('is somebody known for every habit', () => {
    for (const { foe } of Object.values(C.habits)) expect(ENEMY_MAP[foe]?.behavior).toBeDefined();
  });
});

describe('foes who know the blows of a famous hero', () => {
  const star = (id: string, dealt: number, stars: 1 | 2 | 3 = 3): FightReportRow => ({ ...row(id, dealt), star: stars });
  const most = waryMost(9, C.wary);
  const awake = (id: string) => id === 'a';

  it('get used to heroes of three stars who do much of the work, sooner to one who woke up', () => {
    const wary = waryAfter({}, [star('a', 300), star('b', 300), star('c', 300, 2), star('commander', 900)], awake, most, C.wary);
    expect(wary).toEqual({ a: C.wary.awakePct, b: C.wary.starPct });
  });

  it('never know more than the tier allows, and tiers allow more and more', () => {
    let wary = {};
    for (let i = 0; i < 30; i += 1) wary = waryAfter(wary, [star('a', 500)], awake, most, C.wary);
    expect(wary).toEqual({ a: most });
    expect(waryMost(0, C.wary)).toBeLessThan(waryMost(3, C.wary));
    expect(waryMost(99, C.wary)).toBe(C.wary.most);
    expect(C.wary.most).toBeLessThan(80);
  });

  it('forget a hero who rests or leaves the work to others', () => {
    const { restPct } = C.wary;
    expect(waryAfter({ a: 40, b: 40 }, [star('a', 5), star('c', 500, 1)], awake, most, C.wary)).toEqual({ a: 40 - restPct, b: 40 - restPct });
    expect(waryAfter({ a: 1 }, [star('c', 500, 1)], awake, most, C.wary)).toEqual({});
  });

  it('counts two of a kind together', () => {
    const [half, rest] = [C.wary.fromShare * 60, 100 - C.wary.fromShare * 120];
    const rows = [star('b', half), { ...star('b', half), id: 'b2' }, star('c', rest, 1)];
    expect(waryAfter({}, rows, awake, most, C.wary)).toEqual({ b: C.wary.starPct });
  });
});
