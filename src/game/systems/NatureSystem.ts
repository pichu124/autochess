import Phaser from 'phaser';
import { flowAt, inLane, placeSnow, shakeSnow, tickSnow, windStep } from '../../core/nature';
import type { SeaCurrent, SnowBank, WindWeight } from '../../core/types';
import { NATURE_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import type { AutoUnit } from '../entities/AutoUnit';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import { sfx } from '../sfx';
import type { VfxSystem } from './VfxSystem';

const { snow: SNOW, wind: WIND, currents: FLOW, bubbles: AIR } = NATURE_CONFIG;
const HEAP_KEY = 'nature_heap';
const BALL_KEY = 'nature_ball';
const BUBBLE_KEY = 'nature_bubble';
const FLOOR_DEPTH = 8;
const HEAP_DEPTH = 24;
const BALL_DEPTH = 40;
/** Counted as light: everyone who is not built to stand in front. */
const HEAVY_ROLES = new Set(['tank', 'melee', 'guardian', 'warrior']);

interface Point {
  x: number;
  y: number;
}

export interface NatureHost {
  scene: Phaser.Scene;
  vfx: VfxSystem;
  commander: () => Commander;
  fighters: () => readonly AutoUnit[];
  foes: () => Enemy[];
  isFighting: () => boolean;
  /** Where the fight is. */
  middle: () => Point;
  scorch: (unit: AutoUnit, damage: number) => void;
  hurt: (enemy: Enemy, damage: number) => void;
  hasten: (seconds: number) => void;
  /** The nearest spot one can stand on. */
  ground: (point: Point) => Point;
  /** 1 or -1 while a gust blows. */
  gust: () => number;
}

export interface NaturePlan {
  /** The middle of the fights below the snow. */
  snowAbove?: Point;
  hasWind: boolean;
  currents: readonly SeaCurrent[];
  hasBubbles: boolean;
}

interface Heap {
  bank: SnowBank;
  image: Phaser.GameObjects.Image;
  lane: Phaser.GameObjects.Graphics;
}

interface Bubble {
  image: Phaser.GameObjects.Image;
  left: number;
}

function drawTextures(scene: Phaser.Scene): void {
  const canvas = (key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, width, height)!;
    draw(texture.getContext());
    texture.refresh();
  };
  const disc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  canvas(HEAP_KEY, 180, 130, (ctx) => {
    // Cut off flat below, so that it lies on the ground.
    ctx.beginPath();
    ctx.rect(0, 0, 180, 116);
    ctx.clip();
    const lumps = [[34, 104, 28], [146, 104, 28], [62, 78, 34], [118, 76, 34], [90, 50, 32], [90, 100, 36]] as const;
    for (const [x, y, r] of lumps) disc(ctx, x, y, r + 5, '#23415f');
    for (const [x, y, r] of lumps) disc(ctx, x, y, r, '#9cc3e4');
    for (const [x, y, r] of lumps) disc(ctx, x - 3, y - 6, r * 0.84, '#e4f2fc');
    for (const [x, y, r] of lumps.slice(2, 5)) disc(ctx, x - 6, y - 12, r * 0.5, '#ffffff');
  });
  canvas(BALL_KEY, 64, 64, (ctx) => {
    disc(ctx, 32, 32, 30, '#23415f');
    disc(ctx, 32, 32, 26, '#a9cdea');
    disc(ctx, 28, 26, 20, '#f1f8fe');
  });
  canvas(BUBBLE_KEY, 72, 72, (ctx) => {
    const glass = ctx.createRadialGradient(30, 28, 6, 36, 36, 32);
    glass.addColorStop(0, 'rgba(220,250,255,0.15)');
    glass.addColorStop(0.75, 'rgba(125,225,240,0.28)');
    glass.addColorStop(1, 'rgba(200,250,255,0.85)');
    disc(ctx, 36, 36, 32, glass);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e6fdff';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(26, 22, 9, 5, -0.7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fill();
  });
}

/** Snow that slides, wind that pushes and water that carries: what the wild does to whoever fights in it. */
export class NatureSystem {
  private readonly heaps: Heap[];
  private bubbles: Bubble[] = [];
  private bubbleIn = 1.5;
  private readonly streaks: Array<{ dot: Phaser.GameObjects.Ellipse; current: SeaCurrent; at: number; side: number }> = [];
  private time = 0;
  private toldSnow = false;
  private toldFlow = false;
  private toldAir = false;
  private wasInFlow = false;
  /** Who slipped in this gust already. */
  private slipped = new Set<object>();
  private lastGust = 0;
  private readonly off: () => void;

  constructor(
    private readonly host: NatureHost,
    private readonly plan: NaturePlan,
  ) {
    const { scene } = host;
    drawTextures(scene);
    this.heaps = (plan.snowAbove ? placeSnow(plan.snowAbove, SNOW) : []).map((bank) => ({
      bank,
      image: scene.add.image(bank.x, bank.y, HEAP_KEY).setOrigin(0.5, 0.7).setDepth(HEAP_DEPTH),
      lane: scene.add.graphics().setDepth(FLOOR_DEPTH).setVisible(false),
    }));
    for (const { bank, lane } of this.heaps) {
      const angle = Math.atan2(bank.to.y - bank.y, bank.to.x - bank.x);
      const length = Math.hypot(bank.to.y - bank.y, bank.to.x - bank.x);
      lane.setPosition(bank.x, bank.y).setRotation(angle);
      lane.fillStyle(0xf87171, 0.22).fillRoundedRect(-SNOW.width / 2, -SNOW.width / 2, length + SNOW.width, SNOW.width, 40);
      lane.lineStyle(3, 0xfecaca, 0.9).strokeRoundedRect(-SNOW.width / 2, -SNOW.width / 2, length + SNOW.width, SNOW.width, 40);
    }
    this.drawCurrents();
    this.off = EventBus.on('fx:shake', ({ strength }) => {
      if (strength === 'heavy' && host.isFighting()) for (const heap of this.heaps) this.shake(heap, SNOW.load.heavy);
    });
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.off());
  }

  /** Something hit the ground here. */
  touch(x: number, y: number): void {
    for (const heap of this.heaps) if (Math.hypot(heap.bank.x - x, heap.bank.y - y) <= SNOW.reach) this.shake(heap, SNOW.load.element);
  }

  update(dtSec: number): void {
    this.time += dtSec;
    this.updateSnow(dtSec);
    if (this.plan.hasWind) this.blow(dtSec);
    if (this.plan.currents.length > 0) this.carry(dtSec);
    if (this.plan.hasBubbles) this.updateBubbles(dtSec);
  }

  private shake(heap: Heap, load: number): void {
    const next = shakeSnow(heap.bank, load, SNOW.warnSec);
    if (next.state === 'loose' && heap.bank.state === 'still') {
      heap.lane.setVisible(true);
      sfx('rumble', next.x);
      this.host.vfx.callout(next.x, next.y - 60, t('nature.snow'), '#e0f2fe');
    }
    heap.bank = next;
  }

  private updateSnow(dtSec: number): void {
    const lead = this.host.commander();
    for (const heap of this.heaps) {
      const near = lead.alive && Math.hypot(lead.x - heap.bank.x, lead.y - heap.bank.y) <= SNOW.reach * 0.75;
      if (near && heap.bank.state === 'still') {
        if (!this.toldSnow) {
          this.toldSnow = true;
          EventBus.emit('world:toast', { text: t('nature.snow.tip'), tone: 'info' });
        }
        if (this.host.isFighting()) this.shake(heap, SNOW.load.push * dtSec);
      }
      const before = heap.bank.state;
      heap.bank = tickSnow(heap.bank, dtSec, SNOW);
      const { bank, image } = heap;
      if (before === 'loose' && bank.state === 'gone') this.slide(heap);
      if (before === 'gone' && bank.state === 'still') {
        image.setVisible(true).setScale(0.2);
        this.host.scene.tweens.add({ targets: image, scale: 1, duration: 700, ease: 'Back.easeOut' });
      }
      const shiver = bank.state === 'loose' ? 4 : bank.load * 2.5;
      image.setPosition(bank.x + Math.sin(this.time * 47) * shiver, bank.y);
      if (bank.state === 'loose') heap.lane.setAlpha(0.55 + Math.sin(this.time * 16) * 0.35);
    }
  }

  private slide({ bank, image, lane }: Heap): void {
    const { scene, vfx, commander, fighters, foes, scorch, hurt, isFighting } = this.host;
    lane.setVisible(false);
    image.setVisible(false);
    sfx('avalanche', bank.x);
    EventBus.emit('fx:shake', { strength: 'light' });
    const angle = Math.atan2(bank.to.y - bank.y, bank.to.x - bank.x);
    for (let i = 0; i < 16; i += 1) {
      const side = (Math.random() - 0.5) * SNOW.width;
      const [ox, oy] = [-Math.sin(angle) * side, Math.cos(angle) * side];
      const size = 0.4 + Math.random() * 0.75;
      const ball = scene.add.image(bank.x + ox, bank.y + oy, BALL_KEY).setScale(size).setDepth(BALL_DEPTH);
      scene.tweens.add({
        targets: ball,
        x: bank.to.x + ox,
        y: bank.to.y + oy,
        rotation: 9,
        delay: Math.random() * 260,
        duration: SNOW.slideSec * 1000,
        ease: 'Quad.easeIn',
        onComplete: () => {
          vfx.puff(ball.x, ball.y, 70 * size, 0xe2f1fd, 480);
          ball.destroy();
        },
      });
    }
    // Everyone is hit when the snow gets to them.
    const hitAfter = (who: Point, hit: () => void) => {
      if (!inLane(bank, who, SNOW.width)) return;
      const share = Math.hypot(who.x - bank.x, who.y - bank.y) / Math.hypot(bank.to.x - bank.x, bank.to.y - bank.y);
      scene.time.delayedCall(SNOW.slideSec * 1000 * Math.sqrt(Math.min(1, share)), hit);
    };
    const push = (who: { container: Phaser.GameObjects.Container }) => {
      const to = this.host.ground({ x: who.container.x + Math.cos(angle) * SNOW.pushPx, y: who.container.y + Math.sin(angle) * SNOW.pushPx });
      scene.tweens.add({ targets: who.container, x: to.x, y: to.y, duration: 240, ease: 'Cubic.easeOut' });
    };
    const lead = commander();
    hitAfter(lead, () => lead.payHp(SNOW.commanderPct));
    if (!isFighting()) return;
    for (const unit of fighters()) hitAfter(unit, () => unit.alive && isFighting() && scorch(unit, (unit.maxHp * SNOW.unitPct) / 100));
    for (const enemy of foes()) {
      hitAfter(enemy, () => {
        if (!enemy.alive || !isFighting()) return;
        vfx.burst(enemy.x, enemy.y, [0xffffff, 0xbfdbfe], 10);
        if (!enemy.isBoss) {
          enemy.applyStun(SNOW.stunSec);
          push(enemy);
        }
        hurt(enemy, (enemy.maxHp * (enemy.isBoss ? SNOW.bossPct : SNOW.foePct)) / 100);
      });
    }
  }

  private weightOf(who: AutoUnit | Enemy): WindWeight {
    if ('isBoss' in who) return who.isBoss ? 'boss' : HEAVY_ROLES.has(who.archetype.role) ? 'heavy' : 'light';
    return who.effectiveStats.range > 100 ? 'light' : 'heavy';
  }

  /** A gust shoves the fighters along; whoever loses the ground under their feet is hurt once and set back. */
  private blow(dtSec: number): void {
    const { commander, fighters, foes, isFighting, ground, gust, scorch, hurt, vfx } = this.host;
    const now = gust();
    if (now !== this.lastGust) {
      this.lastGust = now;
      this.slipped = new Set();
    }
    if (now === 0) return;
    const lead = commander();
    const next = ground({ x: lead.x + now * WIND.commanderPx * dtSec, y: lead.y });
    lead.container.setPosition(next.x, next.y);
    if (!isFighting()) return;
    for (const who of [...fighters(), ...foes()]) {
      if (!who.alive) continue;
      const aim = { x: who.x + windStep(now, this.weightOf(who), dtSec, WIND), y: who.y };
      const firm = ground(aim);
      const isOver = Math.abs(ground({ x: aim.x + now * WIND.edgePx, y: aim.y }).x - (aim.x + now * WIND.edgePx)) > 1;
      if (!isOver || this.slipped.has(who)) {
        who.container.setPosition(firm.x, firm.y);
        continue;
      }
      this.slipped.add(who);
      const back = ground({ x: firm.x - now * WIND.backPx, y: firm.y });
      vfx.callout(who.x, who.y - 30, t('nature.slip'), '#e0f2fe');
      vfx.burst(who.x, who.y, [0xffffff, 0xbae6fd], 8);
      this.host.scene.tweens.add({ targets: who.container, x: back.x, y: back.y, duration: 380, ease: 'Back.easeOut' });
      if (!('isBoss' in who)) scorch(who, (who.maxHp * WIND.unitPct) / 100);
      else if (!who.isBoss) {
        who.applyStun(WIND.stunSec);
        hurt(who, (who.maxHp * WIND.foePct) / 100);
      }
    }
  }

  private drawCurrents(): void {
    const { scene } = this.host;
    for (const current of this.plan.currents) {
      const { x, y, angle } = current;
      const band = scene.add.graphics().setPosition(x, y).setRotation(angle).setDepth(FLOOR_DEPTH);
      for (const [share, alpha] of [[1, 0.2], [0.8, 0.18], [0.55, 0.18]] as const) band.fillStyle(0x38b6d2, alpha).fillEllipse(0, 0, FLOW.length * share, FLOW.width * share);
      for (let i = 0; i < 9; i += 1) {
        const dot = scene.add.ellipse(x, y, 30, 5, 0xe6fdff, 0.8).setRotation(angle).setDepth(FLOOR_DEPTH + 0.1);
        this.streaks.push({ dot, current, at: i / 9, side: ((i * 0.37) % 1) - 0.5 });
      }
    }
  }

  private carry(dtSec: number): void {
    const { currents } = this.plan;
    for (const streak of this.streaks) {
      streak.at = (streak.at + (FLOW.pxPerSec * 1.4 * dtSec) / FLOW.length) % 1;
      const { x, y, angle } = streak.current;
      const along = (streak.at - 0.5) * FLOW.length * 0.92;
      const side = streak.side * FLOW.width * Math.sqrt(Math.max(0, 1 - (along / (FLOW.length / 2)) ** 2));
      streak.dot.setPosition(x + Math.cos(angle) * along - Math.sin(angle) * side, y + Math.sin(angle) * along + Math.cos(angle) * side).setAlpha(0.8 * Math.sin(streak.at * Math.PI));
    }
    const { commander, fighters, foes, isFighting, ground } = this.host;
    const move = (who: { x: number; y: number; container: Phaser.GameObjects.Container }, share: number): boolean => {
      const flow = flowAt(currents, who, FLOW);
      if (flow.x === 0 && flow.y === 0) return false;
      const to = ground({ x: who.x + flow.x * share * dtSec, y: who.y + flow.y * share * dtSec });
      who.container.setPosition(to.x, to.y);
      return true;
    };
    const isIn = move(commander(), 1);
    if (isIn && !this.wasInFlow) {
      sfx('splash');
      if (!this.toldFlow) EventBus.emit('world:toast', { text: t('nature.flow.tip'), tone: 'info' });
      this.toldFlow = true;
    }
    this.wasInFlow = isIn;
    if (!isFighting()) return;
    for (const who of [...fighters(), ...foes()]) if (who.alive) move(who, { light: 1, heavy: FLOW.heavyShare, boss: FLOW.bossShare }[this.weightOf(who)]);
  }

  private updateBubbles(dtSec: number): void {
    const { scene, isFighting, middle, commander, fighters, foes, vfx, hasten } = this.host;
    if (isFighting()) {
      this.bubbleIn -= dtSec;
      if (this.bubbleIn <= 0 && this.bubbles.length < AIR.most) {
        this.bubbleIn = AIR.everySec;
        const centre = middle();
        const angle = Math.random() * Math.PI * 2;
        const far = Math.sqrt(Math.random()) * AIR.within;
        const image = scene.add.image(centre.x + Math.cos(angle) * far, centre.y + Math.sin(angle) * far + 30, BUBBLE_KEY).setDepth(BALL_DEPTH).setScale(0);
        scene.tweens.add({ targets: image, scale: (AIR.radius * 2) / 64, duration: 320, ease: 'Back.easeOut' });
        this.bubbles.push({ image, left: AIR.lifeSec });
        if (!this.toldAir) EventBus.emit('world:toast', { text: t('nature.bubble.tip'), tone: 'info' });
        this.toldAir = true;
      }
    }
    const pop = (bubble: Bubble) => {
      bubble.left = 0;
      vfx.ring(bubble.image.x, bubble.image.y, AIR.radius * 1.8, 0xcffafe, 280);
      sfx('bubble', bubble.image.x);
    };
    for (const bubble of this.bubbles) {
      const { image } = bubble;
      bubble.left -= dtSec;
      if (!isFighting()) bubble.left = 0;
      const flow = flowAt(this.plan.currents, image, FLOW);
      image.setPosition(image.x + (flow.x + Math.sin(this.time * 2.3 + image.y) * 9) * dtSec, image.y + (flow.y - AIR.risePxPerSec) * dtSec);
      if (bubble.left <= 0) continue;
      const touches = (who: Point, room: number) => Math.hypot(who.x - image.x, who.y - image.y) <= AIR.radius + room;
      const lead = commander();
      if (lead.alive && touches(lead, 14)) {
        pop(bubble);
        lead.heal((lead.maxHp * AIR.healPct) / 100);
        hasten(AIR.hastenSec);
        continue;
      }
      const foe = foes().find((enemy) => !enemy.isBoss && enemy.stunRemainingSec <= 0 && touches(enemy, enemy.archetype.radius * 0.5));
      if (foe) {
        pop(bubble);
        foe.applyStun(AIR.trapSec);
        this.trap(foe);
        continue;
      }
      const unit = fighters().find((friend) => friend.alive && touches(friend, 8));
      if (unit) {
        pop(bubble);
        unit.gainMana(AIR.unitMana);
      }
    }
    this.bubbles = this.bubbles.filter(({ image, left }) => {
      if (left <= 0) image.destroy();
      return left > 0;
    });
  }

  /** The bubble closes around a foe, who can only wait for it to burst. */
  private trap(foe: Enemy): void {
    const { scene } = this.host;
    const cage = scene.add.image(0, 0, BUBBLE_KEY).setScale((foe.archetype.radius * 3.2) / 64);
    foe.container.add(cage);
    scene.tweens.add({ targets: cage, scale: cage.scale * 1.08, yoyo: true, repeat: -1, duration: 300 });
    scene.time.delayedCall(AIR.trapSec * 1000, () => cage.destroy());
  }
}
