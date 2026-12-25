import Phaser from 'phaser';
import type { SkillLook, UltimateLook } from '../../core/types';

interface Point {
  readonly x: number;
  readonly y: number;
}

interface BurstOptions {
  speed?: number;
  lifeMs?: number;
  scale?: number;
  gravityY?: number;
  texture?: 'particle_dot' | 'fx_leaf';
  depth?: number;
}

export interface UltimateScene {
  caster: Point;
  target: Point;
  radius: number;
  /** Allies the ultimate reached, for healing ones. */
  allies: Point[];
}

/** Radius of the ring drawn inside `particle_ring` and `fx_circle`, as a share of texture width. */
const RING_SHARE = 0.44;
/** Ground decals sit under characters (26 and up) but above the terrain and fight grid. */
const GROUND_DEPTH = 12;
const AIR_DEPTH = 50;

export function hexColor(hex: string): number {
  return Phaser.Display.Color.HexStringToColor(hex).color;
}

/** All short-lived combat visuals. Purely cosmetic: never deals damage or changes state. */
export class VfxSystem {
  private readonly scene: Phaser.Scene;
  /** Shared by every projectile, so a volley does not create emitters. */
  private readonly trailEmitter: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.trailEmitter = scene.add
      .particles(0, 0, 'particle_dot', {
        speed: { min: 0, max: 16 },
        lifespan: 260,
        scale: { start: 0.85, end: 0 },
        alpha: { start: 0.7, end: 0 },
        tint: 0xffffff,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(47);
  }

  // --- Building blocks -----------------------------------------------------

  trail(x: number, y: number, color: number): void {
    this.trailEmitter.setParticleTint(color);
    this.trailEmitter.emitParticleAt(x, y, 1);
  }

  /** Thin wave that grows to `radius`. */
  ring(x: number, y: number, radius: number, color: number, ms = 420, delay = 0): void {
    const ring = this.scene.add
      .image(x, y, 'particle_ring')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(AIR_DEPTH)
      .setAlpha(delay > 0 ? 0 : 1);
    const full = radius / (ring.width * RING_SHARE);
    ring.setScale(full * 0.15);
    this.scene.tweens.add({
      targets: ring,
      scale: full,
      alpha: { from: 1, to: 0 },
      delay,
      duration: ms,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  /** Soft flash of light. */
  glow(x: number, y: number, radius: number, color: number, ms = 300, depth = AIR_DEPTH): void {
    const glow = this.scene.add
      .image(x, y, 'fx_glow')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth);
    const full = (radius * 2) / glow.width;
    glow.setScale(full * 0.4);
    this.scene.tweens.add({
      targets: glow,
      scale: full,
      alpha: 0,
      duration: ms,
      ease: 'Cubic.easeOut',
      onComplete: () => glow.destroy(),
    });
  }

  /** Rune circle on the ground that opens, turns and fades. */
  runeCircle(x: number, y: number, radius: number, color: number, ms = 700): void {
    const circle = this.scene.add
      .image(x, y, 'fx_circle')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.55)
      .setDepth(GROUND_DEPTH);
    const full = radius / (circle.width * RING_SHARE);
    circle.setScale(full * 0.3);
    this.scene.tweens.add({ targets: circle, scale: full, duration: ms * 0.35, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: circle, angle: 90, duration: ms });
    this.scene.tweens.add({
      targets: circle,
      alpha: 0,
      delay: ms * 0.5,
      duration: ms * 0.5,
      onComplete: () => circle.destroy(),
    });
  }

  burst(x: number, y: number, colors: number[], count: number, opts: BurstOptions = {}): void {
    const { speed = 170, lifeMs = 460, scale = 1, gravityY = 0, texture = 'particle_dot' } = opts;
    const emitter = this.scene.add
      .particles(x, y, texture, {
        speed: { min: speed * 0.35, max: speed },
        lifespan: { min: lifeMs * 0.6, max: lifeMs },
        scale: { start: scale, end: 0 },
        rotate: { min: 0, max: 360 },
        gravityY,
        tint: colors,
        emitting: false,
      })
      .setDepth(opts.depth ?? AIR_DEPTH + 2);
    emitter.explode(count);
    this.scene.time.delayedCall(lifeMs + 60, () => emitter.destroy());
  }

  /** Particles that float up from a disc: healing, embers, spirits. */
  rise(x: number, y: number, radius: number, colors: number[], count: number, texture: 'particle_dot' | 'fx_leaf' = 'particle_dot'): void {
    const lifeMs = 850;
    const spreadMs = 260;
    const emitter = this.scene.add
      .particles(x, y, texture, {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Circle(0, 0, radius) as Phaser.Types.GameObjects.Particles.RandomZoneSource,
        },
        speedY: { min: -95, max: -45 },
        speedX: { min: -14, max: 14 },
        rotate: { start: 0, end: 220 },
        lifespan: { min: lifeMs * 0.6, max: lifeMs },
        scale: { start: texture === 'fx_leaf' ? 0.6 : 0.9, end: 0 },
        tint: colors,
        frequency: spreadMs / 4,
        quantity: Math.max(1, Math.ceil(count / 4)),
        duration: spreadMs,
      })
      .setDepth(AIR_DEPTH + 1);
    this.scene.time.delayedCall(lifeMs + spreadMs + 60, () => emitter.destroy());
  }

  /** Particles sucked into the centre. */
  gather(x: number, y: number, radius: number, colors: number[], count: number, ms = 260): void {
    const emitter = this.scene.add
      .particles(x, y, 'particle_dot', {
        emitZone: {
          type: 'edge',
          source: new Phaser.Geom.Circle(0, 0, radius),
          quantity: Math.max(1, count),
        },
        moveToX: 0,
        moveToY: 0,
        lifespan: ms,
        scale: { start: 1, end: 0.25 },
        tint: colors,
        emitting: false,
      })
      .setDepth(AIR_DEPTH);
    emitter.explode(count);
    this.scene.time.delayedCall(ms + 60, () => emitter.destroy());
  }

  /** Crescent cut across a target; `angle` is the direction of the blow. */
  slash(x: number, y: number, angle: number, color: number, size: number): void {
    const cut = this.scene.add
      .image(x - Math.cos(angle) * size * 0.25, y - Math.sin(angle) * size * 0.25, 'fx_slash')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setRotation(angle + (Math.random() - 0.5) * 0.9)
      .setFlipY(Math.random() < 0.5)
      .setDepth(AIR_DEPTH);
    const full = size / cut.width;
    cut.setScale(full * 0.5, full * 0.8);
    this.scene.tweens.add({
      targets: cut,
      scaleX: full,
      scaleY: full * 1.1,
      x,
      y,
      alpha: 0,
      duration: 190,
      ease: 'Cubic.easeOut',
      onComplete: () => cut.destroy(),
    });
  }

  /** Spinning whirl that shrinks to a point. */
  private whirl(x: number, y: number, radius: number, color: number, ms: number): void {
    const whirl = this.scene.add
      .image(x, y, 'fx_vortex')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(AIR_DEPTH - 2);
    const full = (radius * 2) / whirl.width;
    whirl.setScale(full);
    this.scene.tweens.add({
      targets: whirl,
      scale: full * 0.15,
      angle: -420,
      duration: ms,
      ease: 'Cubic.easeIn',
      onComplete: () => whirl.destroy(),
    });
  }

  private scorch(x: number, y: number, radius: number, ms: number): void {
    const mark = this.scene.add
      .ellipse(x, y, radius * 1.5, radius * 1.2, 0x1c0a05, 0.42)
      .setDepth(GROUND_DEPTH - 2);
    this.scene.tweens.add({
      targets: mark,
      alpha: 0,
      delay: ms * 0.4,
      duration: ms * 0.6,
      onComplete: () => mark.destroy(),
    });
  }

  /** Fading copy of a sprite, left behind by a charge. */
  afterimage(source: Phaser.GameObjects.Image, x: number, y: number, color: number): void {
    const ghost = this.scene.add
      .image(x, y, source.texture.key)
      .setScale(source.scaleX, source.scaleY)
      .setFlipX(source.flipX)
      .setTintFill(color)
      .setAlpha(0.45)
      .setDepth(25);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 300,
      onComplete: () => ghost.destroy(),
    });
  }

  // --- Commander skills ----------------------------------------------------

  healWave(x: number, y: number, radius: number, look: SkillLook, allies: Point[]): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    this.runeCircle(x, y, radius, color, 1000);
    this.glow(x, y, radius * 1.1, color, 480, GROUND_DEPTH);
    this.ring(x, y, radius, glow, 520);
    this.ring(x, y, radius * 0.7, color, 460, 120);
    this.rise(x, y, radius * 0.75, [color, glow], look.particles, 'fx_leaf');
    for (const ally of allies) this.healTouch(ally, color, glow);
  }

  private healTouch(ally: Point, color: number, glow: number): void {
    this.glow(ally.x, ally.y, 34, color, 420);
    this.rise(ally.x, ally.y + 8, 16, [color, glow, 0xffffff], 6);
  }

  /** Golden call to arms, with the skill's icon rising over the Commander. */
  warCry(x: number, y: number, radius: number, look: SkillLook, iconKey: string, allies: Point[]): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    this.runeCircle(x, y, radius * 0.7, color, 900);
    this.ring(x, y, radius, glow, 480);
    this.ring(x, y, radius, color, 480, 140);
    this.burst(x, y, [color, glow, 0xffffff], look.particles, { speed: 230, lifeMs: 520 });

    const icon = this.scene.add.image(x, y - 46, iconKey).setDepth(88);
    const full = 46 / icon.width;
    icon.setScale(full * 0.3);
    this.scene.tweens.add({ targets: icon, scale: full, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: icon,
      y: y - 74,
      alpha: 0,
      delay: 420,
      duration: 380,
      onComplete: () => icon.destroy(),
    });
    for (const ally of allies) {
      this.glow(ally.x, ally.y, 36, color, 420);
      this.rise(ally.x, ally.y + 10, 14, [color, glow], 5);
    }
  }

  /** Whirlpool that stays until the caller destroys it. */
  createVortex(x: number, y: number, radius: number, look: SkillLook): Phaser.GameObjects.Container {
    const color = hexColor(look.color);
    const add = Phaser.BlendModes.ADD;
    const whirl = this.scene.add.image(0, 0, 'fx_vortex').setTint(color).setBlendMode(add);
    whirl.setDisplaySize(radius * 2, radius * 2).setAlpha(0.6);
    const edge = this.scene.add.circle(0, 0, radius, color, 0.05);
    edge.setStrokeStyle(2, hexColor(look.glow), 0.5);
    return this.scene.add.container(x, y, [whirl, edge]).setDepth(13);
  }

  vortexPull(x: number, y: number, radius: number, look: SkillLook): void {
    this.gather(x, y, radius, [hexColor(look.color), hexColor(look.glow)], look.particles, 480);
  }

  meteorImpact(x: number, y: number, radius: number, look: SkillLook): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    this.scorch(x, y, radius, 2600);
    this.glow(x, y, radius * 1.7, color, 420);
    this.glow(x, y, radius * 0.9, 0xffffff, 200);
    this.ring(x, y, radius * 1.15, glow, 420);
    this.ring(x, y, radius * 0.8, color, 460, 90);
    this.burst(x, y, [color, glow, 0xef4444], look.particles, { speed: 300, lifeMs: 620, scale: 1.3 });
    // Rocks thrown up, falling back down.
    this.burst(x, y, [0x57534e, 0x431407, 0x7c2d12], 12, { speed: 240, lifeMs: 720, scale: 1.5, gravityY: 420 });
    this.rise(x, y, radius * 0.6, [color, glow], 10);
  }

  /** Dust and light where an enemy slam lands. */
  slamImpact(x: number, y: number, radius: number): void {
    this.scorch(x, y, radius * 0.9, 1400);
    this.glow(x, y, radius * 1.3, 0xef4444, 320);
    this.ring(x, y, radius * 1.1, 0xfca5a5, 340);
    this.burst(x, y, [0x78716c, 0xa8a29e, 0x57534e], 16, { speed: 230, lifeMs: 560, scale: 1.4, gravityY: 260 });
  }

  // --- Unit ultimates ------------------------------------------------------

  ultimate(look: UltimateLook, at: UltimateScene): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    const { caster, target, radius } = at;
    this.runeCircle(caster.x, caster.y + 12, 32, color, 560);

    switch (look.style) {
      case 'shield':
        this.dropShield(target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'bloom':
        this.runeCircle(caster.x, caster.y, radius, color, 850);
        this.ring(caster.x, caster.y, radius, glow, 480);
        this.rise(caster.x, caster.y, radius * 0.7, [color, glow], look.particles, 'fx_leaf');
        for (const ally of at.allies) this.healTouch(ally, color, glow);
        break;
      case 'quake_bloom':
        this.glow(caster.x, caster.y, radius * 1.2, color, 460, GROUND_DEPTH);
        this.burst(caster.x, caster.y + 10, [0x64748b, 0x475569, color], 14, {
          speed: 210,
          lifeMs: 600,
          scale: 1.5,
          gravityY: 300,
        });
        for (let wave = 0; wave < 3; wave += 1) {
          this.ring(caster.x, caster.y, radius * (0.55 + wave * 0.25), wave % 2 ? glow : color, 460, wave * 110);
        }
        this.rise(caster.x, caster.y, radius * 0.8, [color, glow], look.particles, 'fx_leaf');
        for (const ally of at.allies) this.healTouch(ally, color, glow);
        break;
      case 'arrows':
      case 'laser':
        // The shots themselves are projectiles; this is the muzzle flash.
        this.glow(caster.x, caster.y, 44, color, 260);
        this.burst(caster.x, caster.y, [color, glow], look.particles, { speed: 160, lifeMs: 320 });
        break;
      case 'implosion':
        this.whirl(target.x, target.y, radius, color, 230);
        this.gather(target.x, target.y, radius, [color, glow], look.particles, 230);
        this.explodeLater(230, target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'thorns':
        this.growThorns(target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'black_hole':
        this.openBlackHole(target.x, target.y, radius, color, glow, look.particles);
        break;
    }
  }

  private explodeLater(delay: number, x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    this.scene.time.delayedCall(delay, () => {
      this.glow(x, y, radius * 1.3, color, 380);
      this.ring(x, y, radius * 1.1, glow, 380);
      this.burst(x, y, [color, glow, 0xffffff], count, { speed: 260, lifeMs: 480 });
    });
  }

  private dropShield(x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    const shield = this.scene.add.image(x, y - 90, 'fx_shield').setDepth(AIR_DEPTH + 1).setAlpha(0.2);
    const full = (radius * 1.15) / shield.width;
    shield.setScale(full * 1.35);
    this.scene.tweens.add({
      targets: shield,
      y: y - 14,
      scale: full,
      alpha: 1,
      duration: 130,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.ring(x, y, radius, color, 360);
        this.ring(x, y, radius * 0.7, glow, 320, 70);
        this.glow(x, y, radius, color, 260);
        this.burst(x, y, [color, glow, 0xffffff], count, { speed: 240, lifeMs: 420 });
        this.scene.tweens.add({
          targets: shield,
          alpha: 0,
          scale: full * 1.12,
          delay: 110,
          duration: 260,
          onComplete: () => shield.destroy(),
        });
      },
    });
  }

  private growThorns(x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    this.runeCircle(x, y, radius, glow, 800);
    const spots = 5;
    for (let i = 0; i < spots; i += 1) {
      const angle = (Math.PI * 2 * i) / (spots - 1);
      const reach = i === spots - 1 ? 0 : radius * 0.58;
      const thorn = this.scene.add
        .image(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8 + 20, 'fx_thorn')
        .setOrigin(0.5, 0.95)
        .setFlipX(i % 2 === 1)
        .setDepth(AIR_DEPTH - 3);
      const full = (radius * (reach === 0 ? 0.85 : 0.6)) / thorn.width;
      thorn.setScale(full, 0);
      this.scene.tweens.add({ targets: thorn, scaleY: full, delay: i * 35, duration: 170, ease: 'Back.easeOut' });
      this.scene.tweens.add({
        targets: thorn,
        scaleY: 0,
        alpha: 0,
        delay: 480 + i * 35,
        duration: 200,
        ease: 'Cubic.easeIn',
        onComplete: () => thorn.destroy(),
      });
    }
    this.burst(x, y, [color, glow], count, { speed: 170, lifeMs: 560, texture: 'fx_leaf', scale: 0.7 });
  }

  private openBlackHole(x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    const holdMs = 420;
    this.whirl(x, y, radius * 1.25, color, holdMs);
    this.whirl(x, y, radius * 0.8, glow, holdMs);
    const core = this.scene.add.circle(x, y, radius * 0.34, 0x05060f, 0.96).setDepth(AIR_DEPTH);
    core.setStrokeStyle(4, color, 1).setScale(0.1);
    this.scene.tweens.add({ targets: core, scale: 1, duration: holdMs * 0.6, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: core,
      scale: 0,
      delay: holdMs * 0.8,
      duration: holdMs * 0.2,
      onComplete: () => core.destroy(),
    });
    this.gather(x, y, radius * 1.2, [color, glow, 0xffffff], count, holdMs);
    this.explodeLater(holdMs, x, y, radius * 1.1, color, glow, count);
  }
}
