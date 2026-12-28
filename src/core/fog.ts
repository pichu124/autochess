export type FogTileState = 0 | 1 | 2;

export interface FogGrid {
  cols: number;
  rows: number;
  tileSize: number;
  tiles: Uint8Array;
  /** Tiles that stay visible wherever the viewer goes (1), such as a battlefield. */
  lit: Uint8Array;
  exploredCount: number;
  lastCenterCol: number;
  lastCenterRow: number;
}

export function createFogGrid(mapWidth: number, mapHeight: number, tileSize: number): FogGrid {
  const safeTileSize = Math.max(1, Math.floor(tileSize));
  const cols = Math.max(1, Math.ceil(mapWidth / safeTileSize));
  const rows = Math.max(1, Math.ceil(mapHeight / safeTileSize));
  return {
    cols,
    rows,
    tileSize: safeTileSize,
    tiles: new Uint8Array(cols * rows),
    lit: new Uint8Array(cols * rows),
    exploredCount: 0,
    lastCenterCol: -1,
    lastCenterRow: -1,
  };
}

function clampTileIndex(value: number, maxExclusive: number): number {
  if (value < 0) return 0;
  if (value >= maxExclusive) return maxExclusive - 1;
  return value;
}

/**
 * Reveals a circular radius around worldX/worldY.
 * Previously visible (2) tiles become explored/shrouded (1).
 * Returns true if the center tile changed and the grid was updated.
 */
export function revealFogAtWorldPos(
  grid: FogGrid,
  worldX: number,
  worldY: number,
  visionRadiusTiles: number,
): boolean {
  const centerCol = clampTileIndex(Math.floor(worldX / grid.tileSize), grid.cols);
  const centerRow = clampTileIndex(Math.floor(worldY / grid.tileSize), grid.rows);

  if (centerCol === grid.lastCenterCol && centerRow === grid.lastCenterRow) {
    return false;
  }

  for (let i = 0; i < grid.tiles.length; i += 1) {
    if (grid.tiles[i] === 2 && !grid.lit[i]) {
      grid.tiles[i] = 1;
    }
  }

  const radius = Math.max(0, visionRadiusTiles);
  const radiusSq = radius * radius;
  const rCeil = Math.ceil(radius);

  const minRow = Math.max(0, centerRow - rCeil);
  const maxRow = Math.min(grid.rows - 1, centerRow + rCeil);
  const minCol = Math.max(0, centerCol - rCeil);
  const maxCol = Math.min(grid.cols - 1, centerCol + rCeil);

  for (let row = minRow; row <= maxRow; row += 1) {
    const dy = row - centerRow;
    for (let col = minCol; col <= maxCol; col += 1) {
      const dx = col - centerCol;
      if (dx * dx + dy * dy <= radiusSq) {
        const idx = row * grid.cols + col;
        if (grid.tiles[idx] === 0) {
          grid.exploredCount += 1;
        }
        grid.tiles[idx] = 2;
      }
    }
  }

  grid.lastCenterCol = centerCol;
  grid.lastCenterRow = centerRow;
  return true;
}

/** Lights a circle for the rest of the run. */
export function lightFogArea(grid: FogGrid, worldX: number, worldY: number, radius: number): void {
  for (let row = 0; row < grid.rows; row += 1) {
    const dy = (row + 0.5) * grid.tileSize - worldY;
    for (let col = 0; col < grid.cols; col += 1) {
      const dx = (col + 0.5) * grid.tileSize - worldX;
      if (dx * dx + dy * dy > radius * radius) continue;
      const idx = row * grid.cols + col;
      if (grid.tiles[idx] === 0) grid.exploredCount += 1;
      grid.tiles[idx] = 2;
      grid.lit[idx] = 1;
    }
  }
}

export function getFogTileStateAtWorldPos(
  grid: FogGrid,
  worldX: number,
  worldY: number,
): FogTileState {
  const col = clampTileIndex(Math.floor(worldX / grid.tileSize), grid.cols);
  const row = clampTileIndex(Math.floor(worldY / grid.tileSize), grid.rows);
  const state = grid.tiles[row * grid.cols + col];
  return (state === 1 || state === 2 ? state : 0) as FogTileState;
}

export function getFogExploredPercent(grid: FogGrid): number {
  const total = grid.cols * grid.rows;
  if (total <= 0) return 0;
  return Math.min(100, Math.round((grid.exploredCount / total) * 100));
}

/** Lengths of alternating hidden and explored stretches, starting with a hidden one. */
export function packFog({ tiles }: FogGrid): string {
  const runs: number[] = [];
  let explored = false;
  let length = 0;
  for (const tile of tiles) {
    if (tile > 0 !== explored) {
      runs.push(length);
      explored = !explored;
      length = 0;
    }
    length += 1;
  }
  return [...runs, length].join(',');
}

/** Marks what was explored before. Text from another map size is ignored. */
export function unpackFog(grid: FogGrid, packed: string): void {
  const runs = packed.split(',').map(Number);
  if (runs.reduce((sum, length) => sum + length, 0) !== grid.tiles.length) return;
  let start = 0;
  runs.forEach((length, index) => {
    if (index % 2 === 1) grid.tiles.fill(1, start, start + length);
    start += length;
  });
  grid.exploredCount = grid.tiles.reduce((count, tile) => count + (tile > 0 ? 1 : 0), 0);
}
