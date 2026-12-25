import Phaser from 'phaser';
import type { UnitDefinition, UnitInstance } from '../../core/types';

export class AutoUnit {
  readonly instance: UnitInstance;
  readonly definition: UnitDefinition;
  readonly container: Phaser.GameObjects.Container;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly offsetX: number;
  private readonly offsetY: number;

  hp: number;
  maxHp: number;
  private bobSeed: number;

  constructor(
    scene: Phaser.Scene,
    instance: UnitInstance,
    definition: UnitDefinition,
    startX: number,
    startY: number,
    offsetX: number,
    offsetY: number,
    maxHp: number,
  ) {
    this.instance = instance;
    this.definition = definition;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.bobSeed = Math.random() * Math.PI * 2;

    const shadow = scene.add.ellipse(0, 16, 28, 11, 0x000000, 0.32);
    this.sprite = scene.add.image(0, 0, definition.visual.textureKey).setDisplaySize(38, 38);

    const starLabel = scene.add
      .text(0, 15, '★'.repeat(instance.star), {
        fontSize: '10px',
        color: '#fde047',
        stroke: '#090d16',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5);

    const hpBg = scene.add.rectangle(0, -24, 34, 5, 0x0f172a, 0.9);
    this.hpFill = scene.add.rectangle(-16, -24, 32, 3, 0x38bdf8, 1).setOrigin(0, 0.5);
    const manaBg = scene.add.rectangle(0, -19, 34, 3, 0x0f172a, 0.85);
    const manaFill = scene.add.rectangle(-16, -19, 10, 2, 0xc084fc, 1).setOrigin(0, 0.5);

    this.container = scene.add
      .container(startX + offsetX, startY + offsetY, [
        shadow,
        this.sprite,
        starLabel,
        hpBg,
        this.hpFill,
        manaBg,
        manaFill,
      ])
      .setDepth(30);
    this.updateHpBar();
  }

  updateFollow(dtSec: number, leaderX: number, leaderY: number, worldWidth: number, worldHeight: number): void {
    const targetX = Phaser.Math.Clamp(leaderX + this.offsetX, 24, worldWidth - 24);
    const targetY = Phaser.Math.Clamp(leaderY + this.offsetY, 24, worldHeight - 24);
    const dx = targetX - this.container.x;
    const dy = targetY - this.container.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 3) {
      const followFactor = 1 - Math.exp(-6.5 * dtSec);
      this.container.x += dx * followFactor;
      this.container.y += dy * followFactor;
      this.bobSeed += dtSec * 10;
      this.sprite.y = Math.sin(this.bobSeed) * 1.8;
    } else {
      this.sprite.y = Phaser.Math.Linear(this.sprite.y, 0, 0.2);
    }
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + Math.round(amount));
    this.updateHpBar();
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = 32 * pct;
  }

  destroy(): void {
    this.container.destroy();
  }
}
