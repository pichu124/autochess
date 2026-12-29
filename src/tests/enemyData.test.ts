import { describe, expect, it } from 'vitest';
import { ENEMY_ARCHETYPES } from '../data';

describe('enemy slam data', () => {
  it('gives the stone golem, the elite and every boss a slam from data', () => {
    const slammers = ENEMY_ARCHETYPES.filter((enemy) => enemy.bossConfig).map((enemy) => enemy.id);
    expect(slammers).toEqual(['stone_golem', 'gold_champion', 'boss_mist_treant', 'boss_ruin_warden', 'boss_crystal_dragon', 'boss_frost_giant', 'boss_storm_lord', 'boss_mushroom_king', 'boss_mimic_king', 'boss_shade_knight', 'boss_snow_owl', 'boss_sun_lion', 'boss_kraken', 'boss_moon_jelly', 'boss_mirror_queen', 'boss_clock_rabbit', 'boss_ancient_dragon', 'boss_spring_turtle']);
  });

  it('gives every slam a warning the player can react to', () => {
    for (const { bossConfig } of ENEMY_ARCHETYPES) {
      if (!bossConfig) continue;
      expect(bossConfig.slamTelegraphSec).toBeGreaterThanOrEqual(1);
      expect(bossConfig.slamCooldownSec).toBeGreaterThan(bossConfig.slamTelegraphSec);
    }
  });
});
