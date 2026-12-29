import { describe, expect, it } from 'vitest';
import { NO_RELIC_RULES, applyRelicStats, collectRelicRules, damageDealtMult, damageTakenMult, rollRelicOptions } from '../core/relics';
import { createSeededRng } from '../core/rng';
import { calculateSynergies } from '../core/synergy';
import type { UnitEffectiveStats, UnitInstance } from '../core/types';
import { RELICS, RELIC_CONFIG, STAGES, SYNERGIES, UNIT_MAP, t } from '../data';
import { bakedUrl } from '../game/art/baked';

const stats: UnitEffectiveStats = {
  hp: 1000, atk: 100, def: 10, attackSpeed: 1, range: 60, moveSpeed: 100, maxMana: 100, manaRegenPct: 0,
  hpRegenPctPerSec: 0, skillPowerPct: 0, critChancePct: 0, critDamagePct: 150, damageReductionPct: 0,
};
const rules = (change: Partial<typeof NO_RELIC_RULES>) => ({ ...NO_RELIC_RULES, ...change });

describe('relic data', () => {
  it('has a name, a text and a picture for each, and each changes one rule', () => {
    for (const relic of RELICS) {
      expect(t(relic.nameKey), relic.id).not.toBe(relic.nameKey);
      expect(t(relic.descriptionKey), relic.id).not.toBe(relic.descriptionKey);
      expect(bakedUrl(relic.iconKey), relic.id).not.toBeNull();
      expect(Object.keys(relic.rules).length, relic.id).toBeGreaterThan(0);
      for (const key of Object.keys(relic.rules)) expect(NO_RELIC_RULES).toHaveProperty(key);
    }
  });

  it('still leaves a full choice after the last camp of the longest stage', () => {
    const camps = Math.max(...STAGES.map((stage) => stage.camps.length));
    expect(RELICS.length).toBeGreaterThanOrEqual(camps + RELIC_CONFIG.optionsPerCamp);
  });
});

describe('rollRelicOptions', () => {
  it('offers different relics the player does not own yet', () => {
    const owned = RELICS.slice(0, 5).map((relic) => relic.id);
    for (let seed = 1; seed < 30; seed += 1) {
      const options = rollRelicOptions(RELICS, owned, 3, createSeededRng(seed));
      expect(new Set(options).size).toBe(3);
      expect(options.some((id) => owned.includes(id))).toBe(false);
    }
  });

  it('offers what is left when few remain', () => {
    const owned = RELICS.slice(1).map((relic) => relic.id);
    expect(rollRelicOptions(RELICS, owned, 3, createSeededRng(1))).toEqual([RELICS[0]!.id]);
  });
});

describe('cursed relics', () => {
  const cursed = RELICS.filter((relic) => relic.cursed);
  const isCursed = (id: string) => cursed.some((relic) => relic.id === id);
  const rolls = (cursedPct: number, owned: string[] = []) =>
    Array.from({ length: 300 }, (_, seed) => rollRelicOptions(RELICS, owned, 3, createSeededRng(seed + 1), cursedPct));

  it('come alone, now and then, among ordinary ones', () => {
    expect(cursed.length).toBeGreaterThanOrEqual(6);
    const offers = rolls(30);
    const counts = offers.map((options) => options.filter(isCursed).length);
    expect(Math.max(...counts)).toBe(1);
    const share = counts.filter((n) => n > 0).length / counts.length;
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.4);
    expect(offers.every((options) => options.length === 3)).toBe(true);
    expect(rolls(0).flat().some(isCursed)).toBe(false);
  });

  it('are not offered twice', () => {
    expect(rolls(100, cursed.map((relic) => relic.id)).flat().some(isCursed)).toBe(false);
  });

  it('have a price as well as a gift', () => {
    const isPrice = { commanderNoHeal: 1, squadNoHeal: 1, bleedPctPerSec: 1, rerollExtra: 1, squadHpPct: -1, commandHastePct: -1 } as Record<string, number>;
    for (const { id, rules: change } of cursed) {
      const parts = Object.entries(change).map(([key, value]) => Math.sign(value) === isPrice[key]);
      expect(parts, id).toContain(true);
      expect(parts, id).toContain(false);
    }
  });

  it('change health, speed and skills of the whole squad', () => {
    const changed = applyRelicStats(stats, { cost: 2 }, 5, rules({ squadHpPct: -20, hastePct: 45, skillPowerPct: 70 }), RELIC_CONFIG);
    expect(changed).toMatchObject({ hp: 800, attackSpeed: 1.45, skillPowerPct: 70 });
  });
});

describe('relic rules', () => {
  it('add up over the relics owned', () => {
    const [a, b] = [{ id: 'a', rules: { goldPct: 50 } }, { id: 'b', rules: { goldPct: 25, dealtPct: 10 } }];
    expect(collectRelicRules(['a', 'b'], { a, b })).toMatchObject({ goldPct: 75, dealtPct: 10, takenPct: 0 });
  });

  it('speed up cheap units only', () => {
    const swift = rules({ cheapHastePct: 100 });
    expect(applyRelicStats(stats, { cost: 1 }, 5, swift, RELIC_CONFIG).attackSpeed).toBe(2);
    expect(applyRelicStats(stats, { cost: 2 }, 5, swift, RELIC_CONFIG).attackSpeed).toBe(1);
  });

  it('strengthen a small squad and expensive units', () => {
    const lone = rules({ smallSquadPct: 50 });
    expect(applyRelicStats(stats, { cost: 1 }, RELIC_CONFIG.smallSquadMax, lone, RELIC_CONFIG)).toMatchObject({ hp: 1500, atk: 150 });
    expect(applyRelicStats(stats, { cost: 1 }, RELIC_CONFIG.smallSquadMax + 1, lone, RELIC_CONFIG)).toMatchObject({ hp: 1000, atk: 100 });
    expect(applyRelicStats(stats, { cost: 3 }, 9, rules({ costlyHpPct: 60 }), RELIC_CONFIG).hp).toBe(1600);
  });

  it('raise damage as health drops, friends fall and targets are held', () => {
    const calm = { hpShare: 1, fallen: 0, targetHeld: false };
    expect(damageDealtMult(rules({ lowHpPct: 80 }), calm)).toBe(1);
    expect(damageDealtMult(rules({ lowHpPct: 80 }), { ...calm, hpShare: 0.25 })).toBeCloseTo(1.6);
    expect(damageDealtMult(rules({ vengeancePct: 30 }), { ...calm, fallen: 2 })).toBeCloseTo(1.6);
    expect(damageDealtMult(rules({ heldPct: 50 }), calm)).toBe(1);
    expect(damageDealtMult(rules({ heldPct: 50 }), { ...calm, targetHeld: true })).toBeCloseTo(1.5);
  });

  it('turn gold into armour, up to a limit', () => {
    const hide = rules({ goldArmorPct: 3 });
    expect(damageTakenMult(hide, 25, RELIC_CONFIG)).toBeCloseTo(0.94);
    expect(damageTakenMult(hide, 9999, RELIC_CONFIG)).toBeCloseTo(1 - RELIC_CONFIG.goldArmorMaxPct / 100);
    expect(damageTakenMult(rules({ takenPct: 25 }), 0, RELIC_CONFIG)).toBeCloseTo(1.25);
  });

  it('count one more unit for origins that are already present, and leave the classes alone', () => {
    const roster: UnitInstance[] = [{ instanceId: 'a', definitionId: 'iron_vanguard', star: 1, deployed: true }];
    const plain = calculateSynergies(roster, UNIT_MAP, SYNERGIES);
    const boosted = calculateSynergies(roster, UNIT_MAP, SYNERGIES, 1);
    for (const [i, status] of plain.entries()) expect(boosted[i]!.count).toBe(status.count > 0 && SYNERGIES[i]!.kind === 'origin' ? status.count + 1 : status.count);
    expect(boosted.some((status) => status.activeThreshold > 0)).toBe(true);
  });
});
