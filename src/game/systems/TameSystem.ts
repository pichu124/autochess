import Phaser from 'phaser';
import { type Facing, turnToward } from '../../core/facing';
import { pullToward } from '../../core/tide';
import type { EnemyArchetype } from '../../core/types';
import { ENEMY_MAP, TAME_CONFIG, t } from '../../data';
import { CharacterRig } from '../entities/CharacterRig';
import { TEXT_RESOLUTION } from '../renderScale';

const DEPTH = 27;
/** Where the tamed one walks, seen from the Commander. */
const HEEL = { x: -48, y: 20 };
const FAR_BEHIND_PX = 700;
const RING = 0x86efac;

interface Figure {
  archetype: EnemyArchetype;
  view: Phaser.GameObjects.Container;
  rig: CharacterRig;
}

/** The foe that stays behind after a camp, and the one that already follows. */
export class TameSystem {
  private readonly scene: Phaser.Scene;
  private readonly commander: () => { x: number; y: number };
  private readonly onTamed: (archetypeId: string) => void;
  private offered: (Figure & { sign: Phaser.GameObjects.Text; ring: Phaser.GameObjects.Graphics; heldSec: number }) | null = null;
  private follower: Figure | null = null;
  private facing: Facing = 1;

  constructor(scene: Phaser.Scene, commander: () => { x: number; y: number }, onTamed: (archetypeId: string) => void) {
    this.scene = scene;
    this.commander = commander;
    this.onTamed = onTamed;
  }

  private figure(archetypeId: string, x: number, y: number): Figure | null {
    const archetype = ENEMY_MAP[archetypeId];
    if (!archetype) return null;
    const { size } = TAME_CONFIG;
    const rig = new CharacterRig(this.scene, archetype.textureKey ?? `enemy_${archetype.id}`, size);
    const shadow = this.scene.add.ellipse(0, size * 0.42, size * 0.7, 10, 0x000000, 0.35);
    return { archetype, rig, view: this.scene.add.container(x, y, [shadow, rig.view]).setDepth(DEPTH) };
  }

  /** It sits where its camp was, until the player comes close or another one takes its place. */
  offer(archetypeId: string, x: number, y: number): void {
    this.withdraw();
    const figure = this.figure(archetypeId, x, y);
    if (!figure) return;
    const ring = this.scene.add.graphics().setPosition(x, y).setDepth(DEPTH - 2);
    const sign = this.scene.add
      .text(x, y - TAME_CONFIG.size * 0.9, t('tame.offer', { name: t(figure.archetype.nameKey) }), {
        fontFamily: 'Be Vietnam Pro, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        align: 'center',
        color: '#bbf7d0',
        stroke: '#052e16',
        strokeThickness: 3,
        resolution: TEXT_RESOLUTION,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH + 10);
    this.offered = { ...figure, ring, sign, heldSec: 0 };
  }

  private withdraw(): void {
    this.offered?.view.destroy();
    this.offered?.ring.destroy();
    this.offered?.sign.destroy();
    this.offered = null;
  }

  follow(archetypeId: string): void {
    this.follower?.view.destroy();
    const { x, y } = this.commander();
    this.follower = this.figure(archetypeId, x + HEEL.x, y + HEEL.y);
  }

  /** While others fight, its place is taken by the fighter in the arena. */
  update(dtSec: number, isFighting: boolean): void {
    this.follower?.view.setVisible(!isFighting);
    if (isFighting) return;
    this.walk(dtSec);
    if (!this.offered) return;
    const { offered } = this;
    const { reach, holdSec } = TAME_CONFIG;
    const { x, y } = this.commander();
    const isNear = Math.hypot(offered.view.x - x, offered.view.y - y) <= reach;
    offered.heldSec = isNear ? offered.heldSec + dtSec : Math.max(0, offered.heldSec - dtSec);
    offered.ring
      .clear()
      .lineStyle(3, RING, 0.35)
      .strokeCircle(0, 0, reach)
      .lineStyle(5, RING, 1)
      .beginPath()
      .arc(0, 0, reach, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, offered.heldSec / holdSec))
      .strokePath();
    if (offered.heldSec < holdSec) return;
    const { id } = offered.archetype;
    this.withdraw();
    this.follow(id);
    this.follower?.rig.play('cheer');
    this.onTamed(id);
  }

  private walk(dtSec: number): void {
    if (!this.follower) return;
    const { view, rig } = this.follower;
    const commander = this.commander();
    const goal = { x: commander.x + HEEL.x, y: commander.y + HEEL.y };
    const away = Math.hypot(goal.x - view.x, goal.y - view.y);
    if (away > FAR_BEHIND_PX) view.setPosition(goal.x, goal.y);
    else view.copyPosition(pullToward(view, goal, 260 * Math.min(2, away / 60), dtSec));
    this.facing = turnToward(this.facing, commander.x - view.x, 4);
    rig.face(this.facing);
  }
}
