import { look } from '../look';
import { getStarSpriteSize } from './AutoUnit';
import Phaser from 'phaser';
import { bossParts, weakPct } from '../../core/bossParts';
import { createBossPhaseState } from '../../core/bossPhase';
import { type Facing, turnToward } from '../../core/facing';
import { blowPush } from '../../core/impact';
import { freezeSeconds } from '../../core/roles';
import type { BossPart, BossPartState, GridCell, EnemyArchetype, EnemyBossConfig, MutationDefinition, Nemesis } from '../../core/types';
import { BOSS_PARTS_CONFIG, CONTROL_CONFIG, IMPACT_CONFIG, RIG_CONFIG, VFX_CONFIG, t } from '../../data';
import { TEXT_RESOLUTION } from '../renderScale';
import { hexColor } from '../systems/VfxSystem';
import type { VfxSystem } from '../systems/VfxSystem';
import { CharacterRig } from './CharacterRig';

export interface EnemyScaling {
  stat: number;
  reward: number;
  attackSpeedPct: number;
  cooldownPct: number;
  mutation?: MutationDefinition;
}

const CURSE_TINT = 0xc9a0ff;
const PART_COLOR = 0xfacc15;
const PART_RADIUS = 11;
const MIN_FLASH_GAP_MS = 350;

const NEMESIS_SIZE = 1.3;

export class Enemy {
  readonly archetype: EnemyArchetype;
  readonly isBoss: boolean;
  readonly bossConfig: EnemyBossConfig | null;
  readonly container: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  readonly rig: CharacterRig;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly hpBack: Phaser.GameObjects.Rectangle;
  private cursePct = 0;
  /** Often misses while this lasts. */
  blindSec = 0;
  get isFrozen(): boolean {
    return this.frozen && this.stunRemainingSec > 0;
  }

  /** Extra damage from those who know this foe well. */
  knownPct = 0;
  private curseRemainingSec = 0;
  private readonly stunBadge: Phaser.GameObjects.Text;
  private readonly barWidth: number;

  readonly homeX: number;
  readonly homeY: number;
  private readonly patrolPhase: number;

  hp: number;
  maxHp: number;
  atk: number;
  readonly def: number;
  readonly attackSpeed: number;
  readonly range: number;
  readonly moveSpeed: number;
  goldReward: number;
  expReward: number;
  /** Share of every blow its guards keep off; below zero it stands open. */
  wardPct = 0;
  /** Multiplies the wait between special moves; below 1 means more often. */
  readonly cooldownMult: number;
  readonly mutation: MutationDefinition | null;
  readonly scaling: EnemyScaling;
  /** Blows it still shrugs off. */
  private bubblesLeft: number;
  private readonly bubble: Phaser.GameObjects.Arc | null = null;
  private veiled = false;

  alive = true;
  attackTimer = 0.4;
  slamTimer: number;
  stunRemainingSec = 0;
  frozen = false;
  private freezeImmuneSec = 0;
  readonly phaseState = createBossPhaseState();
  /** What heroes can be sent to break. */
  readonly parts: readonly BossPartState[];
  private readonly badge: Phaser.GameObjects.Text | null = null;
  private readonly partMarks: Phaser.GameObjects.Graphics | null = null;
  /** Time left in a charge; the enemy does nothing else meanwhile. */
  dashRemainingSec = 0;
  /** Time left standing still while a special move is announced. */
  castRemainingSec = 0;
  /** What it is turned to: the side its shield covers. */
  watching = { x: 0, y: 0 };
  /** How many skills of the Commander it has turned around. */
  mimicked = 0;
  private restTint: number | null = null;
  nemesis: Nemesis | null = null;
  /** Where it stands in the squad of a friend. */
  cell: GridCell | null = null;
  /** Counts toward the next use of its special behaviour. */
  behaviorTimer = 0;
  private lastBlockTextAt = -Infinity;
  private enraged = false;
  /** Its strength when nothing changes it. */
  private calmAtk?: number;
  private facing: Facing = -1;
  private readonly aura: Phaser.GameObjects.Image;
  private emberTimer = 0;
  /** Where the last blow sent it, in radians. */
  blowAngle = -Math.PI / 2;
  private lastFlashAt = -Infinity;

  constructor(
    scene: Phaser.Scene,
    archetype: EnemyArchetype,
    x: number,
    y: number,
    scaling: EnemyScaling,
    patrolPhase: number,
    isBoss = false,
  ) {
    this.scene = scene;
    this.archetype = archetype;
    this.isBoss = isBoss;
    this.homeX = x;
    this.homeY = y;
    this.patrolPhase = patrolPhase;

    this.bossConfig = archetype.bossConfig ?? null;

    this.scaling = scaling;
    this.mutation = scaling.mutation ?? null;
    this.bubblesLeft = this.mutation?.bubbles ?? 0;
    const { hpPct = 0, attackSpeedPct = 0, movePct = 0 } = this.mutation ?? {};
    this.maxHp = Math.max(1, Math.round(archetype.hp * scaling.stat * (1 + hpPct / 100)));
    this.hp = this.maxHp;
    this.parts = isBoss ? bossParts(archetype.id, archetype.partsHp ? archetype.partsHp * scaling.stat : this.maxHp, archetype.parts ? { ...BOSS_PARTS_CONFIG, parts: { [archetype.id]: archetype.parts } } : BOSS_PARTS_CONFIG) : [];
    this.atk = Math.max(1, Math.round(archetype.atk * scaling.stat));
    this.def = Math.max(0, Math.round(archetype.def * scaling.stat));
    this.attackSpeed = archetype.attackSpeed * (1 + (scaling.attackSpeedPct + attackSpeedPct) / 100);
    this.cooldownMult = 1 + scaling.cooldownPct / 100;
    this.range = archetype.range;
    this.moveSpeed = archetype.moveSpeed * (1 + movePct / 100);
    this.goldReward = Math.max(1, Math.round(archetype.goldReward * Math.max(1, scaling.reward)));
    this.expReward = Math.max(1, Math.round(archetype.expReward * Math.max(1, scaling.reward)));
    this.slamTimer = this.bossConfig ? this.bossConfig.slamCooldownSec * this.cooldownMult * 0.65 : 999;

    const displayScale = isBoss ? VFX_CONFIG.sprites.bossScale : VFX_CONFIG.sprites.enemyScale;
    const size = archetype.radius * displayScale;
    const shadow = scene.add.ellipse(0, size * 0.43, size * 0.75, size * 0.22, 0x000000, 0.35);
    this.rig = new CharacterRig(scene, this.artKey, archetype.star ? getStarSpriteSize(archetype.star) : size, archetype.star);
    this.rig.face(this.facing);
    this.aura = scene.add
      .image(0, 0, 'fx_glow')
      .setDisplaySize(size * 1.7, size * 1.7)
      .setTint(this.mutation ? hexColor(this.mutation.color) : 0xff3b1f)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.6)
      .setVisible(this.mutation !== null);
    this.barWidth = isBoss ? 76 : 36;
    const barY = -size * 0.55 - 8;
    this.hpBack = scene.add.rectangle(0, barY, this.barWidth + 2, isBoss ? 8 : 5, 0x0f172a, 0.92);
    this.hpFill = scene.add
      .rectangle(-this.barWidth / 2, barY, this.barWidth, isBoss ? 6 : 3, isBoss ? look().colors.boss : look().colors.enemy, 1)
      .setOrigin(0, 0.5);

    this.stunBadge = scene.add
      .text(0, barY - 12, t('combat.stun'), {
        resolution: TEXT_RESOLUTION,
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#090d16',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5)
      .setVisible(false);

    const children: Phaser.GameObjects.GameObject[] = [shadow, this.aura, this.rig.view, this.hpBack, this.hpFill, this.stunBadge];

    if (this.parts.length > 0) {
      this.partMarks = scene.add.graphics();
      children.push(this.partMarks);
    }
    if (this.bubblesLeft > 0) {
      this.bubble = scene.add.circle(0, 0, size * 0.55, 0x67e8f9, 0.14).setStrokeStyle(2, 0xcffafe, 0.85);
      children.push(this.bubble);
    }
    if (archetype.star) {
      const stars = scene.add.text(0, barY - 9, '★'.repeat(archetype.star), { resolution: TEXT_RESOLUTION, fontSize: '9px', color: '#fca5a5', stroke: '#090d16', strokeThickness: 2.5 });
      children.push(stars.setOrigin(0.5));
    }
    if (archetype.dropMinRarity) {
      children.push(
        scene.add
          .text(0, barY - 10, t(archetype.nameKey), {
            resolution: TEXT_RESOLUTION,
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fde047',
            stroke: '#3b2204',
            strokeThickness: 3,
          })
          .setOrigin(0.5),
      );
    }
    if (isBoss) {
      this.badge = scene.add
        .text(0, barY - 22, `${t('world.boss.label')}: ${t(archetype.nameKey)}`, {
          resolution: TEXT_RESOLUTION,
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#7f1d1d',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      children.push(this.badge);
    }

    this.container = scene.add.container(x, y, children).setDepth(isBoss ? 32 : 26);
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  setVisible(visible: boolean): void {
    if (!this.alive) return;
    this.container.setVisible(visible);
  }

  setAlpha(alpha: number): void {
    if (!this.alive) return;
    this.container.setAlpha(alpha);
  }

  /** Where a part is on the field right now. */
  partSpot({ x, y }: Pick<BossPart, 'x' | 'y'>): { x: number; y: number } {
    return { x: this.x + x * this.rig.size * this.facing, y: this.y + y * this.rig.size };
  }

  /** In a fight the bar at the top has the name. A ring goes around every whole part, with what is left of it. */
  drawParts(): void {
    this.badge?.setVisible(false);
    if (!this.partMarks) return;
    this.partMarks.clear();
    const swell = look().calm ? 0 : Math.sin(this.scene.time.now / 220);
    for (const { part, hp, maxHp } of this.parts) {
      if (hp <= 0) continue;
      const at = this.partSpot(part);
      const x = at.x - this.x;
      const y = at.y - this.y;
      this.partMarks.fillStyle(0x0b1220, 0.5).fillCircle(x, y, PART_RADIUS);
      this.partMarks.fillStyle(PART_COLOR, 0.95).fillCircle(x, y, 3.5 + swell);
      this.partMarks.lineStyle(3, 0x0b1220, 0.8).strokeCircle(x, y, PART_RADIUS);
      this.partMarks.lineStyle(3, PART_COLOR, 1).beginPath().arc(x, y, PART_RADIUS, -Math.PI / 2, -Math.PI / 2 + (hp / maxHp) * Math.PI * 2).strokePath();
    }
  }

  /** Out of sight, and nobody can aim at it. */
  get isVeiled(): boolean {
    return this.veiled;
  }

  setVeiled(veiled: boolean): void {
    if (veiled === this.veiled) return;
    this.veiled = veiled;
    this.setAlpha(veiled ? 0.2 : 1);
  }

  updatePatrol(worldTime: number): void {
    if (!this.alive || this.isBoss) return;
    this.container.x = this.homeX + Math.cos(worldTime * 1.1 + this.patrolPhase) * 9;
    this.faceBy(-Math.sin(worldTime * 1.1 + this.patrolPhase) * 9);
    this.container.y = this.homeY + Math.sin(worldTime * 0.9 + this.patrolPhase) * 6;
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
    this.scene.tweens.add({
      targets: this.container,
      x,
      y,
      duration: 240,
      ease: 'Cubic.easeOut',
    });
  }

  /** Comes better prepared than it was at first. */
  harden(mult: number, atkMult = mult): void {
    this.maxHp = Math.round(this.maxHp * mult);
    this.hp = Math.round(this.hp * mult);
    this.atk = Math.round(this.atk * atkMult);
  }

  /** Out of patience. */
  hitHarder(mult: number): void {
    this.setMight(mult);
    this.enrage();
  }

  /** How hard it hits, compared with its usual strength. */
  setMight(mult: number): void {
    this.calmAtk ??= this.atk;
    this.atk = Math.round(this.calmAtk * mult);
  }

  /** Over everyone's heads. */
  leapTo(x: number, y: number, durationSec: number): void {
    this.faceBy(x - this.container.x);
    this.scene.tweens.add({ targets: this.container, x, y, duration: durationSec * 1000, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: this.rig.offset, y: { from: 0, to: -60 }, duration: durationSec * 500, yoyo: true, ease: 'Sine.easeOut' });
  }

  moveToward(tx: number, ty: number, dtSec: number): void {
    const dx = tx - this.container.x;
    const dy = ty - this.container.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const step = Math.min(dist, this.moveSpeed * dtSec);
    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
    this.faceBy(dx);
  }

  tickStun(dtSec: number): boolean {
    this.tickCurse(dtSec);
    this.blindSec = Math.max(0, this.blindSec - dtSec);
    if (this.stunRemainingSec <= 0) {
      this.freezeImmuneSec = Math.max(0, this.freezeImmuneSec - dtSec);
      return false;
    }
    this.stunRemainingSec = Math.max(0, this.stunRemainingSec - dtSec);
    this.stunBadge.setVisible(this.stunRemainingSec > 0);
    if (this.stunRemainingSec <= 0) {
      this.frozen = false;
      this.resetTint();
    }
    return this.stunRemainingSec > 0;
  }

  /** Moved by someone else's force, wherever it was going. */
  dragTo(x: number, y: number): void {
    this.scene.tweens.killTweensOf(this.container);
    this.container.setPosition(x, y);
  }

  applyStun(durationSec: number): void {
    if (!this.alive || durationSec <= 0) return;
    this.stunRemainingSec = Math.max(this.stunRemainingSec, durationSec);
    this.stunBadge.setText(t(this.frozen ? 'combat.freeze' : 'combat.stun')).setVisible(true);
    this.rig.setTint(this.controlTint);
  }

  private get controlTint(): number {
    return this.frozen ? 0x7dd3fc : 0xfde047;
  }

  /** Like a stun, but it cannot be repeated right away. Returns whether it took hold. */
  applyFreeze(wantedSec: number): boolean {
    const seconds = freezeSeconds(wantedSec, this.isBoss, this.freezeImmuneSec, CONTROL_CONFIG);
    if (!this.alive || seconds <= 0) return false;
    this.frozen = true;
    this.freezeImmuneSec = CONTROL_CONFIG.freezeImmuneSec;
    this.applyStun(seconds);
    return true;
  }

  enrage(): void {
    this.enraged = true;
    this.rig.play('roar');
    this.aura.setVisible(true);
    this.resetTint();
  }

  /** Embers around an enraged boss, and ghosts behind a charging one. */
  updateVfx(dtSec: number, vfx: VfxSystem): void {
    if (!this.alive) return;
    this.emberTimer -= dtSec;
    if (this.dashRemainingSec > 0) {
      if (this.emberTimer > 0) return;
      this.emberTimer = 0.035;
      vfx.afterimage(this.rig, this.x, this.y, 0xff5a3c);
    } else if (this.enraged) {
      this.aura.setAlpha(0.55 + Math.sin(this.scene.time.now / 160) * 0.2);
      if (this.emberTimer > 0) return;
      this.emberTimer = 0.45;
      vfx.rise(this.x, this.y + this.archetype.radius, this.archetype.radius, [0xf97316, 0xfbbf24], 4);
    }
  }

  /** Every blow hurts more for a while. The stronger curse counts. */
  applyCurse(pct: number, durationSec: number): void {
    if (!this.alive) return;
    this.cursePct = Math.max(this.cursePct, pct);
    this.curseRemainingSec = Math.max(this.curseRemainingSec, durationSec);
    this.resetTint();
  }

  private tickCurse(dtSec: number): void {
    if (this.curseRemainingSec <= 0) return;
    this.curseRemainingSec -= dtSec;
    if (this.curseRemainingSec > 0) return;
    this.cursePct = 0;
    if (this.stunRemainingSec <= 0) this.resetTint();
  }

  private resetTint(): void {
    if (this.cursePct > 0) this.rig.setTint(CURSE_TINT);
    else if (this.enraged) this.rig.setTint(0xff9a8a);
    else if (this.restTint !== null) this.rig.setTint(this.restTint);
    else this.rig.clearTint();
  }

  /** Made of glass: seen through, and a little blue. */
  becomeReflection(tint: number): void {
    this.restTint = tint;
    this.rig.setTint(tint);
    this.container.setAlpha(0.86);
  }

  /** One that has a score to settle with the player: bigger, glowing and with its name above it. */
  becomeNemesis(nemesis: Nemesis, name: string): void {
    this.nemesis = nemesis;
    this.aura.setTint(0xdc2626).setVisible(true);
    this.rig.view.setScale(this.rig.view.scaleX * NEMESIS_SIZE, this.rig.view.scaleY * NEMESIS_SIZE);
    const sign = this.scene.add
      .text(0, this.hpBack.y - 14, name, { resolution: TEXT_RESOLUTION, fontSize: '11px', fontStyle: 'bold', color: '#fecaca', stroke: '#450a0a', strokeThickness: 3 })
      .setOrigin(0.5);
    this.stunBadge.setY(sign.y - 14);
    this.container.add(sign);
  }

  /** The one that leads the last group into the fight. */
  lead(size: number): void {
    this.aura.setTint(0xf59e0b).setVisible(true);
    this.rig.view.setScale(this.rig.view.scaleX * size, this.rig.view.scaleY * size);
  }

  callOut(text: string, color: string): void {
    this.spawnFloatingText(text, color, 15, true);
  }

  dashTo(x: number, y: number, durationSec: number): void {
    this.dashRemainingSec = durationSec;
    this.scene.tweens.add({
      targets: this.container,
      x,
      y,
      duration: durationSec * 1000,
      ease: 'Cubic.easeIn',
    });
  }

  playAttack(): void {
    this.rig.strike();
  }

  /** Wounds from elsewhere, without a blow. */
  setHp(hp: number): void {
    if (hp === this.hp) return;
    this.hp = hp;
    this.updateHpBar();
  }

  mend(amount: number): void {
    if (!this.alive) return;
    const healed = Math.min(this.maxHp - this.hp, Math.round(amount));
    if (healed <= 0) return;
    this.hp += healed;
    this.updateHpBar();
    this.spawnFloatingText(`+${healed}`, '#86efac', 13);
  }

  showBlock(): void {
    const now = this.scene.time.now;
    if (now - this.lastBlockTextAt < 600) return;
    this.lastBlockTextAt = now;
    this.spawnFloatingText(t('combat.blocked'), '#cbd5e1', 11);
  }

  get artKey(): string {
    return this.archetype.textureKey ?? `enemy_${this.archetype.id}`;
  }

  showCallout(text: string): void {
    this.spawnFloatingText(text, '#fdba74', 11);
  }

  /** Swells up while the fuse burns. */
  lightFuse(seconds: number): void {
    this.rig.play('roar');
    this.scene.tweens.add({
      targets: this.container,
      scale: 1.22,
      duration: (seconds * 1000) / 6,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => this.container.setScale(1),
    });
  }

  /** Rears back while a special move is announced. */
  playRoar(): void {
    this.rig.play('roar');
  }

  /** Dragged `share` of the way to a point. */
  pullToward(x: number, y: number, share: number): void {
    this.scene.tweens.add({
      targets: this.container,
      x: this.container.x + (x - this.container.x) * share,
      y: this.container.y + (y - this.container.y) * share,
      duration: 260,
      ease: 'Cubic.easeOut',
    });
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

  /** Knocked back by a blow, then springs back to where it stands. */
  private knock(angle: number, distance: number): void {
    if (distance <= 0) return;
    this.scene.tweens.killTweensOf(this.rig.offset);
    this.rig.offset.x = Math.cos(angle) * distance;
    this.rig.offset.y = Math.sin(angle) * distance * 0.6;
    this.scene.tweens.add({ targets: this.rig.offset, x: 0, y: 0, duration: IMPACT_CONFIG.push.backMs, ease: 'Back.easeOut' });
  }

  /** `from` is where the blow came from. */
  takeDamage(amount: number, isCrit = false, from?: { x: number; y: number }): boolean {
    if (!this.alive) return false;
    if (this.bubblesLeft > 0) {
      this.bubblesLeft -= 1;
      this.spawnFloatingText(t('mutation.bubblePop'), '#a5f3fc', 11);
      this.bubble?.setVisible(this.bubblesLeft > 0).setScale(0.8 + this.bubblesLeft * 0.07);
      return false;
    }
    const dealt = Math.max(1, Math.round(amount * (1 + (this.cursePct + this.knownPct + weakPct(this.parts)) / 100) * (1 - this.wardPct / 100)));
    this.hp = Math.max(0, this.hp - dealt);
    this.updateHpBar();
    const push = blowPush({ dealt, isCrit }, { radius: this.archetype.radius, maxHp: this.maxHp, isBoss: this.isBoss }, IMPACT_CONFIG.push);
    this.blowAngle = from ? Math.atan2(this.y - from.y, this.x - from.x) : -Math.PI / 2;
    if (from && this.hp > 0) this.knock(this.blowAngle, push);
    this.spawnFloatingText(isCrit ? `${dealt}!` : `${dealt}`, isCrit ? '#fde047' : '#f8fafc', isCrit ? 15 : 12);

    // White flash on crits, never on big bosses and at most 3 times a second, so nothing strobes.
    const now = this.scene.time.now;
    if (isCrit && !this.isBoss && !look().calm && now - this.lastFlashAt >= MIN_FLASH_GAP_MS) {
      this.lastFlashAt = now;
      this.rig.setTintFill(0xffffff);
    } else this.rig.setTint(0xffb4a8);
    // Bosses only flinch at heavy blows, or they would never stand still.
    if (isCrit || !this.isBoss) this.rig.flinch();
    this.scene.time.delayedCall(70, () => {
      if (this.alive) {
        if (this.stunRemainingSec > 0) this.rig.setTint(this.controlTint);
        else this.resetTint();
      }
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.partMarks?.clear();
      this.stunBadge.setVisible(false);
      this.aura.setVisible(false);
      this.hpBack.setVisible(false);
      this.rig.play('fall');
      if (from) this.fling(push);
      this.scene.tweens.add({
        targets: this.container,
        alpha: 0,
        delay: RIG_CONFIG.clips.fall.durationSec * 1000,
        duration: 260,
        onComplete: () => this.container.setVisible(false),
      });
      return true;
    }

    return false;
  }

  /** Thrown off its feet by the last blow. */
  private fling(push: number): void {
    const distance = push * IMPACT_CONFIG.push.fling;
    this.scene.tweens.killTweensOf(this.rig.offset);
    this.scene.tweens.add({ targets: this.rig.offset, x: Math.cos(this.blowAngle) * distance, y: Math.sin(this.blowAngle) * distance * 0.7, duration: 360, ease: 'Cubic.easeOut' });
  }

  /** It broke to pieces, so there is no body to lie there. */
  vanish(): void {
    this.scene.tweens.killTweensOf(this.container);
    this.container.setVisible(false);
  }

  private spawnFloatingText(text: string, color: string, sizePx: number, atFeet = false): void {
    const label = this.scene.add
      .text(this.container.x + (Math.random() - 0.5) * 16, this.container.y + (atFeet ? this.rig.size / 2 + 26 : -this.rig.size / 2 - 8), text, {
        resolution: TEXT_RESOLUTION,
        fontSize: `${sizePx}px`,
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(90);

    this.scene.tweens.add({
      targets: label,
      y: label.y - 28,
      alpha: 0,
      duration: atFeet ? 1500 : 620,
      ease: atFeet ? 'Cubic.easeIn' : 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  /** The player chose other colours. */
  recolor(): void {
    this.hpFill.setFillStyle(this.isBoss ? look().colors.boss : look().colors.enemy);
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = this.barWidth * pct;
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.rig.offset);
    this.container.destroy();
  }
}
