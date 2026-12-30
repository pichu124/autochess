import { TEXT_RESOLUTION } from '../renderScale';
import Phaser from 'phaser';
import type { ImpactMaterial, SkillLook, UltimateLook } from '../../core/types';
import { COMFORT_CONFIG, VFX_CONFIG } from '../../data';
import { look } from '../look';
import type { CharacterRig } from '../entities/CharacterRig';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Small things that fly about. Drawn at different sizes, so each says how wide it is in the world at scale 1. */
const BIT_SIZE = { particle_dot: 12, fx_leaf: 32, fx_rock: 24, fx_shard: 26, fx_plus: 22 } as const;
type Bit = keyof typeof BIT_SIZE;

interface FlipbookOptions {
  tint?: number;
  depth?: number;
  alpha?: number;
  delay?: number;
}

interface BurstOptions {
  speed?: number;
  lifeMs?: number;
  scale?: number;
  gravityY?: number;
  texture?: Bit;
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
/** The same for the rendered `fx_wave`. */
const WAVE_SHARE = 0.43;
const DUST = 0xb8a690;
/** Ground decals sit under characters (26 and up) but above the terrain and fight grid. */
const GROUND_DEPTH = 12;
const AIR_DEPTH = 50;

/** How many of the sparks this device and player want. */
const bits = (count: number): number => (look().light ? Math.ceil(count * COMFORT_CONFIG.lightBits) : count);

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

  /** Rendered pictures are extras: without them, simpler shapes do the job. */
  private has(key: string): boolean {
    return this.scene.textures.exists(key);
  }

  /** The texture to use for a bit, and the scale that makes it its proper size. */
  private bit(wanted: Bit): { key: Bit; unit: number } {
    const key = this.has(wanted) ? wanted : 'particle_dot';
    return { key, unit: BIT_SIZE[key] / this.scene.textures.getFrame(key).width };
  }

  /** Plays a rendered animation once. `size` is the width of its frame in the world. */
  flipbook(key: string, x: number, y: number, size: number, ms: number, opts: FlipbookOptions = {}): void {
    const sheet = VFX_CONFIG.sheets[key];
    if (!sheet || !this.has(key)) return;
    const { tint = 0xffffff, depth = AIR_DEPTH + 1, alpha = 1, delay = 0 } = opts;
    const image = this.scene.add
      .image(x, y, key, 0)
      .setTint(tint)
      .setDepth(depth)
      .setAlpha(alpha)
      .setDisplaySize(size, size)
      .setFlipX(Math.random() < 0.5)
      .setVisible(delay === 0);
    const clock = { frame: 0 };
    this.scene.tweens.add({
      targets: clock,
      frame: sheet.frames - 0.01,
      delay,
      duration: ms,
      onStart: () => image.setVisible(true),
      onUpdate: () => image.setFrame(Math.floor(clock.frame), false, false),
      onComplete: () => image.destroy(),
    });
  }

  /** Cartoon cloud in any colour. */
  puff(x: number, y: number, size: number, tint: number, ms = 420, opts: Omit<FlipbookOptions, 'tint'> = {}): void {
    this.flipbook('fx_puff', x, y, size, ms, { ...opts, tint });
  }

  /** Dust kicked up in a circle, by something heavy landing. */
  private dustRing(x: number, y: number, radius: number, count: number, tint = DUST): void {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      this.puff(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.75, radius * 0.8, tint, 460, {
        depth: AIR_DEPTH - 1,
        alpha: 0.85,
        delay: (i % 3) * 25,
      });
    }
  }

  /** Flowers that spring up in a circle and fold away. */
  private bloomRing(x: number, y: number, radius: number, count: number): void {
    if (!this.has('fx_flower')) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + 0.3;
      const flower = this.scene.add
        .image(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.8 + 12, 'fx_flower')
        .setOrigin(0.5, 0.94)
        .setFlipX(i % 2 === 1)
        .setDepth(AIR_DEPTH - 3);
      const full = (30 + (i % 3) * 6) / flower.width;
      flower.setScale(0);
      this.scene.tweens.add({ targets: flower, scale: full, delay: 60 + i * 35, duration: 260, ease: 'Back.easeOut' });
      this.scene.tweens.add({ targets: flower, angle: { from: -7, to: 7 }, duration: 260, yoyo: true, repeat: 1 });
      this.scene.tweens.add({
        targets: flower,
        scale: 0,
        delay: 860 + i * 35,
        duration: 220,
        ease: 'Back.easeIn',
        onComplete: () => flower.destroy(),
      });
    }
  }

  /** A picture that pops up, rises and fades. */
  private emblem(key: string, x: number, y: number, size: number, rise: number, delay = 0): void {
    if (!this.has(key)) return;
    const image = this.scene.add.image(x, y, key).setDepth(88);
    const full = size / image.width;
    image.setScale(0);
    this.scene.tweens.add({ targets: image, scale: full, delay, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: image,
      y: y - rise,
      alpha: 0,
      delay: delay + 420,
      duration: 380,
      onComplete: () => image.destroy(),
    });
  }

  trail(x: number, y: number, color: number): void {
    this.trailEmitter.setParticleTint(color);
    this.trailEmitter.emitParticleAt(x, y, 1);
  }

  /** Thin wave that grows to `radius`. */
  ring(x: number, y: number, radius: number, color: number, ms = 420, delay = 0): void {
    const ring = this.scene.add
      .image(x, y, this.has('fx_wave') ? 'fx_wave' : 'particle_ring')
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(AIR_DEPTH)
      .setAlpha(delay > 0 ? 0 : 1);
    const full = radius / (ring.width * (ring.texture.key === 'fx_wave' ? WAVE_SHARE : RING_SHARE));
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
    if (look().calm) glow.setAlpha(COMFORT_CONFIG.calmGlow);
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

  /** Straight shot of light from a gun to far behind the target. */
  beam(from: Point, to: Point, width: number, color: number): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    for (const [share, tint, ms] of [[1, color, 420], [0.35, 0xffffff, 260]] as const) {
      const shot = this.scene.add
        .rectangle(from.x, from.y, length, width * share, tint, 0.85)
        .setOrigin(0, 0.5)
        .setRotation(angle)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(AIR_DEPTH);
      this.scene.tweens.add({ targets: shot, scaleY: 0, alpha: 0, duration: ms, ease: 'Cubic.easeIn', onComplete: () => shot.destroy() });
    }
    this.glow(from.x, from.y, 60, color, 320);
  }

  /** The only safe ground for a moment. */
  refuge(x: number, y: number, radius: number, sec: number): void {
    const color = 0x5eead4;
    const circle = this.scene.add.circle(x, y, radius, color, 0.28).setStrokeStyle(5, 0xf0fdfa, 1).setDepth(GROUND_DEPTH);
    const closing = this.scene.add.circle(x, y, radius, color, 0).setStrokeStyle(4, color, 0.9).setDepth(GROUND_DEPTH).setScale(2.6);
    const pillar = this.scene.add.image(x, y - radius * 0.4, 'fx_glow').setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(radius * 2.4, radius * 4).setAlpha(0.6).setDepth(GROUND_DEPTH);
    this.scene.tweens.add({ targets: closing, scale: 1, duration: sec * 1000 });
    this.scene.tweens.add({ targets: pillar, alpha: 0.25, duration: 260, yoyo: true, repeat: -1 });
    this.scene.time.delayedCall(sec * 1000, () => [circle, closing, pillar].forEach((part) => part.destroy()));
    this.rise(x, y, radius * 0.8, [color, 0xffffff], 14);
  }

  /** Water that turns faster and faster until it bursts. */
  whirlpool(x: number, y: number, radius: number, sec: number): void {
    const layers = [2.5, 1.7].map((size, i) =>
      this.scene.add.image(x, y, 'fx_vortex').setDisplaySize(radius * size, radius * size).setTint(i === 0 ? 0x2f9db0 : 0xbff4f6).setAlpha(0).setDepth(GROUND_DEPTH),
    );
    layers.forEach((layer, i) => {
      const { scale } = layer;
      layer.setScale(scale * 1.5);
      this.scene.tweens.add({ targets: layer, scale, alpha: 0.9, duration: 260 });
      this.scene.tweens.add({ targets: layer, rotation: (i + 1) * 9, duration: sec * 1000, ease: 'Quad.easeIn', onComplete: () => layer.destroy() });
    });
  }

  /** Marks ground that stays dangerous for a while. */
  groundZone(x: number, y: number, radius: number, color: number, sec: number): void {
    const zone = this.scene.add.circle(x, y, radius, color, 0.2).setStrokeStyle(2, color, 0.7).setDepth(GROUND_DEPTH);
    this.scene.tweens.add({ targets: zone, alpha: { from: 1, to: 0.55 }, duration: 420, yoyo: true, repeat: Math.ceil(sec / 0.84) });
    this.scene.tweens.add({ targets: zone, scale: 0, delay: sec * 1000, duration: 220, onComplete: () => zone.destroy() });
    this.runeCircle(x, y, radius, color, sec * 1000);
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
    const { key, unit } = this.bit(texture);
    const emitter = this.scene.add
      .particles(x, y, key, {
        speed: { min: speed * 0.35, max: speed },
        lifespan: { min: lifeMs * 0.6, max: lifeMs },
        scale: { start: scale * unit, end: 0 },
        rotate: { min: 0, max: 360 },
        gravityY,
        tint: colors,
        emitting: false,
      })
      .setDepth(opts.depth ?? AIR_DEPTH + 2);
    emitter.explode(bits(count));
    this.scene.time.delayedCall(lifeMs + 60, () => emitter.destroy());
  }

  /** Particles that float up from a disc: healing, embers, spirits. */
  rise(x: number, y: number, radius: number, colors: number[], count: number, texture: Bit = 'particle_dot'): void {
    const { key, unit } = this.bit(texture);
    const lifeMs = 850;
    const spreadMs = 260;
    const emitter = this.scene.add
      .particles(x, y, key, {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Circle(0, 0, radius) as Phaser.Types.GameObjects.Particles.RandomZoneSource,
        },
        speedY: { min: -95, max: -45 },
        speedX: { min: -14, max: 14 },
        rotate: key === 'fx_plus' ? 0 : { start: 0, end: 220 },
        lifespan: { min: lifeMs * 0.6, max: lifeMs },
        scale: { start: (key === 'particle_dot' ? 0.9 : 0.6) * unit, end: 0 },
        tint: colors,
        frequency: spreadMs / 4,
        quantity: Math.ceil(bits(count) / 4),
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
          quantity: Math.max(1, bits(count)),
        },
        moveToX: 0,
        moveToY: 0,
        lifespan: ms,
        scale: { start: 1, end: 0.25 },
        tint: colors,
        emitting: false,
      })
      .setDepth(AIR_DEPTH);
    emitter.explode(bits(count));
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

  /** Glowing cracks: only where fire fell, so that a plain slam does not look like burning ground. */
  private crater(x: number, y: number, radius: number, ms: number): void {
    if (!this.has('fx_crater')) return;
    const hole = this.scene.add.image(x, y, 'fx_crater').setDepth(GROUND_DEPTH - 1);
    const full = (radius * 1.9) / hole.width;
    hole.setScale(full * 0.6);
    this.scene.tweens.add({ targets: hole, scale: full, duration: 140, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: hole,
      alpha: 0,
      delay: ms * 0.5,
      duration: ms * 0.5,
      onComplete: () => hole.destroy(),
    });
  }

  /** Fading copy of a sprite, left behind by a charge. */
  afterimage(source: CharacterRig, x: number, y: number, color: number): void {
    const ghost = source.ghost(x, y, color).setAlpha(0.45).setDepth(25);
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
    this.rise(x, y, radius * 0.8, [glow, 0x4ade80], Math.ceil(look.particles / 2), 'fx_plus');
    this.bloomRing(x, y, radius * 0.72, 9);
    for (const ally of allies) this.healTouch(ally, color, glow);
  }

  private healTouch(ally: Point, color: number, glow: number): void {
    this.glow(ally.x, ally.y, 34, color, 420);
    this.rise(ally.x, ally.y + 8, 16, [color, glow], 5, 'fx_plus');
  }

  /** Golden call to arms, with the skill's icon rising over the Commander. */
  warCry(x: number, y: number, radius: number, look: SkillLook, iconKey: string, allies: Point[]): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    this.runeCircle(x, y, radius * 0.7, color, 900);
    this.ring(x, y, radius, glow, 480);
    this.ring(x, y, radius, color, 480, 140);
    this.burst(x, y, [color, glow, 0xffffff], look.particles, { speed: 230, lifeMs: 520 });

    this.emblem(iconKey, x, y - 46, 50, 28);
    this.puff(x, y + 6, radius * 1.1, glow, 420, { depth: GROUND_DEPTH + 1, alpha: 0.7 });
    allies.forEach((ally, i) => this.emblem('fx_sword', ally.x, ally.y - 40, 40, 22, 80 + i * 40));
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
    whirl.setDisplaySize(radius * 2, radius * 2).setAlpha(0.75);
    const inner = this.scene.add.image(0, 0, 'fx_vortex').setTint(hexColor(look.glow)).setBlendMode(add);
    inner.setDisplaySize(radius * 1.15, radius * 1.15).setAlpha(0.6).setAngle(75);
    const edge = this.scene.add.circle(0, 0, radius, color, 0.05);
    edge.setStrokeStyle(2, hexColor(look.glow), 0.5);
    return this.scene.add.container(x, y, [whirl, inner, edge]).setDepth(13);
  }

  vortexPull(x: number, y: number, radius: number, look: SkillLook): void {
    this.gather(x, y, radius, [hexColor(look.color), hexColor(look.glow)], look.particles, 480);
  }

  meteorImpact(x: number, y: number, radius: number, look: SkillLook): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    this.scorch(x, y, radius, 2600);
    this.crater(x, y, radius, 2600);
    this.glow(x, y, radius * 1.7, color, 420);
    this.glow(x, y, radius * 0.9, 0xffffff, 200);
    this.ring(x, y, radius * 1.15, glow, 420);
    this.ring(x, y, radius * 0.8, color, 460, 90);
    this.flipbook('fx_blast', x, y - radius * 0.2, radius * 2.7, 560, { depth: AIR_DEPTH + 3, alpha: 0.92 });
    this.dustRing(x, y, radius * 0.95, 9);
    this.burst(x, y, [color, glow, 0xef4444], look.particles, { speed: 300, lifeMs: 620, scale: 1.3 });
    // Rocks thrown up, falling back down.
    this.burst(x, y, [0x8a7468, 0x6b4a3a, 0xa0522d], 14, { speed: 280, lifeMs: 820, gravityY: 460, texture: 'fx_rock' });
    this.rise(x, y, radius * 0.6, [color, glow], 10);
  }

  /** Dust and light where an enemy slam lands. */
  slamImpact(x: number, y: number, radius: number): void {
    this.scorch(x, y, radius * 0.9, 1400);
    this.glow(x, y, radius * 1.3, 0xef4444, 320);
    this.ring(x, y, radius * 1.1, 0xfca5a5, 340);
    this.dustRing(x, y, radius * 0.85, 7);
    this.burst(x, y, [0xa8998a, 0x8a7a6c, 0xc7b8a6], 12, { speed: 240, lifeMs: 640, gravityY: 320, texture: 'fx_rock' });
  }

  /** An enemy bursting when it falls. */
  defeat(x: number, y: number, radius: number, color: number, isBoss: boolean): void {
    this.glow(x, y, radius * 2.4, color, 320);
    this.puff(x, y, radius * (isBoss ? 5 : 3.6), color, isBoss ? 760 : 440);
    this.burst(x, y, [color, 0xffffff], isBoss ? 40 : 10, {
      speed: isBoss ? 320 : 170,
      lifeMs: isBoss ? 800 : 480,
      scale: isBoss ? 1.6 : 1.1,
    });
    if (!isBoss) return;
    this.flipbook('fx_blast', x, y - radius * 0.4, radius * 5.5, 820, { delay: 120, depth: AIR_DEPTH + 3 });
    this.burst(x, y, [color, 0xc7b8a6], 16, { speed: 300, lifeMs: 900, scale: 1.3, gravityY: 420, texture: 'fx_rock' });
  }

  /** Someone breaking into bits of what they are made of. `angle` is where the blow sent them. */
  shatter(rig: CharacterRig, at: Point, material: ImpactMaterial, color: number, angle: number, isBoss: boolean): void {
    const colors = material.colors.length > 0 ? material.colors.map(hexColor) : [color];
    this.burst(at.x, at.y, colors, Math.round(material.count * (isBoss ? 2.2 : 1)), {
      speed: material.speed * (isBoss ? 1.4 : 1),
      lifeMs: isBoss ? 950 : 620,
      scale: isBoss ? 1.5 : 1,
      gravityY: material.gravityY,
      texture: material.bit,
    });
    if (!material.breaks) return;
    const push = { x: Math.cos(angle) * 60, y: Math.sin(angle) * 60 };
    for (const piece of rig.pieces()) {
      const away = { x: piece.x - at.x, y: piece.y - at.y };
      const reach = isBoss ? 1.9 : 1.5;
      const land = { x: piece.x + away.x * reach + push.x * Math.random(), y: at.y + rig.size * 0.38 + away.y * 0.25 + push.y * Math.random() * 0.6 };
      const from = { x: piece.x, y: piece.y };
      const hop = rig.size * (0.35 + Math.random() * 0.45);
      const spin = (Math.random() - 0.5) * 5;
      const turned = piece.rotation;
      const clock = { p: 0 };
      piece.setDepth(24);
      this.scene.tweens.add({
        targets: clock,
        p: 1,
        duration: isBoss ? 620 : 400,
        onUpdate: () => {
          const { p } = clock;
          piece.setPosition(from.x + (land.x - from.x) * p, from.y + (land.y - from.y) * p * p - hop * 4 * p * (1 - p)).setRotation(turned + spin * p);
        },
      });
      this.scene.tweens.add({ targets: piece, alpha: 0, delay: isBoss ? 1500 : 620, duration: 380, onComplete: () => piece.destroy() });
    }
  }

  /** A shield closing around one unit. */
  shieldUp(x: number, y: number, look: SkillLook): void {
    const color = hexColor(look.color);
    this.emblem('fx_shield', x, y - 14, 46, 14);
    this.ring(x, y, 34, color, 420);
    this.glow(x, y, 38, color, 420);
    this.rise(x, y + 10, 16, [color, hexColor(look.glow)], 6);
  }

  /** A small word that floats up and fades. */
  callout(x: number, y: number, text: string, color = '#dbeafe'): void {
    const label = this.scene.add
      .text(x, y, text, { resolution: TEXT_RESOLUTION, fontSize: '12px', fontStyle: 'bold', color, stroke: '#0f172a', strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(AIR_DEPTH + 2);
    this.scene.tweens.add({ targets: label, y: y - 26, alpha: 0, duration: 750, onComplete: () => label.destroy() });
  }

  /** Two elements meet: both colours rush in, then the new one bursts out. */
  reaction(x: number, y: number, radius: number, color: number, first: number, second: number): void {
    this.ring(x, y, radius * 0.7, first, 220);
    this.ring(x, y, radius * 0.7, second, 220, 60);
    this.glow(x, y, radius * 1.3, color, 420);
    this.ring(x, y, radius * 1.15, color, 460, 90);
    this.puff(x, y, radius * 1.9, color, 620);
    this.burst(x, y, [color, first, second], 22, { speed: 240, lifeMs: 560, scale: 1.2 });
  }

  /** The Commander turns a blow back on whoever dealt it. */
  parry(from: Point, foe: Point, radius: number): void {
    const angle = Math.atan2(foe.y - from.y, foe.x - from.x);
    this.glow(foe.x, foe.y, radius * 2.6, 0xfff7d6, 260);
    this.slash(foe.x, foe.y, angle, 0xfff7d6, radius * 2.4);
    this.slash(foe.x, foe.y, angle + Math.PI / 2, 0xfbbf24, radius * 2);
    this.ring(from.x, from.y, 60, 0xfbbf24, 300);
    this.ring(foe.x, foe.y, radius * 3, 0xffffff, 380);
    this.burst(foe.x, foe.y, [0xffffff, 0xfde68a, 0xfbbf24], 26, { speed: 330, lifeMs: 460, scale: 1.1 });
  }

  /** A few wisps drifting from one to the other. */
  /** Two friends send their power at one spot together. */
  duoFlash(a: Point, b: Point, target: Point, look: Pick<SkillLook, 'color' | 'glow'>): void {
    const [color, glow] = [hexColor(look.color), hexColor(look.glow)];
    for (const { x, y } of [a, b]) this.runeCircle(x, y + 12, 46, color, 700);
    this.soulStream(a, target, look);
    this.soulStream(b, target, { ...look, color: look.glow, glow: look.color });
    this.glow(target.x, target.y, 90, glow, 520);
    this.burst(target.x, target.y, [color, glow, 0xffffff], 18, { speed: 240, lifeMs: 540 });
  }

  soulStream(from: Point, to: Point, look: Pick<SkillLook, 'color' | 'glow'>): void {
    const [color, glow] = [hexColor(look.color), hexColor(look.glow)];
    this.glow(from.x, from.y, 36, color, 300);
    const wisps = 4;
    for (let i = 0; i < wisps; i += 1) {
      const wisp = this.scene.add
        .image(from.x, from.y, 'fx_glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(i % 2 ? glow : color)
        .setDisplaySize(22, 22)
        .setDepth(AIR_DEPTH);
      const side = (i - (wisps - 1) / 2) * 26;
      const end = { x: to.x, y: to.y };
      this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 460,
        delay: i * 45,
        ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          const k = tween.getValue() ?? 0;
          wisp.setPosition(from.x + (end.x - from.x) * k + side * Math.sin(k * Math.PI), from.y + (end.y - from.y) * k);
        },
        onComplete: () => {
          wisp.destroy();
          this.glow(end.x, end.y, 26, glow, 220);
        },
      });
    }
  }

  springPulse(x: number, y: number, radius: number, look: SkillLook): void {
    const colors = [hexColor(look.color), hexColor(look.glow)];
    this.ring(x, y, radius, colors[0]!, 480);
    this.rise(x, y, radius * 0.8, colors, look.particles, 'fx_plus');
    this.rise(x, y, radius * 0.8, colors, Math.ceil(look.particles / 2), 'fx_leaf');
  }

  /** Spikes of ice shooting up one after the other along a line. */
  iceLance(from: Point, to: Point, look: SkillLook): void {
    const color = hexColor(look.color);
    const glow = hexColor(look.glow);
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    this.glow(from.x, from.y, 50, color, 300);
    const steps = 9;
    for (let i = 1; i <= steps; i += 1) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      this.scene.time.delayedCall(i * 18, () => {
        this.growIce(x, y, 34, color);
        this.glow(x, y, 40, color, 260);
        this.burst(x, y, [color, glow], 4, { speed: 150, lifeMs: 380, texture: 'fx_shard', scale: 0.8 });
      });
    }
    if (!this.has('fx_shard')) return;
    const lance = this.scene.add
      .image(from.x, from.y, 'fx_shard')
      .setTint(glow)
      .setRotation(angle + Math.PI / 2)
      .setDepth(AIR_DEPTH + 2);
    lance.setScale(34 / lance.width, 110 / lance.height);
    this.scene.tweens.add({ targets: lance, x: to.x, y: to.y, duration: 190, onComplete: () => lance.destroy() });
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
        this.bloomRing(caster.x, caster.y, radius * 0.65, 8);
        for (const ally of at.allies) this.healTouch(ally, color, glow);
        break;
      case 'quake_bloom':
        this.glow(caster.x, caster.y, radius * 1.2, color, 460, GROUND_DEPTH);
        this.burst(caster.x, caster.y + 10, [0x94a3b8, 0x7c8ba3, color], 14, {
          speed: 230,
          lifeMs: 680,
          gravityY: 320,
          texture: 'fx_rock',
        });
        this.dustRing(caster.x, caster.y + 8, radius * 0.45, 8);
        this.bloomRing(caster.x, caster.y, radius * 0.75, 10);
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
        this.puff(caster.x, caster.y, 62, glow, 300);
        this.burst(caster.x, caster.y, [color, glow], look.particles, {
          speed: 190,
          lifeMs: 380,
          scale: 0.7,
          texture: look.style === 'arrows' ? 'fx_leaf' : 'fx_shard',
        });
        break;
      case 'implosion':
        this.whirl(target.x, target.y, radius, color, 230);
        this.gather(target.x, target.y, radius, [color, glow], look.particles, 230);
        this.explodeLater(230, target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'thorns':
        this.growThorns(target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'ice_blades':
      case 'shadow_blades':
        // The strikes follow the caster; this is where it vanishes.
        this.puff(caster.x, caster.y, 72, color, 360);
        this.burst(caster.x, caster.y, [color, glow], look.particles, { speed: 180, lifeMs: 420, texture: 'fx_shard', scale: 0.8 });
        break;
      case 'spores':
        this.runeCircle(caster.x, caster.y + 6, radius, color, 900);
        this.puff(caster.x, caster.y, radius * 1.5, glow, 520, { alpha: 0.7 });
        this.rise(caster.x, caster.y, radius * 0.7, [color, glow], look.particles, 'fx_leaf');
        this.bloomRing(caster.x, caster.y, radius * 0.6, 6);
        break;
      case 'blueprint':
        this.runeCircle(caster.x, caster.y + 6, radius, color, 1000);
        this.runeCircle(caster.x, caster.y + 6, radius * 0.6, glow, 800);
        this.gather(caster.x, caster.y - 20, radius, [color, glow, 0xffffff], look.particles, 320);
        this.glow(caster.x, caster.y - 20, radius * 0.8, color, 420);
        break;
      case 'blizzard':
        this.blizzard(target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'glacier':
        this.dustRing(target.x, target.y + 10, radius * 0.7, 8, 0xe0f2fe);
        this.ring(target.x, target.y, radius, glow, 420);
        this.glow(target.x, target.y, radius * 1.1, color, 380);
        this.growIce(target.x, target.y, radius, color);
        this.burst(target.x, target.y, [color, glow], look.particles, { speed: 260, lifeMs: 560, gravityY: 260, texture: 'fx_shard' });
        break;
      case 'storm':
        this.dustRing(caster.x, caster.y + 10, 70, 8);
        this.ring(caster.x, caster.y, 110, color, 420);
        this.glow(caster.x, caster.y, 120, glow, 380);
        for (let i = 0; i < 5; i += 1) {
          const angle = (Math.PI * 2 * i) / 5;
          this.lightning([caster, { x: caster.x + Math.cos(angle) * 84, y: caster.y + Math.sin(angle) * 60 }], color);
        }
        this.burst(caster.x, caster.y, [color, glow, 0xffffff], look.particles, { speed: 280, lifeMs: 460, texture: 'fx_shard' });
        break;
      case 'inferno':
        this.ring(target.x, target.y, radius, glow, 420);
        this.glow(target.x, target.y, radius * 1.3, color, 460);
        this.puff(target.x, target.y, radius * 1.7, color, 520, { alpha: 0.7 });
        this.rise(target.x, target.y, radius * 0.8, [color, glow, 0xffffff], look.particles);
        this.burst(target.x, target.y, [color, glow], look.particles, { speed: 270, lifeMs: 520 });
        break;
      case 'eclipse':
        this.runeCircle(caster.x, caster.y + 6, radius, color, 1100);
        this.glow(caster.x, caster.y - 24, radius * 1.3, 0x1e1038, 700, GROUND_DEPTH);
        this.gather(caster.x, caster.y - 24, radius * 1.2, [color, glow], look.particles, 360);
        this.ring(caster.x, caster.y - 24, radius * 0.6, glow, 700);
        this.puff(caster.x, caster.y, radius, color, 520, { alpha: 0.6 });
        break;
      case 'time_stop':
        this.stopClock(caster.x, caster.y - 20, color, glow);
        break;
      case 'gold_rain':
        this.rainGold(target.x, target.y, radius, color, glow, look.particles);
        break;
      case 'tidal_wave':
        this.whirl(target.x, target.y, radius * 0.8, color, 420);
        for (let wave = 0; wave < 4; wave += 1) this.ring(target.x, target.y, radius * (0.4 + wave * 0.22), wave % 2 ? glow : color, 420, wave * 90);
        this.glow(target.x, target.y, radius * 1.2, color, 520, GROUND_DEPTH);
        for (let i = 0; i < 8; i += 1) {
          const angle = (Math.PI * i) / 4;
          this.puff(target.x + Math.cos(angle) * radius * 0.6, target.y + Math.sin(angle) * radius * 0.45, radius * 0.6, glow, 520, { alpha: 0.7, delay: 60 + i * 25 });
        }
        this.burst(target.x, target.y, [color, glow, 0xffffff], look.particles, { speed: 280, lifeMs: 640, gravityY: 420 });
        break;
      case 'mirror_blades':
        this.mirror(caster.x, caster.y, look);
        break;
      case 'black_hole':
        this.openBlackHole(target.x, target.y, radius, color, glow, look.particles);
        break;
    }
  }

  /** A face of glass goes to pieces: what follows belongs to somebody else. */
  mirror(x: number, y: number, look: SkillLook): void {
    const colors = [hexColor(look.color), hexColor(look.glow)];
    this.puff(x, y, 76, colors[0]!, 380);
    this.ring(x, y - 10, 46, colors[1]!, 360);
    this.burst(x, y - 10, [...colors, 0xffffff], look.particles, { speed: 210, lifeMs: 480, texture: 'fx_shard' });
  }

  /** A big clock face whose hands run fast and then stand still, while a wave passes over the field. */
  private stopClock(x: number, y: number, color: number, glow: number): void {
    const size = 84;
    const dial = this.scene.add.graphics().setDepth(AIR_DEPTH + 3);
    dial.fillStyle(0x0b2036, 0.45).fillCircle(0, 0, size);
    dial.lineStyle(5, color, 0.95).strokeCircle(0, 0, size);
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * i) / 6;
      const inner = i % 3 === 0 ? 0.74 : 0.86;
      dial.lineStyle(i % 3 === 0 ? 4 : 2, glow, 1).lineBetween(Math.cos(a) * size * inner, Math.sin(a) * size * inner, Math.cos(a) * size * 0.95, Math.sin(a) * size * 0.95);
    }
    const hand = (length: number, width: number) => this.scene.add.graphics().lineStyle(width, 0xffffff, 1).lineBetween(0, 6, 0, -length).setDepth(AIR_DEPTH + 4);
    const hands = [hand(size * 0.72, 4), hand(size * 0.48, 6)];
    const all = [dial, ...hands];
    for (const part of all) part.setPosition(x, y).setScale(0.3).setAlpha(0);
    this.scene.tweens.add({ targets: all, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: hands[0], rotation: Math.PI * 4, duration: 460, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: hands[1], rotation: Math.PI * 1.5, duration: 460, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: all, alpha: 0, scale: 1.25, delay: 900, duration: 320, onComplete: () => all.forEach((part) => part.destroy()) });
    for (let wave = 0; wave < 3; wave += 1) this.ring(x, y, 170 + wave * 130, wave % 2 ? glow : color, 620, 260 + wave * 90);
    this.glow(x, y, 260, color, 700, GROUND_DEPTH);
  }

  private rainGold(x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    this.runeCircle(x, y, radius, color, 900);
    this.glow(x, y, radius * 1.2, color, 700, GROUND_DEPTH);
    this.rise(x, y, radius * 0.8, [color, glow], Math.ceil(count / 2));
    if (!this.has('loot_gold')) return;
    for (let i = 0; i < bits(count); i += 1) {
      const angle = i * 2.4;
      const reach = radius * Math.sqrt((i + 0.5) / count) * 0.95;
      const at = { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach * 0.75 };
      const coin = this.scene.add.image(at.x - 26, at.y - 230, 'loot_gold').setDisplaySize(24, 24).setDepth(AIR_DEPTH + 2).setAlpha(0);
      const { scaleX } = coin;
      this.scene.tweens.add({ targets: coin, alpha: 1, duration: 60, delay: i * 16 });
      this.scene.tweens.add({ targets: coin, scaleX: { from: scaleX, to: -scaleX }, duration: 130, yoyo: true, repeat: 2, delay: i * 16 });
      this.scene.tweens.add({
        targets: coin,
        ...at,
        duration: 260,
        delay: i * 16,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.burst(at.x, at.y, [color, glow], 3, { speed: 130, lifeMs: 300, scale: 0.6 });
          this.scene.tweens.add({ targets: coin, y: at.y - 18, alpha: 0, duration: 260, ease: 'Quad.easeOut', onComplete: () => coin.destroy() });
        },
      });
    }
  }

  /** Two crossing cuts and splinters, where an assassin strikes. */
  crossCut(x: number, y: number, color: number): void {
    this.slash(x, y, Math.PI / 4, color, 96);
    this.slash(x, y, (Math.PI * 3) / 4, 0xffffff, 84);
    this.glow(x, y, 46, color, 260);
    this.burst(x, y, [color, 0xffffff], 9, { speed: 230, lifeMs: 380, texture: 'fx_shard', scale: 0.8 });
  }

  helperArrive(x: number, y: number, color: number): void {
    this.runeCircle(x, y + 14, 34, color, 700);
    this.puff(x, y, 66, color, 420);
    this.rise(x, y + 10, 18, [color, 0xffffff], 8);
  }

  /** A blow glances off a raised shield. */
  shieldSpark(x: number, y: number, angle: number, radius: number): void {
    const at = { x: x + Math.cos(angle) * radius * 1.1, y: y + Math.sin(angle) * radius * 1.1 };
    this.ring(at.x, at.y, radius * 0.8, 0xe2e8f0, 200);
    this.burst(at.x, at.y, [0xffffff, 0xfbbf24], 5, { speed: 170, lifeMs: 260, scale: 0.7 });
  }

  /** Motes of life flying from a healer to its friend. */
  /** Something thrown in a high curve. */
  lob(from: Point, to: Point, color: number, sec: number): void {
    const flask = this.scene.add.image(from.x, from.y - 24, 'fx_glow').setDisplaySize(26, 26).setTint(color).setDepth(AIR_DEPTH);
    const flight = { t: 0 };
    this.scene.tweens.add({
      targets: flight,
      t: 1,
      duration: sec * 1000,
      onUpdate: () => flask.setPosition(from.x + (to.x - from.x) * flight.t, from.y - 24 + (to.y - from.y + 24) * flight.t - Math.sin(flight.t * Math.PI) * 80),
      onComplete: () => flask.destroy(),
    });
  }

  mendBeam(from: Point, to: Point, color: number): void {
    this.runeCircle(from.x, from.y + 14, 30, color, 520);
    for (let i = 0; i < 6; i += 1) {
      const mote = this.scene.add.image(from.x, from.y - 14, 'fx_glow').setDisplaySize(20, 20).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(AIR_DEPTH);
      const side = (i % 2 === 0 ? 1 : -1) * (14 + i * 4);
      const middle = { x: (from.x + to.x) / 2 + side, y: (from.y + to.y) / 2 - 26 };
      const flight = { t: 0 };
      this.scene.tweens.add({
        targets: flight,
        t: 1,
        delay: i * 45,
        duration: 340,
        onUpdate: () => {
          const { t } = flight;
          mote.setPosition(
            (1 - t) ** 2 * from.x + 2 * t * (1 - t) * middle.x + t * t * to.x,
            (1 - t) ** 2 * (from.y - 14) + 2 * t * (1 - t) * middle.y + t * t * to.y,
          );
        },
        onComplete: () => mote.destroy(),
      });
    }
    this.healTouch(to, color, 0xd9f99d);
  }

  /** A jagged bolt that jumps from one point to the next. */
  lightning(through: Point[], color: number): void {
    const bolt = this.scene.add.graphics().setDepth(AIR_DEPTH + 2).setBlendMode(Phaser.BlendModes.ADD);
    for (const [width, tint, alpha] of [[7, color, 0.45], [2.5, 0xffffff, 0.95]] as const) {
      bolt.lineStyle(width, tint, alpha).beginPath();
      through.forEach((point, i) => {
        const from = through[i - 1];
        if (!from) {
          bolt.moveTo(point.x, point.y);
          return;
        }
        for (let step = 1; step <= 5; step += 1) {
          const jitter = step === 5 ? 0 : 9;
          bolt.lineTo(
            from.x + ((point.x - from.x) * step) / 5 + (Math.random() * 2 - 1) * jitter,
            from.y + ((point.y - from.y) * step) / 5 + (Math.random() * 2 - 1) * jitter,
          );
        }
      });
      bolt.strokePath();
    }
    for (const point of through.slice(1)) this.burst(point.x, point.y, [color, 0xffffff], 6, { speed: 140, lifeMs: 260 });
    this.scene.tweens.add({ targets: bolt, alpha: 0, duration: 240, onComplete: () => bolt.destroy() });
  }

  /** A mushroom bursts into a cloud. */
  sporeBlast(x: number, y: number, radius: number, color: number): void {
    this.glow(x, y, radius * 1.4, 0xfbbf24, 320);
    this.puff(x, y, radius * 2.1, color, 620);
    this.puff(x - radius * 0.3, y - 10, radius * 1.3, 0xfbbf24, 460);
    this.ring(x, y, radius, 0xfde047, 380);
    this.burst(x, y, [color, 0xfbbf24, 0xfff7ed], 18, { speed: 280, lifeMs: 560 });
  }

  /** Something just froze. */
  iceTouch(x: number, y: number, radius: number): void {
    this.growIce(x, y, radius * 1.3, 0xbae6fd);
    this.burst(x, y, [0xe0f2fe, 0x7dd3fc], 8, { speed: 130, lifeMs: 420, texture: 'fx_shard', scale: 0.6 });
  }

  /** Splinters of ice standing up in a ring. */
  private growIce(x: number, y: number, radius: number, color: number): void {
    if (!this.has('fx_shard')) return;
    const count = radius > 60 ? 15 : 7;
    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.4 + 0.2;
      const reach = radius * (0.45 + 0.4 * ((i * 0.618) % 1));
      const lean = Math.cos(angle);
      const shard = this.scene.add
        .image(x + lean * reach, y + Math.sin(angle) * reach * 0.7 + 14, 'fx_shard')
        .setOrigin(0.5, 0.9)
        .setAngle(lean * 32)
        .setTint(i % 2 ? color : 0xdff4ff)
        .setDepth(Math.sin(angle) < 0 ? 25 : AIR_DEPTH - 3);
      const full = (Math.min(26, radius * 0.5) * (0.8 + (i % 3) * 0.2)) / shard.width;
      shard.setScale(full, 0);
      this.scene.tweens.add({ targets: shard, scaleY: full * 1.5, delay: i * 22, duration: 150, ease: 'Back.easeOut' });
      this.scene.tweens.add({
        targets: shard,
        alpha: 0,
        delay: 620 + i * 22,
        duration: 260,
        onComplete: () => shard.destroy(),
      });
    }
  }

  private blizzard(x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    this.runeCircle(x, y, radius, color, 1200);
    this.whirl(x, y, radius * 1.15, glow, 620);
    this.ring(x, y, radius, glow, 520);
    this.glow(x, y, radius * 1.2, color, 620, GROUND_DEPTH);
    for (let i = 0; i < 5; i += 1) {
      const angle = i * 2.4;
      this.puff(x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.4, radius * 0.9, 0xe0f2fe, 560, {
        alpha: 0.65,
        delay: i * 60,
      });
    }
    const { key, unit } = this.bit('fx_shard');
    const hail = this.scene.add
      .particles(x, y - 130, key, {
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Circle(0, 0, radius * 0.8) as Phaser.Types.GameObjects.Particles.RandomZoneSource,
        },
        speedY: { min: 380, max: 470 },
        speedX: { min: -40, max: -20 },
        rotate: 180,
        lifespan: 330,
        scale: { start: 0.9 * unit, end: 0.6 * unit },
        tint: [color, glow, 0xffffff],
        frequency: 40,
        quantity: Math.ceil(bits(count) / 10),
        duration: 420,
      })
      .setDepth(AIR_DEPTH + 2);
    this.scene.time.delayedCall(820, () => hail.destroy());
    this.growIce(x, y, radius * 0.85, color);
  }

  private explodeLater(delay: number, x: number, y: number, radius: number, color: number, glow: number, count: number): void {
    this.scene.time.delayedCall(delay, () => {
      this.glow(x, y, radius * 1.3, color, 380);
      this.ring(x, y, radius * 1.1, glow, 380);
      this.puff(x, y, radius * 1.9, color, 420, { alpha: 0.88 });
      this.burst(x, y, [color, glow, 0xffffff], count, { speed: 260, lifeMs: 480 });
      this.burst(x, y, [color, glow], Math.ceil(count / 2), { speed: 300, lifeMs: 560, texture: 'fx_shard' });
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
        this.dustRing(x, y + 10, radius * 0.7, 7);
        this.burst(x, y, [color, glow, 0xffffff], count, { speed: 240, lifeMs: 420 });
        this.burst(x, y, [color, glow], 7, { speed: 230, lifeMs: 480, texture: 'fx_shard' });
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
    this.dustRing(x, y + 16, radius * 0.55, 6, 0x7a6248);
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
    let core: Phaser.GameObjects.Image | Phaser.GameObjects.Arc;
    if (this.has('fx_hole')) core = this.scene.add.image(x, y, 'fx_hole');
    else core = this.scene.add.circle(x, y, radius * 0.34, 0x05060f, 0.96).setStrokeStyle(4, color, 1);
    const full = core instanceof Phaser.GameObjects.Image ? (radius * 1.5) / core.width : 1;
    core.setDepth(AIR_DEPTH).setScale(full * 0.1);
    this.scene.tweens.add({ targets: core, scale: full, duration: holdMs * 0.6, ease: 'Back.easeOut' });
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
