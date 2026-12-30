import { describe, expect, it } from 'vitest';
import { drawnPower, readStroke } from '../core/gesture';
import { createSeededRng } from '../core/rng';
import type { Point } from '../core/types';
import { GESTURE_CONFIG as C } from '../data';

const line = (...corners: Array<[number, number]>): Point[] =>
  corners.slice(1).flatMap(([x, y], i) => Array.from({ length: 12 }, (_, k) => ({ x: corners[i]![0] + ((x - corners[i]![0]) * k) / 11, y: corners[i]![1] + ((y - corners[i]![1]) * k) / 11 })));
const ring = (turn = 0, way = 1, squash = 1, share = 1): Point[] =>
  Array.from({ length: 40 }, (_, i) => ({ x: 200 + 60 * Math.cos(turn + (way * share * Math.PI * 2 * i) / 39), y: 300 + 60 * squash * Math.sin(turn + (way * share * Math.PI * 2 * i) / 39) }));
const shake = (points: Point[], by: number): Point[] => {
  const rng = createSeededRng(7);
  return points.map(({ x, y }) => ({ x: x + (rng() - 0.5) * by, y: y + (rng() - 0.5) * by }));
};
const DRAWN = {
  circle: ring(),
  bolt: line([80, 0], [20, 60], [70, 60], [10, 130]),
  vee: line([0, 0], [40, 90], [80, 0]),
  line: line([0, 0], [140, 20]),
};

describe('reading a drawing', () => {
  it('knows each shape and finds a clean one beautiful', () => {
    for (const [shape, points] of Object.entries(DRAWN)) {
      const read = readStroke(points, C);
      expect(read?.shape, shape).toBe(shape);
      expect(read!.score, shape).toBeGreaterThan(0.85);
    }
  });

  it('does not mind where, how large, or in which direction it was drawn', () => {
    for (const [shape, points] of Object.entries(DRAWN)) {
      expect(readStroke([...points].reverse(), C)?.shape, shape).toBe(shape);
      expect(readStroke(points.map(({ x, y }) => ({ x: x * 2.5 + 90, y: y * 2 - 40 })), C)?.shape, shape).toBe(shape);
    }
    for (const turn of [1, 2.5, 4]) expect(readStroke(ring(turn, -1), C)?.shape).toBe('circle');
  });

  it('forgives a shaking hand, but rates it lower', () => {
    for (const [shape, points] of Object.entries(DRAWN)) {
      const rough = readStroke(shake(points, 16), C);
      expect(rough?.shape, shape).toBe(shape);
      expect(rough!.score, shape).toBeLessThan(readStroke(points, C)!.score);
    }
    expect(readStroke(ring(0, 1, 0.6), C)!.score).toBeLessThan(readStroke(ring(), C)!.score);
  });

  it('makes nothing of a tap or a scribble', () => {
    expect(readStroke([{ x: 1, y: 1 }], C)).toBeNull();
    expect(readStroke(line([0, 0], [9, 3]), C)).toBeNull();
    expect(readStroke(line([0, 0], [90, 10], [5, 20], [95, 40], [0, 50], [90, 80], [10, 90], [80, 0]), C)).toBeNull();
  });

  it('pays for beauty', () => {
    const [good, great] = [C.grades.at(-1)!, C.grades[0]!];
    expect(drawnPower(1, C)).toEqual(great);
    expect(great.powerPct).toBeGreaterThan(good.powerPct);
    expect(drawnPower(C.minScore, C)).toEqual(good);
    expect(good.powerPct).toBeGreaterThanOrEqual(0);
  });
});
