import Phaser from 'phaser';
import type { ItemInstance } from '../../core/types';
import { GEAR_MAP, ITEM_RARITIES, ITEM_TEMPLATE_MAP, LOOT_CONFIG } from '../../data';

export type LootDropKind = 'gold' | 'exp' | 'item' | 'gear';

export interface LootDropConfig {
  kind: LootDropKind;
  x: number;
  y: number;
  amount?: number;
  item?: ItemInstance;
  gearId?: string;
  /** Stays hidden for this long. */
  delaySec?: number;
}

export class LootDrop {
  readonly kind: LootDropKind;
  readonly amount: number;
  readonly item?: ItemInstance;
  readonly gearId?: string;
  readonly container: Phaser.GameObjects.Container;
  private readonly icon: Phaser.GameObjects.Image;
  private readonly beam: Phaser.GameObjects.Image | null = null;
  private ageSec = 0;
  private pickedUp = false;

  constructor(scene: Phaser.Scene, config: LootDropConfig) {
    this.kind = config.kind;
    this.amount = config.amount ?? 0;
    this.item = config.item;
    this.gearId = config.gearId;

    const children: Phaser.GameObjects.GameObject[] = [];
    let depth = 28;

    if (config.kind === 'item' && config.item) {
      const { rarity } = config.item;
      const { beam: [width, height], glow, fromAfar } = LOOT_CONFIG.looks[rarity];
      depth = fromAfar ? 61 : depth;
      if (glow > 0) {
        const tint = Phaser.Display.Color.HexStringToColor(ITEM_RARITIES[rarity].color).color;
        children.push(scene.add.image(0, 0, 'fx_glow').setDisplaySize(glow, glow * 0.6).setTint(tint).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD));
      }
      this.beam = scene.add.image(0, 4, `beam_${rarity}`).setOrigin(0.5, 1).setDisplaySize(width, height).setAlpha(0.75);
      children.push(this.beam);

      const tpl = ITEM_TEMPLATE_MAP[config.item.templateId];
      this.icon = scene.add.image(0, 0, tpl?.iconKey ?? 'loot_gold').setDisplaySize(28, 28);
      children.push(this.icon);
    } else if (config.kind === 'gear' && config.gearId) {
      const { iconKey = '', color = '#ffffff' } = GEAR_MAP[config.gearId] ?? {};
      const tint = Phaser.Display.Color.HexStringToColor(color).color;
      children.push(scene.add.image(0, 0, 'fx_glow').setDisplaySize(58, 58).setTint(tint).setAlpha(0.55).setBlendMode(Phaser.BlendModes.ADD));
      this.icon = scene.add.image(0, 0, iconKey).setDisplaySize(36, 36);
      children.push(this.icon);
    } else if (config.kind === 'gold') {
      this.icon = scene.add.image(0, 0, 'loot_gold').setDisplaySize(18, 18);
      children.push(this.icon);
    } else {
      this.icon = scene.add.image(0, 0, 'loot_exp').setDisplaySize(18, 18);
      children.push(this.icon);
    }

    this.ageSec = -(config.delaySec ?? 0);
    this.container = scene.add.container(config.x, config.y, children).setDepth(depth).setVisible(this.ageSec >= 0);

    // Scatter pop animation on spawn
    const angle = Math.random() * Math.PI * 2;
    const dist = 28 + Math.random() * 34;
    const targetX = config.x + Math.cos(angle) * dist;
    const targetY = config.y + Math.sin(angle) * dist;
    scene.tweens.add({
      targets: this.container,
      x: targetX,
      y: targetY,
      delay: (config.delaySec ?? 0) * 1000,
      duration: 280,
      ease: 'Back.easeOut',
    });
  }

  get isPickedUp(): boolean {
    return this.pickedUp;
  }

  update(dtSec: number, commanderX: number, commanderY: number, magnetRadius: number): boolean {
    if (this.pickedUp) return false;
    this.ageSec += dtSec;
    if (this.ageSec < 0) return false;
    this.container.setVisible(true);

    this.icon.y = Math.sin(this.ageSec * 4.5) * 2.5;
    if (this.beam) {
      this.beam.alpha = 0.55 + Math.sin(this.ageSec * 3.5) * 0.2;
    }

    // Brief spawn grace so scatter completes before magnet pulls
    if (this.ageSec < 0.3) return false;

    const dx = commanderX - this.container.x;
    const dy = commanderY - this.container.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 20) {
      this.pickedUp = true;
      return true;
    }

    if (dist <= magnetRadius) {
      const pullSpeed = 290 + (1 - dist / magnetRadius) * 220;
      const step = Math.min(dist, pullSpeed * dtSec);
      this.container.x += (dx / dist) * step;
      this.container.y += (dy / dist) * step;
    }

    return false;
  }

  destroy(): void {
    this.container.destroy();
  }
}
