import Phaser from 'phaser';
import { TERRAIN_CONFIG } from '../../data';
import { TILE_SIZE } from './TerrainSystem';

const RIM_KEY = 'lava_rim';
const RIM_HEIGHT = 96;
/** Over chests and small plants, under everyone. */
const DEPTH = 25;

/** The sea of fire that climbs the mountain behind the player. */
export class LavaSystem {
  private readonly scene: Phaser.Scene;
  private readonly pool: Phaser.GameObjects.TileSprite;
  private readonly glow: Phaser.GameObjects.Rectangle;
  private readonly rim: Phaser.GameObjects.Image;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly bottom: number;
  private time = 0;

  constructor(scene: Phaser.Scene, { mapWidth: width, mapHeight }: { mapWidth: number; mapHeight: number }) {
    this.scene = scene;
    this.bottom = mapHeight;
    const { tile, color } = TERRAIN_CONFIG.looks.lava;
    this.paintRim(width);
    const scale = TILE_SIZE / scene.textures.get(tile).getSourceImage().width;
    this.pool = scene.add.tileSprite(0, 0, width, 1, tile).setOrigin(0, 0).setTileScale(scale).setDepth(DEPTH);
    this.glow = scene.add.rectangle(0, 0, width, 1, Phaser.Display.Color.HexStringToColor(color).color, 0.22).setOrigin(0, 0).setDepth(DEPTH);
    this.rim = scene.add.image(0, 0, RIM_KEY).setOrigin(0, 0.5).setDepth(DEPTH);
    this.sparks = scene.add
      .particles(0, 0, 'particle_dot', {
        x: { min: 0, max: width },
        y: { min: -10, max: 120 },
        speedY: { min: -90, max: -30 },
        speedX: { min: -14, max: 14 },
        lifespan: { min: 700, max: 1600 },
        scale: { start: 0.75, end: 0 },
        tint: [0xffd166, 0xff8c42, 0xff5a1f],
        frequency: 70,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(DEPTH + 1);
  }

  private paintRim(width: number): void {
    const { color, rim, shore } = TERRAIN_CONFIG.looks.lava;
    if (this.scene.textures.exists(RIM_KEY)) this.scene.textures.remove(RIM_KEY);
    const texture = this.scene.textures.createCanvas(RIM_KEY, width, RIM_HEIGHT);
    if (!texture) return;
    const ctx = texture.getContext();
    const middle = RIM_HEIGHT / 2;
    const edge = (x: number) => 9 * Math.sin(x / 61) + 6 * Math.sin(x / 23 + 1) + 3 * Math.sin(x / 11);
    // Charred ground above, then a bright lip that melts into the pool.
    const heat = ctx.createLinearGradient(0, 0, 0, middle);
    heat.addColorStop(0, `${color}00`);
    heat.addColorStop(1, `${color}88`);
    ctx.fillStyle = heat;
    ctx.fillRect(0, 0, width, middle);
    const band = (from: number, thick: number, style: string) => {
      ctx.beginPath();
      for (let x = 0; x <= width; x += 6) ctx.lineTo(x, middle + from + edge(x));
      for (let x = width; x >= 0; x -= 6) ctx.lineTo(x, middle + from + thick + edge(x) * 0.6);
      ctx.closePath();
      ctx.fillStyle = style;
      ctx.fill();
    };
    band(-20, 14, shore);
    band(-9, 30, color);
    band(-9, 9, rim);
    texture.refresh();
  }

  update(dtSec: number, y: number): void {
    this.time += dtSec;
    const edge = y + Math.sin(this.time * 1.6) * 4;
    const height = Math.max(1, this.bottom - edge);
    this.pool.setY(edge).setSize(this.pool.width, height).setVisible(edge < this.bottom);
    this.pool.tilePositionX = Math.sin(this.time * 0.25) * 30;
    this.pool.tilePositionY = -this.time * 8;
    this.glow.setY(edge).setSize(this.glow.width, height).setVisible(edge < this.bottom).setAlpha(0.7 + 0.3 * Math.sin(this.time * 2.1));
    this.rim.setY(edge);
    this.sparks.setPosition(0, edge);
    this.sparks.emitting = edge < this.bottom;
  }
}
