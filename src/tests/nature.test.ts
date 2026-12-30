import { describe, expect, it } from 'vitest';
import { flowAt, inLane, placeCurrents, placeSnow, shakeSnow, tickSnow, windStep } from '../core/nature';
import { createSeededRng } from '../core/rng';
import { NATURE_CONFIG as C, STAGE_MAP } from '../data';

const centre = { x: 800, y: 1300 };

describe('snow that slides', () => {
  const [left, right] = placeSnow(centre, C.snow) as [ReturnType<typeof placeSnow>[number], ReturnType<typeof placeSnow>[number]];

  it('lies on both sides and slides across the middle of the fight', () => {
    expect(left.x).toBeLessThan(centre.x);
    expect(right.x).toBeGreaterThan(centre.x);
    for (const bank of [left, right]) {
      expect(inLane(bank, centre, C.snow.width)).toBe(true);
      expect(inLane(bank, bank.to, C.snow.width)).toBe(true);
      expect(inLane(bank, { x: centre.x, y: centre.y + C.snow.width * 2 }, C.snow.width)).toBe(false);
      expect(inLane(bank, { x: bank.x + (bank.x - centre.x) * 2, y: bank.y }, C.snow.width)).toBe(false);
    }
  });

  it('comes loose after enough shaking, and then only once until it has piled up again', () => {
    let bank = shakeSnow(left, 0.6);
    expect(bank.state).toBe('still');
    bank = shakeSnow(bank, 0.5);
    expect(bank).toMatchObject({ state: 'loose', left: C.snow.warnSec });
    expect(shakeSnow(bank, 5)).toBe(bank);
    bank = tickSnow(bank, C.snow.warnSec, C.snow);
    expect(bank.state).toBe('gone');
    expect(shakeSnow(bank, 5)).toBe(bank);
    bank = tickSnow(bank, C.snow.againSec, C.snow);
    expect(bank).toMatchObject({ state: 'still', load: 0 });
  });

  it('settles when it is left alone', () => {
    expect(tickSnow(shakeSnow(left, 0.5), 1, C.snow).load).toBeLessThan(0.5);
    expect(tickSnow(left, 100, C.snow).load).toBe(0);
  });
});

describe('wind that pushes', () => {
  it('moves everyone its own way, light ones further and bosses hardly', () => {
    expect(windStep(0, 'light', 1, C.wind)).toBe(0);
    expect(windStep(1, 'light', 1, C.wind)).toBeGreaterThan(windStep(1, 'heavy', 1, C.wind));
    expect(windStep(1, 'heavy', 1, C.wind)).toBeGreaterThan(windStep(1, 'boss', 1, C.wind));
    expect(windStep(-1, 'light', 1, C.wind)).toBe(-windStep(1, 'light', 1, C.wind));
  });
});

describe('currents of the sea', () => {
  const stage = STAGE_MAP['stage_6']!;
  const currents = placeCurrents(stage, C.currents, createSeededRng(5));

  it('runs past every camp, away from where the player starts', () => {
    expect(currents).toHaveLength(stage.camps.length);
    for (const { x, y } of currents) expect(Math.hypot(x - stage.spawnPoint.x, y - stage.spawnPoint.y)).toBeGreaterThan(C.currents.length / 2);
  });

  it('carries along its own way, strongest in the middle, and nobody outside', () => {
    const [one] = currents;
    const middle = flowAt(currents, one!, C.currents);
    expect(Math.hypot(middle.x, middle.y)).toBeCloseTo(C.currents.pxPerSec);
    expect(Math.atan2(middle.y, middle.x)).toBeCloseTo(Math.atan2(Math.sin(one!.angle), Math.cos(one!.angle)));
    const side = { x: one!.x - Math.sin(one!.angle) * C.currents.width * 0.4, y: one!.y + Math.cos(one!.angle) * C.currents.width * 0.4 };
    const there = flowAt([one!], side, C.currents);
    expect(Math.hypot(there.x, there.y)).toBeLessThan(C.currents.pxPerSec);
    expect(flowAt([one!], { x: one!.x + 5000, y: one!.y }, C.currents)).toEqual({ x: 0, y: 0 });
  });
});
