import type Phaser from 'phaser';
import { nearestWithin, readGesture, slowFor } from '../../core/orders';
import type { BossPart } from '../../core/types';
import { ORDERS_CONFIG, t } from '../../data';
import type { AutoUnit } from '../entities/AutoUnit';
import type { Enemy } from '../entities/Enemy';
import { say, sfx } from '../sfx';
import type { VfxSystem } from './VfxSystem';

const LINE_COLOR = 0xfde68a;
const AIMED_COLOR = 0xf87171;
const PART_RING = 18;
const BACK_COLOR = 0x7dd3fc;

interface Aim {
  unit: AutoUnit;
  pointer: Phaser.Input.Pointer;
  startX: number;
  startY: number;
  heldSec: number;
}

/** A finger that starts on a hero: drag to a foe to set the target, hold to call the hero back. */
export class OrderSystem {
  private readonly lines: Phaser.GameObjects.Graphics;
  private aim: Aim | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxSystem,
    /** Empty while nobody can take orders. */
    private readonly field: { squad: () => readonly AutoUnit[]; foes: () => readonly Enemy[]; onTap: () => void },
  ) {
    this.lines = scene.add.graphics().setDepth(68);
    scene.input.on('pointerup', this.letGo);
    scene.input.on('pointerupoutside', this.letGo);
  }

  /** Whether this touch landed on a hero, and so belongs here. */
  grab(pointer: Phaser.Input.Pointer): boolean {
    if (this.aim) return false;
    const unit = nearestWithin({ x: pointer.worldX, y: pointer.worldY }, this.field.squad(), ORDERS_CONFIG.grabRadius);
    if (!unit) return false;
    this.aim = { unit, pointer, startX: pointer.x, startY: pointer.y, heldSec: 0 };
    return true;
  }

  /** Speed of the fight, slower while aiming. */
  get scale(): number {
    return this.aim ? slowFor(this.aim.heldSec, ORDERS_CONFIG) : 1;
  }

  update(realSec: number): void {
    this.lines.clear();
    if (!this.aim) return;
    const { unit } = this.aim;
    if (!unit.alive || !this.field.squad().includes(unit)) {
      this.aim = null;
      return;
    }
    this.aim.heldSec += realSec;
    const at = this.spot(this.aim);
    if (this.dragged(this.aim) < ORDERS_CONFIG.dragPx) {
      const share = Math.min(1, this.aim.heldSec / ORDERS_CONFIG.holdSec);
      this.lines.lineStyle(4, BACK_COLOR, 0.9).beginPath().arc(unit.x, unit.y, 30, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2).strokePath();
      return;
    }
    const target = this.targetAt(at);
    const to = target?.at ?? at;
    const color = target ? AIMED_COLOR : LINE_COLOR;
    this.lines.lineStyle(9, 0x0b1220, 0.45).lineBetween(unit.x, unit.y, to.x, to.y);
    this.lines.lineStyle(4, color, 0.95).lineBetween(unit.x, unit.y, to.x, to.y);
    this.lines.strokeCircle(unit.x, unit.y, 24);
    this.lines.strokeCircle(to.x, to.y, target ? (target.part ? PART_RING : target.foe.archetype.radius + 12) : 10);
  }

  destroy(): void {
    this.scene.input.off('pointerup', this.letGo);
    this.scene.input.off('pointerupoutside', this.letGo);
    this.lines.destroy();
  }

  private readonly letGo = (pointer: Phaser.Input.Pointer): void => {
    const { aim } = this;
    if (aim?.pointer !== pointer) return;
    this.aim = null;
    const { unit } = aim;
    if (!unit.alive) return;
    const target = this.targetAt(this.spot(aim));
    const kind = readGesture({ draggedPx: this.dragged(aim), heldSec: aim.heldSec, overFoe: target !== null }, ORDERS_CONFIG);
    if (!kind) {
      if (this.dragged(aim) < ORDERS_CONFIG.dragPx) this.field.onTap();
      return;
    }
    let words = t(`order.${kind}`);
    if (kind === 'attack' && target) {
      const { foe, part, at } = target;
      unit.order = { kind, foe, ...(part && { partId: part.id }) };
      if (part) words = t(`part.${foe.archetype.id}.${part.id}`);
      this.vfx.ring(at.x, at.y, (part ? PART_RING : foe.archetype.radius) + 26, AIMED_COLOR, 420);
    } else if (kind === 'back') {
      unit.order = { kind, leftSec: ORDERS_CONFIG.backSec };
      this.vfx.ring(unit.x, unit.y, 40, BACK_COLOR, 420);
    }
    unit.callOut(words);
    sfx('tap');
    say(unit.definition.id, 'hire', unit.x);
  };

  /** A part of a boss comes before the boss it is on. */
  private targetAt(at: { x: number; y: number }): { foe: Enemy; part?: BossPart; at: { x: number; y: number } } | null {
    const parts = this.field.foes().flatMap((foe) =>
      foe.parts.map(({ part, hp }) => ({ foe, part, at: foe.partSpot(part), ...foe.partSpot(part), alive: foe.alive && hp > 0 })),
    );
    const foe = this.foeAt(at);
    return nearestWithin(at, parts, ORDERS_CONFIG.partRadius) ?? (foe && { foe, at: foe });
  }

  /** A big foe is easier to hit with a finger. */
  private foeAt(at: { x: number; y: number }): Enemy | null {
    const big = this.field.foes().find((foe) => foe.isBoss && Math.hypot(foe.x - at.x, foe.y - at.y) <= foe.archetype.radius + ORDERS_CONFIG.aimRadius / 2);
    return nearestWithin(at, this.field.foes(), ORDERS_CONFIG.aimRadius) ?? big ?? null;
  }

  /** The camera moves under a resting finger. */
  private spot({ pointer }: Aim): { x: number; y: number } {
    const { x, y } = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return { x, y };
  }

  /** In world pixels, whatever the screen's sharpness. */
  private dragged({ pointer, startX, startY }: Aim): number {
    return Math.hypot(pointer.x - startX, pointer.y - startY) / this.scene.cameras.main.zoom;
  }
}
