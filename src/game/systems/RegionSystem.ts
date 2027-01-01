import Phaser from 'phaser';
import { edgePoint } from '../../core/landmarks';
import { closedWalls, nextGoal, openFinds, questStatus, stepAround, talkAbout, wayTo } from '../../core/region';
import type { RegionConfig, RegionFind, RegionProgress, RegionQuest, RegionWall, RunState } from '../../core/types';
import { LANDMARK_CONFIG, t } from '../../data';
import { hexColor, type VfxSystem } from './VfxSystem';
import { worldText } from '../worldText';

const PROP_DEPTH = 4;
/** Above the fog, like the other guides. */
const GUIDE_DEPTH = 63;
const VILLAGER_PX = 82;
const GOLD = 0xfcd34d;
/** Leaves a talk or a cave mouth alone until the Commander has walked off. */
const LEAVE_PX = 34;

interface Point {
  x: number;
  y: number;
}

interface Host {
  scene: Phaser.Scene;
  vfx: VfxSystem;
  commander: () => Point;
  run: () => RunState;
  isExplored: (x: number, y: number) => boolean;
  onTalk: (villagerId: string, quest: RegionQuest | null) => void;
  onFind: (find: RegionFind) => void;
  onWarp: (to: Point) => void;
}

/** What only a region has: a village, walls with gates, things to find and the way to the next goal. */
export class RegionSystem {
  private readonly villagers = new Map<string, { image: Phaser.GameObjects.Image; name: Phaser.GameObjects.Text; mark: Phaser.GameObjects.Text }>();
  private readonly finds = new Map<string, Phaser.GameObjects.GameObject[]>();
  private readonly gates = new Map<string, Phaser.GameObjects.Image>();
  private readonly shadows = new WeakMap<Phaser.GameObjects.Image, Phaser.GameObjects.Ellipse>();
  private readonly houseWalls: RegionWall[];
  private readonly star: Phaser.GameObjects.Text;
  private walls: RegionWall[] = [];
  private region: RegionProgress;
  private time = 0;
  /** Where the Commander last talked or came out of a cave. */
  private leaving: Point | null = null;
  private told = 0;

  constructor(private readonly host: Host, private readonly config: RegionConfig) {
    const { scene } = host;
    this.region = host.run().region!;
    this.houseWalls = this.config.houses.map(({ x, y, size }, i) => ({ id: `house_${i}`, x: x - size * 0.34, y: y - size * 0.3, w: size * 0.68, h: size * 0.28 }));
    for (const { x, y, w, h } of this.config.rooms) scene.add.rectangle(x, y, w, h, 0x05080f, 0.5).setOrigin(0, 0).setDepth(1);
    for (const { x, y, size, flip } of this.config.houses) this.stand(this.config.art.house, x, y, size).setFlipX(flip === true);
    for (const wall of this.config.walls) if (!wall.art) this.buildCliff(wall);
    for (const { id, x, y } of this.config.warps) {
      this.tinted(this.stand('region_cave', x, y + 22, 128)).setDepth(PROP_DEPTH - 0.5 + y / 10_000);
      this.label(x, y - 96, t(id.endsWith('_in') ? 'region.enter' : 'region.leave'), '#fde68a');
    }
    for (const { id, x, y, size = VILLAGER_PX } of this.config.villagers) {
      const image = this.stand(`region_${id}`, x, y + 6, size);
      const name = this.label(x, y - size - 2, t(`region.who.${id}`), '#e2e8f0');
      const mark = this.label(x, y - size - 24, '!', '#fcd34d', 26);
      this.villagers.set(id, { image, name, mark });
    }
    for (const find of openFinds(this.config, this.region)) this.placeFind(find);
    this.star = this.label(0, 0, '➤', '#fcd34d', 30).setDepth(GUIDE_DEPTH);
    this.refresh(true);
  }

  private stand(key: string, x: number, y: number, size: number): Phaser.GameObjects.Image {
    const shadow = this.host.scene.add.ellipse(x, y - 4, size * 0.7, size * 0.2, 0x04070d, 0.4).setDepth(PROP_DEPTH - 0.6);
    const image = this.host.scene.add.image(x, y, key).setOrigin(0.5, 0.97);
    image.once(Phaser.GameObjects.Events.DESTROY, () => shadow.destroy());
    this.shadows.set(image, shadow);
    return image.setScale(size / Math.max(image.width, image.height)).setDepth(PROP_DEPTH + y / 10_000);
  }

  /** Gates and caves are the same picture everywhere; each region gives them its colour. */
  private tinted(image: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    const { tint } = this.config.art;
    return tint ? image.setTint(hexColor(tint)) : image;
  }

  private label(x: number, y: number, words: string, color: string, size = 12): Phaser.GameObjects.Text {
    return this.host.scene.add
      .text(x, y, words, worldText(size, color))
      .setOrigin(0.5)
      .setDepth(41);
  }

  /** A row of rocks as long as the wall. */
  private buildCliff({ x, y, w, h }: RegionWall): void {
    const isWide = w >= h;
    const [length, across] = isWide ? [w, h] : [h, w];
    const size = across * 1.75;
    const count = Math.max(1, Math.round(length / (across * 0.95)));
    for (let i = 0; i < count; i += 1) {
      const along = ((i + 0.5) / count) * length;
      const [cx, foot] = isWide ? [x + along, y + h] : [x + w / 2, y + along + across * 0.5];
      const image = this.host.scene.add.image(cx, foot, this.config.art.cliff).setOrigin(0.5, 0.9).setFlipX(i % 2 === 1);
      image.setScale((size * (1 + ((i * 7) % 3) * 0.06)) / Math.max(image.width, image.height)).setDepth(PROP_DEPTH + foot / 10_000);
    }
  }

  private placeFind({ id, x, y, art }: RegionFind): void {
    const { scene } = this.host;
    const glow = scene.add.image(x, y - 14, 'fx_glow').setDisplaySize(130, 130).setTint(GOLD).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.45).setDepth(PROP_DEPTH);
    const image = this.stand(art, x, y, id === 'child' ? 58 : 50);
    this.finds.set(id, [glow, image]);
  }

  get canTalk(): boolean {
    return this.leaving === null;
  }

  /** Nobody speaks again until the Commander has walked away. */
  leave(): void {
    const { x, y } = this.host.commander();
    this.leaving = { x, y };
  }

  hold(from: Point, to: Point): Point {
    const shut = this.walls.find((wall) => wall.opensWith && to.x > wall.x - 30 && to.x < wall.x + wall.w + 30 && Math.abs(to.y - wall.y - wall.h / 2) < wall.h / 2 + 30);
    if (shut && this.told <= 0) {
      this.told = 5;
      this.onShutGate(shut.id);
    }
    return stepAround(from, to, this.walls, this.config.body);
  }

  onShutGate: (wallId: string) => void = () => undefined;

  /** Shows what has changed: opened gates, taken things, who has something to say. */
  refresh(isFirst = false): void {
    const { scene, vfx } = this.host;
    const run = this.host.run();
    this.region = run.region!;
    const shut = closedWalls(this.config, this.region);
    this.walls = [...shut, ...this.houseWalls];
    for (const wall of this.config.walls) {
      if (!wall.art) continue;
      const [x, foot] = [wall.x + wall.w / 2, wall.y + wall.h + 24];
      const gate = this.gates.get(wall.id);
      if (shut.includes(wall) && !gate) this.gates.set(wall.id, this.tinted(this.stand(wall.art, x, foot, wall.w * 1.25)));
      else if (!shut.includes(wall) && gate) {
        this.gates.delete(wall.id);
        scene.tweens.add({ targets: gate, alpha: 0, scaleY: 0, duration: 900, ease: 'Cubic.easeIn', onComplete: () => gate.destroy() });
        vfx.rise(x, foot, wall.w / 2, [0xfcd34d, 0xe2e8f0, 0x94a3b8], 26);
      }
    }
    const left = new Set(openFinds(this.config, this.region).map(({ id }) => id));
    for (const [id, parts] of this.finds) {
      if (left.has(id)) continue;
      this.finds.delete(id);
      for (const part of parts) part.destroy();
    }
    for (const { id, needsFind } of this.config.villagers) {
      const { image, name, mark } = this.villagers.get(id)!;
      const isHere = !needsFind || !left.has(needsFind);
      for (const part of [image, name]) part.setVisible(isHere);
      this.shadows.get(image)?.setVisible(isHere);
      const quest = isHere ? talkAbout(this.config, id, this.region, run.clearedCampIds) : null;
      const status = quest && questStatus(quest, this.region, run.clearedCampIds);
      mark.setVisible(status === 'offer' || status === 'ready').setText(status === 'ready' ? '?' : '!');
    }
    if (isFirst) this.leave();
  }

  update(dtSec: number, isFighting: boolean): void {
    this.time += dtSec;
    this.told -= dtSec;
    const at = this.host.commander();
    for (const { image, mark } of this.villagers.values()) {
      image.setAngle(Math.sin(this.time * 1.6 + image.x) * 1.6);
      mark.setScale(1 + Math.sin(this.time * 4) * 0.12);
    }
    this.pointTheWay(at, isFighting);
    if (isFighting) return;
    const near = ({ x, y }: Point, px: number) => Math.hypot(x - at.x, y - at.y) < px;
    for (const find of openFinds(this.config, this.region)) if (near(find, this.config.checkPx)) this.host.onFind(find);
    if (this.leaving && !near(this.leaving, LEAVE_PX) && !this.config.warps.some((warp) => near(warp, this.config.checkPx)) && !this.config.villagers.some((one) => near(one, this.config.talkPx))) this.leaving = null;
    if (this.leaving) return;
    const warp = this.config.warps.find((one) => near(one, this.config.checkPx));
    if (warp) {
      this.host.onWarp(warp.to);
      this.leave();
      return;
    }
    const villager = this.config.villagers.find((one) => near(one, this.config.talkPx) && this.villagers.get(one.id)!.image.visible);
    if (villager) this.host.onTalk(villager.id, talkAbout(this.config, villager.id, this.region, this.host.run().clearedCampIds));
  }

  /** An arrow at the edge of the view, or above the goal once it can be seen. */
  private pointTheWay(from: Point, isFighting: boolean): void {
    const goal = isFighting ? null : nextGoal(this.config, this.config.stage, this.region, this.host.run().clearedCampIds, from);
    this.star.setVisible(goal !== null);
    if (!goal) return;
    const way = wayTo(this.config, this.region, from, goal);
    const { worldView } = this.host.scene.cameras.main;
    const edge = edgePoint(worldView, LANDMARK_CONFIG.edgeInset, way);
    const bob = Math.sin(this.time * 5) * 4;
    if (edge) {
      const angle = Math.atan2(way.y - edge.y, way.x - edge.x);
      this.star.setPosition(edge.x + Math.cos(angle) * bob, edge.y + Math.sin(angle) * bob).setRotation(angle);
    } else {
      const isMarked = this.config.villagers.some(({ x, y, id }) => x === way.x && y === way.y && this.host.isExplored(way.x, way.y) && this.villagers.get(id)!.image.visible);
      this.star.setVisible(!isMarked).setPosition(way.x, way.y - 78 + bob).setRotation(Math.PI / 2);
    }
  }
}
