import Phaser from 'phaser';
import { TEXT_RESOLUTION } from '../renderScale';
import { t } from '../../data';

const SIZE = 250;
const BAR_WIDTH = 120;
/** Attackers spread along this much of the wall. */
const HALF_WIDTH = 78;
/** They stop a little in front of it. */
const FRONT = 14;

/** What a siege is about: once it falls, the run is lost. */
export class Gate {
  readonly maxHp: number;
  hp: number;
  private readonly image: Phaser.GameObjects.Image;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly parts: Phaser.GameObjects.GameObject[];

  constructor(
    private readonly scene: Phaser.Scene,
    readonly x: number,
    readonly y: number,
    maxHp: number,
    pct: number,
  ) {
    this.maxHp = maxHp;
    this.hp = (maxHp * pct) / 100;
    const barY = y - SIZE * 0.92 - 10;
    this.image = scene.add.image(x, y, 'world_gate').setOrigin(0.5, 0.92).setDisplaySize(SIZE, SIZE).setDepth(9 + y / 10_000);
    const back = scene.add.rectangle(x, barY, BAR_WIDTH + 4, 11, 0x0f172a, 0.92).setDepth(27);
    this.fill = scene.add.rectangle(x - BAR_WIDTH / 2, barY, BAR_WIDTH, 7, 0xfbbf24, 1).setOrigin(0, 0.5).setDepth(27);
    const label = scene.add
      .text(x, barY - 14, t('siege.gate'), {
        resolution: TEXT_RESOLUTION,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(27);
    this.parts = [this.image, back, this.fill, label];
    this.refresh();
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  get pct(): number {
    return (this.hp / this.maxHp) * 100;
  }

  /** The bit of wall that is closest to someone at `x`. */
  spotFor(x: number): { x: number; y: number } {
    return { x: Phaser.Math.Clamp(x, this.x - HALF_WIDTH, this.x + HALF_WIDTH), y: this.y - FRONT };
  }

  setPct(pct: number): void {
    this.hp = (this.maxHp * pct) / 100;
    this.refresh();
  }

  takeDamage(amount: number): void {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    this.refresh();
    this.image.setTint(0xffb4a8);
    this.scene.time.delayedCall(90, () => this.image.active && this.image.clearTint());
    if (!this.alive) this.image.setTexture('world_gate_broken').setDisplaySize(SIZE, SIZE);
  }

  private refresh(): void {
    this.fill.setScale(Math.max(0, this.hp / this.maxHp), 1).setFillStyle(this.pct < 35 ? 0xef4444 : 0xfbbf24);
  }

  destroy(): void {
    for (const part of this.parts) part.destroy();
  }
}
