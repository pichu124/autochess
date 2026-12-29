import Phaser from 'phaser';
import { terrainAt } from '../../core/terrain';
import type { TerrainKind, TerrainPatch } from '../../core/types';
import { TERRAIN_CONFIG } from '../../data';
import { hexColor } from './VfxSystem';
import type { VfxSystem } from './VfxSystem';

const POOL_KEY = 'terrain_lava_pool';
const POOL_PX = 256;
const POOL_DEPTH = 9;
const GLOW_DEPTH = 5;
/** World pixels along one side of a terrain tile; smaller than the floor's, so that cracks and bubbles read. */
export const TILE_SIZE = 230;

interface Point {
  x: number;
  y: number;
}

/** The outline of a patch: an ellipse with a wavy shore. */
function traceShore(ctx: CanvasRenderingContext2D, { x, y, rx, ry }: TerrainPatch, grow: number): void {
  ctx.beginPath();
  for (let i = 0; i <= 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const wave = 1 + 0.05 * Math.sin(a * 3 + x) + 0.035 * Math.sin(a * 5 + y) + 0.02 * Math.sin(a * 9 + x + y);
    ctx.lineTo(x + Math.cos(a) * (rx * wave + grow), y + Math.sin(a) * (ry * wave + grow));
  }
  ctx.closePath();
}

/** A rendered tile laid out from a spot, or null when there is no picture. */
export function tilePattern(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, key: string, { x, y }: Point): CanvasPattern | null {
  if (!scene.textures.exists(key)) return null;
  const image = scene.textures.get(key).getSourceImage() as HTMLCanvasElement;
  const pattern = ctx.createPattern(image, 'repeat');
  pattern?.setTransform(new DOMMatrix().translate(x, y).scale(TILE_SIZE / image.width));
  return pattern;
}

/** Paints ice or lava onto a picture of the ground. */
export function paintPatch(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, patch: TerrainPatch): void {
  const look = TERRAIN_CONFIG.looks[patch.kind];
  const fill = (grow: number, style: string | CanvasPattern, alpha: number) => {
    traceShore(ctx, patch, grow);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = style;
    ctx.fill();
  };
  fill(13, look.shore, 0.45);
  fill(7, look.shore, 1);
  fill(1.5, look.rim, 1);
  fill(-1.5, tilePattern(scene, ctx, look.tile, patch) ?? look.color, 1);
  // Deeper toward the middle, so that the shore looks thin.
  ctx.save();
  traceShore(ctx, patch, -1.5);
  ctx.clip();
  ctx.translate(patch.x, patch.y);
  ctx.scale(1, patch.ry / patch.rx);
  const shade = ctx.createRadialGradient(0, 0, patch.rx * 0.3, 0, 0, patch.rx * 1.08);
  shade.addColorStop(0, `${look.color}00`);
  shade.addColorStop(1, look.rim);
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = shade;
  ctx.fillRect(-patch.rx * 1.2, -patch.rx * 1.2, patch.rx * 2.4, patch.rx * 2.4);
  ctx.restore();
  ctx.globalAlpha = 1;
}

interface Pool {
  patch: TerrainPatch;
  image: Phaser.GameObjects.Image;
  leftSec: number;
}

/** Ice that slides and lava that burns: what the stage came with, and pools that bosses leave for a while. */
export class TerrainSystem {
  private readonly scene: Phaser.Scene;
  private readonly vfx: VfxSystem;
  private readonly fixed: readonly TerrainPatch[];
  private readonly glows: Phaser.GameObjects.Image[];
  private pools: Pool[] = [];
  private time = 0;
  private bubbleIn = 0;

  constructor(scene: Phaser.Scene, vfx: VfxSystem, patches: readonly TerrainPatch[]) {
    this.scene = scene;
    this.vfx = vfx;
    this.fixed = patches;
    this.glows = patches
      .filter(({ kind }) => kind === 'lava')
      .map(({ x, y, rx, ry }) =>
        scene.add
          .image(x, y, 'fx_glow')
          .setDisplaySize(rx * 3.6, ry * 3.6)
          .setTint(hexColor(TERRAIN_CONFIG.looks.lava.color))
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(GLOW_DEPTH),
      );
  }

  at(point: Point): TerrainKind | null {
    const kind = terrainAt(this.fixed, point);
    if (kind === 'lava' || this.pools.length === 0) return kind;
    return terrainAt(this.pools.map((pool) => pool.patch), point) ?? kind;
  }

  /** Lava that cools down after a while. */
  addPool(x: number, y: number, radius: number, seconds: number): void {
    if (!this.scene.textures.exists(POOL_KEY)) {
      const texture = this.scene.textures.createCanvas(POOL_KEY, POOL_PX, POOL_PX);
      if (!texture) return;
      paintPatch(this.scene, texture.getContext(), { kind: 'lava', x: POOL_PX / 2, y: POOL_PX / 2, rx: POOL_PX * 0.42, ry: POOL_PX * 0.42 });
      texture.refresh();
    }
    const image = this.scene.add
      .image(x, y, POOL_KEY)
      .setDepth(POOL_DEPTH)
      .setRotation(Math.random() * 6)
      .setDisplaySize(radius * 2.38, radius * 2.38);
    const full = image.scale;
    image.setScale(full * 0.2);
    this.scene.tweens.add({ targets: image, scale: full, duration: 220, ease: 'Back.easeOut' });
    this.pools.push({ patch: { kind: 'lava', x, y, rx: radius, ry: radius }, image, leftSec: seconds });
  }

  clearPools(): void {
    for (const pool of this.pools) pool.leftSec = Math.min(pool.leftSec, 0.4);
  }

  update(dtSec: number): void {
    this.time += dtSec;
    this.glows.forEach((glow, i) => glow.setAlpha(0.3 + Math.sin(this.time * 1.7 + i * 2) * 0.09));

    for (const pool of this.pools) {
      pool.leftSec -= dtSec;
      if (pool.leftSec < 0.6) pool.image.setAlpha(Math.max(0, pool.leftSec / 0.6));
      if (pool.leftSec <= 0) pool.image.destroy();
    }
    this.pools = this.pools.filter((pool) => pool.leftSec > 0);

    this.bubbleIn -= dtSec;
    if (this.bubbleIn > 0) return;
    this.bubbleIn = 0.35;
    const view = this.scene.cameras.main.worldView;
    for (const patch of [...this.fixed, ...this.pools.map((pool) => pool.patch)]) {
      if (patch.kind !== 'lava' || Math.random() < 0.4) continue;
      const { x, y, rx } = patch;
      if (x < view.x - rx || x > view.right + rx || y < view.y - rx || y > view.bottom + rx) continue;
      const a = Math.random() * 7;
      const r = Math.random() * 0.75;
      this.vfx.rise(x + Math.cos(a) * rx * r, y + Math.sin(a) * patch.ry * r, 8, [0xff6a1f, 0xffc14d], 3);
    }
  }
}
