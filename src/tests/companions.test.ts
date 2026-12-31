import { describe, expect, it } from 'vitest';
import { chooseTalent, companionAura, companionFighter, companionLevel, forgetTalents, joinCompanion, learnAlong, noCompanions, openTalents, sanitizeCompanions, toggleAlong } from '../core/companions';
import { BOND_CONFIG, COMPANION_CONFIG as CONFIG, UNIT_MAP, t } from '../data';

const [first, second, third] = CONFIG.companions as [(typeof CONFIG.companions)[0], (typeof CONFIG.companions)[0], (typeof CONFIG.companions)[0]];
const expFor = (level: number) => CONFIG.expCurve.slice(0, level - 1).reduce((sum, need) => sum + need, 0);
const friend = (level: number, talents: string[] = []) => ({ known: { [first.id]: { exp: expFor(level), talents } }, along: [first.id] });

describe('levels of a companion', () => {
  it('follow the curve and stop at the cap', () => {
    expect(companionLevel(0, CONFIG)).toEqual({ level: 1, into: 0, need: CONFIG.expCurve[0] });
    expect(companionLevel(expFor(3) + 5, CONFIG)).toEqual({ level: 3, into: 5, need: CONFIG.expCurve[2] });
    expect(companionLevel(1e9, CONFIG)).toMatchObject({ level: CONFIG.levelCap, need: 0 });
  });

  it('grow only for those who walk along', () => {
    const save = { known: { [first.id]: { exp: 0, talents: [] }, [second.id]: { exp: 0, talents: [] } }, along: [first.id] };
    const { companions, leveled } = learnAlong(save, expFor(2), CONFIG);
    expect(leveled).toEqual([first.id]);
    expect(companions.known[first.id]!.exp).toBe(expFor(2));
    expect(companions.known[second.id]!.exp).toBe(0);
    expect(learnAlong(companions, 1, CONFIG).leveled).toEqual([]);
    expect(learnAlong(save, 1e9, CONFIG).companions.known[first.id]!.exp).toBe(expFor(CONFIG.levelCap));
  });
});

describe('who walks along', () => {
  it('is whoever joins, while there is room', () => {
    let save = noCompanions();
    for (const { id } of [first, second, third]) {
      const joined = joinCompanion(save, id, CONFIG);
      expect(joined.isNew).toBe(true);
      save = joined.companions;
    }
    expect(save.along).toEqual([first.id, second.id]);
    expect(Object.keys(save.known)).toHaveLength(3);
  });

  it('learns something instead of joining twice, and strangers stay out', () => {
    const again = joinCompanion(friend(1), first.id, CONFIG);
    expect(again.isNew).toBe(false);
    expect(again.companions.known[first.id]!.exp).toBe(CONFIG.againExp);
    expect(joinCompanion(noCompanions(), 'nobody', CONFIG)).toEqual({ companions: noCompanions(), isNew: false });
  });

  it('can be changed; the one longest along makes way', () => {
    const save = { known: Object.fromEntries([first, second, third].map(({ id }) => [id, { exp: 0, talents: [] }])), along: [first.id, second.id] };
    expect(toggleAlong(save, first.id, CONFIG).along).toEqual([second.id]);
    expect(toggleAlong(save, third.id, CONFIG).along).toEqual([second.id, third.id]);
    expect(toggleAlong(noCompanions(), first.id, CONFIG)).toEqual(noCompanions());
  });
});

describe('talents', () => {
  const [low, mid] = first.talents as [(typeof first.talents)[0], (typeof first.talents)[0]];

  it('wait from their level on, one after the other', () => {
    expect(openTalents(friend(low.level - 1), first.id, CONFIG)).toBeNull();
    let save = friend(mid.level);
    expect(openTalents(save, first.id, CONFIG)).toEqual(low);
    expect(chooseTalent(save, first.id, mid.options[0]!.id, CONFIG)).toBe(save);
    save = chooseTalent(save, first.id, low.options[1]!.id, CONFIG);
    expect(openTalents(save, first.id, CONFIG)).toEqual(mid);
    save = chooseTalent(save, first.id, mid.options[0]!.id, CONFIG);
    expect(openTalents(save, first.id, CONFIG)).toBeNull();
    expect(openTalents(forgetTalents(save, first.id), first.id, CONFIG)).toEqual(low);
    expect(openTalents(noCompanions(), first.id, CONFIG)).toBeNull();
  });

  it('help the squad only while their owner is along', () => {
    const option = mid.options.find(({ squad }) => squad)!;
    const save = friend(mid.level, [low.options[0]!.id, option.id]);
    expect(companionAura(save, CONFIG)).toEqual(option.squad);
    expect(companionAura({ ...save, along: [] }, CONFIG)).toEqual({});
  });
});

describe('a companion in a fight', () => {
  const fighter = (level: number, talents: string[] = [], strength = 1) => companionFighter(first.id, friend(level, talents), CONFIG, UNIT_MAP, strength)!;

  it('is stronger with its level and with the region', () => {
    const base = UNIT_MAP[first.unitId]!.baseStats;
    expect(fighter(1).stats.hp).toBe(Math.round((base.hp * CONFIG.basePct) / 100));
    expect(fighter(5).stats.atk).toBeGreaterThan(fighter(1).stats.atk);
    expect(fighter(1, [], 2).stats.hp).toBeCloseTo(fighter(1).stats.hp * 2, -1);
    expect([fighter(1).star, fighter(CONFIG.starLevels[0]).star, fighter(CONFIG.starLevels[1]).star]).toEqual([1, 2, 3]);
  });

  it('has a name of its own and fights with its talents', () => {
    expect(fighter(1).definition).toMatchObject({ id: `companion_${first.id}`, nameKey: `companion.${first.id}.name`, origins: [], classes: [] });
    const all = first.talents.flatMap(({ options }) => options);
    const strong = all.find(({ skillPct }) => skillPct)!;
    expect(fighter(10, [strong.id]).definition.ultimate.powerMultiplier).toBeCloseTo(fighter(10).definition.ultimate.powerMultiplier * (1 + strong.skillPct! / 100));
    const wide = all.find(({ reachPct }) => reachPct)!;
    expect(fighter(10, [wide.id]).definition.ultimate.radius).toBeGreaterThan(fighter(10).definition.ultimate.radius);
    const quick = all.find(({ own }) => own?.attackSpeedPct)!;
    expect(fighter(10, [quick.id]).stats.attackSpeed).toBeGreaterThan(fighter(10).stats.attackSpeed);
  });

  it('is nobody without a companion', () => {
    expect(companionFighter(first.id, noCompanions(), CONFIG, UNIT_MAP, 1)).toBeNull();
  });
});

describe('a damaged save', () => {
  it('keeps what makes sense', () => {
    expect(sanitizeCompanions(undefined)).toEqual(noCompanions());
    expect(sanitizeCompanions('x', CONFIG)).toEqual(noCompanions());
    const raw = { known: { [first.id]: { exp: -5, talents: [1, 'gone'] }, ghost: { exp: 9 }, [second.id]: null }, along: [first.id, first.id, 'ghost', 7] };
    expect(sanitizeCompanions(raw, CONFIG)).toEqual({ known: { [first.id]: { exp: 0, talents: [] } }, along: [first.id] });
    const good = friend(6, [first.talents[0]!.options[0]!.id]);
    expect(sanitizeCompanions(JSON.parse(JSON.stringify(good)), CONFIG)).toEqual(good);
  });
});

describe('the companions themselves', () => {
  it('have a hero, clothes, two ways at each step and words for everything', () => {
    const ids = CONFIG.companions.flatMap(({ talents }) => talents.flatMap(({ options }) => options.map(({ id }) => id)));
    expect(new Set(ids).size).toBe(ids.length);
    expect(CONFIG.expCurve).toHaveLength(CONFIG.levelCap - 1);
    for (const { id, unitId, talents, tales } of CONFIG.companions) {
      expect(UNIT_MAP[unitId]).toBeDefined();
      expect(BOND_CONFIG.units[unitId]).toBeDefined();
      for (const { options } of talents) expect(options).toHaveLength(2);
      for (const key of ['name', 'desc', 'where', ...tales.map((level) => `tale.${level}`)]) expect(t(`companion.${id}.${key}`)).not.toBe(`companion.${id}.${key}`);
    }
    for (const id of ids) expect(t(`companion.talent.${id}`)).not.toBe(`companion.talent.${id}`);
  });
});
