import { computeMitigatedDamage, segmentDistance } from '../../core/combat';
import { pullToward } from '../../core/mastery';
import type { UltimateLook, UltimateMastery } from '../../core/types';
import type { AutoUnit } from '../entities/AutoUnit';
import type { Enemy } from '../entities/Enemy';
import { type VfxSystem, hexColor } from './VfxSystem';

const GOLD = 0xfde047;
const PULL_GAP = 34;
/** The beam goes on well past the target. */
const BEAM_LENGTH = 700;

interface Point {
  x: number;
  y: number;
}

export interface MasterHost {
  vfx: VfxSystem;
  enemies: () => Enemy[];
  /** The squad, fallen ones included. */
  squad: () => AutoUnit[];
  hurt: (enemy: Enemy, damage: number, by: AutoUnit) => boolean;
  later: (delaySec: number, fire: () => void) => void;
  callGiant: (caster: AutoUnit, giant: NonNullable<UltimateMastery['giantHelper']>) => void;
}

export interface MasterCast {
  caster: AutoUnit;
  target: Point;
  /** Damage of the ultimate before armour. */
  power: number;
  look: Pick<UltimateLook, 'color' | 'glow'> | undefined;
}

type Strike = Omit<UltimateMastery, 'nameKey' | 'descriptionKey'>;

const near = (points: Enemy[], center: Point, radius: number) =>
  points.filter((point) => Math.hypot(point.x - center.x, point.y - center.y) <= radius);

/** What an ultimate does on top at 3 stars. */
export class MasterUltimates {
  constructor(private readonly host: MasterHost) {}

  /** Before the ultimate lands. */
  prepare(mastery: Strike, { caster, target }: MasterCast): void {
    const { vfx } = this.host;
    vfx.runeCircle(caster.x, caster.y + 12, 52, GOLD, 900);
    vfx.rise(caster.x, caster.y, 34, [GOLD, 0xffffff], 14);
    if (mastery.pull) this.pull(target, mastery.pull.share, mastery.pull.radius, mastery.pull.holdSec);
  }

  /** Once the ultimate has landed. */
  follow(mastery: Strike, cast: MasterCast): void {
    const { caster } = cast;
    if (mastery.squadShieldPct) this.shieldSquad(caster, mastery.squadShieldPct);
    if (mastery.reviveAllyPct) this.reviveAlly(mastery.reviveAllyPct);
    if (mastery.beam) this.beam(mastery.beam, cast);
    if (mastery.aftershock) this.aftershock(mastery.aftershock, cast);
    if (mastery.field) this.field(mastery.field, cast);
    if (mastery.giantHelper) this.host.callGiant(caster, mastery.giantHelper);
  }

  private pull(center: Point, share: number, radius: number, holdSec = 0): void {
    for (const enemy of near(this.host.enemies(), center, radius)) {
      if (enemy.isBoss) continue;
      const { x, y } = pullToward(enemy, center, share, PULL_GAP);
      enemy.dragTo(x, y);
      if (holdSec > 0) enemy.applyStun(holdSec);
    }
  }

  private shieldSquad(caster: AutoUnit, pct: number): void {
    const { vfx } = this.host;
    for (const ally of this.host.squad()) {
      if (!ally.alive) continue;
      ally.addShield((caster.maxHp * pct) / 100);
      vfx.ring(ally.x, ally.y, 34, 0xe0f2fe, 420);
    }
  }

  private reviveAlly(hpPct: number): void {
    const fallen = this.host.squad().find((ally) => !ally.alive && !ally.isHelper);
    if (!fallen) return;
    fallen.secondWind(hpPct);
    this.host.vfx.helperArrive(fallen.x, fallen.y, 0x22c55e);
  }

  private beam({ width, powerPct }: NonNullable<UltimateMastery['beam']>, { caster, target, power, look }: MasterCast): void {
    const angle = Math.atan2(target.y - caster.y, target.x - caster.x);
    const end = { x: caster.x + Math.cos(angle) * BEAM_LENGTH, y: caster.y + Math.sin(angle) * BEAM_LENGTH };
    const color = look ? hexColor(look.color) : GOLD;
    this.host.vfx.beam(caster, end, width, color);
    for (const enemy of this.host.enemies()) {
      if (segmentDistance(enemy, caster, end) > width / 2 + enemy.archetype.radius) continue;
      this.host.hurt(enemy, computeMitigatedDamage((power * powerPct) / 100, enemy.def), caster);
      this.host.vfx.glow(enemy.x, enemy.y, 40, color, 280);
    }
  }

  private aftershock(shock: NonNullable<UltimateMastery['aftershock']>, { caster, target, power, look }: MasterCast): void {
    const { vfx } = this.host;
    const center = shock.aroundCaster ? { x: caster.x, y: caster.y } : { x: target.x, y: target.y };
    // Whoever the ultimate froze shatters, even if the ice has melted by then.
    const marked = shock.onlyFrozen ? this.host.enemies().filter((enemy) => enemy.frozen) : null;
    const color = look ? hexColor(look.color) : GOLD;
    this.host.later(shock.delaySec, () => {
      const struck = marked ? marked.filter((enemy) => enemy.alive) : near(this.host.enemies(), center, shock.radius);
      if (!marked) {
        vfx.slamImpact(center.x, center.y, shock.radius * 0.7);
        vfx.ring(center.x, center.y, shock.radius, color, 420);
      }
      for (const enemy of struck) {
        if (marked) vfx.burst(enemy.x, enemy.y, [color, 0xffffff], 14, { speed: 260, lifeMs: 460, texture: 'fx_shard' });
        const killed = this.host.hurt(enemy, computeMitigatedDamage((power * shock.powerPct) / 100, enemy.def), caster);
        if (!killed && shock.stunSec) enemy.applyStun(shock.stunSec);
      }
    });
  }

  private field(field: NonNullable<UltimateMastery['field']>, { caster, target, power, look }: MasterCast): void {
    const { vfx } = this.host;
    const center = { x: target.x, y: target.y };
    const color = look ? hexColor(look.color) : GOLD;
    const glow = look ? hexColor(look.glow) : GOLD;
    const ticks = Math.floor(field.sec / field.tickSec);
    vfx.groundZone(center.x, center.y, field.radius, color, field.sec);
    for (let i = 1; i <= ticks; i += 1) {
      this.host.later(i * field.tickSec, () => {
        if (field.pull) {
          this.pull(center, field.pull, field.radius * 1.3);
          vfx.gather(center.x, center.y, field.radius * 0.9, [color, glow], 5, 260);
        } else {
          vfx.rise(center.x, center.y, field.radius * 0.8, [color, glow], 5, 'fx_leaf');
        }
        for (const enemy of near(this.host.enemies(), center, field.radius)) {
          this.host.hurt(enemy, computeMitigatedDamage((power * field.powerPct) / 100, enemy.def), caster);
        }
      });
    }
  }
}
