import Phaser from 'phaser';
import type { WeatherDefinition } from '../../core/types';
import { look } from '../look';
import { hexColor } from './VfxSystem';

const TINT_DEPTH = 57;
const LANTERN_DEPTH = 58;
const DROPS_DEPTH = 61;
const RAIN_KEY = 'weather_rain';
const MIST_KEY = 'weather_mist';
const TILE = 256;
const STREAKS = 34;
const PUFFS = 9;
/** Larger than any screen at any zoom. */
const COVER = 3200;

/** Drawn so that it repeats without a seam. */
function paintTile(scene: Phaser.Scene, key: string, paint: (ctx: CanvasRenderingContext2D, x: number, y: number, i: number) => void, count: number): void {
  if (scene.textures.exists(key)) return;
  const tile = scene.textures.createCanvas(key, TILE, TILE);
  if (!tile) return;
  const ctx = tile.getContext();
  for (let i = 0; i < count; i += 1) {
    const x = Math.random() * TILE;
    const y = Math.random() * TILE;
    for (const dx of [-TILE, 0, TILE]) for (const dy of [-TILE, 0, TILE]) paint(ctx, x + dx, y + dy, i);
  }
  tile.refresh();
}

/** The look of the weather, over the world and under the menus. */
export class WeatherSystem {
  private readonly drops: Phaser.GameObjects.TileSprite | null = null;
  private readonly fallen = { x: 0, y: 0 };
  private readonly lantern: Phaser.GameObjects.Image | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly weather: WeatherDefinition,
  ) {
    const { tint, drops, lantern } = weather;
    if (tint) {
      scene.add.rectangle(0, 0, COVER, COVER, hexColor(tint.color), tint.alpha).setScrollFactor(0).setDepth(TINT_DEPTH);
    }
    if (lantern) {
      this.lantern = scene.add
        .image(0, 0, 'fx_glow')
        .setDisplaySize(lantern.radius * 2, lantern.radius * 2)
        .setTint(0xffc873)
        .setAlpha(lantern.alpha)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(LANTERN_DEPTH);
    }
    // Moving streaks over the whole screen are the first thing to go.
    if (!drops || look().calm || look().light) return;
    const isMist = drops.speedY === 0;
    if (isMist) {
      paintTile(scene, MIST_KEY, (ctx, x, y, i) => {
        const r = 46 + (i % 4) * 16;
        const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
        cloud.addColorStop(0, 'rgba(226,234,244,0.5)');
        cloud.addColorStop(1, 'rgba(226,234,244,0)');
        ctx.fillStyle = cloud;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }, PUFFS);
    } else {
      const lean = drops.speedX / drops.speedY;
      paintTile(scene, RAIN_KEY, (ctx, x, y, i) => {
        const length = 12 + (i % 5) * 5;
        ctx.strokeStyle = `rgba(200,226,255,${0.35 + (i % 3) * 0.2})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + length * lean, y + length);
        ctx.stroke();
      }, STREAKS);
    }
    this.drops = scene.add
      .tileSprite(0, 0, COVER, COVER, isMist ? MIST_KEY : RAIN_KEY)
      .setScrollFactor(0)
      .setAlpha(drops.alpha)
      .setDepth(DROPS_DEPTH);
    if (isMist) this.drops.setTileScale(2.2, 1.5);
  }

  update(dtSec: number, camera: Phaser.Cameras.Scene2D.Camera, holder: { x: number; y: number }): void {
    this.lantern?.setPosition(holder.x, holder.y);
    this.drops?.setVisible(!look().light);
    if (!this.drops?.visible || !this.weather.drops) return;
    const { speedX, speedY } = this.weather.drops;
    const { drops } = this;
    // Falls through the world, so walking does not drag it along.
    this.fallen.x -= speedX * dtSec;
    this.fallen.y -= speedY * dtSec;
    drops.tilePositionX = (this.fallen.x + camera.scrollX) / drops.tileScaleX;
    drops.tilePositionY = (this.fallen.y + camera.scrollY) / drops.tileScaleY;
  }
}
