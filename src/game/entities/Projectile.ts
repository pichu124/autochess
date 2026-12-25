import Phaser from 'phaser';
import type { ProjectileStyle } from '../../core/types';
import type { VfxSystem } from '../systems/VfxSystem';

/** Pixels flown between two trail particles. */
const TRAIL_STEP = 11;

export interface ProjectileTarget {
  readonly x: number;
  readonly y: number;
  readonly alive: boolean;
}

export interface ProjectileOptions {
  startX: number;
  startY: number;
  target: ProjectileTarget;
  color: number;
  style?: ProjectileStyle;
  speed?: number;
  radius?: number;
  onHit: () => void;
}

export class Projectile {
  private readonly vfx: VfxSystem;
  private readonly container: Phaser.GameObjects.Container;
  private readonly target: ProjectileTarget;
  private readonly speed: number;
  private readonly color: number;
  private readonly onHit: () => void;
  private lastTargetX: number;
  private lastTargetY: number;
  private sinceTrail = 0;
  private done = false;

  constructor(scene: Phaser.Scene, vfx: VfxSystem, opts: ProjectileOptions) {
    this.vfx = vfx;
    this.target = opts.target;
    this.speed = opts.speed ?? 460;
    this.color = opts.color;
    this.onHit = opts.onHit;
    this.lastTargetX = opts.target.x;
    this.lastTargetY = opts.target.y;

    const radius = opts.radius ?? 5;
    const glow = scene.add.image(0, 0, 'fx_glow').setTint(opts.color).setBlendMode(Phaser.BlendModes.ADD);
    const parts: Phaser.GameObjects.GameObject[] = [glow];
    if (opts.style === 'arrow') {
      glow.setDisplaySize(radius * 6, radius * 4);
      parts.push(scene.add.image(0, 0, 'fx_arrow').setDisplaySize(radius * 9, radius * 3.4));
    } else if (opts.style === 'bolt') {
      glow.setDisplaySize(radius * 11, radius * 4.5);
      parts.push(
        scene.add.ellipse(0, 0, radius * 6.5, radius * 1.5, opts.color, 1),
        scene.add.ellipse(radius * 0.6, 0, radius * 4.5, radius * 0.7, 0xffffff, 1),
      );
    } else {
      glow.setDisplaySize(radius * 6, radius * 6);
      const core = scene.add.circle(0, 0, radius, 0xffffff, 0.95);
      core.setStrokeStyle(2, opts.color, 1);
      parts.push(core);
    }

    this.container = scene.add
      .container(opts.startX, opts.startY, parts)
      .setRotation(Math.atan2(opts.target.y - opts.startY, opts.target.x - opts.startX))
      .setDepth(48);
  }

  get isDone(): boolean {
    return this.done;
  }

  update(dtSec: number): boolean {
    if (this.done) return true;

    if (this.target.alive) {
      this.lastTargetX = this.target.x;
      this.lastTargetY = this.target.y;
    }

    const dx = this.lastTargetX - this.container.x;
    const dy = this.lastTargetY - this.container.y;
    const dist = Math.hypot(dx, dy);
    const step = this.speed * dtSec;

    if (dist <= step + 8) {
      this.done = true;
      this.vfx.glow(this.lastTargetX, this.lastTargetY, 22, this.color, 200);
      this.vfx.burst(this.lastTargetX, this.lastTargetY, [this.color, 0xffffff], 4, {
        speed: 120,
        lifeMs: 240,
        scale: 0.8,
      });
      this.onHit();
      return true;
    }

    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    this.container.setRotation(Math.atan2(dy, dx));
    this.sinceTrail += step;
    if (this.sinceTrail >= TRAIL_STEP) {
      this.sinceTrail = 0;
      this.vfx.trail(this.container.x, this.container.y, this.color);
    }
    return false;
  }

  destroy(): void {
    this.container.destroy();
  }
}
