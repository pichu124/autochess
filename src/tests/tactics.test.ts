import { describe, expect, it } from 'vitest';
import { islandAt } from '../core/islands';
import { createSeededRng } from '../core/rng';
import { generateRunStage } from '../core/stageGen';
import { hiddenIn, placeTactics, tacticDamage } from '../core/tactics';
import { RUN_VARIATION_CONFIG, STAGES, TACTICS_CONFIG, WORLD_EVENTS, vi } from '../data';
import { bakedUrl } from '../game/art/baked';

const layouts = STAGES.flatMap((base) =>
  Array.from({ length: 12 }, (_, seed) => {
    const run = generateRunStage(base, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed + 1));
    const taken = [...run.stage.chests, ...run.stage.shrines, ...run.eventPoints];
    return { ...run, taken, spots: placeTactics(run.stage, taken, run.terrain, TACTICS_CONFIG, createSeededRng(seed + 99)) };
  }),
);

describe('things on the field that help', () => {
  it('are found in every stage, all three kinds of them', () => {
    for (const { id, siege } of STAGES) {
      const kinds = new Set(layouts.filter(({ stage }) => stage.id === id).flatMap(({ spots }) => spots.map(({ kind }) => kind)));
      // Nobody can sneak up on those who storm a gate.
      expect([...kinds].sort(), id).toEqual(siege ? ['keg', 'tower'] : ['keg', 'thicket', 'tower']);
    }
  });

  it('stand on the ground, clear of each other and of everything else', () => {
    for (const { stage, spots, taken } of layouts) {
      expect(new Set(spots.map(({ id }) => id)).size).toBe(spots.length);
      for (const spot of spots) {
        expect(spot.x).toBeGreaterThan(30);
        expect(spot.x).toBeLessThan(stage.mapWidth - 30);
        if (stage.islands) expect(islandAt(stage.islands, spot)).not.toBeNull();
        for (const other of [...taken, ...spots]) {
          if (other !== spot) expect(Math.hypot(other.x - spot.x, other.y - spot.y)).toBeGreaterThanOrEqual(TACTICS_CONFIG.gap);
        }
      }
    }
  });

  it('hide the Commander at the edge of a camp, on ground that would give them away', () => {
    for (const { stage, spots } of layouts) {
      for (const spot of spots.filter(({ kind }) => kind === 'thicket')) {
        const camp = stage.camps.find(({ id }) => id === spot.campId)!;
        const away = Math.hypot(spot.x - camp.x, spot.y - camp.y);
        expect(away - TACTICS_CONFIG.thicket.radius).toBeLessThan(camp.aggroRadius);
        expect(away + TACTICS_CONFIG.thicket.radius).toBeGreaterThan(camp.aggroRadius);
      }
    }
    const spot = { id: 'a', kind: 'thicket' as const, campId: 'c', x: 100, y: 100 };
    expect(hiddenIn({ x: 110, y: 100 }, 'c', [spot], TACTICS_CONFIG)).toBe(spot);
    expect(hiddenIn({ x: 110, y: 100 }, 'd', [spot], TACTICS_CONFIG)).toBeNull();
    expect(hiddenIn({ x: 300, y: 100 }, 'c', [spot], TACTICS_CONFIG)).toBeNull();
    expect(hiddenIn({ x: 100, y: 100 }, 'c', [{ ...spot, kind: 'keg' }], TACTICS_CONFIG)).toBeNull();
  });

  it('are the same for the same seed', () => {
    const { stage, taken, terrain } = layouts[0]!;
    const place = () => placeTactics(stage, taken, terrain, TACTICS_CONFIG, createSeededRng(5));
    expect(place()).toEqual(place());
  });

  it('hurt by share of health, bosses far less', () => {
    const { keg, tower } = TACTICS_CONFIG;
    expect(tacticDamage({ maxHp: 1000, isBoss: false }, keg)).toBe(10 * keg.damagePct);
    expect(tacticDamage({ maxHp: 1000, isBoss: true }, keg)).toBe(10 * keg.bossDamagePct);
    for (const { damagePct, bossDamagePct } of [keg, tower]) expect(bossDamagePct).toBeLessThan(damagePct / 2);
  });

  it('have pictures and words', () => {
    for (const key of ['tactic_keg', 'tactic_thicket', 'tactic_tower', 'tactic_tower_lit']) expect(bakedUrl(key), key).toBeTruthy();
    for (const kind of ['keg', 'thicket', 'tower']) expect(vi).toHaveProperty([`tactic.${kind}.tip`]);
  });
});
