import type { GroundCell, GroundConfig, GroundKind, MarkElement, StageDefinition, TerrainPatch } from './types';

interface Point {
  x: number;
  y: number;
}

interface State {
  kind: GroundKind;
  /** Seconds until it turns into something else. */
  left: number;
  /** A pond that was always there: it never dries. */
  isPond: boolean;
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Cells are kept under one number. */
const ROW = 4096;
const keyOf = (column: number, row: number) => row * ROW + column;

/** One set of rules for everyone who burns, freezes or strikes the ground. */
export class Ground {
  private readonly cells = new Map<number, State>();
  private readonly fires = new Set<number>();
  private readonly changed = new Set<number>();

  constructor(
    private readonly config: GroundConfig,
    cells: readonly GroundCell[],
  ) {
    for (const { column, row, kind } of cells) this.cells.set(keyOf(column, row), { kind, left: Infinity, isPond: kind === 'water' });
  }

  private set(key: number, kind: GroundKind, left = Infinity): void {
    const isPond = this.cells.get(key)?.isPond ?? false;
    this.cells.set(key, { kind, left: kind === 'water' && isPond ? Infinity : left, isPond });
    if (kind === 'fire') this.fires.add(key);
    else this.fires.delete(key);
    this.changed.add(key);
  }

  /** The cells that look different since the last call. */
  takeChanges(): Array<Pick<GroundCell, 'column' | 'row'>> {
    const cells = [...this.changed].map((key) => this.cellOf(key));
    this.changed.clear();
    return cells;
  }

  private keyAt({ x, y }: Point): number {
    return keyOf(Math.floor(x / this.config.cell), Math.floor(y / this.config.cell));
  }

  at(point: Point): GroundKind | null {
    return this.cells.get(this.keyAt(point))?.kind ?? null;
  }

  list(): GroundCell[] {
    return [...this.cells].map(([key, { kind }]) => ({ column: key % ROW, row: Math.floor(key / ROW), kind }));
  }

  centre({ column, row }: Pick<GroundCell, 'column' | 'row'>): Point {
    return { x: (column + 0.5) * this.config.cell, y: (row + 0.5) * this.config.cell };
  }

  /** An element lands here. Returns the cells a strike of lightning runs through. */
  touch(element: MarkElement, { x, y }: Point, radius: number): number[] {
    const { cell, fireSec, puddleSec, iceSec } = this.config;
    const reach = Math.ceil(radius / cell);
    const [middleColumn, middleRow] = [Math.floor(x / cell), Math.floor(y / cell)];
    let struck: number | null = null;
    for (let row = middleRow - reach; row <= middleRow + reach; row += 1) {
      for (let column = middleColumn - reach; column <= middleColumn + reach; column += 1) {
        const isMiddle = column === middleColumn && row === middleRow;
        const centre = this.centre({ column, row });
        if (!isMiddle && Math.hypot(centre.x - x, centre.y - y) > radius) continue;
        const key = keyOf(column, row);
        const kind = this.cells.get(key)?.kind;
        if (element === 'fire' && kind === 'grass') this.set(key, 'fire', fireSec);
        else if (element === 'fire' && kind === 'ice') this.set(key, 'water', puddleSec);
        else if (element === 'ice' && kind === 'fire') this.set(key, 'water', puddleSec);
        else if (element === 'ice' && kind === 'water') this.set(key, 'ice', iceSec);
        else if (element === 'lightning' && kind === 'water') struck ??= key;
      }
    }
    return struck === null ? [] : this.pond(struck);
  }

  /** All water that hangs together with this cell. */
  private pond(from: number): number[] {
    const found = new Set([from]);
    for (const key of found) {
      for (const [dx, dy] of SIDES) if (this.cells.get(key + dy * ROW + dx)?.kind === 'water') found.add(key + dy * ROW + dx);
    }
    return [...found];
  }

  isStruck(struck: readonly number[], point: Point): boolean {
    return struck.includes(this.keyAt(point));
  }

  cellOf(key: number): Pick<GroundCell, 'column' | 'row'> {
    return { column: key % ROW, row: Math.floor(key / ROW) };
  }

  /** Lets time pass; returns the middles of the cells that caught fire. */
  tick(dtSec: number, { wind, isRain }: { wind: Point; isRain: boolean }, rng: () => number = Math.random): Point[] {
    const { spreadPerSec, windBoost, fireSec, rainQuench, puddleSec } = this.config;
    const lit: number[] = [];
    if (!isRain) {
      for (const key of this.fires) {
        for (const [dx, dy] of SIDES) {
          const next = key + dy * ROW + dx;
          if (this.cells.get(next)?.kind !== 'grass') continue;
          const speed = spreadPerSec * Math.max(0.15, 1 + (wind.x * dx + wind.y * dy) * windBoost);
          if (rng() < speed * dtSec) lit.push(next);
        }
      }
    }
    for (const [key, state] of this.cells) {
      if (state.left === Infinity || (state.kind === 'water' && isRain)) continue;
      state.left -= dtSec * (state.kind === 'fire' && isRain ? rainQuench : 1);
      if (state.left > 0) continue;
      if (state.kind === 'fire') this.set(key, 'ash');
      else if (state.kind === 'ice') this.set(key, 'water', puddleSec);
      else {
        this.cells.delete(key);
        this.changed.add(key);
      }
    }
    const fresh = [...new Set(lit)];
    for (const key of fresh) this.set(key, 'fire', fireSec);
    return fresh.map((key) => this.centre(this.cellOf(key)));
  }
}

/** Dry grass and ponds around the fights of a stage. */
export function placeGround(
  stage: Pick<StageDefinition, 'id' | 'camps' | 'boss' | 'spawnPoint' | 'mapWidth' | 'mapHeight'>,
  patches: readonly TerrainPatch[],
  { cell, stages, spawnRoom, patchFrom, patchTo }: GroundConfig,
  rng: () => number,
): GroundCell[] {
  const plan = stages[stage.id];
  if (!plan) return [];
  const taken = new Map<number, GroundCell>();
  const isFree = (column: number, row: number) => {
    const [x, y] = [(column + 0.5) * cell, (row + 0.5) * cell];
    return (
      column >= 1 && row >= 1 && x < stage.mapWidth - cell && y < stage.mapHeight - cell &&
      !taken.has(keyOf(column, row)) &&
      Math.hypot(x - stage.spawnPoint.x, y - stage.spawnPoint.y) > spawnRoom &&
      patches.every((patch) => Math.hypot(x - patch.x, y - patch.y) > patch.rx + cell)
    );
  };
  for (const fight of [...stage.camps, stage.boss]) {
    for (const kind of ['grass', 'water'] as const) {
      const { perFight, cells } = plan[kind] ?? { perFight: 0, cells: [0, 0] };
      const count = Math.floor(perFight) + (rng() < perFight % 1 ? 1 : 0);
      for (let i = 0; i < count; i += 1) {
        const angle = rng() * Math.PI * 2;
        const away = patchFrom + rng() * (patchTo - patchFrom);
        const start = [Math.floor((fight.x + Math.cos(angle) * away) / cell), Math.floor((fight.y + Math.sin(angle) * away) / cell)] as const;
        const size = Math.round(cells[0] + rng() * (cells[1] - cells[0]));
        const edge = isFree(...start) ? [start] : [];
        // Grows outward from one cell, the nearest first more often than not, so that it stays round.
        for (let grown = 0; grown < size && edge.length > 0; ) {
          const [[column, row]] = edge.splice(Math.floor(rng() ** 2 * edge.length), 1) as [readonly [number, number]];
          if (!isFree(column, row)) continue;
          taken.set(keyOf(column, row), { column, row, kind });
          grown += 1;
          for (const [dx, dy] of SIDES) if (isFree(column + dx, row + dy)) edge.push([column + dx, row + dy]);
        }
      }
    }
  }
  return [...taken.values()];
}
