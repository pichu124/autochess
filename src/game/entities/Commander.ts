import Phaser from 'phaser';
import { COMMANDER_BASE_STATS } from '../../data';
import type { InputVector } from '../systems/VirtualJoystick';

export class Commander {
  readonly container: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly scene: Phaser.Scene;

  hp: number;
  readonly maxHp: number;
  readonly moveSpeed: number;
  readonly magnetRadius: number;
  private walkTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.maxHp = COMMANDER_BASE_STATS.hp;
    this.hp = COMMANDER_BASE_STATS.hp;
    this.moveSpeed = COMMANDER_BASE_STATS.moveSpeed;
    this.magnetRadius = COMMANDER_BASE_STATS.magnetRadius;

    const shadow = scene.add.ellipse(0, 18, 34, 14, 0x000000, 0.35);
    const magnetRing = scene.add.circle(0, 0, this.magnetRadius, 0xfacc15, 0.03);
    magnetRing.setStrokeStyle(1, 0xfacc15, 0.16);

    this.sprite = scene.add.image(0, 0, 'commander').setDisplaySize(48, 48);

    const hpBg = scene.add.rectangle(0, -30, 46, 6, 0x0f172a, 0.9);
    hpBg.setStrokeStyle(1, 0x334155, 1);
    this.hpFill = scene.add.rectangle(-22, -30, 44, 4, 0x22c55e, 1).setOrigin(0, 0.5);

    this.container = scene.add
      .container(x, y, [shadow, magnetRing, this.sprite, hpBg, this.hpFill])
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

  heal(amount: number): number {
    const actual = Math.max(0, Math.min(this.maxHp - this.hp, Math.round(amount)));
    this.hp += actual;
    this.updateHpBar();
    this.spawnFloatingText(`+${actual > 0 ? actual : Math.round(amount)}`, '#4ade80');
    return actual;
  }

  private spawnFloatingText(text: string, color: string): void {
    const label = this.scene.add
      .text(this.container.x, this.container.y - 36, text, {
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(85);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 34,
      alpha: 0,
      duration: 900,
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
