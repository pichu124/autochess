import { describe, expect, it } from 'vitest';
import { earlyGold, goesForGate, repairGate, startSiege, waveGroups, waveWon } from '../core/siege';
import { generateRunStage } from '../core/stageGen';
import { createSeededRng } from '../core/rng';
import type { SiegeConfig } from '../core/types';
import { ENEMY_MAP, RUN_VARIATION_CONFIG, STAGE_MAP, WORLD_EVENTS } from '../data';

const stage = STAGE_MAP['stage_4']!;
const config: SiegeConfig = {
  gate: { x: 100, y: 500, hp: 1000 },
  firstRestSec: 20,
  restSec: 30,
  groupGapSec: 6,
  mendPct: 10,
  repair: { gold: 5, pct: 20 },
  secPerEarlyGold: 5,
};

describe('siege', () => {
  it('starts with a whole gate and some time to look around', () => {
    expect(startSiege(config)).toEqual({ gatePct: 100, restSec: 20 });
  });

  it('mends the gate a little after each wave and gives time again', () => {
    expect(waveWon({ gatePct: 40, restSec: 0 }, config)).toEqual({ gatePct: 50, restSec: 30 });
    expect(waveWon({ gatePct: 96, restSec: 0 }, config).gatePct).toBe(100);
  });

  it('sells repairs, but not of a whole gate and not on credit', () => {
    expect(repairGate({ gatePct: 40, restSec: 9 }, 12, config)).toEqual({ siege: { gatePct: 60, restSec: 9 }, gold: 7 });
    expect(repairGate({ gatePct: 100, restSec: 9 }, 12, config)).toBeNull();
    expect(repairGate({ gatePct: 40, restSec: 9 }, 4, config)).toBeNull();
  });

  it('pays for the seconds given up by calling a wave early', () => {
    expect(earlyGold({ gatePct: 100, restSec: 23.4 }, config)).toBe(4);
    expect(earlyGold({ gatePct: 100, restSec: 0 }, config)).toBe(0);
  });

  it('sends breakers at the gate and the rest at whoever is nearest', () => {
    expect(goesForGate({ breaker: true, toUnit: 30, toGate: 400 })).toBe(true);
    expect(goesForGate({ breaker: false, toUnit: 30, toGate: 400 })).toBe(false);
    expect(goesForGate({ breaker: false, toUnit: 300, toGate: 100 })).toBe(true);
    expect(goesForGate({ breaker: false, toUnit: null, toGate: 400 })).toBe(true);
  });

  it('lists the groups of a wave, with whoever joins in the last one', () => {
    const camp = { ...stage.camps[0]!, enemies: [{ archetypeId: 'a', count: 2 }], later: [[{ archetypeId: 'b', count: 1 }]] };
    expect(waveGroups(camp, [])).toEqual([[{ archetypeId: 'a', count: 2 }], [{ archetypeId: 'b', count: 1 }]]);
    expect(waveGroups(camp, [{ archetypeId: 'c', count: 1 }])[1]).toEqual([
      { archetypeId: 'b', count: 1 },
      { archetypeId: 'c', count: 1 },
    ]);
  });
});

describe('the Snow Bastion', () => {
  it('brings several groups per wave, with gate breakers among them', () => {
    const spawns = stage.camps.flatMap((camp) => waveGroups(camp, []).flat());
    for (const camp of stage.camps) expect(waveGroups(camp, []).length).toBeGreaterThan(1);
    for (const { archetypeId } of spawns) expect(ENEMY_MAP[archetypeId], archetypeId).toBeDefined();
    expect(spawns.some(({ archetypeId }) => ENEMY_MAP[archetypeId]!.behavior?.kind === 'breaker')).toBe(true);
  });

  it('keeps every fight in front of the gate, whatever the seed', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const run = generateRunStage(stage, WORLD_EVENTS, RUN_VARIATION_CONFIG, createSeededRng(seed));
      expect(run.eventPoints.length, `seed ${seed}`).toBeGreaterThan(0);
      for (const camp of [...run.stage.camps, run.stage.boss]) {
        expect({ x: camp.x, y: camp.y }).toEqual({ x: stage.boss.x, y: stage.boss.y });
      }
      for (const { x, y } of [...run.stage.chests, ...run.stage.shrines, ...run.eventPoints]) {
        expect(Math.hypot(x - stage.boss.x, y - stage.boss.y)).toBeGreaterThan(stage.boss.aggroRadius);
        expect(Math.hypot(x - stage.siege!.gate.x, y - stage.siege!.gate.y)).toBeGreaterThan(120);
      }
    }
  });
});
