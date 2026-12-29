import Phaser from 'phaser';
import type { TideConfig, TideFlat } from '../../core/types';
import { tilePattern } from './TerrainSystem';

const RING_KEY = 'tide_ring';
const RING_PX = 1024;
/** The share of the ring's picture that stays dry in the middle. */
const RING_HOLE = 0.21;
/** Over chests and small plants, under everyone. */
const POOL_DEPTH = 25;
const RING_DEPTH = 9;
const BED_TILE = 'ground_sea_bed';
const WATER_TILE = 'ground_water';
const MARGIN = 26;

function traceCoast(ctx: CanvasRenderingContext2D, { x, y, rx, ry }: TideFlat, grow: number): void {
  ctx.beginPath();
  for (let i = 0; i <= 96; i += 1) {
    const a = (i / 96) * Math.PI * 2;
    const wave = 1 + 0.03 * Math.sin(a * 4 + rx) + 0.018 * Math.sin(a * 7 + ry) + 0.012 * Math.sin(a * 13);
    ctx.lineTo(x + Math.cos(a) * (rx * wave + grow), y + Math.sin(a) * (ry * wave + grow));
  }
  ctx.closePath();
}

/** Paints the wet sand that the sea leaves behind onto a picture of the ground. */
export function paintSeaBed(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, flat: TideFlat): void {
  const fill = (grow: number, style: string | CanvasPattern, alpha: number) => {
    traceCoast(ctx, flat, grow);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = style;
    ctx.fill();
  };
  for (const grow of [16, 11, 6]) fill(grow, '#8f8460', 0.3);
  fill(0, '#7d7a5e', 1);
  fill(0, tilePattern(scene, ctx, BED_TILE, flat) ?? '#7d7a5e', 1);
  ctx.globalAlpha = 1;
}

interface Pool {
  flat: TideFlat;
  water: Phaser.GameObjects.Image;
  foam: Phaser.GameObjects.Image;
}

/** The sea of a stage: it fills the flats, and closes in around a fight. */
export class TideSystem {
  private readonly scene: Phaser.Scene;
  private readonly pools: Pool[];
  private readonly ring: Phaser.GameObjects.Image;
  private time = 0;

  constructor(scene: Phaser.Scene, { flats }: TideConfig) {
    this.scene = scene;
    this.pools = flats.map((flat, i) => this.addPool(flat, i));
    this.paintRing();
    this.ring = scene.add.image(0, 0, RING_KEY).setDepth(RING_DEPTH).setVisible(false);
  }

  private canvas(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): void {
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    const texture = this.scene.textures.createCanvas(key, width, height);
    if (!texture) return;
    paint(texture.getContext());
    texture.refresh();
  }

  private addPool(flat: TideFlat, i: number): Pool {
    const [width, height] = [flat.rx * 2.1 + MARGIN * 2, flat.ry * 2.1 + MARGIN * 2];
    const at = { ...flat, x: width / 2, y: height / 2 };
    this.canvas(`tide_water_${i}`, width, height, (ctx) => {
      traceCoast(ctx, at, 0);
      ctx.fillStyle = tilePattern(this.scene, ctx, WATER_TILE, at) ?? '#1f8fa6';
      ctx.fill();
      ctx.clip();
      const shade = ctx.createRadialGradient(at.x, at.y, flat.ry * 0.2, at.x, at.y, flat.rx);
      shade.addColorStop(0, 'rgba(6, 60, 92, 0.55)');
      shade.addColorStop(1, 'rgba(120, 236, 232, 0.35)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, width, height);
    });
    this.canvas(`tide_foam_${i}`, width, height, (ctx) => {
      ctx.strokeStyle = '#f2fffd';
      ctx.lineWidth = 6;
      traceCoast(ctx, at, 0);
      ctx.stroke();
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 3;
      traceCoast(ctx, at, -13);
      ctx.stroke();
    });
    const add = (key: string) => this.scene.add.image(flat.x, flat.y, key).setDepth(POOL_DEPTH).setVisible(false);
    return { flat, water: add(`tide_water_${i}`), foam: add(`tide_foam_${i}`) };
  }

  private paintRing(): void {
    this.canvas(RING_KEY, RING_PX, RING_PX, (ctx) => {
      const middle = RING_PX / 2;
      ctx.fillStyle = tilePattern(this.scene, ctx, WATER_TILE, { x: middle, y: middle }) ?? '#1f8fa6';
      ctx.fillRect(0, 0, RING_PX, RING_PX);
      ctx.globalCompositeOperation = 'destination-in';
      const hole = RING_PX * RING_HOLE;
      const fade = ctx.createRadialGradient(middle, middle, hole, middle, middle, middle);
      fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      fade.addColorStop(0.015, 'rgba(0, 0, 0, 1)');
      fade.addColorStop(0.5, 'rgba(0, 0, 0, 0.85)');
      fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, RING_PX, RING_PX);
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#f2fffd';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(middle, middle, hole + 5, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  /** `fight` is where people fight and how much room the water leaves them. */
  update(dtSec: number, level: number, fight: { x: number; y: number; room: number } | null): void {
    this.time += dtSec;
    for (const { water, foam } of this.pools) {
      const isWet = level > 0.01;
      water.setVisible(isWet);
      foam.setVisible(isWet);
      if (!isWet) continue;
      // The water spreads from the middle and breathes a little at the shore.
      const size = 0.45 + 0.55 * level + Math.sin(this.time * 1.7) * 0.008;
      water.setScale(size).setAlpha(0.45 + 0.45 * level);
      foam.setScale(size + 0.006 + Math.sin(this.time * 1.7 + 0.8) * 0.012).setAlpha(0.35 + 0.4 * level);
    }
    this.ring.setVisible(fight !== null && level > 0.01);
    if (!fight) return;
    const width = (fight.room / RING_HOLE) * (1 + Math.sin(this.time * 1.9) * 0.012);
    this.ring.setPosition(fight.x, fight.y).setDisplaySize(width, width).setAlpha(level * 0.88);
  }
}
