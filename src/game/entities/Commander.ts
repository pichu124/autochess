import Phaser from 'phaser';
import { computeMitigatedDamage } from '../../core/combat';
import type { CommanderEffectiveStats } from '../../core/types';
import { type Facing, turnToward } from '../../core/facing';
import { glide } from '../../core/terrain';
import { TERRAIN_CONFIG, VFX_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { sfx } from '../sfx';
import { TEXT_RESOLUTION } from '../renderScale';
import type { InputVector } from '../systems/VirtualJoystick';
import { look } from '../look';
import { CharacterRig } from './CharacterRig';

export class Commander {
  readonly container: Phaser.GameObjects.Container;
  private readonly rig: CharacterRig;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly shieldFill: Phaser.GameObjects.Rectangle;
  private readonly magnetRing: Phaser.GameObjects.Arc;
  private readonly scene: Phaser.Scene;

  hp: number;
  private stats: CommanderEffectiveStats;
  readonly baseMagnetRadius: number;
  magnetRadius: number;
  alive = true;
  private facing: Facing = 1;
  private regenAccum = 0;
  /** A curse can take this away. */
  canHeal = true;
  /** World pixels per second; on ice it lags behind the stick. */
  private speed = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, x: number, y: number, stats: CommanderEffectiveStats, readonly textureKey: string) {
    this.scene = scene;
    this.stats = stats;
    this.hp = stats.hp;
    this.baseMagnetRadius = stats.magnetRadius;
    this.magnetRadius = stats.magnetRadius;

    const size = VFX_CONFIG.sprites.commander;
    const head = -size * 0.56 - 5;
    const shadow = scene.add.ellipse(0, size * 0.42, size * 0.63, size * 0.23, 0x000000, 0.35);
    this.magnetRing = scene.add.circle(0, 0, this.magnetRadius, 0xfacc15, 0.03);
    this.magnetRing.setStrokeStyle(1, 0xfacc15, 0.16);

    this.rig = new CharacterRig(scene, textureKey, size);

    const hpBg = scene.add.rectangle(0, head, 46, 6, 0x0f172a, 0.9);
    hpBg.setStrokeStyle(1, 0x334155, 1);
    this.hpFill = scene.add.rectangle(-22, head, 44, 4, look().colors.commander, 1).setOrigin(0, 0.5);

    this.shieldFill = scene.add.rectangle(-22, head - 5, 0, 3, 0xf8fafc, 0.95).setOrigin(0, 0.5);

    this.container = scene.add
      .container(x, y, [shadow, this.magnetRing, this.rig.view, hpBg, this.hpFill, this.shieldFill])
      .setDepth(35);
    this.updateHpBar();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  get maxHp(): number {
    return this.stats.hp;
  }

  /** Applies new gear or talent stats, keeping the current HP percentage. */
  applyStats(stats: CommanderEffectiveStats): void {
    const ratio = this.hp / Math.max(1, this.maxHp);
    this.stats = stats;
    if (this.alive) {
      this.hp = Math.max(1, Math.min(stats.hp, Math.round(stats.hp * ratio)));
    }
    this.updateHpBar();
  }

  private tickRegen(dtSec: number): void {
    if (!this.canHeal || this.stats.hpRegenPctPerSec <= 0 || this.hp >= this.maxHp) return;
    this.regenAccum += dtSec;
    if (this.regenAccum < 1) return;
    this.regenAccum -= 1;
    const amount = Math.max(1, Math.round((this.maxHp * this.stats.hpRegenPctPerSec) / 100));
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.updateHpBar();
  }

  get isMoving(): boolean {
    return Math.hypot(this.speed.x, this.speed.y) > 3;
  }

  update(dtSec: number, input: InputVector, worldWidth: number, worldHeight: number, onIce = false): void {
    if (!this.alive) return;
    this.tickRegen(dtSec);
    const wanted = { x: input.x * this.stats.moveSpeed, y: input.y * this.stats.moveSpeed };
    this.speed = onIce ? glide(this.speed, wanted, dtSec, TERRAIN_CONFIG.iceGrip) : wanted;
    if (this.isMoving) {
      const margin = 28;
      this.container.x = Phaser.Math.Clamp(
        this.container.x + this.speed.x * dtSec,
        margin,
        worldWidth - margin,
      );
      this.container.y = Phaser.Math.Clamp(
        this.container.y + this.speed.y * dtSec,
        margin,
        worldHeight - margin,
      );
      this.facing = turnToward(this.facing, input.x, 0.15);
      this.rig.face(this.facing);
    }
  }

  /** Raises the sword to give an order. */
  playCommand(): void {
    if (this.alive) this.rig.play('command');
  }

  cheer(loop: boolean): void {
    if (this.alive) this.rig.play('cheer', loop);
  }

  setMagnetBoost(radiusOverride: number | null): void {
    this.magnetRadius = radiusOverride ?? this.baseMagnetRadius;
    const scale = this.magnetRadius / Math.max(1, this.baseMagnetRadius);
    this.magnetRing.setScale(scale);
    if (radiusOverride !== null) {
      this.magnetRing.setFillStyle(0x38bdf8, 0.12);
      this.magnetRing.setStrokeStyle(2, 0x38bdf8, 0.72);
    } else {
      this.magnetRing.setFillStyle(0xfacc15, 0.03);
      this.magnetRing.setStrokeStyle(1, 0xfacc15, 0.16);
    }
  }

  /** Takes blows before health does. */
  private shield = 0;

  addShield(amount: number): void {
    this.shield = Math.max(this.shield, Math.round(amount));
    this.updateHpBar();
  }

  dropShield(): void {
    this.shield = 0;
    this.updateHpBar();
  }

  /** Everything lost to blows so far in this run. */
  damageTaken = 0;

  /** Someone may step in front: what is left of the blow. */
  guard: (damage: number) => number = (damage) => damage;

  /** Asked when health runs out: the share of health to go on with, 0 to fall. */
  onFatal: () => number = () => 0;

  takeDamage(rawAmount: number, isCrit = false): number {
    if (!this.alive) return 0;
    const dealt = this.guard(computeMitigatedDamage(rawAmount, this.stats.def, this.stats.damageReductionPct));
    const soaked = Math.min(this.shield, dealt);
    this.shield -= soaked;
    const lost = Math.min(this.hp, dealt - soaked);
    this.damageTaken += lost;
    this.hp -= lost;
    this.updateHpBar();
    this.spawnFloatingText(isCrit ? `-${dealt}!` : `-${dealt}`, '#f87171', isCrit ? 16 : 13);

    sfx('hurt', this.x);
    EventBus.emit('fx:shake', { strength: 'medium' });
    this.rig.flinch();
    this.rig.setTint(0xf87171);
    this.scene.time.delayedCall(90, () => {
      if (this.alive) this.rig.clearTint();
    });

    const riseWithPct = this.hp <= 0 ? this.onFatal() : 0;
    if (riseWithPct > 0) {
      this.hp = Math.round((this.maxHp * riseWithPct) / 100);
      this.updateHpBar();
    } else if (this.hp <= 0) {
      this.alive = false;
      this.rig.play('fall');
      this.container.setAlpha(0.6);
    }
    return dealt;
  }

  /** Helped up again after a fall. */
  rise(hpPct: number): void {
    this.alive = true;
    this.container.setAlpha(1);
    this.rig.clearTint();
    this.rig.play('cheer');
    this.setHpPct(hpPct);
  }

  /** Takes a blow meant for someone else, down to `floorPct` of health. Returns what was taken. */
  takeFor(damage: number, floorPct: number): number {
    if (!this.alive) return 0;
    const room = this.shield + Math.max(0, this.hp - (this.maxHp * floorPct) / 100);
    const taken = Math.min(damage, room);
    const soaked = Math.min(this.shield, taken);
    this.shield -= soaked;
    this.hp -= taken - soaked;
    this.damageTaken += taken - soaked;
    this.updateHpBar();
    return taken;
  }

  get atk(): number {
    return this.stats.atk;
  }

  get def(): number {
    return this.stats.def;
  }

  /** Pays part of max HP for an event. Never kills. */
  payHp(pct: number): void {
    if (!this.alive || pct <= 0) return;
    const cost = Math.min(this.hp - 1, Math.round((this.maxHp * pct) / 100));
    this.hp -= cost;
    this.updateHpBar();
    this.spawnFloatingText(`-${cost}`, '#f87171', 14);
  }

  setHpPct(pct: number): void {
    this.hp = Math.max(1, Math.min(this.maxHp, Math.round((this.maxHp * pct) / 100)));
    this.updateHpBar();
  }

  heal(amount: number): number {
    if (!this.alive || !this.canHeal) return 0;
    const actual = Math.max(0, Math.min(this.maxHp - this.hp, Math.round(amount)));
    this.hp += actual;
    this.updateHpBar();
    this.spawnFloatingText(`+${actual > 0 ? actual : Math.round(amount)}`, '#4ade80', 14);
    return actual;
  }

  showDodgeText(): void {
    if (!this.alive) return;
    this.spawnFloatingText(t('combat.dodge'), '#38bdf8', 13);
  }

  private spawnFloatingText(text: string, color: string, sizePx: number): void {
    const label = this.scene.add
      .text(this.container.x, this.container.y - 44, text, {
        resolution: TEXT_RESOLUTION,
        fontSize: `${sizePx}px`,
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(92);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 34,
      alpha: 0,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  /** The player chose other colours. */
  recolor(): void {
    this.hpFill.setFillStyle(look().colors.commander);
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = 44 * pct;
    this.shieldFill.width = 44 * Phaser.Math.Clamp(this.shield / Math.max(1, this.maxHp), 0, 1);
  }

  destroy(): void {
    this.container.destroy();
  }
}
