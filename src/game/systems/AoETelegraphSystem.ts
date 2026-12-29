import Phaser from 'phaser';
import type { Lane } from '../../core/bossPhase';
import { VFX_CONFIG } from '../../data';
import { EventBus } from '../EventBus';
import { sfx } from '../sfx';
import { look } from '../look';
import type { VfxSystem } from './VfxSystem';

const METEOR_DRIFT_X = 230;
const METEOR_HEIGHT = 270;

interface ActiveTelegraph {
  kind: 'enemy' | 'meteor' | 'lane';
  x: number;
  y: number;
  radius: number;
  durationSec: number;
  elapsedSec: number;
  outerRing: Phaser.GameObjects.Shape;
  innerFill: Phaser.GameObjects.Shape;
  meteorSprite?: Phaser.GameObjects.Image;
  rune?: Phaser.GameObjects.Image;
  isCancelled?: () => boolean;
  onDetonate: () => void;
}

export interface EnemyTelegraphParams {
  /** Checked every frame; once true the warning disappears and nothing lands. */
  isCancelled?: () => boolean;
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
  private readonly vfx: VfxSystem;
  private telegraphs: ActiveTelegraph[] = [];

  constructor(scene: Phaser.Scene, vfx: VfxSystem) {
    this.scene = scene;
    this.vfx = vfx;
  }

  spawnEnemyTelegraph(params: EnemyTelegraphParams): void {
    const outerRing = this.scene.add
      .circle(params.x, params.y, params.radius, look().colors.danger, 0.08)
      .setDepth(14);
    outerRing.setStrokeStyle(look().clear ? 5 : 3, look().colors.dangerEdge, look().clear ? 1 : 0.85);

    const innerFill = this.scene.add
      .circle(params.x, params.y, params.radius, look().colors.danger, 0.34)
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
      isCancelled: params.isCancelled,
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

    const rune = this.scene.add
      .image(params.x, params.y, 'fx_circle')
      .setDisplaySize(params.radius * 2.2, params.radius * 2.2)
      .setTint(0xfbbf24)
      .setAlpha(0.55)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(15);

    // The rock sits in the drawing's lower-left, where the origin goes.
    sfx('meteor', params.x);
    const meteorSprite = this.scene.add
      .image(params.x + METEOR_DRIFT_X, params.y - METEOR_HEIGHT, 'fx_meteor')
      .setOrigin(44 / 128, 84 / 128)
      .setDisplaySize(150, 150)
      .setDepth(75);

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
      rune,
      onDetonate: params.onDetonate,
    });
  }

  /** Red strip that fills up from its start, for charges. */
  spawnLaneTelegraph(lane: Lane, durationSec: number, onDetonate: () => void): void {
    const strip = (alpha: number, depth: number) =>
      this.scene.add
        .rectangle(lane.x, lane.y, lane.length, lane.width, look().colors.danger, alpha)
        .setOrigin(0, 0.5)
        .setRotation(lane.angle)
        .setDepth(depth);
    const outerRing = strip(0.1, 14);
    outerRing.setStrokeStyle(look().clear ? 5 : 3, look().colors.dangerEdge, look().clear ? 1 : 0.85);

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
      if (entry.isCancelled?.()) {
        entry.outerRing.destroy();
        entry.innerFill.destroy();
        continue;
      }
      entry.elapsedSec += dtSec;
      const progress = Math.min(1, entry.elapsedSec / entry.durationSec);
      const scale = Math.max(0.05, progress);
      entry.innerFill.setScale(scale, entry.kind === 'lane' ? 1 : scale);

      if (entry.meteorSprite) {
        entry.meteorSprite.x = Phaser.Math.Linear(entry.x + METEOR_DRIFT_X, entry.x, progress);
        entry.meteorSprite.y = Phaser.Math.Linear(entry.y - METEOR_HEIGHT, entry.y, progress);
        this.vfx.trail(entry.meteorSprite.x + 12, entry.meteorSprite.y - 12, 0xf97316);
      }
      if (entry.rune) entry.rune.rotation += dtSec * 4;

      if (progress >= 1) {
        if (entry.kind === 'lane') EventBus.emit('fx:shake', { strength: 'medium' });
        else if (entry.kind === 'meteor') {
          this.vfx.meteorImpact(entry.x, entry.y, entry.radius, VFX_CONFIG.skills.meteor_strike!);
          EventBus.emit('fx:shake', { strength: 'medium' });
        } else {
          this.vfx.slamImpact(entry.x, entry.y, entry.radius);
          EventBus.emit('fx:shake', { strength: 'light' });
        }
        sfx('boom', entry.x);
        entry.outerRing.destroy();
        entry.innerFill.destroy();
        entry.meteorSprite?.destroy();
        entry.rune?.destroy();
        entry.onDetonate();
      } else {
        remaining.push(entry);
      }
    }

    this.telegraphs = remaining;
  }

  clear(): void {
    for (const entry of this.telegraphs) {
      entry.outerRing.destroy();
      entry.innerFill.destroy();
      entry.meteorSprite?.destroy();
      entry.rune?.destroy();
    }
    this.telegraphs = [];
  }

  destroy(): void {
    this.clear();
  }
}
