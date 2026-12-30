import { describe, expect, it } from 'vitest';
import { canTame, meetTame, tamedUnit } from '../core/tame';
import { ENEMY_ARCHETYPES, ENEMY_MAP, TAME_CONFIG as C, t } from '../data';

const foe = (id: string) => ENEMY_MAP[id]!;

describe('who can be tamed', () => {
  it('takes ordinary foes only', () => {
    expect(canTame(foe('forest_wolf'))).toBe(true);
    expect(canTame(foe('moss_witch'))).toBe(true);
    for (const id of ['boss_mist_treant', 'spore_bomb', 'gold_champion']) expect(canTame(foe(id))).toBe(false);
  });
});

describe('who stays behind after a won camp', () => {
  const camp = [foe('spore_bomb'), foe('forest_wolf')];

  it('is one of the camp that can be tamed', () => {
    expect(meetTame(camp, undefined, 0, () => 0, C)).toEqual({ archetypeId: 'forest_wolf', misses: 0 });
  });

  it('comes for sure after enough camps without one', () => {
    const unlucky = () => 0.999;
    expect(meetTame(camp, undefined, 0, unlucky, C)).toEqual({ archetypeId: null, misses: 1 });
    expect(meetTame(camp, undefined, C.sureAfter, unlucky, C)).toMatchObject({ archetypeId: 'forest_wolf', misses: 0 });
  });

  it('is never the kind that is already here, and a camp without anybody else does not count as bad luck', () => {
    expect(meetTame(camp, 'forest_wolf', 1, () => 0, C)).toEqual({ archetypeId: null, misses: 1 });
  });
});

describe('fighting for the player', () => {
  it('keeps its body and grows with the camps won', () => {
    const { definition, stats } = tamedUnit(foe('forest_wolf'), 1, 0, C);
    expect(definition).toMatchObject({ id: 'forest_wolf', nameKey: 'enemy.forest_wolf.name', cost: 0, visual: { textureKey: 'enemy_forest_wolf' } });
    expect(stats.range).toBe(foe('forest_wolf').range);
    expect(stats.hp).toBe(Math.round((foe('forest_wolf').hp * C.statPct) / 100));
    expect(tamedUnit(foe('forest_wolf'), 1, 3, C).stats.atk).toBeGreaterThan(stats.atk);
    expect(tamedUnit(foe('forest_wolf'), 2, 0, C).stats.hp).toBe(2 * stats.hp);
  });

  it('brings the trick it had as a foe', () => {
    expect(tamedUnit(foe('moss_witch'), 1, 0, C).definition.ultimate.effect).toBe('aoe_heal');
    expect(tamedUnit(foe('night_leaper'), 1, 0, C).definition.ultimate.effect).toBe('assassinate');
    expect(tamedUnit(foe('shield_guard'), 1, 0, C).definition.ultimate.effect).toBe('shield_bash');
  });

  it('gives everyone a skill with a name', () => {
    for (const archetype of ENEMY_ARCHETYPES.filter(canTame)) {
      const { ultimate, baseStats } = tamedUnit(archetype, 1, 0, C).definition;
      expect(ultimate.powerMultiplier).toBeGreaterThan(0);
      expect(t(ultimate.nameKey)).not.toBe(ultimate.nameKey);
      expect(Number.isFinite(baseStats.maxMana)).toBe(true);
    }
  });
});
