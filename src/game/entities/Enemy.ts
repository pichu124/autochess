import Phaser from 'phaser';
import { createBossPhaseState } from '../../core/bossPhase';
import type { EnemyArchetype, EnemyBossConfig } from '../../core/types';
import { t } from '../../data';

export interface EnemyScaling {
  stat: number;
  reward: number;
  attackSpeedPct: number;
  cooldownPct: number;
}

export class Enemy {
  readonly archetype: EnemyArchetype;
  readonly isBoss: boolean;
  readonly bossConfig: EnemyBossConfig | null;
  readonly container: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly stunBadge: Phaser.GameObjects.Text;
  private readonly barWidth: number;

  readonly homeX: number;
  readonly homeY: number;
  private readonly patrolPhase: number;

  hp: number;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackSpeed: number;
  readonly range: number;
  readonly moveSpeed: number;
  readonly goldReward: number;
  readonly expReward: number;
  /** Multiplies the wait between special moves; below 1 means more often. */
  readonly cooldownMult: number;

  alive = true;
  attackTimer = 0.4;
  slamTimer: number;
  stunRemainingSec = 0;
  readonly phaseState = createBossPhaseState();
  /** Time left in a charge; the enemy does nothing else meanwhile. */
  dashRemainingSec = 0;
  /** Time left standing still while a special move is announced. */
  castRemainingSec = 0;
  private enraged = false;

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

    this.maxHp = Math.max(1, Math.round(archetype.hp * scaling.stat));
    this.hp = this.maxHp;
    this.atk = Math.max(1, Math.round(archetype.atk * scaling.stat));
    this.def = Math.max(0, Math.round(archetype.def * scaling.stat));
    this.attackSpeed = archetype.attackSpeed * (1 + scaling.attackSpeedPct / 100);
    this.cooldownMult = 1 + scaling.cooldownPct / 100;
    this.range = archetype.range;
    this.moveSpeed = archetype.moveSpeed;
    this.goldReward = Math.max(1, Math.round(archetype.goldReward * Math.max(1, scaling.reward)));
    this.expReward = Math.max(1, Math.round(archetype.expReward * Math.max(1, scaling.reward)));
    this.slamTimer = this.bossConfig ? this.bossConfig.slamCooldownSec * this.cooldownMult * 0.65 : 999;

    const displayScale = isBoss ? 2.2 : 2.0;
    const size = archetype.radius * displayScale;
    const shadow = scene.add.ellipse(0, size * 0.42, size * 0.85, size * 0.3, 0x000000, 0.35);
    this.sprite = scene.add.image(0, 0, `enemy_${archetype.id}`).setDisplaySize(size, size);

    this.barWidth = isBoss ? 76 : 36;
    const barY = -size * 0.55 - 8;
    const hpBg = scene.add.rectangle(0, barY, this.barWidth + 2, isBoss ? 8 : 5, 0x0f172a, 0.92);
    this.hpFill = scene.add
      .rectangle(-this.barWidth / 2, barY, this.barWidth, isBoss ? 6 : 3, isBoss ? 0xdc2626 : 0xf87171, 1)
      .setOrigin(0, 0.5);

    this.stunBadge = scene.add
      .text(0, barY - 12, t('combat.stun'), {
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fef08a',
        stroke: '#090d16',
        strokeThickness: 2.5,
      })
      .setOrigin(0.5)
      .setVisible(false);

    const children: Phaser.GameObjects.GameObject[] = [shadow, this.sprite, hpBg, this.hpFill, this.stunBadge];

    if (isBoss) {
      const badge = scene.add
        .text(0, barY - 22, `${t('world.boss.label')}: ${t(archetype.nameKey)}`, {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#7f1d1d',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      children.push(badge);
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

  updatePatrol(worldTime: number): void {
    if (!this.alive || this.isBoss) return;
    this.container.x = this.homeX + Math.cos(worldTime * 1.1 + this.patrolPhase) * 9;
    this.container.y = this.homeY + Math.sin(worldTime * 0.9 + this.patrolPhase) * 6;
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

  moveToward(tx: number, ty: number, dtSec: number): void {
    const dx = tx - this.container.x;
    const dy = ty - this.container.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const step = Math.min(dist, this.moveSpeed * dtSec);
    this.container.x += (dx / dist) * step;
    this.container.y += (dy / dist) * step;
  }

  tickStun(dtSec: number): boolean {
    if (this.stunRemainingSec <= 0) return false;
    this.stunRemainingSec = Math.max(0, this.stunRemainingSec - dtSec);
    this.stunBadge.setVisible(this.stunRemainingSec > 0);
    if (this.stunRemainingSec <= 0) this.resetTint();
    return this.stunRemainingSec > 0;
  }

  applyStun(durationSec: number): void {
    if (!this.alive || durationSec <= 0) return;
    this.stunRemainingSec = Math.max(this.stunRemainingSec, durationSec);
    this.stunBadge.setVisible(true);
    this.sprite.setTint(0xfde047);
  }

  enrage(): void {
    this.enraged = true;
    this.resetTint();
  }

  private resetTint(): void {
    if (this.enraged) this.sprite.setTint(0xff9a8a);
    else this.sprite.clearTint();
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

  lungeToward(tx: number, ty: number): void {
    const dx = tx - this.container.x;
    const dy = ty - this.container.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    this.scene.tweens.add({
      targets: this.sprite,
      x: (dx / dist) * 7,
      y: (dy / dist) * 7,
      duration: 80,
      yoyo: true,
    });
  }

  takeDamage(amount: number, isCrit = false): boolean {
    if (!this.alive) return false;
    const dealt = Math.max(1, Math.round(amount));
    this.hp = Math.max(0, this.hp - dealt);
    this.updateHpBar();
    this.spawnFloatingText(isCrit ? `${dealt}!` : `${dealt}`, isCrit ? '#fde047' : '#f8fafc', isCrit ? 15 : 12);

    this.sprite.setTint(0xffffff);
    this.scene.tweens.add({
      targets: this.sprite,
      angle: { from: isCrit ? 10 : 4, to: 0 },
      duration: isCrit ? 160 : 90,
    });
    this.scene.time.delayedCall(70, () => {
      if (this.alive) {
        if (this.stunRemainingSec > 0) this.sprite.setTint(0xfde047);
        else this.resetTint();
      }
    });

    if (this.hp <= 0) {
      this.alive = false;
      this.stunBadge.setVisible(false);
      this.scene.tweens.add({
        targets: this.container,
        scale: 0.2,
        alpha: 0,
        duration: 220,
        onComplete: () => this.container.setVisible(false),
      });
      return true;
    }

    return false;
  }

  private spawnFloatingText(text: string, color: string, sizePx: number): void {
    const label = this.scene.add
      .text(this.container.x + (Math.random() - 0.5) * 16, this.container.y - this.archetype.radius - 12, text, {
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
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private updateHpBar(): void {
    const pct = Phaser.Math.Clamp(this.hp / Math.max(1, this.maxHp), 0, 1);
    this.hpFill.width = this.barWidth * pct;
  }

  destroy(): void {
    this.container.destroy();
  }
}
