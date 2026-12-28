import { describe, expect, it } from 'vitest';
import { blocksFromFront, pickHealTarget } from '../core/enemyBehavior';
import { generateRunStage } from '../core/stageGen';
import { createSeededRng } from '../core/rng';
import { ENEMY_ARCHETYPES, ENEMY_MAP, RUN_VARIATION_CONFIG, STAGES, WORLD_EVENTS } from '../data';

describe('shield bearers', () => {
  const bearer = { x: 0, y: 0 };
  const facing = { x: 0, y: 100 };

  it('block blows from the side they face, not from behind', () => {
    expect(blocksFromFront(bearer, facing, { x: 10, y: 80 })).toBe(true);
    expect(blocksFromFront(bearer, facing, { x: 60, y: 60 })).toBe(true);
    expect(blocksFromFront(bearer, facing, { x: 0, y: -50 })).toBe(false);
    expect(blocksFromFront(bearer, facing, { x: 60, y: -10 })).toBe(false);
  });
});

describe('healers', () => {
  it('pick the friend in reach that misses the largest share of its health', () => {
    const healer = { x: 0, y: 0, hp: 10, maxHp: 100 };
    const scratched = { x: 10, y: 0, hp: 90, maxHp: 100 };
    const hurt = { x: 50, y: 0, hp: 500, maxHp: 1000 };
    const far = { x: 900, y: 0, hp: 1, maxHp: 100 };
    expect(pickHealTarget(healer, [healer, scratched, hurt, far], 200)).toBe(hurt);
    expect(pickHealTarget(healer, [healer, { ...hurt, hp: 1000 }], 200)).toBeNull();
  });
});

describe('monster behaviours in the data', () => {
  const withBehavior = (kind: string) => ENEMY_ARCHETYPES.filter((enemy) => enemy.behavior?.kind === kind);

  it('has a monster for each one', () => {
    for (const kind of ['exploder', 'healer', 'shield']) expect(withBehavior(kind).length, kind).toBeGreaterThan(0);
  });

  it('meets each of them on the way through the stages', () => {
    const met = new Set(STAGES.flatMap((stage) => stage.camps.flatMap((camp) => camp.enemies.map((e) => ENEMY_MAP[e.archetypeId]?.behavior?.kind))));
    for (const kind of ['exploder', 'healer', 'shield']) expect(met.has(kind as 'healer'), kind).toBe(true);
  });

  it('gives time to react to a bomb', () => {
    for (const { behavior } of withBehavior('exploder')) {
      if (behavior?.kind === 'exploder') expect(behavior.fuseSec).toBeGreaterThanOrEqual(0.9);
    }
  });
});

describe('elites', () => {
  const roll = (stage: (typeof STAGES)[number], seed: number) =>
    generateRunStage(stage, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed));

  it('drop something rare and are named in every stage', () => {
    for (const stage of STAGES) {
      const elite = ENEMY_MAP[stage.elite.archetypeId]!;
      expect(['rare', 'epic', 'legendary']).toContain(elite.dropMinRarity);
    }
  });

  it('lead one camp in some runs, never the first camp', () => {
    const stage = STAGES[1]!;
    const camps = Array.from({ length: 80 }, (_, seed) => roll(stage, seed + 1).eliteCampId);
    const share = camps.filter(Boolean).length / camps.length;
    expect(share).toBeGreaterThan(stage.elite.chancePct / 100 - 0.2);
    expect(share).toBeLessThan(stage.elite.chancePct / 100 + 0.2);
    expect(camps).not.toContain(stage.camps[0]!.id);
    expect(new Set(camps.filter(Boolean)).size).toBeGreaterThan(1);
  });
});
