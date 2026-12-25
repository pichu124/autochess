import Phaser from 'phaser';
import type { Lane } from '../../core/bossPhase';
import { EventBus } from '../EventBus';

interface ActiveTelegraph {
  kind: 'enemy' | 'meteor' | 'lane';
  x: number;
  y: number;
  radius: number;
  durationSec: number;
  elapsedSec: number;
  outerRing: Phaser.GameObjects.Shape;
  innerFill: Phaser.GameObjects.Shape;
  meteorSprite?: Phaser.GameObjects.Arc;
  onDetonate: () => void;
}

export interface EnemyTelegraphParams {
  x: number;
  y: number;
  radius: number;
  durationSec: number;
  onDetonate: () => void;
}

export interface MeteorTelegraphParams {
  x: number;
  y: number;
  radius: number;
  durationSec: number;
  onDetonate: () => void;
}

export class AoETelegraphSystem {
  private readonly scene: Phaser.Scene;
  private telegraphs: ActiveTelegraph[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  spawnEnemyTelegraph(params: EnemyTelegraphParams): void {
    const outerRing = this.scene.add
      .circle(params.x, params.y, params.radius, 0xef4444, 0.08)
      .setDepth(14);
    outerRing.setStrokeStyle(3, 0xef4444, 0.85);

    const innerFill = this.scene.add
      .circle(params.x, params.y, params.radius, 0xdc2626, 0.32)
      .setScale(0.05)
      .setDepth(15);

    this.telegraphs.push({
      kind: 'enemy',
      x: params.x,
      y: params.y,
      radius: params.radius,
      durationSec: Math.max(0.2, params.durationSec),
      elapsedSec: 0,
      outerRing,
      innerFill,
      onDetonate: params.onDetonate,
    });
  }

  spawnMeteorTelegraph(params: MeteorTelegraphParams): void {
    const outerRing = this.scene.add
      .circle(params.x, params.y, params.radius, 0xf97316, 0.1)
      .setDepth(14);
    outerRing.setStrokeStyle(3, 0xfbbf24, 0.9);

    const innerFill = this.scene.add
      .circle(params.x, params.y, params.radius, 0xea580c, 0.35)
      .setScale(0.1)
      .setDepth(15);

    const meteorSprite = this.scene.add
      .circle(params.x + 60, params.y - 260, 18, 0xf97316, 1)
      .setDepth(75);
    meteorSprite.setStrokeStyle(3, 0xfef08a, 1);

    this.telegraphs.push({
      kind: 'meteor',
      x: params.x,
      y: params.y,
      radius: params.radius,
      durationSec: Math.max(0.2, params.durationSec),
      elapsedSec: 0,
      outerRing,
      innerFill,
      meteorSprite,
      onDetonate: params.onDetonate,
    });
  }

  /** Red strip that fills up from its start, for charges. */
  spawnLaneTelegraph(lane: Lane, durationSec: number, onDetonate: () => void): void {
    const strip = (alpha: number, depth: number) =>
      this.scene.add
        .rectangle(lane.x, lane.y, lane.length, lane.width, 0xef4444, alpha)
        .setOrigin(0, 0.5)
        .setRotation(lane.angle)
        .setDepth(depth);
    const outerRing = strip(0.1, 14);
    outerRing.setStrokeStyle(3, 0xef4444, 0.85);

    this.telegraphs.push({
      kind: 'lane',
      x: lane.x,
      y: lane.y,
      radius: lane.width / 2,
      durationSec: Math.max(0.2, durationSec),
      elapsedSec: 0,
      outerRing,
      innerFill: strip(0.32, 15).setScale(0.05, 1),
      onDetonate,
    });
  }

  update(dtSec: number): void {
    const remaining: ActiveTelegraph[] = [];

    for (const entry of this.telegraphs) {
      entry.elapsedSec += dtSec;
      const progress = Math.min(1, entry.elapsedSec / entry.durationSec);
      const scale = Math.max(0.05, progress);
      entry.innerFill.setScale(scale, entry.kind === 'lane' ? 1 : scale);

      if (entry.meteorSprite) {
        entry.meteorSprite.x = Phaser.Math.Linear(entry.x + 60, entry.x, progress);
        entry.meteorSprite.y = Phaser.Math.Linear(entry.y - 260, entry.y, progress);
      }

      if (progress >= 1) {
        if (entry.kind === 'lane') EventBus.emit('fx:shake', { strength: 'medium' });
        else {
          const color = entry.kind === 'meteor' ? 0xf97316 : 0xef4444;
          this.spawnImpactVfx(entry.x, entry.y, entry.radius, color);
        }
        EventBus.emit('sfx:play', { id: 'boom' });
        entry.outerRing.destroy();
        entry.innerFill.destroy();
        entry.meteorSprite?.destroy();
        entry.onDetonate();
      } else {
        remaining.push(entry);
      }
    }

    this.telegraphs = remaining;
  }

  private spawnImpactVfx(x: number, y: number, radius: number, color: number): void {
    const shockwave = this.scene.add
      .image(x, y, 'particle_ring')
      .setTint(color)
      .setScale(0.3)
      .setAlpha(0.95)
      .setDepth(52);

    this.scene.tweens.add({
      targets: shockwave,
      scale: Math.max(1.2, (radius / 32) * 1.1),
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeOut',
      onComplete: () => shockwave.destroy(),
    });

    const flash = this.scene.add.circle(x, y, radius, color, 0.35).setDepth(16);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 240,
      onComplete: () => flash.destroy(),
    });

    EventBus.emit('fx:shake', { strength: 'light' });
  }

  clear(): void {
    for (const entry of this.telegraphs) {
      entry.outerRing.destroy();
      entry.innerFill.destroy();
      entry.meteorSprite?.destroy();
    }
    this.telegraphs = [];
  }

  destroy(): void {
    this.clear();
  }
}
