import Phaser from 'phaser';
import { blockHit, nearestWithin } from '../../core/pets';
import { pullToward } from '../../core/tide';
import type { PetTalent } from '../../core/types';
import { PET_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { turnToward, type Facing } from '../../core/facing';
import { CharacterRig } from '../entities/CharacterRig';
import type { Commander } from '../entities/Commander';
import type { LootDrop } from '../entities/LootDrop';

const DEPTH = 34;
const ARROW_DEPTH = 36;
/** Where it walks, seen from the Commander. */
const HEEL = { x: 46, y: 12 };
const GRAB_PX = 16;
const SHOW_BLOCK_SEC = 0.7;

export interface PetHost {
  commander: () => Commander;
  drops: () => readonly LootDrop[];
  /** Chests nobody has opened yet. */
  chests: () => ReadonlyArray<{ x: number; y: number }>;
  light: (x: number, y: number) => void;
}

/** The pet that came along: it walks at heel and does the one thing it is good at. */
export class PetSystem {
  readonly container: Phaser.GameObjects.Container;
  private readonly rig: CharacterRig;
  private readonly arrow: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private readonly host: PetHost;
  private readonly talent: PetTalent;
  private readonly value: number;
  private carried: LootDrop | null = null;
  private facing: Facing = 1;
  private hasBlock = true;
  private blockShownSec = 0;
  private readonly shown = new Set<object>();

  constructor(scene: Phaser.Scene, { id, talent, value }: { id: string; talent: PetTalent; value: number }, host: PetHost) {
    this.scene = scene;
    this.host = host;
    this.talent = talent;
    this.value = value;
    const { x, y } = host.commander();
    this.rig = new CharacterRig(scene, `ally_${id}`, PET_CONFIG.size);
    const shadow = scene.add.ellipse(0, PET_CONFIG.size * 0.42, PET_CONFIG.size * 0.7, 9, 0x000000, 0.35);
    this.container = scene.add.container(x + HEEL.x, y + HEEL.y, [shadow, this.rig.view]).setDepth(DEPTH);
    this.arrow = scene.add.image(x, y, 'fx_arrow').setDisplaySize(58, 22).setTint(0xffe27a).setDepth(ARROW_DEPTH).setVisible(false);
  }

  /** Rested again for the next fight. */
  fightStarted(): void {
    this.hasBlock = true;
    this.carried = null;
  }

  /** What is left of a blow for the Commander. */
  guard(damage: number): number {
    if (this.talent !== 'guard' || !this.hasBlock) return damage;
    const { container } = this.host.commander();
    const left = blockHit(damage, this.host.commander().maxHp, this.value, PET_CONFIG);
    if (left === null) return damage;
    this.hasBlock = false;
    this.blockShownSec = SHOW_BLOCK_SEC;
    this.container.setPosition(container.x + 30, container.y + 2);
    this.rig.play('command');
    const flash = this.scene.add.image(container.x, container.y, 'fx_shield').setDisplaySize(70, 70).setTint(0x9ff3e0).setDepth(ARROW_DEPTH);
    this.scene.tweens.add({ targets: flash, scale: flash.scale * 1.5, alpha: 0, duration: 520, onComplete: () => flash.destroy() });
    EventBus.emit('world:toast', { text: t('pet.blocked'), tone: 'info' });
    return left;
  }

  update(dtSec: number, isFighting: boolean): void {
    const { commander: owner, drops, chests, light } = this.host;
    const commander = owner();
    const { container } = this;
    this.arrow.setVisible(false);
    if (this.blockShownSec > 0) {
      this.blockShownSec -= dtSec;
      return;
    }

    let goal = { x: commander.x + HEEL.x, y: commander.y + HEEL.y };
    let face: { x: number } = commander;
    if (this.talent === 'fetch' && !isFighting) {
      const at = this.fetch(commander, drops());
      if (at) face = goal = at;
    }
    if (this.talent === 'scout' && !isFighting) {
      const chest = nearestWithin(commander, chests(), this.value);
      if (chest) {
        face = chest;
        this.pointAt(chest, commander);
        if (!this.shown.has(chest) && Math.hypot(chest.x - commander.x, chest.y - commander.y) < PET_CONFIG.digRadius) {
          this.shown.add(chest);
          light(chest.x, chest.y);
        }
      }
    }

    const away = Math.hypot(goal.x - container.x, goal.y - container.y);
    // Far behind, it runs; after a jump across the map it is simply there.
    if (away > 700) container.setPosition(goal.x, goal.y);
    else container.copyPosition(pullToward(container, goal, PET_CONFIG.speed * (goal === face ? 1 : Math.min(2, away / 60)), dtSec));
    this.facing = turnToward(this.facing, face.x - container.x, 4);
    this.rig.face(this.facing);
    this.carried?.container.setPosition(container.x, container.y - PET_CONFIG.size * 0.7);
  }

  /** Where it has to go for loot that lies out of the Commander's reach. */
  private fetch(commander: Commander, drops: readonly LootDrop[]): { x: number; y: number } | null {
    const { container } = this;
    const reach = commander.magnetRadius;
    if (this.carried) {
      const { x, y } = this.carried.container;
      const isBack = this.carried.isPickedUp || !drops.includes(this.carried) || Math.hypot(x - commander.x, y - commander.y) < reach * 0.8;
      if (isBack) this.carried = null;
      else return { x: commander.x, y: commander.y };
    }
    const far = drops.filter((drop) => Math.hypot(drop.container.x - commander.x, drop.container.y - commander.y) > reach);
    const spots = far.map((drop) => ({ drop, x: drop.container.x, y: drop.container.y }));
    const wanted = nearestWithin(container, spots.filter((spot) => nearestWithin(commander, [spot], this.value)), Infinity);
    if (!wanted) return null;
    if (Math.hypot(wanted.x - container.x, wanted.y - container.y) < GRAB_PX) {
      this.carried = wanted.drop;
      this.rig.play('command');
    }
    return wanted;
  }

  private pointAt(chest: { x: number; y: number }, from: { x: number; y: number }): void {
    const angle = Math.atan2(chest.y - from.y, chest.x - from.x);
    const bob = 74 + Math.sin(this.scene.time.now / 160) * 4;
    this.arrow
      .setVisible(Math.hypot(chest.x - from.x, chest.y - from.y) > 110)
      .setPosition(from.x + Math.cos(angle) * bob, from.y + Math.sin(angle) * bob)
      .setRotation(angle);
  }
}
