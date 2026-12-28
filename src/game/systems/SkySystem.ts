import Phaser from 'phaser';
import { bridgeLines, closedBy, groundNear, islandAt, openIslands } from '../../core/islands';
import type { Island, IslandLayout, StageDefinition, StageScenery } from '../../core/types';
import { t } from '../../data';
import { TEXT_RESOLUTION } from '../renderScale';
import { hexColor } from './VfxSystem';

const SKY_KEY = 'sky_gradient';
const CLOUD_KEY = 'sky_cloud';
const PLANK_KEY = 'sky_plank';
const SKY_DEPTH = -10;
const CLOUD_DEPTH = -9;
const ISLET_DEPTH = -8;
const BRIDGE_DEPTH = 2;
const SIGN_DEPTH = 26;
const STREAK_DEPTH = 55;
const PLANK_GAP = 19;
const SKY_MARGIN = 500;
const CLOUD_SPEED = 9;
const GUST_CLOUD_SPEED = 70;
const STREAKS = 22;
const STREAK_SPEED = 620;
/** How far beyond its walkable edge an island is painted. */
const SHORE = 24;
const CLIFF = 74;

interface Point {
  x: number;
  y: number;
}

interface Bridge {
  ends: [string, string];
  planks: Phaser.GameObjects.Image[];
  ropes: Phaser.GameObjects.Graphics;
}

interface Drifter {
  image: Phaser.GameObjects.Image;
  pace: number;
  homeY: number;
}

function traceIsland(ctx: CanvasRenderingContext2D, { x, y, rx, ry }: Island, grow: number, drop = 0, shrink = 1): void {
  ctx.beginPath();
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const wave = 1 + 0.022 * Math.sin(a * 5 + x) + 0.016 * Math.sin(a * 9 + y);
    ctx.lineTo(x + Math.cos(a) * (rx * wave + grow) * shrink, y + drop + Math.sin(a) * (ry * wave + grow) * shrink);
  }
  ctx.closePath();
}

/** Paints the islands onto a picture of the ground; the sky between them stays empty. */
export function paintIslands(
  ctx: CanvasRenderingContext2D,
  { islands }: IslandLayout,
  look: { rock: readonly string[]; floor: string | CanvasPattern; plaza: string | CanvasPattern; rim: string; patches: readonly string[] },
  random: () => number,
): void {
  const [light, dark] = [Phaser.Display.Color.HexStringToColor(look.rock[0]!), Phaser.Display.Color.HexStringToColor(look.rock[1]!)];
  for (const island of islands) {
    for (let drop = CLIFF; drop >= 0; drop -= 3) {
      const k = drop / CLIFF;
      const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(light, dark, 100, k * 100);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      traceIsland(ctx, island, SHORE, drop, 1 - 0.13 * k * k);
      ctx.fill();
    }
    ctx.fillStyle = '#17324a';
    traceIsland(ctx, island, SHORE + 3);
    ctx.fill();
    ctx.fillStyle = look.rim;
    traceIsland(ctx, island, SHORE);
    ctx.fill();
    ctx.save();
    traceIsland(ctx, island, SHORE - 7);
    ctx.clip();
    ctx.fillStyle = look.floor;
    ctx.fillRect(island.x - island.rx * 1.2, island.y - island.ry * 1.2, island.rx * 2.4, island.ry * 2.4);
    for (let i = 0; i < 16; i += 1) {
      const r = 40 + random() * 90;
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = look.patches[i % look.patches.length]!;
      ctx.beginPath();
      ctx.ellipse(island.x + (random() - 0.5) * island.rx * 2, island.y + (random() - 0.5) * island.ry * 2, r, r * 0.6, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    // A paved square in the middle.
    const square = { ...island, rx: island.rx * 0.64, ry: island.ry * 0.64 };
    for (const [grow, style] of [[10, '#4b5f80'], [6, '#d9b45f'], [0, look.plaza]] as const) {
      ctx.fillStyle = style;
      traceIsland(ctx, square, grow);
      ctx.fill();
    }
  }
}

/** Everything about a stage above the clouds: the sky, the bridges between its islands, and the wind. */
export class SkySystem {
  private layout: IslandLayout;
  private readonly bridges: Bridge[];
  private readonly signs: Array<{ route: string; text: Phaser.GameObjects.Text }> = [];
  private readonly clouds: Drifter[] = [];
  private readonly streaks: Phaser.GameObjects.Image[] = [];
  private time = 0;
  private push = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly stage: StageDefinition,
    look: NonNullable<StageScenery['sky']>,
    closed: readonly string[],
  ) {
    this.layout = openIslands(stage.islands!, closed);
    this.paintSky(look);
    this.bridges = bridgeLines(this.layout).map(([a, b]) => this.buildBridge(a, b));
    this.putSigns();
    for (let i = 0; i < STREAKS; i += 1) {
      this.streaks.push(scene.add.image(0, 0, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(STREAK_DEPTH).setAlpha(0));
    }
  }

  /** Where someone who wants to stand here ends up. */
  ground(point: Point): Point {
    return groundNear(this.layout, point);
  }

  islandOf(point: Point): string | null {
    return islandAt(this.layout, point)?.id ?? null;
  }

  get open(): IslandLayout {
    return this.layout;
  }

  /** The islands that fall because the player stands on this spot. */
  takeWay(point: Point): string[] {
    const id = this.islandOf(point);
    if (!id) return [];
    const falling = closedBy(this.layout, id).filter((other) => this.layout.islands.some((island) => island.id === other));
    if (falling.length === 0) return [];
    this.layout = openIslands(this.layout, falling);
    for (const bridge of this.bridges) if (bridge.ends.some((end) => falling.includes(end))) this.drop(bridge);
    for (const { route, text } of this.signs) if (falling.includes(route) || route === id) text.setVisible(false);
    return falling;
  }

  update(dtSec: number, gust: number): void {
    this.time += dtSec;
    this.push += (gust - this.push) * Math.min(1, dtSec * 2.5);
    const width = this.stage.mapWidth + SKY_MARGIN * 2;
    for (const { image, pace, homeY } of this.clouds) {
      image.x += (CLOUD_SPEED + this.push * GUST_CLOUD_SPEED) * pace * dtSec;
      image.y = homeY + Math.sin(this.time * 0.5 + homeY) * 7;
      if (image.x > width - SKY_MARGIN) image.x -= width;
      else if (image.x < -SKY_MARGIN) image.x += width;
    }
    const view = this.scene.cameras.main.worldView;
    const strength = Math.abs(this.push);
    for (const [i, streak] of this.streaks.entries()) {
      if (strength < 0.05) {
        streak.setAlpha(0);
        continue;
      }
      if (streak.alpha === 0) streak.setPosition(view.x + Math.random() * view.width, view.y + Math.random() * view.height);
      streak.x += Math.sign(this.push) * STREAK_SPEED * (0.7 + (i % 5) * 0.15) * dtSec;
      streak.y += Math.sin(this.time * 3 + i) * 26 * dtSec;
      if (streak.x > view.right + 90) streak.setPosition(view.x - 80, view.y + Math.random() * view.height);
      else if (streak.x < view.x - 90) streak.setPosition(view.right + 80, view.y + Math.random() * view.height);
      streak.setDisplaySize(110 + (i % 4) * 40, 5).setAlpha(0.34 * strength);
    }
  }

  private paintSky({ top, bottom, clouds, islets }: NonNullable<StageScenery['sky']>): void {
    const { scene } = this;
    const { mapWidth, mapHeight } = this.stage;
    if (!scene.textures.exists(SKY_KEY)) {
      const texture = scene.textures.createCanvas(SKY_KEY, 4, 256);
      if (!texture) return;
      const ctx = texture.getContext();
      const fade = ctx.createLinearGradient(0, 0, 0, 256);
      fade.addColorStop(0, top);
      fade.addColorStop(1, bottom);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 4, 256);
      texture.refresh();
    }
    if (!scene.textures.exists(CLOUD_KEY)) {
      const texture = scene.textures.createCanvas(CLOUD_KEY, 256, 128);
      if (!texture) return;
      const ctx = texture.getContext();
      for (const [x, y, r, alpha] of [[70, 76, 44, 0.6], [128, 60, 56, 0.75], [186, 76, 44, 0.6], [104, 86, 40, 0.6], [156, 88, 38, 0.6]] as const) {
        const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
        puff.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        puff.addColorStop(0.55, `rgba(244, 249, 255, ${alpha * 0.8})`);
        puff.addColorStop(1, 'rgba(226, 238, 255, 0)');
        ctx.fillStyle = puff;
        ctx.fillRect(0, 0, 256, 128);
      }
      texture.refresh();
    }
    scene.add
      .image(-SKY_MARGIN, -SKY_MARGIN, SKY_KEY)
      .setOrigin(0)
      .setDisplaySize(mapWidth + SKY_MARGIN * 2, mapHeight + SKY_MARGIN * 2)
      .setDepth(SKY_DEPTH);
    const drift = (key: string, size: number, depth: number, pace: number, alpha: number) => {
      const homeY = Math.random() * mapHeight;
      const image = scene.add
        .image(Math.random() * (mapWidth + SKY_MARGIN * 2) - SKY_MARGIN, homeY, key)
        .setDepth(depth)
        .setAlpha(alpha);
      image.setScale(size / image.width);
      this.clouds.push({ image, pace, homeY });
    };
    for (let i = 0; i < clouds; i += 1) drift(CLOUD_KEY, 260 + Math.random() * 380, CLOUD_DEPTH, 0.6 + Math.random(), 0.55 + Math.random() * 0.4);
    for (let i = 0; i < islets; i += 1) drift('prop_sky_islet', 54 + Math.random() * 70, ISLET_DEPTH, 0.12, 0.9);
  }

  private buildBridge(a: Island, b: Island): Bridge {
    const { scene } = this;
    const width = this.layout.bridgeWidth;
    if (!scene.textures.exists(PLANK_KEY)) {
      const texture = scene.textures.createCanvas(PLANK_KEY, 192, 40);
      const ctx = texture?.getContext();
      if (texture && ctx) {
        ctx.fillStyle = '#17324a';
        ctx.fillRect(0, 0, 192, 40);
        ctx.fillStyle = '#b98a5c';
        ctx.fillRect(4, 4, 184, 32);
        ctx.fillStyle = '#d3a674';
        ctx.fillRect(4, 4, 184, 13);
        ctx.fillStyle = '#97693f';
        for (const x of [40, 88, 131]) ctx.fillRect(x, 22, 32, 3);
        ctx.fillStyle = '#e8b440';
        ctx.fillRect(8, 8, 13, 24);
        ctx.fillRect(171, 8, 13, 24);
        texture.refresh();
      }
    }
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
    // Only the part between the two shores.
    const shore = ({ rx, ry }: Island) => 1 / Math.hypot(ux / rx, uy / ry);
    const [from, to] = [shore(a) + 4, length - shore(b) - 4];
    const count = Math.max(2, Math.round((to - from) / PLANK_GAP));
    const planks = Array.from({ length: count + 1 }, (_, i) => {
      const along = from + ((to - from) * i) / count;
      return scene.add
        .image(a.x + ux * along, a.y + uy * along, PLANK_KEY)
        .setDisplaySize(width + 10, PLANK_GAP - 1)
        .setRotation(angle + Math.PI / 2)
        .setDepth(BRIDGE_DEPTH);
    });
    const ropes = scene.add.graphics().setDepth(BRIDGE_DEPTH);
    for (const side of [-1, 1]) {
      const [ox, oy] = [-uy * side * (width / 2 + 5), ux * side * (width / 2 + 5)];
      const at = (along: number) => ({ x: a.x + ux * along + ox, y: a.y + uy * along + oy });
      const [p, q] = [at(from - 8), at(to + 8)];
      ropes.lineStyle(7, 0x17324a, 1).lineBetween(p.x, p.y, q.x, q.y);
      ropes.lineStyle(3.5, 0xf3d9a0, 1).lineBetween(p.x, p.y, q.x, q.y);
      for (const post of [p, q]) {
        ropes.fillStyle(0x17324a, 1).fillCircle(post.x, post.y, 10);
        ropes.fillStyle(0xe8b440, 1).fillCircle(post.x, post.y, 7);
        ropes.fillStyle(0xfff0b8, 1).fillCircle(post.x - 2, post.y - 2, 2.5);
      }
    }
    return { ends: [a.id, b.id], planks, ropes };
  }

  /** Plank after plank falls into the clouds. */
  private drop({ planks, ropes }: Bridge): void {
    this.scene.tweens.add({ targets: ropes, alpha: 0, duration: 350, onComplete: () => ropes.destroy() });
    for (const [i, plank] of planks.entries()) {
      plank.setDepth(ISLET_DEPTH);
      this.scene.tweens.add({
        targets: plank,
        y: plank.y + 150 + Math.random() * 90,
        angle: plank.angle + (Math.random() - 0.5) * 160,
        scale: 0.05,
        alpha: 0,
        delay: 60 + i * 45,
        duration: 800,
        ease: 'Quad.easeIn',
        onComplete: () => plank.destroy(),
      });
    }
  }

  private putSigns(): void {
    const { islands, bridges, forks } = this.layout;
    const find = (id: string) => islands.find((island) => island.id === id);
    for (const route of forks.flatMap(({ routes }) => routes)) {
      const first = route[0]!;
      const to = find(first);
      const from = find(bridges.find(([, end]) => end === first)?.[0] ?? '');
      if (!to || !from || closedBy(this.layout, first).every((id) => !find(id))) continue;
      const risky = this.stage.camps.some((camp) => camp.risky && route.includes(islandAt(this.layout, camp)?.id ?? ''));
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const reach = 1 / Math.hypot(Math.cos(angle) / from.rx, Math.sin(angle) / from.ry) + 34;
      const text = this.scene.add
        .text(from.x + Math.cos(angle) * reach, from.y + Math.sin(angle) * reach - 34, t(risky ? 'sky.risky' : 'sky.easy'), {
          resolution: TEXT_RESOLUTION,
          fontSize: '13px',
          fontStyle: 'bold',
          color: risky ? '#fcd34d' : '#bbf7d0',
          backgroundColor: '#0f1b33e6',
          padding: { x: 7, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(SIGN_DEPTH)
        .setTint(hexColor('#ffffff'));
      this.signs.push({ route: first, text });
    }
  }
}
