import Phaser from 'phaser';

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
  speed?: number;
  radius?: number;
  onHit: () => void;
}

export class Projectile {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly target: ProjectileTarget;
  private readonly speed: number;
  private readonly color: number;
  private readonly onHit: () => void;
  private lastTargetX: number;
  private lastTargetY: number;
  private done = false;

  constructor(scene: Phaser.Scene, opts: ProjectileOptions) {
    this.scene = scene;
    this.target = opts.target;
    this.speed = opts.speed ?? 460;
    this.color = opts.color;
    this.onHit = opts.onHit;
    this.lastTargetX = opts.target.x;
    this.lastTargetY = opts.target.y;

    const radius = opts.radius ?? 5;
    const glow = scene.add.circle(0, 0, radius * 1.9, opts.color, 0.35);
    const core = scene.add.circle(0, 0, radius, 0xffffff, 0.95);
    core.setStrokeStyle(2, opts.color, 1);

    this.container = scene.add
      .container(opts.startX, opts.startY, [glow, core])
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
      this.spawnPop(this.lastTargetX, this.lastTargetY);
      this.onHit();
      return true;
    }

    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    return false;
  }

  private spawnPop(x: number, y: number): void {
    const pop = this.scene.add.circle(x, y, 6, this.color, 0.85).setDepth(49);
    this.scene.tweens.add({
      targets: pop,
      scale: 2.2,
      alpha: 0,
      duration: 180,
      onComplete: () => pop.destroy(),
    });
  }

  destroy(): void {
    this.container.destroy();
  }
}
