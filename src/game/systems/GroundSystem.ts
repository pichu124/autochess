import Phaser from 'phaser';
import { Ground } from '../../core/ground';
import type { GroundCell, GroundKind, MarkElement } from '../../core/types';
import { GROUND_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { sfx } from '../sfx';
import type { AutoUnit } from '../entities/AutoUnit';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import type { VfxSystem } from './VfxSystem';

const { cell: CELL, burnPctPerSec: BURN, shock: SHOCK } = GROUND_CONFIG;
const FLAME_KEY = 'ground_flame';
const BLADES_KEY = 'ground_blades';
const POOL_DEPTH = 7;
const FLAME_DEPTH = 26;
const FEET = 14;

export interface GroundHost {
  scene: Phaser.Scene;
  vfx: VfxSystem;
  commander: () => Commander;
  /** The squad that fights now. */
  fighters: () => readonly AutoUnit[];
  foes: () => Enemy[];
  isFighting: () => boolean;
  isRain: () => boolean;
  wind: () => { x: number; y: number };
  scorch: (unit: AutoUnit, damage: number) => void;
  /** The ground hurts a foe; the Commander gets the credit. */
  hurt: (enemy: Enemy, damage: number) => void;
  /** Leaves the mark of an element on a foe. */
  mark: (enemy: Enemy, element: MarkElement) => void;
  /** A cell of grass went up in flames. */
  onLit: (x: number, y: number) => void;
}

/** Repeatable scatter, so that a tuft stays where it is. */
const scatter = (n: number) => {
  const wave = Math.sin(n * 127.1) * 43758.5453;
  return wave - Math.floor(wave);
};

function drawTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(FLAME_KEY)) {
    const texture = scene.textures.createCanvas(FLAME_KEY, 48, 64)!;
    const ctx = texture.getContext();
    const tongue = (width: number, top: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(24, top);
      ctx.bezierCurveTo(24 + width * 0.2, top + 16, 24 + width, 34, 24 + width * 0.72, 52);
      ctx.quadraticCurveTo(24, 66, 24 - width * 0.72, 52);
      ctx.bezierCurveTo(24 - width, 38, 24 - width * 0.3, top + 22, 24, top);
      ctx.fill();
    };
    tongue(21, 2, '#7c1d06');
    tongue(18, 7, '#f9561a');
    tongue(12, 22, '#ffb02e');
    tongue(6, 36, '#fff3b8');
    texture.refresh();
  }
  if (!scene.textures.exists(BLADES_KEY)) {
    const texture = scene.textures.createCanvas(BLADES_KEY, 64, 56)!;
    const ctx = texture.getContext();
    ctx.lineJoin = 'round';
    for (const [outline, width] of [[true, 4], [false, 0]] as const) {
      for (let i = 0; i < 9; i += 1) {
        const x = 10 + i * 5.5;
        const lean = (i - 4) * 3 + (scatter(i) - 0.5) * 8;
        const top = 8 + scatter(i + 20) * 16;
        ctx.beginPath();
        ctx.moveTo(x - 4, 52);
        ctx.quadraticCurveTo(x - 2 + lean * 0.3, 30, x + lean, top);
        ctx.quadraticCurveTo(x + 3 + lean * 0.3, 32, x + 4, 52);
        ctx.closePath();
        if (outline) {
          ctx.strokeStyle = '#4a3410';
          ctx.lineWidth = width;
          ctx.stroke();
        } else {
          ctx.fillStyle = i % 3 === 0 ? '#f2d777' : i % 3 === 1 ? '#d9b04a' : '#e6c45f';
          ctx.fill();
        }
      }
    }
    texture.refresh();
  }
}

const nameOf = ({ column, row }: Pick<GroundCell, 'column' | 'row'>) => `${column},${row}`;

interface Patch {
  names: Set<string>;
  x: number;
  y: number;
  texture: Phaser.Textures.CanvasTexture;
}

/** Pixels of a picture for each one of the world. */
const PATCH_SCALE = 1;
/** Room around a patch for its shore, in cells. */
const PAD = 0.42;
let patchCount = 0;

/** Colour, strength and size (in cells) of what each kind is painted with, from the bottom up. */
const PAINT: Record<GroundKind, ReadonlyArray<readonly [string, number, number]>> = {
  grass: [['#8f7c33', 0.3, 0.72]],
  fire: [['#2a1a10', 1, 0.74], ['#7c2d12', 1, 0.62]],
  ash: [['#33302c', 1, 0.74], ['#4a4640', 1, 0.62]],
  water: [['#16405e', 1, 0.82], ['#9ddcf5', 1, 0.75], ['#3c9fd6', 1, 0.68]],
  ice: [['#27425f', 1, 0.82], ['#f0fbff', 1, 0.75], ['#a9dcf5', 1, 0.66]],
};

function paint({ x: left, y: top, texture }: Patch, blades: HTMLCanvasElement, cells: ReadonlyArray<GroundCell & { x: number; y: number }>): void {
  const ctx = texture.getContext();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, texture.width, texture.height);
  ctx.setTransform(PATCH_SCALE, 0, 0, PATCH_SCALE, -left * PATCH_SCALE, -top * PATCH_SCALE);
  for (const [kind, layers] of Object.entries(PAINT) as Array<[GroundKind, (typeof PAINT)[GroundKind]]>) {
    const mine = cells.filter((cell) => cell.kind === kind);
    const names = new Set(mine.map(nameOf));
    for (const [color, alpha, size] of layers) {
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      // One path, so that see-through circles do not add up where they meet.
      ctx.beginPath();
      const disc = (x: number, y: number, radius: number) => {
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      };
      for (const { x, y, column, row } of mine) {
        disc(x, y, CELL * size * (1 + (scatter(column * 7 + row * 13) - 0.5) * 0.16));
        // Fills the notches between neighbours, so that a pond has a smooth shore.
        if (names.has(nameOf({ column: column + 1, row }))) disc(x + CELL / 2, y, CELL * size);
        if (names.has(nameOf({ column, row: row + 1 }))) disc(x, y + CELL / 2, CELL * size);
      }
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 2;
  ctx.fillStyle = '#d5f3ff';
  ctx.strokeStyle = '#ffffff';
  // A few glints, so that water and ice do not look alike.
  for (const { kind, x, y, column, row } of cells) {
    if (scatter(column * 3 + row * 11) > 0.45) continue;
    ctx.beginPath();
    if (kind === 'water') {
      ctx.ellipse(x, y, 8.5, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'ice') {
      ctx.moveTo(x - 10, y + 7);
      ctx.lineTo(x + 6, y - 8);
      ctx.moveTo(x + 1, y + 8);
      ctx.lineTo(x + 9, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // Tufts stand in front of the ones behind them.
  for (const { x, y, column, row } of cells.filter(({ kind }) => kind === 'grass').sort((a, b) => a.y - b.y)) {
    const seed = column * 31 + row * 17;
    const [width, height] = [CELL * (0.85 + scatter(seed + 3) * 0.35), CELL * (0.62 + scatter(seed + 4) * 0.32)];
    ctx.save();
    ctx.translate(x + (scatter(seed) - 0.5) * 20, y + CELL * 0.42 + (scatter(seed + 1) - 0.5) * 18);
    if (scatter(seed + 2) > 0.5) ctx.scale(-1, 1);
    ctx.drawImage(blades, -width / 2, -height * 0.95, width, height);
    ctx.restore();
  }
  texture.refresh();
}

/** Draws the ground that burns, freezes and floods, and lets it act on whoever stands there. */
export class GroundSystem {
  readonly ground: Ground;
  private readonly host: GroundHost;
  private readonly patches: Patch[];
  private flames: Phaser.GameObjects.Image[] = [];
  private time = 0;
  private stepIn = 0;
  private tickIn = 0;
  private struckAt = -Infinity;
  private warnedAt = -Infinity;
  private readonly told = new Set<GroundKind>();

  constructor(host: GroundHost, cells: readonly GroundCell[]) {
    this.host = host;
    drawTextures(host.scene);
    this.ground = new Ground(GROUND_CONFIG, cells);
    this.patches = this.patchesOf(cells);
    host.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const { texture } of this.patches) texture.destroy();
    });
    this.draw(null);
  }

  /** An element lands on the ground. */
  touch(element: MarkElement, x: number, y: number, radius: number): void {
    const wasBurning = this.ground.at({ x, y }) === 'fire';
    const struck = this.ground.touch(element, { x, y }, radius);
    if (struck.length > 0) this.shock(struck);
    else if (element === 'fire' && this.ground.at({ x, y }) === 'fire' && !wasBurning) {
      sfx('ignite', x);
      this.host.onLit(x, y);
    }
  }

  isIce(who: { x: number; y: number }): boolean {
    return this.ground.at(who) === 'ice';
  }

  private shock(struck: readonly number[]): void {
    if (this.time - this.struckAt < SHOCK.againSec) return;
    this.struckAt = this.time;
    const { vfx, scene, commander, fighters, foes, scorch, hurt } = this.host;
    const spots = struck.map((key) => this.ground.centre(this.ground.cellOf(key)));
    vfx.lightning(spots.filter((_, i) => i % 2 === 0 || spots.length < 5).slice(0, 9), 0x93c5fd);
    const flash = scene.add.graphics().setDepth(POOL_DEPTH + 0.5).fillStyle(0xe0f2fe, 0.85);
    for (const { x, y } of spots) flash.fillCircle(x, y, CELL * 0.68);
    scene.tweens.add({ targets: flash, alpha: 0, duration: 420, onComplete: () => flash.destroy() });
    const middle = spots[Math.floor(spots.length / 2)]!;
    vfx.callout(middle.x, middle.y - 20, t('ground.shock'), '#bae6fd');
    sfx('lightning', middle.x);
    const isIn = (who: { x: number; y: number }) => this.ground.isStruck(struck, { x: who.x, y: who.y + FEET });
    if (isIn(commander()) && commander().alive) commander().payHp(SHOCK.commanderPct);
    if (!this.host.isFighting()) return;
    for (const unit of fighters()) if (unit.alive && isIn(unit)) scorch(unit, (unit.maxHp * SHOCK.unitPct) / 100);
    for (const enemy of foes()) {
      if (!isIn(enemy)) continue;
      if (!enemy.isBoss) enemy.applyStun(SHOCK.enemyStunSec);
      hurt(enemy, (enemy.maxHp * (enemy.isBoss ? SHOCK.bossPct : SHOCK.enemyPct)) / 100);
    }
  }

  update(dtSec: number): void {
    this.time += dtSec;
    this.stepIn -= dtSec;
    if (this.stepIn <= 0) {
      this.stepIn += GROUND_CONFIG.stepSec;
      const lit = this.ground.tick(GROUND_CONFIG.stepSec, { wind: this.host.wind(), isRain: this.host.isRain() });
      for (const { x, y } of lit) this.host.onLit(x, y);
    }
    const changed = this.ground.takeChanges();
    if (changed.length > 0) this.draw(changed);
    this.tickIn -= dtSec;
    if (this.tickIn <= 0) {
      this.tickIn = GROUND_CONFIG.tickSec;
      this.act();
    }
    const wind = this.host.wind();
    this.flames.forEach((flame, i) => {
      const beat = Math.sin(this.time * 9 + i * 1.9);
      flame.setScale(0.72 + beat * 0.07, 0.78 + Math.sin(this.time * 13 + i * 2.7) * 0.13).setRotation(wind.x * 0.28 + beat * 0.06);
    });
  }

  /** What the ground does to those on it. */
  private act(): void {
    const { commander, fighters, foes, scorch, hurt, mark, isFighting, vfx } = this.host;
    const { tickSec, bossShare, warnEverySec } = GROUND_CONFIG;
    const under = (who: { x: number; y: number }) => this.ground.at({ x: who.x, y: who.y + FEET });
    const lead = commander();
    const here = under(lead);
    if (here && lead.alive) this.tell(here);
    if (here === 'fire' && lead.alive && lead.hp > 1) {
      lead.payHp(BURN.commander * tickSec);
      vfx.rise(lead.x, lead.y + FEET, 14, [0xff6a1f, 0xffc14d], 4);
      if (this.time - this.warnedAt > warnEverySec) {
        this.warnedAt = this.time;
        sfx('hurt');
        EventBus.emit('world:toast', { text: t('ground.burning'), tone: 'warning' });
      }
    }
    for (const flame of this.flames.slice(0, 10)) if (Math.random() < 0.25) vfx.rise(flame.x, flame.y - 24, 10, [0xffc14d, 0x57534e], 1);
    if (!isFighting()) return;
    for (const unit of fighters()) if (unit.alive && under(unit) === 'fire') scorch(unit, (unit.maxHp * BURN.unit * tickSec) / 100);
    for (const enemy of foes()) {
      const kind = under(enemy);
      if (kind === 'water') mark(enemy, 'water');
      if (kind !== 'fire' || enemy.archetype.lavaProof) continue;
      hurt(enemy, (enemy.maxHp * BURN.enemy * tickSec * (enemy.isBoss ? bossShare : 1)) / 100);
    }
  }

  /** The first time on each kind of ground, a word about what it does. */
  private tell(kind: GroundKind): void {
    if ((kind !== 'grass' && kind !== 'water') || this.told.has(kind)) return;
    this.told.add(kind);
    EventBus.emit('world:toast', { text: t(`ground.tip.${kind}`), tone: 'info' });
  }

  /** Cells that hang together share a picture; only the pictures that changed are painted again. */
  private patchesOf(cells: readonly GroundCell[]): Patch[] {
    const left = new Map(cells.map((cell) => [nameOf(cell), cell]));
    const patches: Patch[] = [];
    for (const first of cells) {
      if (!left.delete(nameOf(first))) continue;
      const mine = [first];
      for (const { column, row } of mine) {
        for (let dx = -1; dx <= 1; dx += 1) {
          for (let dy = -1; dy <= 1; dy += 1) {
            const next = left.get(nameOf({ column: column + dx, row: row + dy }));
            if (next && left.delete(nameOf(next))) mine.push(next);
          }
        }
      }
      const [columns, rows] = [mine.map(({ column }) => column), mine.map(({ row }) => row)];
      const [x, y] = [(Math.min(...columns) - PAD) * CELL, (Math.min(...rows) - PAD) * CELL];
      const [width, height] = [Math.ceil((Math.max(...columns) + 1 + PAD) * CELL - x), Math.ceil((Math.max(...rows) + 1 + PAD) * CELL - y)];
      const key = `ground_patch_${(patchCount += 1)}`;
      const texture = this.host.scene.textures.createCanvas(key, width * PATCH_SCALE, height * PATCH_SCALE);
      if (!texture) continue;
      this.host.scene.add.image(x, y, key).setOrigin(0).setScale(1 / PATCH_SCALE).setDepth(POOL_DEPTH);
      patches.push({ names: new Set(mine.map(nameOf)), x, y, texture });
    }
    return patches;
  }

  private draw(changed: ReadonlyArray<Pick<GroundCell, 'column' | 'row'>> | null): void {
    const blades = this.host.scene.textures.get(BLADES_KEY).getSourceImage() as HTMLCanvasElement;
    const cells = this.ground.list().map((cell) => ({ ...cell, ...this.ground.centre(cell) }));
    for (const patch of this.patches) {
      if (changed && !changed.some((cell) => patch.names.has(nameOf(cell)))) continue;
      paint(patch, blades, cells.filter((cell) => patch.names.has(nameOf(cell))));
    }
    const burning = cells.filter(({ kind }) => kind === 'fire');
    while (this.flames.length < burning.length) this.flames.push(this.host.scene.add.image(0, 0, FLAME_KEY).setOrigin(0.5, 0.92).setDepth(FLAME_DEPTH));
    for (const flame of this.flames.splice(burning.length)) flame.destroy();
    burning.forEach(({ x, y, column, row }, i) => this.flames[i]!.setPosition(x + (scatter(column + row * 5) - 0.5) * 12, y + CELL * 0.36));
  }
}
