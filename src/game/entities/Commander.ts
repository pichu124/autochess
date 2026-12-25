import Phaser from 'phaser';
import { computeMitigatedDamage } from '../../core/combat';
import { COMMANDER_BASE_STATS, t } from '../../data';
import type { InputVector } from '../systems/VirtualJoystick';

export class Commander {
  readonly container: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly magnetRing: Phaser.GameObjects.Arc;
  private readonly scene: Phaser.Scene;

  hp: number;
  readonly maxHp: number;
  readonly def: number;
  readonly moveSpeed: number;
  readonly baseMagnetRadius: number;
  magnetRadius: number;
  alive = true;
  private walkTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.maxHp = COMMANDER_BASE_STATS.hp;
    this.hp = COMMANDER_BASE_STATS.hp;
    this.def = COMMANDER_BASE_STATS.def;
    this.moveSpeed = COMMANDER_BASE_STATS.moveSpeed;
    this.baseMagnetRadius = COMMANDER_BASE_STATS.magnetRadius;
    this.magnetRadius = COMMANDER_BASE_STATS.magnetRadius;

    const shadow = scene.add.ellipse(0, 18, 34, 14, 0x000000, 0.35);
    this.magnetRing = scene.add.circle(0, 0, this.magnetRadius, 0xfacc15, 0.03);
    this.magnetRing.setStrokeStyle(1, 0xfacc15, 0.16);

    this.sprite = scene.add.image(0, 0, 'commander').setDisplaySize(48, 48);

    const hpBg = scene.add.rectangle(0, -30, 46, 6, 0x0f172a, 0.9);
    hpBg.setStrokeStyle(1, 0x334155, 1);
    this.hpFill = scene.add.rectangle(-22, -30, 44, 4, 0x22c55e, 1).setOrigin(0, 0.5);

    this.container = scene.add
      .container(x, y, [shadow, this.magnetRing, this.sprite, hpBg, this.hpFill])
      .setDepth(35);
    this.updateHpBar();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  update(dtSec: number, input: InputVector, worldWidth: number, worldHeight: number): void {
    if (!this.alive) return;
    const moving = Math.hypot(input.x, input.y) > 0.05;
    if (moving) {
      const margin = 28;
      this.container.x = Phaser.Math.Clamp(
        this.container.x + input.x * this.moveSpeed * dtSec,
        margin,
        worldWidth - margin,
      );
      this.container.y = Phaser.Math.Clamp(
        this.container.y + input.y * this.moveSpeed * dtSec,
        margin,
        worldHeight - margin,
      );
      this.walkTimer += dtSec * 12;
      this.sprite.y = Math.sin(this.walkTimer) * 2.5;
      this.sprite.rotation = Math.atan2(input.y, input.x) + Math.PI / 2;
    } else {
      this.sprite.y = Phaser.Math.Linear(this.sprite.y, 0, 0.2);
    }
  }

  setMagnetBoost(radiusOverride: number | null): void {
    this.magnetRadius = radiusOverride ?? this.baseMagnetRadius;
    const scale = this.magnetRadius / Math.max(1, this.baseMagnetRadius);
    this.magnetRing.setScale(scale);
    if (radiusOverride !== null) {
      this.magnetRing.setFillStyle(0x38bdf8, 0.12);
      this.magnetRing.setStrokeStyle(2, 0x38bdf8, 0.72);
    } else {
      this.magnetRing.setFillStyle(0xfacc15, 0.03);
      this.magnetRing.setStrokeStyle(1, 0xfacc15, 0.16);
    }
  }

  takeDamage(rawAmount: number, isCrit = false): number {
    if (!this.alive) return 0;
    const dealt = computeMitigatedDamage(rawAmount, this.def, 0);
    this.hp = Math.max(0, this.hp - dealt);
    this.updateHpBar();
    this.spawnFloatingText(isCrit ? `-${dealt}!` : `-${dealt}`, '#f87171', isCrit ? 16 : 13);

    this.sprite.setTint(0xf87171);
    this.scene.time.delayedCall(90, () => {
      if (this.alive) this.sprite.clearTint();
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.container.setAlpha(0.45);
    }
    return dealt;
  }

  heal(amount: number): number {
    if (!this.alive) return 0;
    const actual = Math.max(0, Math.min(this.maxHp - this.hp, Math.round(amount)));
    this.hp += actual;
    this.updateHpBar();
    this.spawnFloatingText(`+${actual > 0 ? actual : Math.round(amount)}`, '#4ade80', 14);
    return actual;
  }

  showDodgeText(): void {
    if (!this.alive) return;
    this.spawnFloatingText(t('combat.dodge'), '#38bdf8', 13);
  }

  private spawnFloatingText(text: string, color: string, sizePx: number): void {
    const label = this.scene.add
      .text(this.container.x, this.container.y - 36, text, {
        fontSize: `${sizePx}px`,
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(92);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 34,
      alpha: 0,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = 44 * pct;
  }

  destroy(): void {
    this.container.destroy();
  }
}
