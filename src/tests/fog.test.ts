import { describe, expect, it } from 'vitest';
import {
  createFogGrid,
  getFogExploredPercent,
  getFogTileStateAtWorldPos,
  lightFogArea,
  revealFogAtWorldPos,
} from '../core/fog';

describe('pure Fog of War grid', () => {
  it('initializes all tiles as unexplored (0)', () => {
    const grid = createFogGrid(480, 960, 48);
    expect(grid.cols).toBe(10);
    expect(grid.rows).toBe(20);
    expect(grid.exploredCount).toBe(0);
    expect(getFogExploredPercent(grid)).toBe(0);
    expect(getFogTileStateAtWorldPos(grid, 100, 100)).toBe(0);
  });

  it('reveals a circular area and skips redundant updates in the same tile', () => {
    const grid = createFogGrid(480, 480, 48);
    const firstUpdate = revealFogAtWorldPos(grid, 240, 240, 2);
    expect(firstUpdate).toBe(true);
    expect(getFogTileStateAtWorldPos(grid, 240, 240)).toBe(2);
    expect(getFogTileStateAtWorldPos(grid, 240 + 48, 240)).toBe(2);
    expect(getFogTileStateAtWorldPos(grid, 0, 0)).toBe(0);
    expect(getFogExploredPercent(grid)).toBeGreaterThan(0);

    // Same tile center (col=5, row=5) -> no recompute
    const secondUpdate = revealFogAtWorldPos(grid, 255, 255, 2);
    expect(secondUpdate).toBe(false);
  });

  it('demotes previously visible (2) tiles to explored (1) when moving away', () => {
    const grid = createFogGrid(480, 480, 48);
    revealFogAtWorldPos(grid, 120, 120, 1.5);
    const initialExplored = grid.exploredCount;
    expect(getFogTileStateAtWorldPos(grid, 120, 120)).toBe(2);

    revealFogAtWorldPos(grid, 400, 400, 1.5);
    expect(getFogTileStateAtWorldPos(grid, 120, 120)).toBe(1);
    expect(getFogTileStateAtWorldPos(grid, 400, 400)).toBe(2);
    expect(grid.exploredCount).toBeGreaterThan(initialExplored);
  });

  it('clamps out-of-bounds world coordinates safely', () => {
    const grid = createFogGrid(240, 240, 48);
    expect(() => revealFogAtWorldPos(grid, -999, 9999, 2)).not.toThrow();
    expect(getFogTileStateAtWorldPos(grid, -10, 9999)).toBe(2);
    expect(getFogExploredPercent(grid)).toBeLessThanOrEqual(100);
  });
});

describe('lit areas', () => {
  it('stay visible after the viewer walks away, and survive later reveals', () => {
    const grid = createFogGrid(960, 960, 48);
    revealFogAtWorldPos(grid, 900, 900, 3);
    lightFogArea(grid, 200, 200, 130);
    expect(getFogTileStateAtWorldPos(grid, 200, 200)).toBe(2);
    expect(getFogTileStateAtWorldPos(grid, 200, 500)).toBe(0);
    revealFogAtWorldPos(grid, 300, 300, 3);
    revealFogAtWorldPos(grid, 900, 900, 3);
    expect(getFogTileStateAtWorldPos(grid, 200, 200)).toBe(2);
    expect(getFogTileStateAtWorldPos(grid, 380, 380)).toBe(1);
  });

  it('count as explored only once', () => {
    const grid = createFogGrid(960, 960, 48);
    lightFogArea(grid, 200, 200, 130);
    const count = grid.exploredCount;
    expect(count).toBeGreaterThan(0);
    lightFogArea(grid, 200, 200, 130);
    expect(grid.exploredCount).toBe(count);
  });
});
