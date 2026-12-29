import type Phaser from 'phaser';
import { computeMitigatedDamage, segmentDistance } from '../../core/combat';
import type { ActiveSkillDefinition, EnemyArchetype, SkillAfter, UltimateLook } from '../../core/types';
import { VFX_CONFIG } from '../../data';
import type { AutoUnit } from '../entities/AutoUnit';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import type { AutoChessCombatSystem } from './AutoChessCombatSystem';
import { type VfxSystem, hexColor } from './VfxSystem';

const SPRING_TICK_SEC = 0.5;
const NOTE_GAP_SEC = 0.11;

interface HealSpring {
  x: number;
  y: number;
  radius: number;
  healPerTick: number;
  remainingSec: number;
  tickIn: number;
  skillId: string;
  ground: Phaser.GameObjects.Arc;
}

/** A skill about to be cast again. */
interface Echo {
  skill: ActiveSkillDefinition;
  power: number;
  pick: number;
  inSec: number;
}

export interface SpellHost {
  /** Casts a skill again; `pick` 1 means the second nearest enemy. */
  recast: (skill: ActiveSkillDefinition, power: number, pick: number) => void;
  burn: (x: number, y: number, radius: number, damagePerSec: number, seconds?: number) => void;
  blast: (x: number, y: number, radius: number, damage: number, color: number) => void;
  scene: Phaser.Scene;
  vfx: VfxSystem;
  combat: AutoChessCombatSystem;
  commander: () => Commander;
  squad: () => AutoUnit[];
  enemies: () => Enemy[];
  nearestEnemy: () => Enemy | null;
  /** The enemies that fell last. */
  fallen: () => readonly EnemyArchetype[];
  /** Deals damage in the Commander's name; true when it kills. */
  strike: (enemy: Enemy, damage: number, isCrit: boolean) => boolean;
}

/** The skills of the Commanders other than the first. */
export class CommanderSpells {
  private springs: HealSpring[] = [];
  private echoes: Echo[] = [];
  private notes: Array<{ skill: ActiveSkillDefinition; power: number; turn: number; inSec: number }> = [];

  constructor(private readonly host: SpellHost) {}

  /** Returns false when the skill is not one of these. */
  cast(skill: ActiveSkillDefinition, power: number): boolean {
    switch (skill.effect) {
      case 'summon':
        this.host.combat.callForCommander(skill.summonId ?? '', skill.count ?? 1, power);
        break;
      case 'snare':
        this.snare(skill, power);
        break;
      case 'freeze_nova':
        this.nova(skill, power);
        break;
      case 'squad_shield':
        this.shield(skill, power);
        break;
      case 'heal_zone':
        this.openSpring(skill, power);
        break;
      case 'ice_lance':
        this.lance(skill, power);
        break;
      case 'raise_fallen':
        this.host.combat.raiseForCommander(this.host.fallen(), skill.summonId ?? '', skill.count ?? 1, power);
        break;
      case 'soul_drain':
        this.drain(skill, power);
        break;
      case 'curse':
        this.curse(skill, power);
        break;
      case 'blood_pact':
        this.pact(skill, power);
        break;
      case 'note_volley':
        for (let turn = 0; turn < (skill.count ?? 1); turn += 1) this.notes.push({ skill, power, turn, inSec: turn * NOTE_GAP_SEC });
        break;
      case 'encore':
        this.encore(skill, power);
        break;
      default:
        return false;
    }
    return true;
  }

  /** What twists add to a skill that was just cast. */
  addTwists(skill: ActiveSkillDefinition, power: number): void {
    for (const { times, powerPct, delaySec } of skill.echoes ?? []) {
      for (let i = 1; i <= times; i += 1) this.echoes.push({ skill, power: (power * powerPct) / 100, pick: i, inSec: delaySec * i });
    }
    const target = this.host.nearestEnemy() ?? this.host.commander();
    const spots = { commander: { x: this.host.commander().x, y: this.host.commander().y }, target: { x: target.x, y: target.y } };
    for (const extra of skill.after ?? []) {
      // `flat` grows with everything that makes the skill itself stronger.
      const amount = ((extra.pct ?? 0) * power) / 100 + (extra.flat ?? 0) * (power / Math.max(1, skill.powerValue));
      this.addAfter(extra, amount, spots[extra.at ?? 'commander'], skill);
    }
  }

  private addAfter({ kind, radius = 0, sec = 0, flat = 0 }: SkillAfter, amount: number, { x, y }: { x: number; y: number }, skill: ActiveSkillDefinition): void {
    const { vfx, combat, commander } = this.host;
    const color = hexColor(skill.color);
    switch (kind) {
      case 'burn':
        this.host.burn(x, y, radius, amount, sec);
        break;
      case 'spring':
        this.openSpring({ ...skill, radius, durationSec: sec }, amount);
        break;
      case 'blast':
        this.host.blast(x, y, radius, amount, color);
        break;
      case 'freeze':
        vfx.ring(x, y, radius, 0x7dd3fc, 380);
        for (const enemy of this.around({ x, y }, radius)) combat.freeze(enemy, sec);
        break;
      case 'pull':
        for (const enemy of this.around({ x, y }, radius)) if (!enemy.isBoss) enemy.pullToward(x, y, 0.6);
        break;
      case 'shield':
        for (const who of [commander(), ...this.allies]) {
          who.addShield(amount);
          vfx.ring(who.x, who.y, 34, color, 420);
        }
        break;
      case 'heal':
        for (const who of [commander(), ...this.allies]) combat.creditCommander('healed', who.heal(amount));
        break;
      case 'mana':
        for (const unit of this.allies) unit.gainMana((unit.maxMana * flat) / 100);
        break;
    }
  }

  update(dtSec: number): void {
    const flying = this.notes.filter((note) => (note.inSec -= dtSec) <= 0);
    this.notes = this.notes.filter((note) => note.inSec > 0);
    for (const note of flying) this.playNote(note);
    const due = this.echoes.filter((echo) => (echo.inSec -= dtSec) <= 0);
    this.echoes = this.echoes.filter((echo) => echo.inSec > 0);
    for (const { skill, power, pick } of due) this.host.recast(skill, power, pick);

    for (const spring of this.springs) {
      spring.remainingSec -= dtSec;
      spring.tickIn -= dtSec;
      if (spring.tickIn <= 0) {
        spring.tickIn += SPRING_TICK_SEC;
        this.pulseSpring(spring);
      }
      if (spring.remainingSec <= 0) spring.ground.destroy();
    }
    this.springs = this.springs.filter((spring) => spring.remainingSec > 0);
  }

  private get allies(): AutoUnit[] {
    return (this.host.combat.isActive ? this.host.combat.fighters : this.host.squad()).filter((unit) => unit.alive);
  }

  private hit(enemy: Enemy, power: number): boolean {
    return this.host.strike(enemy, computeMitigatedDamage(power, enemy.def), true);
  }

  private show(skill: ActiveSkillDefinition, target: { x: number; y: number }): void {
    const look = VFX_CONFIG.skills[skill.id] as UltimateLook | undefined;
    if (look?.style) this.host.vfx.ultimate(look, { caster: this.host.commander(), target, radius: skill.radius, allies: [] });
  }

  private snare(skill: ActiveSkillDefinition, power: number): void {
    const target = this.host.nearestEnemy() ?? this.host.commander();
    const { x, y } = target;
    this.show(skill, { x, y });
    for (const enemy of this.host.enemies()) {
      if (Math.hypot(enemy.x - x, enemy.y - y) > skill.radius) continue;
      if (!this.hit(enemy, power)) enemy.applyStun(skill.durationSec);
    }
  }

  private around(target: { x: number; y: number }, radius: number): Enemy[] {
    return this.host.enemies().filter((enemy) => Math.hypot(enemy.x - target.x, enemy.y - target.y) <= radius);
  }

  private drain(skill: ActiveSkillDefinition, power: number): void {
    const target = this.host.nearestEnemy() ?? this.host.commander();
    const { x, y } = target;
    const commander = this.host.commander();
    const look = VFX_CONFIG.skills[skill.id];
    this.show(skill, { x, y });
    let dealt = 0;
    for (const enemy of this.around({ x, y }, skill.radius)) {
      const before = enemy.hp;
      if (look) this.host.vfx.soulStream(enemy, commander, look);
      this.hit(enemy, power);
      dealt += before - enemy.hp;
    }
    this.host.combat.creditCommander('healed', commander.heal((dealt * (skill.healPct ?? 0)) / 100));
  }

  private curse(skill: ActiveSkillDefinition, power: number): void {
    const { x, y } = this.host.nearestEnemy() ?? this.host.commander();
    this.show(skill, { x, y });
    for (const enemy of this.around({ x, y }, skill.radius)) enemy.applyCurse(power, skill.durationSec);
  }

  private pact(skill: ActiveSkillDefinition, power: number): void {
    const { vfx } = this.host;
    const look = VFX_CONFIG.skills[skill.id];
    const commander = this.host.commander();
    if (look) vfx.runeCircle(commander.x, commander.y + 12, 70, hexColor(look.color), 800);
    for (const unit of this.allies) {
      unit.gainMana((unit.maxMana * power) / 100);
      if (look) vfx.soulStream(commander, unit, look);
    }
  }

  /** Every note picks the next of the nearest enemies, and starts over when there are no more. */
  private playNote({ skill, power, turn }: { skill: ActiveSkillDefinition; power: number; turn: number }): void {
    const from = this.host.commander();
    const near = this.host.enemies().sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
    const target = near[turn % Math.min(near.length, 3)];
    if (!target) return;
    const look = VFX_CONFIG.skills[skill.id];
    if (look) this.host.vfx.soulStream(from, target, turn % 2 ? { color: look.glow, glow: look.color } : look);
    this.host.vfx.ring(target.x, target.y, 30, hexColor(skill.color), 260);
    this.hit(target, power);
  }

  private encore(skill: ActiveSkillDefinition, power: number): void {
    const { vfx, combat } = this.host;
    const commander = this.host.commander();
    const look = VFX_CONFIG.skills[skill.id];
    for (const who of [commander, ...this.allies]) combat.creditCommander('healed', who.heal(power));
    for (const unit of this.allies) unit.gainMana((unit.maxMana * (skill.manaPct ?? 0)) / 100);
    if (look) vfx.healWave(commander.x, commander.y, 220, look, [commander, ...this.allies]);
  }

  private nova(skill: ActiveSkillDefinition, power: number): void {
    const { x, y } = this.host.commander();
    this.show(skill, { x, y });
    for (const enemy of this.host.enemies()) {
      if (Math.hypot(enemy.x - x, enemy.y - y) > skill.radius) continue;
      if (!this.hit(enemy, power)) this.host.combat.freeze(enemy, skill.durationSec);
    }
  }

  private shield(skill: ActiveSkillDefinition, power: number): void {
    const { vfx, combat } = this.host;
    const look = VFX_CONFIG.skills[skill.id];
    const allies = this.allies;
    this.host.commander().addShield(power);
    for (const unit of allies) {
      unit.addShield(power);
      if (look) vfx.shieldUp(unit.x, unit.y, look);
    }
    const { x, y } = this.host.commander();
    if (look) vfx.runeCircle(x, y + 12, 60, hexColor(look.color), 700);
    const { freezeRadius = 0 } = skill;
    if (freezeRadius <= 0) return;
    for (const enemy of this.host.enemies()) {
      if (allies.some((unit) => Math.hypot(enemy.x - unit.x, enemy.y - unit.y) <= freezeRadius)) {
        combat.freeze(enemy, skill.durationSec);
      }
    }
  }

  private openSpring(skill: ActiveSkillDefinition, power: number): void {
    const { x, y } = this.host.commander();
    const color = hexColor(skill.color);
    const ground = this.host.scene.add.circle(x, y, skill.radius, color, 0.16).setDepth(11).setStrokeStyle(2, color, 0.7);
    this.springs.push({
      x,
      y,
      radius: skill.radius,
      healPerTick: power * SPRING_TICK_SEC,
      remainingSec: skill.durationSec,
      tickIn: 0,
      skillId: skill.id,
      ground,
    });
  }

  private pulseSpring(spring: HealSpring): void {
    const { x, y, radius, healPerTick } = spring;
    const isNear = (who: { x: number; y: number }) => Math.hypot(who.x - x, who.y - y) <= radius;
    const commander = this.host.commander();
    const healed = [commander, ...this.allies].filter(isNear);
    for (const ally of healed) this.host.combat.creditCommander('healed', ally.heal(healPerTick));
    const look = VFX_CONFIG.skills[spring.skillId];
    if (look) this.host.vfx.springPulse(x, y, radius, look);
  }

  private lance(skill: ActiveSkillDefinition, power: number): void {
    const from = this.host.commander();
    const target = this.host.nearestEnemy();
    const angle = target ? Math.atan2(target.y - from.y, target.x - from.x) : -Math.PI / 2;
    const start = { x: from.x, y: from.y };
    const end = { x: start.x + Math.cos(angle) * skill.radius, y: start.y + Math.sin(angle) * skill.radius };
    const look = VFX_CONFIG.skills[skill.id];
    if (look) this.host.vfx.iceLance(start, end, look);
    for (const enemy of this.host.enemies()) {
      if (segmentDistance(enemy, start, end) > (skill.width ?? 30) + enemy.archetype.radius) continue;
      if (!this.hit(enemy, power)) this.host.combat.freeze(enemy, skill.durationSec);
    }
  }
}
