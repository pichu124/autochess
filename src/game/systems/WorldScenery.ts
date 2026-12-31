import Phaser from 'phaser';
import { bridgeLines, islandAt } from '../../core/islands';
import { type PlacedProp, distanceToPath, scatterScenery } from '../../core/scenery';
import { createSeededRng } from '../../core/rng';
import { flatAt } from '../../core/tide';
import { stagePath } from '../../core/terrain';
import type { SceneryKind, StageDefinition, StageScenery, TerrainPatch } from '../../core/types';
import { getRenderScale } from '../renderScale';
import { paintIslands } from './SkySystem';
import { paintPatch } from './TerrainSystem';
import { paintSeaBed } from './TideSystem';
import { hexColor } from './VfxSystem';

const GROUND_KEY = 'ground_canvas';
const GROUND_DEPTH = 0;
/** World pixels along one side of a repeating ground tile. */
const TILE_SIZE = 340;
const GROUND_DENSITY = 1.5;
/** The longest picture that every phone can hold. */
const GROUND_MAX_PX = 4096;
const PROP_DEPTH = 4;
/** In front of the characters, for someone standing behind a tree. */
const FRONT_DEPTH = 38;
const MIST_DEPTH = 56;
const MOTE_DEPTH = 57;
const VIEW_MARGIN = 70;
const REFRESH_SEC = 0.15;
/** The squad lines up just outside the fight, where trees would hide it. */
const ARENA_ROOM = 70;
/** On an island there is no room to spare. */
const ISLAND_ARENA_ROOM = -20;

interface Point {
  x: number;
  y: number;
}

interface PropView {
  prop: PlacedProp;
  image: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image | null;
  lean: number;
}

interface Drifter {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

/** The ground, plants and ruins of a stage, and what drifts through its air. Only for looks. */
export class WorldScenery {
  private readonly scene: Phaser.Scene;
  private readonly props: PropView[];
  private readonly drifters: Drifter[] = [];
  private time = 0;
  private refreshIn = 0;

  constructor(scene: Phaser.Scene, stage: StageDefinition, scenery: StageScenery, seed: number, extraZones: ReadonlyArray<Point & { radius?: number }>, terrain: readonly TerrainPatch[] = [], north: StageScenery | null = null) {
    this.scene = scene;
    const random = createSeededRng(seed);
    const { spawnPoint, camps, shrines, chests, boss, mapWidth, mapHeight } = stage;
    const { islands, tide } = stage;
    // Nobody walks from camp to camp in the sky; the bridges are the only way.
    const path = islands ? [spawnPoint] : stagePath(stage);
    const arenaRoom = islands ? ISLAND_ARENA_ROOM : ARENA_ROOM;
    const lines = islands ? bridgeLines(islands) : [];
    const onIsland = (spot: Point, kind: SceneryKind) =>
      islandAt({ ...islands!, islands: islands!.islands.map((island) => ({ ...island, rx: island.rx - 6, ry: island.ry - 6 })) }, spot) !== null &&
      lines.every((line) => distanceToPath(spot, line) >= kind.pathGap);
    const { trails } = stage;
    const border = stage.north?.untilY ?? 0;
    const offTrails = (spot: Point, kind: SceneryKind) => !kind.solid || !trails || trails.every((trail) => distanceToPath(spot, trail) >= kind.pathGap);
    const zones = [
      ...camps.map(({ x, y, aggroRadius }) => ({ x, y, radius: aggroRadius + arenaRoom })),
      { x: boss.x, y: boss.y, radius: boss.aggroRadius + arenaRoom },
      { ...spawnPoint, radius: 110 },
      ...terrain.map(({ x, y, rx }) => ({ x, y, radius: rx + 12 })),
      ...[...shrines, ...chests].map(({ x, y }) => ({ x, y, radius: 64 })),
      ...extraZones.map(({ x, y, radius = 64 }) => ({ x, y, radius })),
    ];
    const props = scatterScenery({
      allows: trails ? (spot, kind) => spot.y > border && offTrails(spot, kind) : islands ? onIsland : tide && ((spot, kind) => !kind.solid || flatAt(tide.flats.map((flat) => ({ ...flat, rx: flat.rx + 20, ry: flat.ry + 20 })), spot) === null),
      width: mapWidth,
      height: mapHeight,
      kinds: scenery.props,
      path,
      zones,
      random,
    });
    if (north) {
      props.push(
        ...scatterScenery({ allows: (spot, kind) => spot.y < border - 40 && offTrails(spot, kind), width: mapWidth, height: border, kinds: north.props, path, zones, random }),
      );
    }

    this.drawGround(stage, scenery, path, props, terrain, random, north);
    this.props = props.map((prop) => this.addProp(prop));
    this.addDrifters(scenery);
  }

  private addProp(prop: PlacedProp): PropView {
    const { kind, x, y, size } = prop;
    const glow = kind.glow
      ? this.scene.add
          .image(x, y - size * 0.35, 'fx_glow')
          .setDisplaySize(size * 3, size * 3)
          .setTint(hexColor(kind.glow))
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(PROP_DEPTH)
      : null;
    const image = this.scene.add
      .image(x, y, kind.key)
      .setOrigin(0.5, 0.92)
      .setDisplaySize(size, size)
      .setFlipX(prop.flip)
      .setDepth(PROP_DEPTH + y / 10_000);
    return { prop, image, glow, lean: 0 };
  }

  private addDrifters({ motes, mist }: StageScenery): void {
    const view = this.scene.cameras.main.worldView;
    const add = (size: number, color: string, depth: number, alpha: number, speed: number, rise: number) => {
      const image = this.scene.add
        .image(view.x + Math.random() * 540, view.y + Math.random() * 960, 'fx_glow')
        .setDisplaySize(size, size)
        .setTint(hexColor(color))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depth);
      const vx = (Math.random() - 0.5) * 2 * speed;
      this.drifters.push({ image, vx, vy: -rise + (Math.random() - 0.5) * speed, phase: Math.random() * 7, alpha });
    };
    for (let i = 0; i < mist.count; i += 1) add(420 + Math.random() * 260, mist.color, MIST_DEPTH, mist.alpha, 16, 0);
    for (let i = 0; i < motes.count; i += 1) {
      const size = motes.size[0] + Math.random() * (motes.size[1] - motes.size[0]);
      add(size * 2, motes.color, MOTE_DEPTH, 0.85, motes.speed, motes.rise);
    }
  }

  update(dtSec: number, viewer: Point): void {
    this.time += dtSec;
    const view = this.scene.cameras.main.worldView;

    this.refreshIn -= dtSec;
    const refresh = this.refreshIn <= 0;
    if (refresh) this.refreshIn = REFRESH_SEC;

    for (const item of this.props) {
      const { prop, image, glow } = item;
      if (refresh) {
        const visible =
          prop.x > view.x - VIEW_MARGIN &&
          prop.x < view.right + VIEW_MARGIN &&
          prop.y > view.y - VIEW_MARGIN &&
          prop.y - prop.size < view.bottom + VIEW_MARGIN;
        image.setVisible(visible);
        glow?.setVisible(visible);
        if (visible && prop.kind.tall) {
          const behind = viewer.y < prop.y && viewer.y > prop.y - prop.size && Math.abs(viewer.x - prop.x) < prop.size * 0.6;
          image.setDepth(behind ? FRONT_DEPTH : PROP_DEPTH + prop.y / 10_000).setAlpha(behind ? 0.5 : 1);
        }
      }
      if (!image.visible) continue;
      if (prop.kind.sway) {
        const wind = Math.sin(this.time * 1.4 + prop.x * 0.012 + prop.y * 0.007) * prop.kind.sway;
        // Grass bends away from the Commander's feet.
        const dx = prop.x - viewer.x;
        const near = prop.kind.solid ? 0 : Math.max(0, 1 - Math.hypot(dx, prop.y - viewer.y - 24) / 34);
        item.lean += ((dx < 0 ? -1 : 1) * near * 38 - item.lean) * Math.min(1, dtSec * 9);
        image.angle = wind + item.lean;
      }
      glow?.setAlpha(0.26 + Math.sin(this.time * 3 + prop.x) * 0.07);
    }

    for (const { image, vx, vy, phase, alpha } of this.drifters) {
      const reach = image.displayWidth / 2;
      image.x += (vx + Math.sin(this.time * 0.8 + phase) * 8) * dtSec;
      image.y += (vy + Math.cos(this.time * 0.6 + phase) * 6) * dtSec;
      // Leaves on one side of the screen, comes back on the other.
      if (image.x < view.x - reach) image.x = view.right + reach;
      else if (image.x > view.right + reach) image.x = view.x - reach;
      if (image.y < view.y - reach) image.y = view.bottom + reach;
      else if (image.y > view.bottom + reach) image.y = view.y - reach;
      image.setAlpha(alpha * (0.55 + 0.45 * Math.sin(this.time * 1.6 + phase * 3)));
    }
  }

  /** A worn track with ragged edges, made of many overlapping patches of dirt. */
  private paintTrack(
    ctx: CanvasRenderingContext2D,
    path: readonly Point[],
    dirt: CanvasPattern,
    colors: readonly string[],
    random: () => number,
  ): void {
    const curve = new Phaser.Curves.Path(path[0]!.x, path[0]!.y);
    for (let i = 1; i < path.length - 1; i += 1) {
      const at = path[i]!;
      const next = path[i + 1]!;
      const last = i === path.length - 2;
      curve.quadraticBezierTo(last ? next.x : (at.x + next.x) / 2, last ? next.y : (at.y + next.y) / 2, at.x, at.y);
    }
    const spots = curve.getSpacedPoints(Math.ceil(curve.getLength() / 9)).map(({ x, y }) => ({
      x: x + (random() - 0.5) * 16,
      y: y + (random() - 0.5) * 16,
      r: 21 + random() * 9,
    }));
    const [edge, , worn] = colors;
    for (const [style, grow, alpha] of [[edge, 5, 1], [dirt, 0, 1], [worn, -8, 0.1], [worn, -14, 0.1]] as const) {
      ctx.fillStyle = style ?? dirt;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (const { x, y, r } of spots) {
        ctx.moveTo(x + r + grow, y);
        ctx.ellipse(x, y, r + grow, (r + grow) * 0.86, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  /** The ground is one picture painted once, so it costs next to nothing to show. */
  private drawGround(
    { mapWidth, mapHeight, islands, tide, trails = [], north: half }: StageDefinition,
    { ground, sky }: StageScenery,
    path: readonly Point[],
    props: readonly PlacedProp[],
    terrain: readonly TerrainPatch[],
    random: () => number,
    north: StageScenery | null,
  ): void {
    if (this.scene.textures.exists(GROUND_KEY)) this.scene.textures.remove(GROUND_KEY);
    // Rendered tiles have finer detail than one pixel per world pixel can hold.
    const density = ground.tiles && getRenderScale() > 1 ? Math.min(GROUND_DENSITY, GROUND_MAX_PX / mapHeight) : 1;
    const texture = this.scene.textures.createCanvas(GROUND_KEY, mapWidth * density, mapHeight * density);
    if (!texture) return;
    const ctx = texture.getContext();
    ctx.scale(density, density);
    const tile = (key: string | undefined) => {
      if (!key || !this.scene.textures.exists(key)) return null;
      const image = this.scene.textures.get(key).getSourceImage() as HTMLCanvasElement;
      const pattern = ctx.createPattern(image, 'repeat');
      pattern?.setTransform(new DOMMatrix().scale(TILE_SIZE / image.width));
      return pattern;
    };
    const floor = tile(ground.tiles?.floor);
    const dirt = tile(ground.tiles?.path);
    if (!islands) {
      ctx.fillStyle = floor ?? ground.base;
      ctx.fillRect(0, 0, mapWidth, mapHeight);
    }

    const blob = (x: number, y: number, rx: number, ry: number, color: string, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      fade.addColorStop(0, color);
      fade.addColorStop(0.55, color);
      fade.addColorStop(1, `${color}00`);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fade;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    };

    const show = () => {
      texture.refresh();
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.scene.add.image(0, 0, GROUND_KEY).setOrigin(0, 0).setScale(1 / density).setDepth(GROUND_DEPTH);
    };
    // Shadows belong to the ground, so they are painted on it.
    const paintShadows = () => {
      for (const { kind, x, y, size } of props) {
        if (kind.solid) blob(x + size * 0.06, y, size * 0.52, size * 0.2, '#04070d', islands ? 0.38 : 0.6);
      }
      ctx.globalAlpha = 1;
    };
    if (islands) {
      const look = { rock: sky?.rock ?? ground.path, floor: floor ?? ground.base, plaza: dirt ?? ground.path[1]!, rim: '#a7e3c6', patches: ground.patches };
      paintIslands(ctx, islands, look, random);
      paintShadows();
      show();
      return;
    }

    for (let i = 0; i < 230; i += 1) {
      const rx = 40 + random() * 130;
      const color = ground.patches[i % ground.patches.length]!;
      blob(random() * mapWidth, random() * mapHeight, rx, rx * (0.45 + random() * 0.3), color, (0.4 + random() * 0.35) * (floor ? 0.5 : 1));
    }

    if (north && half) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = tile(north.ground.tiles?.floor) ?? north.ground.base;
      ctx.fillRect(0, 0, mapWidth, half.untilY);
      for (let i = 0; i < 90; i += 1) {
        const rx = 40 + random() * 130;
        blob(random() * mapWidth, random() * (half.untilY - 60), rx, rx * (0.45 + random() * 0.3), north.ground.patches[i % north.ground.patches.length]!, 0.2 + random() * 0.18);
      }
    }

    // A trodden path: a smooth curve, drawn wide and dark first.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(path[0]!.x, path[0]!.y);
      for (let i = 1; i < path.length - 1; i += 1) {
        const at = path[i]!;
        const next = path[i + 1]!;
        ctx.quadraticCurveTo(at.x, at.y, (at.x + next.x) / 2, (at.y + next.y) / 2);
      }
      ctx.lineTo(path.at(-1)!.x, path.at(-1)!.y);
    };
    if (dirt && trails.length > 0) for (const trail of trails) this.paintTrack(ctx, trail, dirt, ground.path, random);
    else if (dirt) this.paintTrack(ctx, path, dirt, ground.path, random);
    else {
      ground.path.forEach((color, i) => {
        trace();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = [70, 50, 26][i] ?? 20;
        ctx.stroke();
      });
    }

    // Pebbles and dirt specks, thickest along the path.
    ctx.fillStyle = ground.pebble;
    for (let i = 1; i < path.length && trails.length === 0; i += 1) {
      const a = path[i - 1]!;
      const b = path[i]!;
      const count = Math.hypot(b.x - a.x, b.y - a.y) / 11;
      for (let n = 0; n < count; n += 1) {
        const p = random();
        const r = 1 + random() * 2.6;
        ctx.globalAlpha = 0.25 + random() * 0.4;
        ctx.beginPath();
        ctx.ellipse(a.x + (b.x - a.x) * p + (random() - 0.5) * 74, a.y + (b.y - a.y) * p + (random() - 0.5) * 60, r * 1.3, r, 0, 0, 7);
        ctx.fill();
      }
    }

    for (const flat of tide?.flats ?? []) paintSeaBed(this.scene, ctx, flat);
    for (const kind of ['ice', 'lava']) {
      for (const patch of terrain) if (patch.kind === kind) paintPatch(this.scene, ctx, patch);
    }

    paintShadows();
    const edge = 90;
    for (const [x0, y0, x1, y1] of [
      [0, 0, edge, 0],
      [mapWidth, 0, mapWidth - edge, 0],
      [0, 0, 0, edge],
      [0, mapHeight, 0, mapHeight - edge],
    ] as const) {
      const fade = ctx.createLinearGradient(x0, y0, x1, y1);
      fade.addColorStop(0, 'rgba(5, 8, 15, 0.9)');
      fade.addColorStop(1, 'rgba(5, 8, 15, 0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, mapWidth, mapHeight);
    }
    show();
  }
}
