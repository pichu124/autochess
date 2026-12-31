import Phaser from 'phaser';
import { isAwake, starMarks } from '../../core/awakening';
import { computeManaGainOnHit } from '../../core/combat';
import { evolutionOf, unitColor } from '../../core/evolution';
import { NO_GEAR_EFFECTS } from '../../core/gear';
import { type Facing, turnToward } from '../../core/facing';
import type { Mood, UnitOrder, RelicRules, GearEffects, StarLevel, UnitDefinition, UnitEffectiveStats, UnitEvolution, UnitInstance } from '../../core/types';
import { EVOLUTIONS, RIG_CONFIG, SHOP_CONFIG, UNIT_MAP, VFX_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { TEXT_RESOLUTION } from '../renderScale';
import { look } from '../look';
import { CharacterRig } from './CharacterRig';
import type { Enemy } from './Enemy';

const FALLEN_ALPHA = 0.5;
const LEAP_HEIGHT = 46;

export function getStarSpriteSize(star: StarLevel): number {
  return VFX_CONFIG.sprites.unitByStar[star];
}

const starText = (unit: UnitInstance): string => {
  const marks = starMarks(unit, UNIT_MAP, SHOP_CONFIG.awakening);
  return `${unit.evolution ? `◆${marks}◆` : marks}${unit.fused ? ' +' : ''}`;
};

const WINGS_KEY = 'fx_wings';

/** A pair of light wings, white so that each unit can have its own colour. */
function wingsTexture(scene: Phaser.Scene): string {
  if (scene.textures.exists(WINGS_KEY)) return WINGS_KEY;
  const texture = scene.textures.createCanvas(WINGS_KEY, 256, 160)!;
  const ctx = texture.getContext();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(128, 104);
    ctx.scale(side, 1);
    for (let i = 0; i < 6; i += 1) {
      const length = 112 - i * 13;
      ctx.save();
      ctx.rotate(-1.02 + i * 0.27);
      const shade = ctx.createLinearGradient(0, 0, length, 0);
      shade.addColorStop(0, 'rgba(255,255,255,0.95)');
      shade.addColorStop(0.7, 'rgba(255,255,255,0.7)');
      shade.addColorStop(1, 'rgba(255,255,255,0.05)');
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.quadraticCurveTo(length * 0.55, -17, length, 0);
      ctx.quadraticCurveTo(length * 0.5, 12, 8, 5);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  texture.refresh();
  return WINGS_KEY;
}

function getStarColor(star: StarLevel): string {
  return star === 3 ? '#f472b6' : star === 2 ? '#fb923c' : '#fde047';
}

export class AutoUnit {
  instance: UnitInstance;
  readonly definition: UnitDefinition;
  effectiveStats: UnitEffectiveStats;
  readonly container: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  /** Set for helpers called into a fight: their size, as they have no stars. */
  private readonly helperSize?: number;
  readonly rig: CharacterRig;
  private readonly wings: Phaser.GameObjects.Image;
  private readonly starGlow: Phaser.GameObjects.Image;
  private readonly starCircle: Phaser.GameObjects.Image;
  private readonly starLabel: Phaser.GameObjects.Text;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly manaFill: Phaser.GameObjects.Rectangle;
  private readonly hasteRing: Phaser.GameObjects.Image;
  private offsetX: number;
  private offsetY: number;

  hp: number;
  maxHp: number;
  mana: number;
  readonly maxMana: number;
  alive = true;
  attackTimer = 0.25;
  /** Time left in a leap or a chain of strikes; the unit does nothing else meanwhile. */
  busySec = 0;
  gear: GearEffects = NO_GEAR_EFFECTS;
  way: UnitEvolution | null = null;
  /** What its temper does at this moment. */
  mood: Mood | null = null;
  /** When a timid one may step back again; below zero while it does. */
  backIn = 0;
  order: UnitOrder<Enemy> | null = null;
  /** Who holds it in chains, and for how long yet. */
  chain: { by: Enemy; leftSec: number } | null = null;
  private noHealSec = 0;
  /** Basic attacks landed in this fight. */
  hits = 0;
  /** Soaks up damage before health does; only lasts for the fight. */
  shield = 0;
  private readonly shieldFill: Phaser.GameObjects.Rectangle;
  private regenAccum = 0;
  /** Set for whoever came back from the dead: their colour at rest. */
  private restTint: number | null = null;
  /** A curse can take this away for a fight. */
  private mayHeal = true;
  private facing: Facing = 1;

  constructor(
    scene: Phaser.Scene,
    instance: UnitInstance,
    definition: UnitDefinition,
    effectiveStats: UnitEffectiveStats,
    startX: number,
    startY: number,
    offsetX: number,
    offsetY: number,
    helperSize?: number,
  ) {
    this.helperSize = helperSize;
    this.scene = scene;
    this.instance = instance;
    this.definition = definition;
    this.effectiveStats = effectiveStats;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.maxHp = effectiveStats.hp;
    this.hp = effectiveStats.hp;
    this.maxMana = effectiveStats.maxMana;
    this.mana = definition.baseStats.startingMana;

    const size = this.restSize;
    const feet = size * 0.42;
    const head = -size * 0.56 - 6;
    const shadow = scene.add.ellipse(0, feet, size * 0.66, size * 0.24, 0x000000, 0.32);
    this.hasteRing = scene.add
      .image(0, feet - 6, 'fx_circle')
      .setDisplaySize(size * 1.25, size * 1.25)
      .setTint(0xfbbf24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);

    this.rig = new CharacterRig(scene, definition.visual.textureKey, size, instance.star);
    this.wings = scene.add.image(0, -6, wingsTexture(scene)).setOrigin(0.5, 0.62).setVisible(false);
    this.starGlow = scene.add.image(0, 0, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD);
    this.starCircle = scene.add.image(0, feet - 2, 'fx_circle').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    scene.tweens.add({ targets: this.starCircle, angle: 360, duration: 9000, repeat: -1 });
    this.updateStarLook();

    this.starLabel = scene.add
      .text(0, feet + 6, starText(instance), {
        resolution: TEXT_RESOLUTION,
        fontSize: instance.star >= 2 ? '11px' : '10px',
        color: getStarColor(instance.star),
        stroke: '#090d16',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5);

    const hpBg = scene.add.rectangle(0, head, 34, 5, 0x0f172a, 0.9);
    this.hpFill = scene.add.rectangle(-16, head, 32, 3, look().colors.unit, 1).setOrigin(0, 0.5);
    this.shieldFill = scene.add.rectangle(-16, head, 0, 3, 0xf8fafc, 0.95).setOrigin(0, 0.5);
    const manaBg = scene.add.rectangle(0, head + 5, 34, 3, 0x0f172a, 0.85);
    this.manaFill = scene.add.rectangle(-16, head + 5, 32, 2, 0xc084fc, 1).setOrigin(0, 0.5);

    if (helperSize) for (const extra of [this.starLabel, manaBg, this.manaFill]) extra.setVisible(false);
    this.container = scene.add
      .container(startX + offsetX, startY + offsetY, [
        shadow,
        this.starCircle,
        this.hasteRing,
        this.starGlow,
        this.wings,
        this.rig.view,
        this.starLabel,
        hpBg,
        this.hpFill,
        this.shieldFill,
        manaBg,
        this.manaFill,
      ])
      .setDepth(30);
    this.updateHpBar();
    this.updateManaBar();
  }

  get x(): number {
    return this.container.x;
  }

  get isAwake(): boolean {
    return !this.helperSize && isAwake(this.instance, UNIT_MAP, SHOP_CONFIG.awakening);
  }

  private get restSize(): number {
    return this.helperSize ?? getStarSpriteSize(this.instance.star) * (this.isAwake ? SHOP_CONFIG.awakening.sizeMult : 1);
  }

  /** Of its skills, and of its aura once it has taken a way. */
  get color(): string {
    return unitColor(this.instance, this.definition.visual.accentColor, EVOLUTIONS);
  }

  /** Where this one walks beside the Commander. */
  get followOffsetX(): number {
    return this.offsetX;
  }

  get y(): number {
    return this.container.y;
  }

  syncUnitData(
    instance: UnitInstance,
    newStats: UnitEffectiveStats,
    offsetX: number,
    offsetY: number,
  ): void {
    const starredUp = instance.star > this.instance.star;
    const wasAwake = this.isAwake;
    const prevRatio = this.maxHp > 0 ? this.hp / this.maxHp : 1;

    this.instance = instance;
    this.effectiveStats = newStats;
    this.offsetX = offsetX;
    this.offsetY = offsetY;
    this.maxHp = newStats.hp;

    if (starredUp || (this.isAwake && !wasAwake)) {
      this.hp = this.maxHp;
      this.alive = true;
      this.standUp();
    } else if (this.alive) {
      this.hp = Math.max(1, Math.min(this.maxHp, Math.round(this.maxHp * prevRatio)));
    }

    this.rig.setLook(this.restSize, instance.star);
    this.updateStarLook();
    this.starLabel.setText(starText(instance));
    this.starLabel.setColor(getStarColor(instance.star));
    this.starLabel.setFontSize(instance.star >= 2 ? '11px' : '10px');
    this.updateHpBar();
  }

  playMergeVfx(newStar: StarLevel): void {
    const tint = newStar === 3 ? 0xf472b6 : 0xfbbf24;
    const burst = this.scene.add.particles(this.container.x, this.container.y, 'particle_dot', {
      speed: { min: 45, max: 140 },
      lifespan: 480,
      scale: { start: 1.0, end: 0 },
      tint: [0xfef08a, tint, 0xffffff],
      quantity: 16,
      emitting: false,
    });
    burst.setDepth(65);
    burst.explode(16);
    this.scene.time.delayedCall(520, () => burst.destroy());

    const ring = this.scene.add
      .image(this.container.x, this.container.y, 'particle_ring')
      .setTint(tint)
      .setScale(0.4)
      .setAlpha(0.95)
      .setDepth(64);
    this.scene.tweens.add({
      targets: ring,
      scale: 2.3,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    this.scene.tweens.add({
      targets: this.container,
      scale: 1.4,
      duration: 180,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    // Rays of light behind the unit; a 3-star merge also lights up the screen.
    for (let i = 0; i < 6; i += 1) {
      const ray = this.scene.add
        .rectangle(this.container.x, this.container.y, newStar === 3 ? 130 : 90, 7, tint, 0.65)
        .setOrigin(0, 0.5)
        .setRotation((Math.PI / 3) * i)
        .setScale(0.1, 1)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(29);
      this.scene.tweens.add({
        targets: ray,
        scaleX: 1,
        rotation: ray.rotation + 0.7,
        alpha: 0,
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => ray.destroy(),
      });
    }
    if (newStar === 3 && !look().calm) this.scene.cameras.main.flash(260, 244, 114, 182);
    EventBus.emit('fx:shake', { strength: newStar === 3 ? 'heavy' : 'light' });

    this.spawnFloatingText(t('shop.mergeCallout', { star: newStar }), getStarColor(newStar), 14);
  }

  updateFollow(dtSec: number, leaderX: number, leaderY: number, worldWidth: number, worldHeight: number): void {
    if (!this.alive) return;
    const targetX = Phaser.Math.Clamp(leaderX + this.offsetX, 24, worldWidth - 24);
    const targetY = Phaser.Math.Clamp(leaderY + this.offsetY, 24, worldHeight - 24);
    const dx = targetX - this.container.x;
    const dy = targetY - this.container.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 3) {
      const followFactor = 1 - Math.exp(-6.5 * dtSec);
      this.container.x += dx * followFactor;
      this.container.y += dy * followFactor;
      this.faceBy(dx);
    }
  }

  private faceBy(dx: number): void {
    this.facing = turnToward(this.facing, dx, VFX_CONFIG.sprites.turnDeadZone);
    this.rig.face(this.facing);
  }

  /** Turns to the target, and pulls back once the next blow is close. */
  aimAt(tx: number): void {
    this.faceBy(tx - this.container.x);
    if (this.attackTimer <= RIG_CONFIG.windupSec) this.rig.windUp();
  }

  snapTo(x: number, y: number): void {
    if (!this.alive) return;
    this.scene.tweens.add({
      targets: this.container,
      x,
      y,
      duration: 240,
      ease: 'Cubic.easeOut',
    });
  }

  get isHelper(): boolean {
    return this.helperSize !== undefined;
  }

  /** Jumps in an arc to a spot. */
  leapTo(x: number, y: number, durationSec: number): void {
    if (!this.alive) return;
    this.faceBy(x - this.container.x);
    this.scene.tweens.killTweensOf([this.container, this.rig.offset]);
    this.busySec = Math.max(this.busySec, durationSec);
    const duration = durationSec * 1000;
    this.scene.tweens.add({ targets: this.container, x, y, duration, ease: 'Sine.easeInOut' });
    this.rig.offset.x = 0;
    this.scene.tweens.add({
      targets: this.rig.offset,
      y: { from: 0, to: -LEAP_HEIGHT },
      duration: duration / 2,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
  }

  moveToward(tx: number, ty: number, dtSec: number): void {
    if (!this.alive) return;
    const dx = tx - this.container.x;
    const dy = ty - this.container.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const step = Math.min(dist, this.effectiveStats.moveSpeed * dtSec);
    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    this.faceBy(dx);
  }

  lungeToward(tx: number, ty: number): void {
    const dx = tx - this.container.x;
    const dy = ty - this.container.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    this.scene.tweens.add({
      targets: this.rig.offset,
      x: (dx / dist) * 7,
      y: (dy / dist) * 7,
      duration: 80,
      yoyo: true,
    });
  }

  private get canHeal(): boolean {
    return this.mayHeal && this.noHealSec <= 0;
  }

  forbidHealing(seconds: number): void {
    if (!this.alive) return;
    this.noHealSec = Math.max(this.noHealSec, seconds);
    this.spawnFloatingText(t('answer.curse'), '#a4f03c', 11);
  }

  tickRegen(dtSec: number): void {
    this.noHealSec = Math.max(0, this.noHealSec - dtSec);
    if (!this.alive || !this.canHeal || this.effectiveStats.hpRegenPctPerSec <= 0 || this.hp >= this.maxHp) return;
    this.regenAccum += dtSec;
    if (this.regenAccum >= 1) {
      this.regenAccum -= 1;
      const healAmt = (this.maxHp * this.effectiveStats.hpRegenPctPerSec) / 100;
      this.hp = Math.min(this.maxHp, this.hp + Math.max(1, Math.round(healAmt)));
      this.updateHpBar();
    }
  }

  gainMana(amount: number): void {
    if (!this.alive) return;
    this.mana = Math.min(this.maxMana, this.mana + amount);
    this.updateManaBar();
  }

  consumeMana(): void {
    this.mana = 0;
    this.updateManaBar();
  }

  /** What gear hands out when a fight starts. */
  openFight({ openingManaPct, squadNoHeal }: RelicRules): void {
    this.mayHeal = squadNoHeal <= 0;
    this.hits = 0;
    this.shield = Math.max(this.shield, Math.round((this.maxHp * this.gear.openingShieldPct) / 100));
    const manaPct = this.gear.openingManaPct + openingManaPct;
    if (manaPct > 0) this.gainMana((this.maxMana * manaPct) / 100);
    this.updateHpBar();
  }

  /** The stronger shield counts; they do not add up. */
  addShield(amount: number): void {
    this.shield = Math.max(this.shield, Math.round(amount));
    this.updateHpBar();
  }

  closeFight(): void {
    this.mayHeal = true;
    this.noHealSec = 0;
    this.chain = null;
    this.shield = 0;
    this.updateHpBar();
  }

  showDodge(): void {
    this.spawnFloatingText(t('combat.dodged'), '#5eead4', 11);
  }

  /** Health won back from a blow, without a number for each one. */
  /** Slowly lost health; it never takes the last bit. */
  wither(pct: number): void {
    if (!this.alive) return;
    this.hp = Math.max(1, this.hp - (this.maxHp * pct) / 100);
    this.updateHpBar();
  }

  drain(amount: number): number {
    if (!this.alive || !this.canHeal) return 0;
    const actual = Math.min(this.maxHp - this.hp, Math.max(0, amount));
    this.hp += actual;
    this.updateHpBar();
    return actual;
  }

  takeDamage(amount: number, isCrit = false): void {
    if (!this.alive) return;
    const dealt = Math.max(1, Math.round(amount));
    const soaked = Math.min(this.shield, dealt);
    this.shield -= soaked;
    this.hp = Math.max(0, this.hp - (dealt - soaked));
    this.updateHpBar();
    this.gainMana(computeManaGainOnHit(dealt, this.maxHp, this.effectiveStats.manaRegenPct));
    this.spawnFloatingText(isCrit ? `-${dealt}!` : `-${dealt}`, isCrit ? '#fb7185' : '#fda4af', isCrit ? 13 : 11);

    this.rig.flinch();
    this.rig.setTint(0xfca5a5);
    this.scene.time.delayedCall(75, () => {
      if (this.alive) this.restoreTint();
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.hasteRing.setVisible(false);
      this.rig.play('fall');
      this.rig.setTint(0x8b93a7);
      this.container.setAlpha(FALLEN_ALPHA);
    }
  }

  heal(amount: number): number {
    if (!this.alive || !this.canHeal) return 0;
    const actual = Math.max(0, Math.min(this.maxHp - this.hp, Math.round(amount)));
    this.hp += actual;
    this.updateHpBar();
    if (actual > 0) {
      this.spawnFloatingText(`+${actual}`, '#4ade80', 11);
    }
    return actual;
  }

  setHpPct(pct: number): void {
    this.hp = Math.max(1, Math.min(this.maxHp, Math.round((this.maxHp * pct) / 100)));
    this.updateHpBar();
  }

  reviveAfterCombat(): void {
    if (this.alive) return;
    this.alive = true;
    this.hp = Math.max(1, Math.round(this.maxHp * 0.5));
    this.mana = this.definition.baseStats.startingMana;
    this.standUp();
    this.updateHpBar();
    this.updateManaBar();
  }

  /** Stands back up in the middle of a fight. */
  secondWind(hpPct: number, callout = t('combat.secondWind')): void {
    this.alive = true;
    this.hp = Math.max(1, Math.round((this.maxHp * Math.min(100, hpPct)) / 100));
    this.standUp();
    this.updateHpBar();
    this.spawnFloatingText(callout, '#fde047', 13);
  }

  setHasteAura(active: boolean): void {
    this.hasteRing.setVisible(active && this.alive);
    if (active) this.hasteRing.rotation = this.scene.time.now / 500;
  }

  callOut(text: string): void {
    this.spawnFloatingText(text, '#fde68a', 12);
  }

  showUltimateCallout(text: string): void {
    this.spawnFloatingText(text, '#e879f9', 12);
    this.rig.play('ultimate');
  }

  playAttack(): void {
    this.rig.strike();
  }

  cheer(loop: boolean): void {
    if (this.alive) this.rig.play('cheer', loop);
  }

  private standUp(): void {
    this.container.setAlpha(1);
    this.rig.relax();
    this.restoreTint();
  }

  /** Looks like a ghost from now on. */
  becomeGhost(tint: number, alpha: number): void {
    this.restTint = tint;
    this.rig.view.setAlpha(alpha);
    this.restoreTint();
  }

  private restoreTint(): void {
    if (this.restTint === null) this.rig.clearTint();
    else this.rig.setTint(this.restTint);
  }

  private updateStarLook(): void {
    const { star } = this.instance;
    const size = this.restSize;
    const way = evolutionOf(this.instance, EVOLUTIONS);
    const color = Phaser.Display.Color.HexStringToColor(way?.color ?? getStarColor(star)).color;
    this.starGlow.setVisible(star > 1).setTint(color).setAlpha(way ? 0.7 : star === 3 ? 0.42 : 0.26).setDisplaySize(size * 1.7, size * 1.7);
    this.starCircle.setVisible(star === 3).setTint(color).setAlpha(way ? 0.85 : 0.5).setDisplaySize(size * 1.15, size * 1.15);
    const partner = this.instance.fused && UNIT_MAP[this.instance.fused];
    this.wings.setVisible(this.isAwake || Boolean(partner)).setTint(partner ? Phaser.Display.Color.HexStringToColor(partner.visual.accentColor).color : color).setDisplaySize(size * 1.75, size * 1.1);
    if (!this.wings.visible || this.scene.tweens.isTweening(this.wings)) return;
    this.scene.tweens.add({ targets: this.wings, scaleX: this.wings.scaleX * 0.84, scaleY: this.wings.scaleY * 1.06, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private spawnFloatingText(text: string, color: string, sizePx: number): void {
    const label = this.scene.add
      .text(this.container.x, this.container.y - 40, text, {
        resolution: TEXT_RESOLUTION,
        fontSize: `${sizePx}px`,
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5)
      .setDepth(86);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 24,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  /** The player chose other colours. */
  recolor(): void {
    this.hpFill.setFillStyle(look().colors.unit);
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = 32 * pct;
    this.shieldFill.width = 32 * Phaser.Math.Clamp(this.shield / Math.max(1, this.maxHp), 0, 1);
  }

  private updateManaBar(): void {
    const pct = Phaser.Math.Clamp(this.mana / Math.max(1, this.maxMana), 0, 1);
    this.manaFill.width = 32 * pct;
  }

  destroy(): void {
    this.scene.tweens.killTweensOf([this.starCircle, this.rig.offset]);
    this.container.destroy();
  }
}
