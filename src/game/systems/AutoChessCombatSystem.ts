import Phaser from 'phaser';
import { COMMANDER_ROW, FightTally, type FightDeed } from '../../core/fightReport';
import {
  COMBAT_GRID_COLS,
  COMBAT_GRID_ROWS,
  DEFAULT_CELL_H,
  DEFAULT_CELL_W,
  clampArenaCenter,
  computeAttackDamage,
  computeGridSlotPosition,
  computeManaGainOnAttack,
  computeMitigatedDamage,
  gridColumnFor,
} from '../../core/combat';
import { MELEE_RANGE, isCovered, pickCrowdedRow } from '../../core/formation';
import { hitParts, lostMoves } from '../../core/bossParts';
import { type Lane, isInsideLane, ringAngles, sweepAngles, tickBossPhase } from '../../core/bossPhase';
import { isVeiled, reflected } from '../../core/mutation';
import { type Burn, catchFire, tickBurn } from '../../core/burn';
import { elementMult } from '../../core/weather';
import { blocksFromFront, pickHealTarget } from '../../core/enemyBehavior';
import { damageDealtMult } from '../../core/relics';
import { wardPct } from '../../core/waves';
import { goesForGate } from '../../core/siege';
import { findDuo } from '../../core/duos';
import { mirrorMove } from '../../core/mirror';
import { FightRecorder } from '../../core/replay';
import { masteryOf } from '../../core/mastery';
import { borrowUltimate, goldPowerMult } from '../../core/ruleBreakers';
import type {
  HeroTale,
  ElementMarks,
  MarkElement,
  Reaction,
  BossAbility,
  BossPart,
  BossRage,
  ReplayActor,
  ReplayBlame,
  EnemyBehavior,
  RelicRules,
  RunEffects,
  UltimateLook,
  UltimateMastery,
  UnitDefinition,
  StarLevel,
  UnitEffectiveStats,
  VillainMove,
  UnitUltimateConfig,
  EnemyArchetype,
  SummonDefinition,
  WeatherDefinition,
  WindConfig,
  WardConfig,
} from '../../core/types';
import { pickRisen, risenFrom } from '../../core/risen';
import { buildSummon, jumpTargets, landBehind, pickLeapTarget, strongestTargets, weakestTargets } from '../../core/roles';
import { touchElement } from '../../core/reactions';
import { ParryWatch } from '../../core/parry';
import { standOrder } from '../../core/orders';
import { moodOf } from '../../core/temper';
import { ARMY_CONFIG, TEMPER_CONFIG, ASSASSIN_CONFIG, BOSS_PARTS_CONFIG, BURN_CONFIG, COMMANDER_BASE_STATS, CONTROL_CONFIG, UNION_CONFIG, UNIT_MAP, DUO_CONFIG, MIRROR_CONFIG, NEMESIS_CONFIG, ORDERS_CONFIG, PARRY_CONFIG, REACTION_CONFIG, REPLAY_CONFIG, FORMATION_CONFIG, GEAR_CONFIG, RELIC_CONFIG, SHOP_CONFIG, PROGRESSION_CONFIG, SKILL_MAP, STAR_SCALING, SOUND_MAP, SUMMON_MAP, VFX_CONFIG, VILLAIN_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { say, sfx, ultimateSound, weaponOf } from '../sfx';
import { AutoUnit } from '../entities/AutoUnit';
import { rageSteps } from '../../core/tiers';
import type { Gate } from '../entities/Gate';
import { MasterUltimates } from './MasterUltimates';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import { Projectile, type ProjectileTarget } from '../entities/Projectile';
import { pullToward } from '../../core/tide';
import { missesInWind } from '../../core/wind';
import type { AoETelegraphSystem } from './AoETelegraphSystem';
import { type VfxSystem, hexColor } from './VfxSystem';

export interface StartCombatParams {
  campId: string;
  isBoss: boolean;
  commander: Commander;
  arenaX: number;
  arenaY: number;
  mapWidth: number;
  mapHeight: number;
  squad: AutoUnit[];
  enemies: Enemy[];
  siege?: SiegeFight;
  /** Guards the boss calls at half its health; they shield it while they stand. */
  ward?: { config: WardConfig; guards: string[] };
  /** The fight is over after this time, whoever stands. */
  limitSec?: number;
}

/** A fight where more enemies arrive while it lasts, often in front of a gate. */
export interface SiegeFight {
  gate?: Gate;
  groupGapSec: number;
  groups: Array<{ size: number; spawn: () => Enemy[] }>;
}

interface EnemyBullet {
  sprite: Phaser.GameObjects.Container;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** Whose bullet it is. */
  nameKey: string;
  lifeSec: number;
}

/** Commander body size used for bullets. */
/** A single blow this big, as a share of the foe's health, is felt. */
const MIGHTY_SHARE = 0.3;
const CHAIN_DEPTH = 38;
const LEAP_SEC = 0.42;
/** When the thorns of an ultimate have grown. */
const THORN_SEC = 0.35;
const BACK_REACHED_PX = 12;
const COMMANDER_RING = 34;
const COMMANDER_HIT_RADIUS = 15;
const CHARGE_DASH_SEC = 0.22;

/** Time between the strikes of one assassination. */
const STRIKE_GAP_SEC = 0.26;
const WARD_GLOW_SEC = 1.4;

const FX = PROGRESSION_CONFIG.runEffectTuning;

export interface CombatCallbacks {
  getEffects: () => RunEffects;
  getRelicRules: () => RelicRules;
  /** What a hero learned at the end of their tale. */
  secondSkill: (unitId: string) => HeroTale | null;
  /** What relics do to every blow the squad takes. */
  damageTakenMult: () => number;
  /** Which way a gust blows, 0 for none. */
  getGust: () => number;
  /** Leaves burning ground behind for a while. */
  /** An element strikes where a foe stands. */
  onElement: (element: MarkElement, x: number, y: number) => void;
  addLavaPool: (x: number, y: number, radius: number, seconds: number) => void;
  /** Explosion that hurts every enemy in range. */
  onBlast: (x: number, y: number, radius: number, rawDamage: number, color: number) => void;
  /** What a song adds to every blow of the squad. */
  songDamagePct: () => number;
  /** The Commander is down, but somebody may still help them up. */
  mayRise: () => boolean;
  bossRage: () => BossRage | undefined;
  /** How much less this hero hurts foes who know them, and how much more they hurt back. */
  waryPct: (definitionId: string) => number;
  /** What the Commander can do, for a boss that does the same. */
  commanderSkills: () => readonly string[];
  spawnMinion: (archetypeId: string, x: number, y: number) => Enemy | null;
  onEnemyKilled: (enemy: Enemy) => void;
  /** A blow worth feeling. */
  onHeavyBlow: (kind: 'crit' | 'mighty') => void;
  /** A blow that counts as the Commander's, and how strong the Commander is. */
  strikeByCommander: (enemy: Enemy, damage: number) => void;
  commanderPower: () => number;
  onCombatEnded: (campId: string, victory: boolean, isBoss: boolean) => void;
  /** Gold in hand, and seconds taken off the Commander's cooldowns. */
  goldHeld: () => number;
  hastenCommander: (seconds: number) => void;
}

/** Where the Commander's helpers appear, below the middle of the fight. */
const HELPER_ROW_Y = 60;
const GHOST_TINT = 0x9dffd0;
const GHOST_ALPHA = 0.8;

/** Rest before the next group once the field is empty. */
const NEXT_GROUP_SEC = 0.8;

/** Enemies a volley aims at. */
const VOLLEY_TARGETS = 3;
const REPLAY_UNIT_SIZE = 62;
const MAX_DRAWN_RADIUS = 210;
const STORM_JUMP_SEC = 0.07;
const BLEED_TICKS = 5;
const BLEED_TICK_SEC = 0.6;

const sumOf = <T>(list: readonly T[], value: (entry: T) => number): number => list.reduce((sum, entry) => sum + value(entry), 0);

export class AutoChessCombatSystem {
  private readonly scene: Phaser.Scene;
  private readonly telegraphs: AoETelegraphSystem;
  private readonly vfx: VfxSystem;
  private readonly callbacks: CombatCallbacks;

  private gridGraphics: Phaser.GameObjects.Graphics | null = null;
  private projectiles: Projectile[] = [];
  private bullets: EnemyBullet[] = [];
  /** Set by the stage. */
  wind?: WindConfig;
  weather: WeatherDefinition | null = null;
  private readonly fires = new Map<Enemy, Burn<AutoUnit>>();
  /** Things that happen a little later in the same fight. */
  private readonly masters: MasterUltimates;
  /** When each pair may join forces again, in seconds of the fight. */
  private duoReadyAt: Record<string, number> = {};
  /** Whose temper was already called out in this fight. */
  private readonly temperShown = new Set<string>();
  private lookIn = 0;
  private secondAt = new Map<string, number>();
  /** Set while the player is the boss: where the stick points, and the move asked for. */
  private villain: { dir: { x: number; y: number }; angle: number; next: VillainMove | null } | null = null;
  /** Whose ultimate a thief would repeat. */
  private lastCast: UnitDefinition | null = null;
  private recorder = new FightRecorder(REPLAY_CONFIG);
  private readonly foeIds = new Map<Enemy, string>();
  /** Whose blow is landing now. */
  private blame: ReplayBlame = { move: 'hit' };
  /** Who won the last fight that was lost. */
  slayer: Enemy | null = null;
  private chains: Phaser.GameObjects.Graphics | null = null;
  private scheduled: Array<{ delaySec: number; fire: () => void }> = [];
  private mapWidth = 0;
  private mapHeight = 0;
  private activeCampId: string | null = null;
  private activeIsBoss = false;
  private siege: SiegeFight | null = null;
  private groupsTotal = 0;
  private wardPlan: StartCombatParams['ward'];
  private ward: { boss: Enemy; guards: Enemy[]; sec: number; brokenSec: number | null; glowIn: number } | null = null;
  private nextGroupIn = 0;
  private squad: AutoUnit[] = [];
  /** Called in by Summoners; gone once the fight is over. */
  private helpers: Array<{ unit: AutoUnit; ownerId: string }> = [];
  private nextHelperId = 1;
  private enemies: Enemy[] = [];
  private arenaCenterX = 0;
  private arenaCenterY = 0;
  private statusTimer = 0;
  private fightSec = 0;
  /** How often the bosses of this fight have lost their patience. */
  private rage = 0;
  private limitSec?: number;
  private tally = new FightTally();
  private firstFallSec: number | undefined;
  private commander: Commander | null = null;
  private commanderHurtBefore = 0;
  /** What the Commander took for others and has not given back yet. */
  private stored = 0;
  private burstIn = 0;
  private whirlpools: Array<Extract<BossAbility, { kind: 'whirlpool' }> & { x: number; y: number; leftSec: number; canAct: () => boolean }> = [];
  private readonly parry = new ParryWatch<{ foe: Enemy; move: { broken: boolean } }>(PARRY_CONFIG);
  private readonly marks = new Map<Enemy, ElementMarks>();
  /** Everybody is soaked here, whatever the weather. */
  isUnderSea = false;
  private parryRings: Phaser.GameObjects.Graphics | null = null;
  /** Units that already used their second wind in this fight. */
  private readonly secondWindUsed = new Set<string>();
  /** Units whose gear already brought them back in this fight. */
  private readonly revived = new Set<string>();

  constructor(
    scene: Phaser.Scene,
    telegraphs: AoETelegraphSystem,
    vfx: VfxSystem,
    callbacks: CombatCallbacks,
  ) {
    this.scene = scene;
    this.telegraphs = telegraphs;
    this.vfx = vfx;
    this.callbacks = callbacks;
    this.masters = new MasterUltimates({
      vfx,
      enemies: () => this.getAliveEnemies(),
      squad: () => this.fighters,
      hurt: (enemy, damage, by) => this.hurtEnemy(enemy, damage, true, by),
      later: (delaySec, fire) => this.later(delaySec, fire),
      callGiant: (caster, giant) => this.callGiant(caster, giant),
    });
  }

  /** The player tapped; answers a blow that is about to land. */
  tapParry(): void {
    if (!this.activeCampId || !this.commander) return;
    const answer = this.parry.tap();
    if (answer === null) return;
    const { x, y } = this.commander;
    if (answer === 'early') {
      this.vfx.callout(x, y - 44, t('parry.early'));
      return;
    }
    const { foe, move } = answer.who;
    if (!foe.alive) return;
    move.broken = true;
    foe.castRemainingSec = 0;
    foe.applyStun(answer.stunSec);
    this.vfx.parry({ x, y }, foe, foe.archetype.radius);
    this.vfx.callout(foe.x, foe.y - foe.archetype.radius - 26, t('parry.done'), '#fde68a');
    EventBus.emit('moment:seen', { kind: 'parry' });
    sfx('parry', foe.x);
    this.callbacks.onHeavyBlow('mighty');
    EventBus.emit('fx:shake', { strength: 'medium' });
  }

  /** Lets the player see when each blow lands. */
  private drawParry(): void {
    this.parryRings ??= this.scene.add.graphics().setDepth(27);
    this.parryRings.clear();
    for (const { who, share, isOpen } of this.parry.coming) {
      if (!who.foe.alive || who.foe.stunRemainingSec > 0) continue;
      this.parryRings.lineStyle(isOpen ? 6 : 3, isOpen ? 0xffffff : 0xfbbf24, isOpen ? 1 : 0.35 + share * 0.5);
      // Around the Commander as well, where the player looks and where no panel is in the way.
      for (const { x, y, near } of [
        { x: who.foe.x, y: who.foe.y, near: who.foe.archetype.radius + 8 },
        { x: this.commander?.x ?? 0, y: this.commander?.y ?? 0, near: COMMANDER_RING },
      ]) this.parryRings.strokeCircle(x, y, near + (1 - share) * near * 1.1);
    }
  }

  get isActive(): boolean {
    return this.activeCampId !== null;
  }

  get currentCampId(): string | null {
    return this.activeCampId;
  }

  get isBossFight(): boolean {
    return this.activeIsBoss;
  }

  getAliveEnemies(): Enemy[] {
    return this.enemies.filter((e) => e.alive);
  }

  /** Everyone on the player's side, summoned helpers included. */
  get fighters(): AutoUnit[] {
    return [...this.squad, ...this.helpers.map(({ unit }) => unit)];
  }

  private later(delaySec: number, fire: () => void): void {
    this.scheduled.push({ delaySec, fire });
  }

  syncActiveSquad(squad: AutoUnit[]): void {
    if (!this.activeCampId) return;
    const before = new Set(this.squad.map((u) => u.instance.instanceId));
    this.squad = squad;
    for (const unit of squad) {
      this.enlist(unit);
      if (unit.alive && !before.has(unit.instance.instanceId)) {
        this.snapToCell(unit);
        unit.openFight(this.callbacks.getRelicRules());
      }
    }
  }

  private enlist({ instance }: AutoUnit): void {
    this.tally.join(instance.instanceId, instance.definitionId, instance.star);
  }

  /** Notes what a unit did for the report; helpers count for whoever called them. */
  private credit(unit: AutoUnit, deed: FightDeed, amount: number): void {
    const owner = this.helpers.find((helper) => helper.unit === unit)?.ownerId;
    this.tally.add(owner ?? unit.instance.instanceId, deed, amount);
  }

  /** Same for the Commander's skills and relics. */
  creditCommander(deed: FightDeed, amount: number): void {
    this.tally.add(COMMANDER_ROW, deed, amount);
  }

  private snapToCell(unit: AutoUnit): void {
    const { gridCol = 1, gridRow = 0 } = unit.instance;
    const pos = computeGridSlotPosition(this.arenaCenterX, this.arenaCenterY, 'player', gridCol, gridRow);
    unit.snapTo(pos.x, pos.y);
  }

  startCombat(params: StartCombatParams): void {
    this.clearVisuals();
    this.activeCampId = params.campId;
    this.activeIsBoss = params.isBoss;
    this.squad = params.squad;
    this.enemies = params.enemies;
    this.mapWidth = params.mapWidth;
    this.mapHeight = params.mapHeight;
    this.statusTimer = 0;
    this.fightSec = 0;
    this.rage = 0;
    this.tally = new FightTally();
    this.firstFallSec = undefined;
    this.duoReadyAt = {};
    this.secondAt.clear();
    this.lastCast = null;
    this.recorder = new FightRecorder(REPLAY_CONFIG);
    this.foeIds.clear();
    this.commander = params.commander;
    this.commanderHurtBefore = params.commander.damageTaken;
    for (const unit of params.squad) {
      this.enlist(unit);
      unit.mood = null;
      unit.backIn = 0;
    }
    this.temperShown.clear();
    this.lookIn = 0;
    this.secondWindUsed.clear();
    this.revived.clear();
    this.fires.clear();
    this.marks.clear();
    this.whirlpools = [];

    const center = clampArenaCenter(
      params.arenaX,
      params.arenaY,
      params.mapWidth,
      params.mapHeight,
    );
    this.arenaCenterX = center.x;
    this.arenaCenterY = center.y;

    this.drawTacticalGrid(center.x, center.y);
    this.squad
      .filter((unit) => unit.alive)
      .forEach((unit, idx) => {
        this.snapToCell(unit);
        unit.attackTimer = 0.2 + idx * 0.08;
        unit.order = null;
        unit.openFight(this.callbacks.getRelicRules());
      });
    this.siege = params.siege ?? null;
    this.groupsTotal = 1 + (this.siege?.groups.length ?? 0);
    this.wardPlan = params.ward;
    this.ward = null;
    this.limitSec = params.limitSec;
    this.nextGroupIn = this.siege?.groupGapSec ?? 0;
    // The waves of a siege walk in from afar instead.
    if (!this.siege?.gate || params.isBoss) this.snapEnemiesToGrid(center.x, center.y);
    this.later(ASSASSIN_CONFIG.leapDelaySec, () => this.sendAssassins());

    EventBus.emit('combat:started', {
      campId: params.campId,
      isBoss: params.isBoss,
      bossId: params.enemies.find((enemy) => enemy.isBoss)?.archetype.id,
    });
    this.emitStatus();
  }

  private sendAssassins(): void {
    for (const unit of this.squad) {
      if (!unit.alive || !unit.definition.classes.includes('sat_thu')) continue;
      const target = pickLeapTarget(unit, this.getAliveEnemies());
      if (!target) return;
      this.leapBehind(unit, target, ASSASSIN_CONFIG.leapSec);
      unit.attackTimer = 0;
    }
  }

  private leapBehind(unit: AutoUnit, target: Enemy, sec: number): void {
    const color = hexColor(unit.color);
    const gap = ASSASSIN_CONFIG.landGap + (target.isBoss ? target.archetype.radius * 0.5 : 0);
    const spot = landBehind(target, gap, { width: this.mapWidth, height: this.mapHeight });
    this.vfx.puff(unit.x, unit.y, 60, color, 320);
    this.vfx.afterimage(unit.rig, unit.x, unit.y, color);
    unit.leapTo(spot.x, spot.y, sec);
    this.later(sec / 2, () => this.vfx.afterimage(unit.rig, unit.x, unit.y - 40, color));
  }

  private drawTacticalGrid(centerX: number, centerY: number): void {
    const g = this.scene.add.graphics().setDepth(9);
    const cellW = DEFAULT_CELL_W;
    const cellH = DEFAULT_CELL_H;

    // Enemy 3x4 side (top, crimson)
    for (let row = 0; row < COMBAT_GRID_ROWS; row += 1) {
      for (let col = 0; col < COMBAT_GRID_COLS; col += 1) {
        const pos = computeGridSlotPosition(centerX, centerY, 'enemy', col, row, cellW, cellH);
        g.fillStyle(0xef4444, (row + col) % 2 === 0 ? 0.1 : 0.05);
        g.lineStyle(1, 0xf87171, 0.28);
        g.fillRect(pos.x - cellW / 2 + 2, pos.y - cellH / 2 + 2, cellW - 4, cellH - 4);
        g.strokeRect(pos.x - cellW / 2 + 2, pos.y - cellH / 2 + 2, cellW - 4, cellH - 4);
      }
    }

    // Player 3x4 side (bottom, cyan)
    for (let row = 0; row < COMBAT_GRID_ROWS; row += 1) {
      for (let col = 0; col < COMBAT_GRID_COLS; col += 1) {
        const pos = computeGridSlotPosition(centerX, centerY, 'player', col, row, cellW, cellH);
        g.fillStyle(0x38bdf8, (row + col) % 2 === 0 ? 0.1 : 0.05);
        g.lineStyle(1, 0x38bdf8, 0.28);
        g.fillRect(pos.x - cellW / 2 + 2, pos.y - cellH / 2 + 2, cellW - 4, cellH - 4);
        g.strokeRect(pos.x - cellW / 2 + 2, pos.y - cellH / 2 + 2, cellW - 4, cellH - 4);
      }
    }

    // Center divider line
    const totalW = COMBAT_GRID_COLS * cellW;
    g.lineStyle(2, 0xfbbf24, 0.55);
    g.beginPath();
    g.moveTo(centerX - totalW / 2, centerY);
    g.lineTo(centerX + totalW / 2, centerY);
    g.strokePath();

    this.gridGraphics = g;
  }

  private snapEnemiesToGrid(centerX: number, centerY: number): void {
    const alive = this.enemies.filter((e) => e.alive);
    alive.forEach((enemy, idx) => {
      if (enemy.isBoss) {
        const pos = computeGridSlotPosition(centerX, centerY, 'enemy', 1, 1);
        enemy.snapTo(centerX, pos.y);
        enemy.attackTimer = 0.6;
        return;
      }

      const isRanged = enemy.range > MELEE_RANGE;
      const col = enemy.cell?.col ?? gridColumnFor(idx);
      const row = enemy.cell?.row ?? (isRanged ? 2 : Math.min(1, Math.floor(idx / COMBAT_GRID_COLS)));
      const pos = computeGridSlotPosition(centerX, centerY, 'enemy', col, row);
      enemy.snapTo(pos.x, pos.y);
      enemy.attackTimer = 0.45 + idx * 0.1;
    });
  }

  update(dtSec: number, commander: Commander, squadHastePct: number): void {
    if (!this.activeCampId) return;

    // Projectiles continue flying during combat
    const remainingProj: Projectile[] = [];
    for (const proj of this.projectiles) {
      if (proj.update(dtSec)) {
        proj.destroy();
      } else {
        remainingProj.push(proj);
      }
    }
    this.projectiles = remainingProj;
    this.fightSec += dtSec;
    this.losePatience();
    if (this.recorder.isDue(this.fightSec)) this.recorder.watch(this.fightSec, this.actors());
    if (this.firstFallSec === undefined && this.squad.some((unit) => !unit.alive)) this.firstFallSec = this.fightSec;
    this.updateScheduled(dtSec);
    this.updateFires(dtSec);
    this.updateBullets(dtSec, commander);
    this.updateWhirlpools(dtSec, commander);
    this.releaseStored(dtSec, commander);
    this.updateGroups(dtSec);
    this.updateWard(dtSec);
    this.parry.tick(dtSec);
    this.drawParry();

    this.lookAround(dtSec);

    // Squad AI
    const bleed = this.callbacks.getRelicRules().bleedPctPerSec;
    const hasteMult = 1 + Math.max(0, squadHastePct) / 100;
    for (const unit of this.fighters) {
      if (!unit.alive) continue;
      unit.setHasteAura(squadHastePct > 0);
      unit.tickRegen(dtSec);
      if (bleed > 0 && !unit.isHelper) unit.wither(bleed * dtSec);
      if (unit.busySec > 0) {
        unit.busySec -= dtSec;
        continue;
      }
      if (this.isChained(unit, dtSec)) continue;

      unit.order = standOrder(unit.order, dtSec);
      const target = unit.order?.kind === 'attack' ? unit.order.foe : this.findNearestEnemy(unit.x, unit.y);
      if (!target) continue;

      if (unit.mood?.stepsBack && !unit.order) {
        unit.backIn -= dtSec;
        if (unit.backIn <= -TEMPER_CONFIG.stepBackSec) unit.backIn = TEMPER_CONFIG.stepBackGapSec;
        if (unit.backIn <= 0) {
          this.stepBack(unit, dtSec);
          continue;
        }
      }

      if (unit.order?.kind === 'back') {
        // Behind the Commander: only shoots what comes within reach.
        const spot = { x: commander.x + unit.followOffsetX, y: Math.min(this.mapHeight - 24, commander.y + ORDERS_CONFIG.backGap) };
        const isThere = Math.hypot(spot.x - unit.x, spot.y - unit.y) < BACK_REACHED_PX;
        if (!isThere) unit.moveToward(spot.x, spot.y, dtSec);
        if (!isThere || Math.hypot(target.x - unit.x, target.y - unit.y) > unit.effectiveStats.range) continue;
      }

      const dist = Math.hypot(target.x - unit.x, target.y - unit.y);
      if (dist > unit.effectiveStats.range) {
        unit.moveToward(target.x, target.y, dtSec);
        continue;
      }

      unit.aimAt(target.x);
      unit.attackTimer -= dtSec;
      if (unit.attackTimer <= 0) {
        const openingHaste = this.fightSec < GEAR_CONFIG.openingHasteSec ? unit.gear.openingHastePct / 100 : 0;
        const atkSpeed = Math.max(0.25, unit.effectiveStats.attackSpeed * (hasteMult + openingHaste + (unit.mood?.hastePct ?? 0) / 100));
        unit.attackTimer = 1 / atkSpeed;

        if (unit.mana >= unit.maxMana) {
          this.castUnitUltimate(unit, target, commander);
        } else if (!this.castSecond(unit, target, commander)) {
          this.performUnitBasicAttack(unit, target);
        }
      }
    }

    this.drawChains();

    // Enemy AI
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.updateVfx(dtSec, this.vfx);
      enemy.drawParts();
      if (enemy.mutation?.veil) enemy.setVeiled(isVeiled(enemy.mutation, this.fightSec));
      if (enemy.dashRemainingSec > 0) {
        enemy.dashRemainingSec -= dtSec;
        continue;
      }
      if (enemy.tickStun(dtSec)) continue;
      if (enemy.castRemainingSec > 0) {
        enemy.castRemainingSec -= dtSec;
        continue;
      }

      if (this.villain && enemy.isBoss) {
        this.driveBoss(enemy, this.villain, commander, dtSec);
        continue;
      }

      const phases = enemy.bossConfig?.phases;
      if (phases) {
        const hpPct = (enemy.hp / enemy.maxHp) * 100;
        const step = tickBossPhase(enemy.phaseState, phases, dtSec, hpPct, enemy.cooldownMult, Math.random, lostMoves(enemy.parts));
        if (step.entered === 0) this.callGuards(enemy);
        if (step.entered !== null) this.announceEnrage(enemy, step.entered === phases.length - 1 && step.entered > 0);
        if (step.ability) {
          const ability = this.unmask(enemy, step.ability);
          this.startBossMove(enemy, ability, commander);
          enemy.castRemainingSec = ability.telegraphSec;
          continue;
        }
      }

      // Telegraphed AoE slam (Bosses & stone_golem)
      if (enemy.bossConfig) {
        enemy.slamTimer -= dtSec;
        if (enemy.slamTimer <= 0) {
          enemy.slamTimer = enemy.bossConfig.slamCooldownSec * enemy.cooldownMult;
          this.triggerEnemySlam(enemy, commander);
        }
      }

      const nearestUnit = this.findNearestAliveUnit(enemy.x, enemy.y);
      const wall = this.wallTarget(enemy, nearestUnit);
      const targetUnit = wall ? null : nearestUnit;
      const { x: targetX, y: targetY } = wall ?? targetUnit ?? commander;
      const dist = Math.hypot(targetX - enemy.x, targetY - enemy.y);
      enemy.watching = { x: targetX, y: targetY };
      const { behavior } = enemy.archetype;
      if (behavior?.kind === 'healer') this.mendFriends(enemy, behavior, dtSec);
      if (behavior?.kind === 'jailer') this.throwChain(enemy, behavior, dtSec);
      if (behavior?.kind === 'leaper' && this.leapToBack(enemy, behavior, dtSec)) continue;
      if (behavior?.kind === 'plague') this.throwFlask(enemy, behavior, dtSec);
      if (behavior?.kind === 'caster' && targetUnit) this.castAsFoe(enemy, targetUnit, behavior, dtSec);
      if (behavior?.kind === 'exploder' && dist <= enemy.range) {
        this.lightFuse(enemy, behavior, commander);
        continue;
      }

      if (dist > enemy.range) {
        enemy.moveToward(targetX, targetY, dtSec);
        continue;
      }

      enemy.aimAt(targetX);
      enemy.attackTimer -= dtSec;
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = 1 / Math.max(0.25, enemy.attackSpeed);
        if (wall) this.hitGate(enemy, wall);
        else this.performEnemyAttack(enemy, targetUnit, commander);
      }
    }

    // Periodic HUD status update
    this.statusTimer += dtSec;
    if (this.statusTimer >= 0.15) {
      this.statusTimer = 0;
      this.emitStatus();
    }

    if (this.villain) {
      const own = this.enemies.find((enemy) => enemy.isBoss);
      const isRouted = !commander.alive || this.squad.every((unit) => !unit.alive);
      const isOver = !own?.alive || this.fightSec >= (this.limitSec ?? Infinity);
      if (isRouted || isOver) this.finishCombat(this.activeCampId, !isRouted, true);
      return;
    }

    // Victory / Defeat checks
    if ((!commander.alive && !this.callbacks.mayRise()) || this.fightSec >= (this.limitSec ?? Infinity)) {
      const campId = this.activeCampId;
      const isBoss = this.activeIsBoss;
      this.finishCombat(campId, false, isBoss);
      return;
    }

    if (this.siege?.gate && !this.siege.gate.alive) {
      this.finishCombat(this.activeCampId, false, this.activeIsBoss);
      return;
    }

    const boss = this.enemies.find((enemy) => enemy.isBoss);
    if (boss && !boss.alive) {
      // Minions fall with their boss.
      for (const minion of this.getAliveEnemies()) minion.takeDamage(minion.hp);
    }

    const enemiesLeft = this.getAliveEnemies().length;
    if (enemiesLeft === 0 && !this.siege?.groups.length) {
      const campId = this.activeCampId;
      const isBoss = this.activeIsBoss;
      this.finishCombat(campId, true, isBoss);
    }
  }

  /** From now on the player is the boss. */
  takeBoss(): void {
    this.villain = { dir: { x: 0, y: 0 }, angle: Math.PI / 2, next: null };
  }

  steerBoss(dir: { x: number; y: number }): void {
    if (!this.villain) return;
    this.villain.dir = dir;
    if (Math.hypot(dir.x, dir.y) > 0.2) this.villain.angle = Math.atan2(dir.y, dir.x);
  }

  /** Asks for a move. False while the boss cannot act. */
  castAsBoss(move: VillainMove): boolean {
    const boss = this.enemies.find((enemy) => enemy.isBoss);
    if (!this.villain || this.villain.next || !boss?.alive || boss.stunRemainingSec > 0 || boss.castRemainingSec > 0 || boss.dashRemainingSec > 0) return false;
    this.villain.next = move;
    return true;
  }

  private driveBoss(boss: Enemy, villain: NonNullable<typeof this.villain>, commander: Commander, dtSec: number): void {
    const { next, dir } = villain;
    if (next) {
      villain.next = null;
      if (!next.ability) {
        this.triggerEnemySlam(boss, commander, { x: boss.x, y: boss.y });
        boss.castRemainingSec = (boss.bossConfig?.slamTelegraphSec ?? 0) * VILLAIN_CONFIG.slamRootShare;
      } else {
        const ability = this.unmask(boss, next.ability);
        // The other Commander walks towards the middle of its squad, so a row is where most of them stand.
        this.startBossMove(boss, ability, commander);
        boss.castRemainingSec = ability.telegraphSec;
      }
      return;
    }
    if (Math.hypot(dir.x, dir.y) > 0.15) {
      const reach = 60;
      const margin = boss.archetype.radius;
      boss.moveToward(
        Phaser.Math.Clamp(boss.x + dir.x * reach, margin, this.mapWidth - margin),
        Phaser.Math.Clamp(boss.y + dir.y * reach, margin, this.mapHeight - margin),
        dtSec * Math.min(1, Math.hypot(dir.x, dir.y)),
      );
    }
    // It swings at whoever is within reach, walking or not.
    const reachOf = (who: { x: number; y: number }) => Math.hypot(who.x - boss.x, who.y - boss.y);
    const nearest = this.findNearestAliveUnit(boss.x, boss.y);
    const unit = nearest && reachOf(nearest) <= boss.range ? nearest : null;
    boss.attackTimer -= dtSec;
    if (!unit && reachOf(commander) > boss.range) return;
    boss.aimAt((unit ?? commander).x);
    if (boss.attackTimer > 0) return;
    boss.attackTimer = 1 / Math.max(0.25, boss.attackSpeed);
    this.performEnemyAttack(boss, unit, commander);
  }

  private performUnitBasicAttack(unit: AutoUnit, target: Enemy): void {
    const weapon = weaponOf(unit.definition.id);
    const dealHit = () => {
      if (!target.alive) return;
      const surePct = this.callbacks.getRelicRules().openingCrit > 0 && this.fightSec < RELIC_CONFIG.openingCritSec ? 100 : 0;
      const { damage: blow, isCrit } = computeAttackDamage({
        atk: unit.effectiveStats.atk,
        critChancePct: surePct || unit.effectiveStats.critChancePct + (this.weather?.squadCritPct ?? 0),
        critDamagePct: unit.effectiveStats.critDamagePct,
        targetDef: target.def,
      });
      const { gear } = unit;
      const giantPct = gear.giantHitPct * (target.isBoss ? GEAR_CONFIG.giantHitBossPct / 100 : 1);
      const damage = blow + (target.maxHp * giantPct) / 100;
      const killed = this.hurtEnemy(target, damage, isCrit, unit, unit);
      if (gear.splashPct > 0) this.splash(unit, target, (damage * gear.splashPct) / 100);
      unit.hits += 1;
      if (gear.chainPct > 0 && unit.hits % GEAR_CONFIG.chainEvery === 0) this.strikeLightning(unit, target);
      sfx(isCrit ? 'crit' : weapon.hit, target.x);
      if (isCrit) this.bounceCrit(unit, target, damage);
      if (!killed) this.ignite(target, unit, this.callbacks.getEffects().burnPct);
      if (!killed && Math.random() * 100 < this.callbacks.getEffects().freezeChancePct + gear.freezeChancePct) {
        this.freeze(target, CONTROL_CONFIG.attackFreezeSec, unit);
      }
    };

    unit.playAttack();
    unit.gainMana(computeManaGainOnAttack(unit.effectiveStats.manaRegenPct) + unit.gear.manaPerHit);

    const color = hexColor(unit.color);
    if (unit.effectiveStats.range > MELEE_RANGE) {
      if (weapon.shot) sfx(weapon.shot, unit.x);
      this.projectiles.push(
        new Projectile(this.scene, this.vfx, {
          startX: unit.x,
          startY: unit.y,
          color,
          style: VFX_CONFIG.projectiles[unit.definition.id],
          speed: 480,
          ...this.throughWind(unit, target, dealHit),
        }),
      );
    } else {
      unit.lungeToward(target.x, target.y);
      const part = this.aimedPart(unit, target);
      const at = part ? target.partSpot(part) : target;
      this.vfx.slash(at.x, at.y, Math.atan2(at.y - unit.y, at.x - unit.x), color, 58);
      dealHit();
    }
  }

  /** A gust may carry a shot past its target. */
  private throughWind(from: { x: number; y: number }, target: ProjectileTarget, onHit: () => void): { target: ProjectileTarget; onHit: () => void } {
    const { wind } = this;
    const gust = this.callbacks.getGust();
    const distance = Math.hypot(target.x - from.x, target.y - from.y);
    if (!wind || !missesInWind(wind, gust, distance, Math.random)) return { target, onHit };
    const spot = { x: target.x + gust * wind.driftPx, y: target.y - 10, alive: true };
    const onMiss = () => {
      sfx('dodge', spot.x);
      this.vfx.callout(spot.x, spot.y - 16, t('sky.miss'));
    };
    return { target: spot, onHit: onMiss };
  }

  /** An element lands on a foe and may react with one that is already there. `by` is null for the Commander. */
  touch(enemy: Enemy, element: MarkElement, by: AutoUnit | null, reachesGround = true): void {
    if (!enemy.alive || !this.activeCampId) return;
    if (reachesGround) this.callbacks.onElement(element, enemy.x, enemy.y + 14);
    if (!enemy.alive) return;
    const { marks, reaction } = touchElement(this.marks.get(enemy), element, this.fightSec, this.isWet, REACTION_CONFIG);
    this.marks.set(enemy, marks);
    if (reaction) this.react(enemy, reaction, by);
  }

  private react(at: Enemy, reaction: Reaction, by: AutoUnit | null): void {
    const { x, y } = at;
    const color = hexColor(reaction.color);
    const caught = this.getAliveEnemies()
      .map((enemy) => ({ enemy, distance: Math.hypot(enemy.x - x, enemy.y - y) }))
      .filter(({ distance }) => distance <= reaction.radius)
      .sort((a, b) => a.distance - b.distance)
      .map(({ enemy }) => enemy);
    if (reaction.isChain) this.vfx.lightning([{ x, y: y - 60 }, ...caught], color);
    else this.vfx.reaction(x, y, reaction.radius, color, hexColor(REACTION_CONFIG.elements[reaction.of[0]]), hexColor(REACTION_CONFIG.elements[reaction.of[1]]));
    this.vfx.callout(x, y - at.archetype.radius - 30, t(`reaction.${reaction.id}.name`), reaction.color);
    sfx(reaction.sfx, x);
    const power = ((by ? by.effectiveStats.atk : this.callbacks.commanderPower()) * reaction.powerPct) / 100;
    for (const enemy of caught) {
      const damage = computeMitigatedDamage(power, enemy.def);
      if (by) this.hurtEnemy(enemy, damage, false, by);
      else this.callbacks.strikeByCommander(enemy, damage);
      if (!enemy.alive) continue;
      if (reaction.blindSec) enemy.blindSec = Math.max(enemy.blindSec, reaction.blindSec);
      if (reaction.stunSec) enemy.applyStun(reaction.stunSec);
      if (reaction.weakenPct) enemy.applyCurse(reaction.weakenPct, reaction.weakenSec ?? 0);
      if (reaction.freezeSec && enemy.applyFreeze(reaction.freezeSec)) this.vfx.iceTouch(enemy.x, enemy.y, enemy.archetype.radius);
      if (reaction.ignitePct && by) this.fires.set(enemy, catchFire(this.fires.get(enemy) ?? null, (by.effectiveStats.atk * reaction.ignitePct) / 100, by, BURN_CONFIG.sec));
    }
    EventBus.emit('reaction:made', { id: reaction.id });
  }

  private get isWet(): boolean {
    return this.isUnderSea || (this.weather !== null && REACTION_CONFIG.wetWeather.includes(this.weather.id));
  }

  freeze(enemy: Enemy, seconds: number, by: AutoUnit | null = null): void {
    this.touch(enemy, 'ice', by);
    if (!enemy.applyFreeze(seconds)) return;
    sfx('freeze', enemy.x);
    this.vfx.iceTouch(enemy.x, enemy.y, enemy.archetype.radius);
  }

  /**
   * Every blow of the player's side goes through here. `from` is set for aimed blows, which a raised shield can
   * catch; blasts and magic have none.
   */
  private hurtEnemy(enemy: Enemy, damage: number, isCrit: boolean, by: AutoUnit, from?: { x: number; y: number }): boolean {
    let dealt =
      damage *
      (1 + this.callbacks.songDamagePct() / 100) *
      (1 + (by.mood?.dealtPct ?? 0) / 100) *
      (1 - this.callbacks.waryPct(by.definition.id) / 100) *
      (enemy.nemesis?.scar === by.definition.id ? 1 + NEMESIS_CONFIG.scarPct / 100 : 1) *
      damageDealtMult(this.callbacks.getRelicRules(), {
        hpShare: by.hp / Math.max(1, by.maxHp),
        fallen: this.squad.filter((unit) => !unit.alive).length,
        targetHeld: enemy.stunRemainingSec > 0,
      });
    const behavior = enemy.archetype.behavior;
    if (behavior?.kind === 'shield' && from && enemy.stunRemainingSec <= 0 && blocksFromFront(enemy, enemy.watching, from)) {
      dealt *= 1 - behavior.blockPct / 100;
      enemy.showBlock();
      sfx('block', enemy.x);
      this.vfx.shieldSpark(enemy.x, enemy.y, Math.atan2(from.y - enemy.y, from.x - enemy.x), enemy.archetype.radius);
    }
    if (enemy.isFrozen && dealt >= enemy.hp) sfx('shatter', enemy.x);
    if (enemy.isFrozen) dealt *= 1 + this.callbacks.getEffects().shatterPct / 100;
    const { bodyMult, broken } = hitParts(enemy.parts, dealt, this.aimedPart(by, enemy)?.id ?? null, BOSS_PARTS_CONFIG);
    dealt *= bodyMult;
    const { executePct, lifestealPct } = by.gear;
    if (lifestealPct > 0) this.credit(by, 'healed', by.drain((Math.min(dealt, enemy.hp) * lifestealPct) / 100));
    const hpBefore = enemy.hp;
    let killed = enemy.takeDamage(dealt, isCrit, by);
    if (broken && !killed) this.breakPart(enemy, broken);
    if (!killed && (isCrit || hpBefore - enemy.hp >= enemy.maxHp * MIGHTY_SHARE)) this.callbacks.onHeavyBlow(hpBefore - enemy.hp >= enemy.maxHp * MIGHTY_SHARE ? 'mighty' : 'crit');
    if (!killed && !enemy.isBoss && (enemy.hp / enemy.maxHp) * 100 < executePct) {
      this.vfx.crossCut(enemy.x, enemy.y, 0xef4444);
      killed = enemy.takeDamage(enemy.hp, true, by);
    }
    this.credit(by, 'dealt', hpBefore - enemy.hp);
    const back = from && by.effectiveStats.range <= MELEE_RANGE ? reflected(enemy.mutation, hpBefore - enemy.hp, by.maxHp) : 0;
    if (back >= 1 && by.alive) {
      this.blame = { nameKey: enemy.archetype.nameKey, move: 'thorns' };
      this.wound(by, back);
    }
    if (killed) {
      if (by.mood?.killHealPct && by.alive) this.credit(by, 'healed', by.heal((by.maxHp * by.mood.killHealPct) / 100));
      this.callbacks.onEnemyKilled(enemy);
    }
    return killed;
  }

  private losePatience(): void {
    const config = this.callbacks.bossRage();
    const steps = rageSteps(this.fightSec, config);
    if (!config || steps <= this.rage) return;
    this.rage = steps;
    for (const boss of this.getAliveEnemies().filter(({ isBoss }) => isBoss)) {
      boss.hitHarder(1 + (steps * config.pct) / 100);
      boss.callOut(t('tier.rage'), '#fb7185');
      this.vfx.ring(boss.x, boss.y, 110, 0xfb7185, 460);
      sfx('roar', boss.x);
    }
  }

  /** The whole part of a boss that a hero was sent to. */
  private aimedPart({ order }: AutoUnit, enemy: Enemy): BossPart | null {
    if (order?.kind !== 'attack' || order.foe !== enemy) return null;
    return enemy.parts.find(({ part, hp }) => part.id === order.partId && hp > 0)?.part ?? null;
  }

  /** Off it comes: the boss reels, and whatever it was up to is over. */
  private breakPart(boss: Enemy, part: BossPart): void {
    const { x, y } = boss.partSpot(part);
    boss.drawParts();
    boss.applyStun(BOSS_PARTS_CONFIG.stunSec);
    boss.goldReward += Math.round((boss.archetype.goldReward * BOSS_PARTS_CONFIG.goldPct) / 100);
    EventBus.emit('moment:seen', { kind: 'part', name: t(boss.archetype.nameKey) });
    boss.callOut(t('part.broken', { name: t(`part.${boss.archetype.id}.${part.id}`).toUpperCase() }), '#fde047');
    this.vfx.crossCut(x, y, 0xfacc15);
    this.vfx.ring(x, y, 90, 0xfde047, 420);
    this.vfx.burst(x, y, [hexColor(boss.archetype.color), 0xfde047, 0xffffff], 26, { speed: 280, lifeMs: 650, scale: 1.3 });
    EventBus.emit('fx:shake', { strength: 'heavy' });
    sfx('shatter', x);
  }

  private bounceCrit(by: AutoUnit, from: Enemy, damage: number): void {
    const { critBouncePct } = this.callbacks.getEffects();
    if (critBouncePct <= 0) return;
    const next = this.getAliveEnemies()
      .filter((enemy) => enemy !== from)
      .map((enemy) => ({ enemy, dist: Math.hypot(enemy.x - from.x, enemy.y - from.y) }))
      .filter(({ dist }) => dist <= FX.critBounceRange)
      .sort((a, b) => a.dist - b.dist)[0]?.enemy;
    if (!next) return;

    this.projectiles.push(
      new Projectile(this.scene, this.vfx, {
        startX: from.x,
        startY: from.y,
        target: next,
        color: 0xa78bfa,
        speed: 620,
        radius: 5,
        onHit: () => {
          if (next.alive) this.hurtEnemy(next, (damage * critBouncePct) / 100, false, by);
        },
      }),
    );
  }

  /** The blow also reaches whoever stands next to the target. */
  private splash(by: AutoUnit, target: Enemy, damage: number): void {
    this.vfx.ring(target.x, target.y, GEAR_CONFIG.splashRadius * 0.8, 0xfbbf24, 220);
    for (const enemy of this.getAliveEnemies()) {
      if (enemy === target || Math.hypot(enemy.x - target.x, enemy.y - target.y) > GEAR_CONFIG.splashRadius) continue;
      this.hurtEnemy(enemy, damage, false, by);
    }
  }

  private strikeLightning(by: AutoUnit, target: Enemy): void {
    const reached = this.getAliveEnemies()
      .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))
      .slice(0, GEAR_CONFIG.chainTargets + (this.weather?.extraJumps ?? 0));
    sfx('lightning', target.x);
    this.vfx.lightning([by, ...reached], 0xc084fc);
    const power = ((by.effectiveStats.atk * by.gear.chainPct) / 100) * (this.weather ? elementMult(this.weather, 'lightning') : 1);
    for (const enemy of reached) {
      this.hurtEnemy(enemy, computeMitigatedDamage(power, enemy.def), false, by);
      this.touch(enemy, 'lightning', by);
    }
  }

  /** Every hero looks at what goes on around it, and its temper follows. */
  private lookAround(dtSec: number): void {
    this.lookIn -= dtSec;
    if (this.lookIn > 0) return;
    this.lookIn = TEMPER_CONFIG.lookEverySec;
    const best = this.tally.best();
    const foes = this.getAliveEnemies();
    const near = (unit: AutoUnit, others: ReadonlyArray<{ x: number; y: number }>) => others.filter(({ x, y }) => Math.hypot(x - unit.x, y - unit.y) <= TEMPER_CONFIG.near).length;
    for (const unit of this.squad) {
      const { temper, instanceId } = unit.instance;
      if (!temper || !unit.alive) continue;
      const friends = this.squad.filter((ally) => ally !== unit && ally.alive);
      unit.mood = moodOf(temper, { hpPct: (100 * unit.hp) / Math.max(1, unit.maxHp), foesNear: near(unit, foes), alliesNear: near(unit, friends), isBest: best === instanceId, sec: this.fightSec }, TEMPER_CONFIG);
      // Nobody has done anything yet when a fight begins, so nothing is worth a word.
      if (!unit.mood || unit.mood.killHealPct || this.temperShown.has(instanceId) || best === null) continue;
      this.temperShown.add(instanceId);
      unit.callOut(t(`temper.${temper}.cry`));
    }
  }

  private stepBack(unit: AutoUnit, dtSec: number): void {
    const foes = this.getAliveEnemies().filter(({ x, y }) => Math.hypot(x - unit.x, y - unit.y) <= TEMPER_CONFIG.near);
    if (foes.length === 0) return;
    const middle = { x: foes.reduce((sum, { x }) => sum + x, 0) / foes.length, y: foes.reduce((sum, { y }) => sum + y, 0) / foes.length };
    const away = Math.atan2(unit.y - middle.y, unit.x - middle.x);
    const spot = { x: unit.x + Math.cos(away) * 60, y: unit.y + Math.sin(away) * 60 };
    unit.moveToward(Phaser.Math.Clamp(spot.x, 24, this.mapWidth - 24), Phaser.Math.Clamp(spot.y, 24, this.mapHeight - 24), dtSec);
  }

  /** How much the friends standing next to a unit take off a blow. */
  private guardPct(unit: AutoUnit): number {
    const guards = this.fighters.filter(
      (ally) => ally !== unit && ally.alive && Math.hypot(ally.x - unit.x, ally.y - unit.y) <= DEFAULT_CELL_W * 1.5,
    );
    return Math.max(0, ...guards.map((ally) => ally.gear.guardPct));
  }

  private damageUnit(unit: AutoUnit, damage: number, isCrit: boolean): void {
    if (!unit.alive) return;
    const untouchable = unit.busySec > 0 && masteryOf(unit.definition, unit.instance.star, unit.way)?.untouchable;
    if (untouchable || Math.random() * 100 < unit.gear.dodgePct) {
      sfx('dodge', unit.x);
      unit.showDodge();
      return;
    }
    const left = damage * (1 + (unit.mood?.takenPct ?? 0) / 100) * (1 - this.guardPct(unit) / 100) * this.callbacks.damageTakenMult() * (1 + this.callbacks.waryPct(unit.definition.id) / 100);
    this.wound(unit, left - this.shieldedByCommander(unit, left), isCrit);
  }

  /** The part of a blow the Commander takes instead of a unit nearby. */
  private shieldedByCommander(unit: AutoUnit, damage: number): number {
    const { guardPct, guardReflectPct } = this.callbacks.getEffects();
    const { commander } = this;
    if (guardPct <= 0 || !commander?.alive || Math.hypot(commander.x - unit.x, commander.y - unit.y) > FX.guardRadius) return 0;
    const share = (damage * guardPct) / 100;
    const softened = computeMitigatedDamage(share, commander.def);
    const taken = commander.takeFor(softened, FX.guardFloorPct);
    this.stored += (taken * guardReflectPct) / 100;
    return share * (taken / Math.max(1, softened));
  }

  /** What the Commander took for others bursts out around them. */
  private releaseStored(dtSec: number, commander: Commander): void {
    this.burstIn -= dtSec;
    if (this.burstIn > 0) return;
    this.burstIn = FX.guardBurstEverySec;
    if (this.stored >= 1 && commander.alive) this.callbacks.onBlast(commander.x, commander.y, FX.guardBurstRadius, this.stored, 0xfacc15);
    this.stored = 0;
  }

  /** Burning ground. */
  scorch(unit: AutoUnit, damage: number): void {
    this.blame = { move: 'lava' };
    this.wound(unit, damage);
  }

  private hitCommander(damage: number, isCrit: boolean): void {
    const { commander } = this;
    if (!commander?.alive) return;
    commander.takeDamage(damage, isCrit);
    if (!commander.alive) this.recorder.fell(this.fightSec, COMMANDER_ROW, this.blame);
  }

  /** Whoever struck the last blow, if it still stands. */
  private findSlayer(): Enemy | null {
    const { nameKey } = this.blame;
    const suspects = this.getAliveEnemies().filter(({ archetype }) => archetype.nameKey === nameKey);
    return suspects.find(({ nemesis }) => nemesis) ?? suspects[0] ?? null;
  }

  private actorId(foe: Enemy): string {
    const known = this.foeIds.get(foe) ?? `foe_${this.foeIds.size + 1}`;
    this.foeIds.set(foe, known);
    return known;
  }

  /** Everyone to be seen in the replay. The fallen of the player's side stay where they are. */
  private actors(): ReplayActor[] {
    const { commander } = this;
    const foes = this.getAliveEnemies().map((foe) => ({
      id: this.actorId(foe),
      x: foe.x,
      y: foe.y,
      hp: foe.hp,
      maxHp: foe.maxHp,
      isFoe: true,
      nameKey: foe.archetype.nameKey,
      textureKey: foe.artKey,
      color: foe.archetype.color,
      star: foe.archetype.star ?? 1,
      size: foe.archetype.radius * 2.6,
    }));
    const friends = this.squad.map((unit) => ({
      id: unit.instance.instanceId,
      x: unit.x,
      y: unit.y,
      hp: unit.hp,
      maxHp: unit.maxHp,
      isFoe: false,
      nameKey: unit.definition.nameKey,
      textureKey: unit.definition.visual.textureKey,
      color: unit.color,
      star: unit.instance.star,
      size: REPLAY_UNIT_SIZE,
    }));
    const lead: ReplayActor[] = commander
      ? [{ id: COMMANDER_ROW, x: commander.x, y: commander.y, hp: commander.hp, maxHp: commander.maxHp, isFoe: false, nameKey: 'report.commander', textureKey: commander.textureKey, color: '#fbbf24', star: 1, size: REPLAY_UNIT_SIZE }]
      : [];
    return [...foes, ...friends, ...lead];
  }

  /** Damage that nothing dodges or softens. */
  private wound(unit: AutoUnit, damage: number, isCrit = false): void {
    const before = unit.hp + unit.shield;
    unit.takeDamage(damage, isCrit);
    this.credit(unit, 'taken', before - unit.hp - unit.shield);
    if (unit.alive) return;
    if (!unit.isHelper) this.recorder.fell(this.fightSec, unit.instance.instanceId, this.blame);
    sfx('unitDown', unit.x);
    say(unit.definition.id, 'down', unit.x);

    const effects = this.callbacks.getEffects();
    if (effects.deathBlastPct > 0) {
      const rawDamage = (unit.maxHp * effects.deathBlastPct) / 100;
      this.callbacks.onBlast(unit.x, unit.y, FX.deathBlastRadius, rawDamage, 0xf97316);
    }
    if (unit.isHelper) {
      if (effects.helperBlastPct > 0) {
        this.callbacks.onBlast(unit.x, unit.y, FX.helperBlastRadius, (unit.maxHp * effects.helperBlastPct) / 100, hexColor(unit.color));
      }
      this.dismissHelpers((helper) => helper === unit);
      return;
    }
    const id = unit.instance.instanceId;
    if (unit.gear.revivePct > 0 && !this.revived.has(id)) {
      this.revived.add(id);
      unit.secondWind(unit.gear.revivePct, t('combat.revived'));
      this.vfx.helperArrive(unit.x, unit.y, 0x22c55e);
      return;
    }
    if (effects.secondWindPct > 0 && !this.secondWindUsed.has(id)) {
      this.secondWindUsed.add(id);
      unit.secondWind(effects.secondWindPct);
    }
  }

  private castUnitUltimate(unit: AutoUnit, primaryTarget: Enemy, commander: Commander, isEcho = false, share = 1): void {
    const { awakening } = SHOP_CONFIG;
    if (!isEcho) {
      unit.consumeMana();
      if (unit.isAwake) {
        this.later(awakening.secondCastDelaySec, () => {
          const target = primaryTarget.alive ? primaryTarget : this.getAliveEnemies()[0];
          if (unit.alive && target) this.castUnitUltimate(unit, target, commander, true, awakening.secondCastPct / 100);
        });
      }
      if (unit.instance.fused) {
        this.later(UNION_CONFIG.delaySec, () => {
          const target = primaryTarget.alive ? primaryTarget : this.getAliveEnemies()[0];
          if (unit.alive && target) this.castFused(unit, target, commander);
        });
      }
      if (Math.random() * 100 < this.callbacks.getRelicRules().echoPct) {
        this.scheduled.push({
          delaySec: RELIC_CONFIG.echoDelaySec,
          fire: () => {
            const target = primaryTarget.alive ? primaryTarget : this.getAliveEnemies()[0];
            if (unit.alive && target) this.castUnitUltimate(unit, target, commander, true);
          },
        });
      }
    }
    const { from, ult, mastery } = borrowUltimate(unit.definition, unit.instance.star, unit.way, this.lastCast);
    if (!unit.isHelper && !unit.definition.ultimate.copy) this.lastCast = unit.definition;
    if (unit.gear.castHealPct > 0) {
      for (const ally of this.fighters) {
        this.credit(unit, 'healed', ally.heal((ally.maxHp * unit.gear.castHealPct) / 100));
      }
      this.vfx.ring(unit.x, unit.y, 110, 0xfcd34d, 480);
    }
    const starKey = String(unit.instance.star) as '1' | '2' | '3';
    const starMult = STAR_SCALING[starKey].skillMult;
    const skillPowerMult = 1 + unit.effectiveStats.skillPowerPct / 100;
    const basePower = unit.effectiveStats.atk * ult.powerMultiplier * starMult * skillPowerMult * share * (unit.isAwake ? awakening.powerMult : 1) * goldPowerMult(ult, this.callbacks.goldHeld()) * (this.weather ? elementMult(this.weather, ult.element) : 1);
    if (ult.commanderHastenSec) this.callbacks.hastenCommander(ult.commanderHastenSec * share);

    unit.showUltimateCallout(t(ult.nameKey));
    if (!unit.isHelper) this.recorder.said(this.fightSec, unit.instance.instanceId, t(ult.nameKey));
    const voice = ultimateSound(from.id);
    if (voice) sfx(voice, unit.x);
    say(unit.definition.id, 'cast', unit.x);
    const look = VFX_CONFIG.ultimates[from.id];
    if (from !== unit.definition) this.vfx.mirror(unit.x, unit.y, VFX_CONFIG.ultimates[unit.definition.id]!);
    const cast = { caster: unit, target: { x: primaryTarget.x, y: primaryTarget.y }, power: basePower, look };
    if (mastery) {
      this.masters.prepare(mastery, cast);
      EventBus.emit('moment:seen', { kind: 'master', name: t(unit.definition.nameKey) });
    }
    this.landUltimate(unit, primaryTarget, commander, ult, basePower, look, mastery);
    if (mastery) this.masters.follow(mastery, cast);
    if (REACTION_CONFIG.thornUnits.includes(from.id)) {
      const { x, y } = primaryTarget;
      this.later(THORN_SEC, () => {
        for (const enemy of this.getAliveEnemies()) if (Math.hypot(enemy.x - x, enemy.y - y) <= ult.radius) this.touch(enemy, 'thorn', unit);
      });
    }
    if (!isEcho) this.joinIn(unit, primaryTarget, basePower);
  }

  /** The skill of the hero this one became one with. */
  private castFused(unit: AutoUnit, target: Enemy, commander: Commander): void {
    const partner = UNIT_MAP[unit.instance.fused!];
    if (!partner) return;
    const { from, ult } = borrowUltimate(partner, unit.instance.star, null, this.lastCast);
    const { atk, skillPowerPct } = unit.effectiveStats;
    const power = atk * ult.powerMultiplier * STAR_SCALING[`${unit.instance.star}`].skillMult * (1 + skillPowerPct / 100) * (UNION_CONFIG.castPct / 100) * goldPowerMult(ult, this.callbacks.goldHeld()) * (this.weather ? elementMult(this.weather, ult.element) : 1);
    if (ult.commanderHastenSec) this.callbacks.hastenCommander((ult.commanderHastenSec * UNION_CONFIG.castPct) / 100);
    unit.showUltimateCallout(t(ult.nameKey));
    this.recorder.said(this.fightSec, unit.instance.instanceId, t(ult.nameKey));
    const voice = ultimateSound(from.id);
    if (voice) sfx(voice, unit.x);
    this.landUltimate(unit, target, commander, ult, power, VFX_CONFIG.ultimates[from.id], null);
  }

  /** The skill from the end of a tale comes in place of a blow, every so often. */
  private castSecond(unit: AutoUnit, target: Enemy, commander: Commander): boolean {
    const tale = unit.isHelper ? null : this.callbacks.secondSkill(unit.definition.id);
    if (!tale || this.fightSec < (this.secondAt.get(unit.instance.instanceId) ?? tale.firstSec)) return false;
    this.secondAt.set(unit.instance.instanceId, this.fightSec + tale.everySec);
    const { extra, ...skill } = tale.skill;
    const name = t(`tale.skill.${skill.id}.name`);
    const { atk, skillPowerPct } = unit.effectiveStats;
    const power = atk * skill.powerMultiplier * STAR_SCALING[`${unit.instance.star}`].skillMult * (1 + skillPowerPct / 100) * (this.weather ? elementMult(this.weather, skill.element) : 1);
    unit.showUltimateCallout(name);
    this.recorder.said(this.fightSec, unit.instance.instanceId, name);
    say(unit.definition.id, 'cast', unit.x);
    const voice = ultimateSound(tale.look);
    if (voice) sfx(voice, unit.x);
    const look = VFX_CONFIG.ultimates[tale.look];
    this.landUltimate(unit, target, commander, { ...skill, nameKey: '', descriptionKey: '' }, power, look, null);
    if (extra) this.masters.follow(extra, { caster: unit, target: { x: target.x, y: target.y }, power, look });
    return true;
  }

  /** The unit beside may answer an ultimate with their shared move. */
  private joinIn(unit: AutoUnit, target: Enemy, power: number): void {
    if (unit.isHelper) return;
    const standing = this.squad.filter((other) => other !== unit && other.alive);
    const match = findDuo(unit.instance, standing.map(({ instance }) => instance), DUO_CONFIG.duos);
    if (!match || this.fightSec < (this.duoReadyAt[match.duo.id] ?? 0)) return;
    const { duo } = match;
    const partner = standing.find(({ instance }) => instance === match.partner)!;
    this.duoReadyAt[duo.id] = this.fightSec + DUO_CONFIG.cooldownSec;
    this.later(DUO_CONFIG.delaySec, () => {
      const struck = target.alive ? target : this.findNearestEnemy(unit.x, unit.y);
      if (!struck || !unit.alive || !partner.alive) return;
      partner.showUltimateCallout(t(`duo.${duo.id}.name`));
      this.recorder.said(this.fightSec, partner.instance.instanceId, t(`duo.${duo.id}.name`));
      const cast = { caster: unit, target: { x: struck.x, y: struck.y }, power, look: duo };
      sfx('duo', struck.x);
      this.vfx.duoFlash(unit, partner, cast.target, duo);
      this.masters.prepare(duo.strike, cast);
      this.masters.follow(duo.strike, cast);
      if (duo.squadHealPct) for (const ally of this.fighters) if (ally.alive) this.credit(unit, 'healed', ally.heal((ally.maxHp * duo.squadHealPct) / 100));
      EventBus.emit('duo:cast', { duoId: duo.id });
    });
  }

  private landUltimate(
    unit: AutoUnit,
    primaryTarget: Enemy,
    commander: Commander,
    ult: UnitUltimateConfig,
    basePower: number,
    look: UltimateLook | undefined,
    mastery: UltimateMastery | null,
  ): void {
    // A radius that covers the whole field would only be drawn off screen.
    const drawnRadius = Math.min(ult.radius, MAX_DRAWN_RADIUS);
    const playLook = (allies: Array<AutoUnit | Commander> = []) => {
      if (look) {
        this.vfx.ultimate(look, { caster: unit, target: primaryTarget, radius: drawnRadius, allies });
      }
    };

    if (ult.effect === 'aoe_heal') {
      const healAmount = Math.round(basePower * 1.4);
      const healed: Array<AutoUnit | Commander> = [];
      for (const ally of this.fighters) {
        if (ally.alive && Math.hypot(ally.x - unit.x, ally.y - unit.y) <= ult.radius + 60) {
          this.credit(unit, 'healed', ally.heal(healAmount));
          healed.push(ally);
        }
      }
      if (Math.hypot(commander.x - unit.x, commander.y - unit.y) <= ult.radius + 60) {
        this.credit(unit, 'healed', commander.heal(healAmount * 0.65));
        healed.push(commander);
      }
      playLook(healed);
      return;
    }
    playLook();

    if (ult.effect === 'shield_bash') {
      const hitRadius = ult.radius;
      for (const enemy of this.getAliveEnemies()) {
        if (Math.hypot(enemy.x - primaryTarget.x, enemy.y - primaryTarget.y) <= hitRadius) {
          const dmg = computeMitigatedDamage(basePower, enemy.def);
          const killed = this.hurtEnemy(enemy, dmg, true, unit);
          if (killed) continue;
          this.ignite(enemy, unit, ult.ignitePct);
          if (ult.durationSec) enemy.applyStun(ult.durationSec);
        }
      }
      return;
    }

    if (ult.effect === 'pierce_volley') {
      const targets = this.getAliveEnemies().slice(0, ult.maxTargets ?? VOLLEY_TARGETS);
      for (const tgt of targets) {
        this.projectiles.push(
          new Projectile(this.scene, this.vfx, {
            startX: unit.x,
            startY: unit.y,
            target: tgt,
            color: look ? hexColor(look.color) : 0xfacc15,
            style: look?.style === 'laser' ? 'bolt' : 'arrow',
            speed: look?.style === 'laser' ? 820 : 560,
            radius: 8,
            onHit: () => {
              if (!tgt.alive) return;
              const dmg = computeMitigatedDamage(basePower * 0.78, tgt.def);
              if (!this.hurtEnemy(tgt, dmg, true, unit, unit) && ult.hitFreezeSec) this.freeze(tgt, ult.hitFreezeSec, unit);
            },
          }),
        );
      }
      return;
    }

    if (ult.effect === 'assassinate') {
      this.assassinate(unit, ult, basePower, mastery);
      return;
    }

    if (ult.effect === 'storm') {
      this.storm(unit, primaryTarget, ult, basePower, look ? hexColor(look.color) : 0xfacc15);
      return;
    }

    if (ult.effect === 'summon') {
      this.callHelpers(unit, ult);
      return;
    }

    if (ult.effect === 'freeze_nova') {
      if (ult.squadHealPct) {
        for (const ally of this.fighters) {
          if (!ally.alive) continue;
          this.credit(unit, 'healed', ally.heal((ally.maxHp * ult.squadHealPct) / 100));
          this.vfx.rise(ally.x, ally.y, 26, [0x86efac, 0xffb3d9], 6, 'fx_leaf');
        }
      }
      for (const enemy of this.getAliveEnemies()) {
        if (Math.hypot(enemy.x - primaryTarget.x, enemy.y - primaryTarget.y) > ult.radius) continue;
        if (!this.hurtEnemy(enemy, computeMitigatedDamage(basePower, enemy.def), true, unit)) {
          this.freeze(enemy, ult.durationSec ?? CONTROL_CONFIG.attackFreezeSec, unit);
        }
      }
      return;
    }

    // void_burst
    for (const enemy of this.getAliveEnemies()) {
      if (Math.hypot(enemy.x - primaryTarget.x, enemy.y - primaryTarget.y) <= ult.radius) {
        const dmg = computeMitigatedDamage(basePower, enemy.def);
        if (!this.hurtEnemy(enemy, dmg, true, unit)) this.ignite(enemy, unit, ult.ignitePct);
      }
    }
  }

  /** Lightning from the caster through one enemy after the other. */
  private storm(unit: AutoUnit, first: Enemy, { count = 1, radius, durationSec = 0 }: UnitUltimateConfig, power: number, color: number): void {
    const path = jumpTargets(first, this.getAliveEnemies(), count + (this.weather?.extraJumps ?? 0), radius);
    path.forEach((enemy, i) => {
      this.later(i * STORM_JUMP_SEC, () => {
        if (!enemy.alive) return;
        sfx('lightning', enemy.x);
        this.vfx.lightning([path[i - 1] ?? unit, enemy], color);
        this.vfx.glow(enemy.x, enemy.y, 54, color, 260);
        const killed = this.hurtEnemy(enemy, computeMitigatedDamage(power, enemy.def), true, unit);
        if (!killed && durationSec > 0) enemy.applyStun(durationSec);
        this.touch(enemy, 'lightning', unit);
      });
    });
  }

  /** Sets a foe on fire. `pct` is the part of the attack it loses while it burns. */
  private ignite(enemy: Enemy, by: AutoUnit, pct = 0): void {
    if (pct <= 0 || !enemy.alive) return;
    const total = ((by.effectiveStats.atk * pct) / 100) * (this.weather ? elementMult(this.weather, 'fire') : 1);
    if (!this.fires.has(enemy)) sfx('ignite', enemy.x);
    this.fires.set(enemy, catchFire(this.fires.get(enemy) ?? null, total, by, BURN_CONFIG.sec));
    this.touch(enemy, 'fire', by);
  }

  private updateFires(dtSec: number): void {
    const spread = this.callbacks.getEffects().burnSpread;
    for (const [enemy, fire] of [...this.fires]) {
      if (enemy.alive) {
        const { burn, damage } = tickBurn(fire, dtSec, BURN_CONFIG.tickSec);
        if (burn) this.fires.set(enemy, burn);
        else this.fires.delete(enemy);
        if (damage <= 0) continue;
        this.vfx.rise(enemy.x, enemy.y + enemy.archetype.radius * 0.5, enemy.archetype.radius, [0xff7a1f, 0xffd34d], 4);
        this.hurtEnemy(enemy, damage, false, fire.by);
      }
      if (enemy.alive) continue;
      this.fires.delete(enemy);
      if (spread <= 0) continue;
      const near = this.getAliveEnemies()
        .filter((other) => !this.fires.has(other) && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= BURN_CONFIG.spreadRadius)
        .sort((a, b) => Math.hypot(a.x - enemy.x, a.y - enemy.y) - Math.hypot(b.x - enemy.x, b.y - enemy.y))
        .slice(0, spread);
      for (const other of near) {
        this.vfx.burst(other.x, other.y, [0xff7a1f, 0xffe066], 8, { speed: 150, lifeMs: 380 });
        this.fires.set(other, { ...fire, leftSec: BURN_CONFIG.sec, sinceTickSec: 0 });
      }
    }
  }

  /** A wound that keeps hurting for a while. */
  private bleed(enemy: Enemy, damage: number, by: AutoUnit): void {
    for (let i = 1; i <= BLEED_TICKS; i += 1) {
      this.later(i * BLEED_TICK_SEC, () => {
        if (!enemy.alive) return;
        this.vfx.burst(enemy.x, enemy.y, [0xef4444, 0xfb7185], 4, { speed: 90, lifeMs: 320 });
        this.hurtEnemy(enemy, damage / BLEED_TICKS, false, by);
      });
    }
  }

  /** Jumps to its prey, strikes, and goes on to the next. */
  private assassinate(unit: AutoUnit, ult: UnitUltimateConfig, power: number, mastery: UltimateMastery | null): void {
    const strikes = ult.count ?? 1;
    const pickPrey = ult.prey === 'strongest' ? strongestTargets : weakestTargets;
    const struck = new Set<Enemy>();
    const color = hexColor(unit.color);
    unit.busySec = strikes * STRIKE_GAP_SEC + 0.1;
    const hunts = Math.max(strikes, mastery?.huntMax ?? 0);
    const strike = (i: number) => {
      this.later(i < strikes ? i * STRIKE_GAP_SEC : 0, () => {
        if (!unit.alive) return;
        const alive = this.getAliveEnemies();
        const fresh = alive.filter((enemy) => !struck.has(enemy));
        const target = pickPrey(fresh.length > 0 ? fresh : alive, 1)[0];
        if (!target) return;
        struck.add(target);
        const leapSec = STRIKE_GAP_SEC * 0.7;
        this.leapBehind(unit, target, leapSec);
        this.later(leapSec, () => {
          if (!unit.alive || !target.alive) return;
          unit.aimAt(target.x);
          unit.playAttack();
          this.vfx.crossCut(target.x, target.y, color);
          sfx('ultSlash', target.x);
          const killed = this.hurtEnemy(target, computeMitigatedDamage(power, target.def), true, unit, unit);
          if (!killed) this.ignite(target, unit, ult.ignitePct);
          if (!killed && ult.bleedPct) this.bleed(target, (power * ult.bleedPct) / 100, unit);
          if (!killed && mastery?.strikeFreezeSec) this.freeze(target, mastery.strikeFreezeSec, unit);
          if (killed && i + 1 >= strikes && i + 1 < hunts) {
            unit.busySec = STRIKE_GAP_SEC + 0.1;
            strike(i + 1);
          }
        });
      });
    };
    for (let i = 0; i < strikes; i += 1) strike(i);
  }

  private callHelpers(caster: AutoUnit, { summonId = '', count = 1 }: UnitUltimateConfig): void {
    this.placeHelpers(summonId, count, caster.instance.instanceId, caster, {
      hp: caster.maxHp,
      atk: caster.effectiveStats.atk,
      powerPct: caster.effectiveStats.skillPowerPct,
    });
  }

  private callGiant(caster: AutoUnit, { powerPct, sizePct }: NonNullable<UltimateMastery['giantHelper']>): void {
    const { summonId = '' } = caster.definition.ultimate;
    // Counted apart from the small ones, so it does not push them out.
    this.placeHelpers(
      summonId,
      1,
      `${caster.instance.instanceId}_giant`,
      { x: caster.x, y: caster.y - 34 },
      { hp: caster.maxHp, atk: caster.effectiveStats.atk, powerPct: caster.effectiveStats.skillPowerPct + powerPct },
      sizePct / 100,
    );
  }

  /** Helpers of the Commander, `power` percent as strong as the Commander without gear would call. */
  callForCommander(summonId: string, count: number, power: number): void {
    if (!this.commander) return;
    this.placeHelpers(summonId, count, COMMANDER_ROW, this.helperRow, { ...COMMANDER_BASE_STATS, powerPct: power - 100 });
  }

  /** Enemies that fell before get up again, on the other side. */
  raiseForCommander(fallen: readonly EnemyArchetype[], summonId: string, count: number, power: number): void {
    const base = SUMMON_MAP[summonId];
    if (!this.commander || !base) return;
    const risen = pickRisen(fallen, count + this.callbacks.getEffects().extraSummons).map((enemy) => risenFrom(base, enemy));
    this.placeEach(risen, COMMANDER_ROW, this.helperRow, { ...COMMANDER_BASE_STATS, powerPct: power - 100 });
  }

  /** The foe that changed sides fights along, and is there again in the next fight even if it falls. So does a companion, with a row of its own. */
  joinTamed({ definition, stats }: { definition: UnitDefinition; stats: UnitEffectiveStats }, size: number, star: StarLevel = 1, ownerId = COMMANDER_ROW): void {
    if (ownerId !== COMMANDER_ROW) this.tally.join(ownerId, definition.id, star);
    const row = this.helperRow;
    const x = row.x + (this.helpers.length % 2 === 0 ? 1 : -1) * Math.ceil(this.helpers.length / 2) * 52;
    const { y } = row;
    const instance = { instanceId: `helper_${this.nextHelperId++}`, definitionId: definition.id, star, deployed: true };
    this.helpers.push({ unit: new AutoUnit(this.scene, instance, definition, stats, x, y, 0, 0, size), ownerId });
  }

  /** Helpers of the Commander stand with the squad, not with the Commander, who may be far behind. */
  private get helperRow(): { x: number; y: number } {
    return { x: this.arenaCenterX, y: this.arenaCenterY + HELPER_ROW_Y };
  }

  private placeHelpers(
    summonId: string,
    count: number,
    ownerId: string,
    at: { x: number; y: number },
    caller: { hp: number; atk: number; powerPct: number },
    giantScale?: number,
  ): void {
    const summon = SUMMON_MAP[summonId];
    if (!summon) return;
    const total = giantScale ? 1 : count + this.callbacks.getEffects().extraSummons;
    this.placeEach(Array.from({ length: total }, () => summon), ownerId, at, caller, giantScale);
  }

  private placeEach(
    summons: readonly SummonDefinition[],
    ownerId: string,
    at: { x: number; y: number },
    { hp, atk, powerPct }: { hp: number; atk: number; powerPct: number },
    giantScale?: number,
  ): void {
    const { summonPowerPct } = this.callbacks.getEffects();
    const total = summons.length;
    for (const [i, summon] of summons.entries()) {
      const { definition, stats } = buildSummon(summon, { hp, atk }, summonPowerPct + powerPct);
      const maxAlive = giantScale ? 1 : summon.maxAlive;
      const own = this.helpers.filter((helper) => helper.ownerId === ownerId);
      if (own.length >= maxAlive) this.dismissHelpers((unit) => unit === own[0]!.unit);
      const x = Phaser.Math.Clamp(at.x + (i - (total - 1) / 2) * 46, 24, this.mapWidth - 24);
      const y = Phaser.Math.Clamp(at.y - 30, 24, this.mapHeight - 24);
      const unit = new AutoUnit(
        this.scene,
        { instanceId: `helper_${this.nextHelperId++}`, definitionId: summon.id, star: 1, deployed: true },
        definition,
        stats,
        x,
        y,
        0,
        0,
        summon.size * (giantScale ?? 1),
      );
      if (summon.ghost) unit.becomeGhost(GHOST_TINT, GHOST_ALPHA);
      this.helpers.push({ unit, ownerId });
      this.vfx.helperArrive(x, y, hexColor(summon.visual.accentColor));
    }
  }

  private dismissHelpers(which: (unit: AutoUnit) => boolean): void {
    this.helpers = this.helpers.filter(({ unit }) => {
      if (!which(unit)) return true;
      this.vfx.puff(unit.x, unit.y, 54, hexColor(unit.color), 360);
      unit.alive = false;
      unit.destroy();
      return false;
    });
  }

  /** Brings the next group in time, or a moment after the last one fell. */
  private updateGroups(dtSec: number): void {
    const { siege } = this;
    if (!siege?.groups.length) return;
    this.nextGroupIn -= dtSec;
    if (this.getAliveEnemies().length === 0) this.nextGroupIn = Math.min(this.nextGroupIn, NEXT_GROUP_SEC);
    if (this.nextGroupIn > 0) return;
    this.nextGroupIn = siege.groupGapSec;
    this.enemies.push(...siege.groups.shift()!.spawn());
    const { length: left } = siege.groups;
    const text = siege.gate ? t('siege.group') : left === 0 ? t('wave.last') : t('wave.more', { wave: this.groupsTotal - left, total: this.groupsTotal });
    EventBus.emit('world:toast', { text, tone: 'warning' });
    if (!siege.gate) {
      sfx('roar', this.arenaCenterX);
      EventBus.emit('fx:shake', { strength: 'light' });
    }
  }

  /** The spot on the gate this enemy goes for, or null when it fights the squad. */
  private wallTarget(enemy: Enemy, unit: AutoUnit | null): { x: number; y: number } | null {
    const gate = this.siege?.gate;
    if (!gate?.alive) return null;
    const spot = gate.spotFor(enemy.x);
    const goes = goesForGate({
      breaker: enemy.archetype.behavior?.kind === 'breaker',
      toUnit: unit ? Math.hypot(unit.x - enemy.x, unit.y - enemy.y) : null,
      toGate: Math.hypot(spot.x - enemy.x, spot.y - enemy.y),
    });
    return goes ? spot : null;
  }

  private hitGate(enemy: Enemy, spot: { x: number; y: number }): void {
    const gate = this.siege!.gate!;
    const { behavior } = enemy.archetype;
    const damage = enemy.atk * (behavior?.kind === 'breaker' ? behavior.gateMult : 1);
    const land = () => {
      sfx('hitBlunt', spot.x);
      this.vfx.burst(spot.x, spot.y - 14, [0xc7a06a, 0x94a3b8], 9, { speed: 170, lifeMs: 420 });
      gate.takeDamage(damage);
      if (behavior?.kind === 'breaker') EventBus.emit('fx:shake', { strength: 'light' });
    };
    enemy.playAttack();
    if (enemy.range > MELEE_RANGE) {
      this.projectiles.push(
        new Projectile(this.scene, this.vfx, { startX: enemy.x, startY: enemy.y, target: { ...spot, alive: true }, color: 0xc084fc, speed: 380, onHit: land }),
      );
      return;
    }
    enemy.lungeToward(spot.x, spot.y);
    land();
  }

  private performEnemyAttack(enemy: Enemy, targetUnit: AutoUnit | null, commander: Commander): void {
    const weapon = weaponOf(enemy.archetype.id);
    const dealHit = () => {
      this.blame = { nameKey: enemy.archetype.nameKey, move: 'hit' };
      if (targetUnit && targetUnit.alive) {
        sfx(weapon.hit, targetUnit.x);
        const covered = enemy.range > MELEE_RANGE && isCovered(targetUnit, this.fighters.filter((u) => u.alive));
        const dmg = computeMitigatedDamage(
          covered ? enemy.atk * (1 - FORMATION_CONFIG.coverReductionPct / 100) : enemy.atk,
          targetUnit.effectiveStats.def,
          targetUnit.effectiveStats.damageReductionPct,
        );
        this.damageUnit(targetUnit, dmg, false);
        if (enemy.mutation?.leechPct) enemy.mend((dmg * enemy.mutation.leechPct) / 100);
        if (targetUnit.gear.thornsPct > 0 && enemy.range <= MELEE_RANGE && enemy.alive) {
          this.hurtEnemy(enemy, (dmg * targetUnit.gear.thornsPct) / 100, false, targetUnit);
        }
      } else if (commander.alive) {
        this.hitCommander(enemy.atk, false);
      }
    };

    enemy.playAttack();
    if (enemy.blindSec > 0 && Math.random() * 100 < REACTION_CONFIG.blindMissPct) {
      sfx('dodge', enemy.x);
      this.vfx.callout(enemy.x, enemy.y - enemy.archetype.radius - 18, t('reaction.miss'));
      return;
    }
    if (enemy.range > MELEE_RANGE) {
      if (weapon.shot) sfx(weapon.shot, enemy.x);
      const targetPos = targetUnit ?? commander;
      this.projectiles.push(
        new Projectile(this.scene, this.vfx, {
          startX: enemy.x,
          startY: enemy.y,
          color: 0xc084fc,
          speed: 380,
          radius: 5,
          ...(enemy.archetype.windProof ? { target: targetPos, onHit: dealHit } : this.throughWind(enemy, targetPos, dealHit)),
        }),
      );
    } else {
      const targetPos = targetUnit ?? commander;
      enemy.lungeToward(targetPos.x, targetPos.y);
      this.vfx.slash(
        targetPos.x,
        targetPos.y,
        Math.atan2(targetPos.y - enemy.y, targetPos.x - enemy.x),
        0xff6b6b,
        enemy.isBoss ? 88 : 48,
      );
      dealHit();
    }
  }

  /** Counts toward the next special move of a foe; the first one comes sooner. */
  private isMoveDue(foe: Enemy, { firstSec, everySec }: { firstSec: number; everySec: number }, dtSec: number): boolean {
    if (foe.behaviorTimer === 0) foe.behaviorTimer = everySec - firstSec;
    foe.behaviorTimer += dtSec;
    return foe.behaviorTimer >= everySec;
  }

  private throwChain(jailer: Enemy, behavior: Extract<EnemyBehavior, { kind: 'jailer' }>, dtSec: number): void {
    if (!this.isMoveDue(jailer, behavior, dtSec) || this.fighters.some(({ chain }) => chain?.by === jailer)) return;
    const strength = ({ effectiveStats: { atk, attackSpeed } }: AutoUnit) => atk * attackSpeed;
    const [best] = this.squad
      .filter((unit) => unit.alive && !unit.chain && unit.busySec <= 0 && Math.hypot(unit.x - jailer.x, unit.y - jailer.y) <= behavior.range)
      .sort((a, b) => strength(b) - strength(a));
    if (!best) return;
    jailer.behaviorTimer = 0.001;
    jailer.playAttack();
    best.chain = { by: jailer, leftSec: behavior.holdSec };
    best.callOut(t('answer.chain'));
    sfx('chain', best.x);
    this.vfx.ring(best.x, best.y, 44, 0xffb73d, 320);
  }

  /** Whether a unit is held fast; a jailer who is down or stunned lets go. */
  private isChained(unit: AutoUnit, dtSec: number): boolean {
    const { chain } = unit;
    if (!chain) return false;
    chain.leftSec -= dtSec;
    if (chain.leftSec > 0 && chain.by.alive && chain.by.stunRemainingSec <= 0) return true;
    unit.chain = null;
    if (chain.leftSec > 0) unit.callOut(t('answer.free'));
    sfx('chain', unit.x);
    this.vfx.burst(unit.x, unit.y, [0xffb73d, 0x8d97a8], 10);
    return false;
  }

  private drawChains(): void {
    const held = this.squad.filter(({ alive, chain }) => alive && chain);
    if (held.length === 0) {
      this.chains?.clear();
      return;
    }
    this.chains ??= this.scene.add.graphics().setDepth(CHAIN_DEPTH);
    this.chains.clear();
    for (const { x, y, chain } of held) {
      const { by } = chain!;
      const links = Math.max(3, Math.round(Math.hypot(by.x - x, by.y - y) / 13));
      for (let i = 0; i <= links; i += 1) {
        const share = i / links;
        const at = { x: x + (by.x - x) * share, y: y + (by.y - y) * share + Math.sin(share * Math.PI) * 14 };
        this.chains.fillStyle(0x23293a, 1).fillCircle(at.x, at.y, 5.5);
        this.chains.fillStyle(i % 2 ? 0xffb73d : 0xb8c0d0, 1).fillCircle(at.x, at.y, 3.6);
      }
      this.chains.lineStyle(4, 0x23293a, 1).strokeEllipse(x, y + 8, 46, 20);
      this.chains.lineStyle(2, 0xffb73d, 1).strokeEllipse(x, y + 8, 46, 20);
    }
  }

  private leapToBack(leaper: Enemy, behavior: Extract<EnemyBehavior, { kind: 'leaper' }>, dtSec: number): boolean {
    if (!this.isMoveDue(leaper, behavior, dtSec)) return false;
    const [prey] = this.fighters
      .filter((unit) => unit.alive && unit.effectiveStats.range > MELEE_RANGE)
      .sort((a, b) => a.hp - b.hp);
    if (!prey || Math.hypot(prey.x - leaper.x, prey.y - leaper.y) <= leaper.range) return false;
    leaper.behaviorTimer = 0.001;
    leaper.dashRemainingSec = LEAP_SEC;
    this.vfx.burst(leaper.x, leaper.y, [0x1b2250, 0x6fe3ff], 12);
    leaper.leapTo(prey.x + (prey.x < this.middle.x ? -28 : 28), prey.y + 10, LEAP_SEC);
    sfx('dodge', leaper.x);
    this.later(LEAP_SEC, () => {
      if (!leaper.alive || !prey.alive || !this.activeCampId) return;
      this.blame = { nameKey: leaper.archetype.nameKey, move: 'skill' };
      this.vfx.crossCut(prey.x, prey.y, 0x6fe3ff);
      this.hitUnit(prey, Math.round(leaper.atk * behavior.damageMult));
    });
    return true;
  }

  private throwFlask(doctor: Enemy, behavior: Extract<EnemyBehavior, { kind: 'plague' }>, dtSec: number): void {
    if (!this.isMoveDue(doctor, behavior, dtSec)) return;
    const [weakest] = this.fighters.filter((unit) => unit.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (!weakest) return;
    doctor.behaviorTimer = 0.001;
    doctor.playAttack();
    const { x, y } = weakest;
    this.vfx.lob(doctor, { x, y }, 0xa4f03c, behavior.warnSec);
    this.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius: behavior.radius,
      durationSec: behavior.warnSec,
      isCancelled: () => !this.activeCampId,
      onDetonate: () => {
        if (!this.activeCampId) return;
        this.blame = { nameKey: doctor.archetype.nameKey, move: 'skill' };
        this.vfx.sporeBlast(x, y, behavior.radius, 0xa4f03c);
        sfx('splash', x);
        for (const unit of this.fighters) {
          if (!unit.alive || Math.hypot(unit.x - x, unit.y - y) > behavior.radius) continue;
          unit.forbidHealing(behavior.holdSec);
          this.hitUnit(unit, Math.round(doctor.atk * behavior.damageMult));
        }
      },
    });
  }

  private mendFriends(healer: Enemy, behavior: Extract<EnemyBehavior, { kind: 'healer' }>, dtSec: number): void {
    healer.behaviorTimer += dtSec;
    if (healer.behaviorTimer < behavior.intervalSec) return;
    const friend = pickHealTarget(healer, this.getAliveEnemies(), behavior.range);
    if (!friend) return;
    healer.behaviorTimer = 0;
    healer.playAttack();
    friend.mend((friend.maxHp * behavior.healPct) / 100);
    sfx('heal', healer.x);
    this.vfx.mendBeam(healer, friend, hexColor(healer.archetype.color));
  }

  /** Skills of the other squad: the same ideas as those of the player's units, in a plainer form. */
  private castAsFoe(foe: Enemy, target: AutoUnit, skill: Extract<EnemyBehavior, { kind: 'caster' }>, dtSec: number): void {
    foe.behaviorTimer += dtSec;
    if (foe.behaviorTimer < skill.everySec) return;
    foe.behaviorTimer = 0;
    foe.playAttack();
    const color = hexColor(foe.archetype.color);
    const { effect, power, radius, holdSec, targets } = skill;
    sfx(SOUND_MAP.foeSkills[effect]!, foe.x);
    this.vfx.ring(foe.x, foe.y, foe.archetype.radius * 2, color, 320);
    foe.showCallout(t(skill.nameKey));
    this.recorder.said(this.fightSec, this.actorId(foe), t(skill.nameKey));
    this.blame = { nameKey: foe.archetype.nameKey, move: 'skill' };

    if (effect === 'aoe_heal') {
      for (const friend of this.getAliveEnemies()) {
        if (Math.hypot(friend.x - foe.x, friend.y - foe.y) > radius + 60) continue;
        friend.mend((power * ARMY_CONFIG.healPct) / 100);
        this.vfx.mendBeam(foe, friend, color);
      }
      return;
    }
    const standing = this.fighters.filter((unit) => unit.alive);
    const near = (at: { x: number; y: number }) => standing.filter((unit) => Math.hypot(unit.x - at.x, unit.y - at.y) <= radius);
    const byDistance = [...standing].sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y));
    const weakest = [...standing].sort((a, b) => a.hp - b.hp)[0]!;
    const hit = {
      shield_bash: () => near(target),
      void_burst: () => near(target),
      freeze_nova: () => near(foe),
      storm: () => byDistance.slice(0, targets),
      pierce_volley: () => byDistance.slice(0, targets),
      summon: () => near(target),
      assassinate: () => [weakest],
    }[effect]();
    if (effect === 'storm') this.vfx.lightning([foe, ...hit], color);
    else if (effect === 'assassinate') this.vfx.crossCut(weakest.x, weakest.y, color);
    else if (effect === 'pierce_volley') for (const unit of hit) this.vfx.slash(unit.x, unit.y, Math.atan2(unit.y - foe.y, unit.x - foe.x), color, 60);
    else {
      const at = effect === 'freeze_nova' ? foe : target;
      this.vfx.sporeBlast(at.x, at.y, radius, color);
    }
    for (const unit of hit) {
      this.hitUnit(unit, power);
      unit.attackTimer += holdSec;
    }
  }

  /** Stands still while the fuse burns; a stun or a kill in that time puts it out. */
  private lightFuse(bomb: Enemy, behavior: Extract<EnemyBehavior, { kind: 'exploder' }>, commander: Commander): void {
    bomb.castRemainingSec = behavior.fuseSec + 0.1;
    bomb.lightFuse(behavior.fuseSec);
    sfx('warn');
    const { x, y } = bomb;
    this.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius: behavior.radius,
      durationSec: behavior.fuseSec,
      isCancelled: () => !bomb.alive || bomb.stunRemainingSec > 0,
      onDetonate: () => {
        if (!this.activeCampId) return;
        this.blame = { nameKey: bomb.archetype.nameKey, move: 'explode' };
        const damage = Math.round(bomb.atk * behavior.damageMult);
        this.vfx.sporeBlast(x, y, behavior.radius, hexColor(bomb.archetype.color));
        EventBus.emit('fx:shake', { strength: 'light' });
        const distance = Math.hypot(commander.x - x, commander.y - y);
        const wall = this.siege?.gate?.spotFor(x);
        if (wall && Math.hypot(wall.x - x, wall.y - y) <= behavior.radius) this.siege!.gate!.takeDamage(damage);
        if (distance <= behavior.radius) this.hitCommander(damage, true);
        else if (distance <= behavior.radius + 55) commander.showDodgeText();
        for (const unit of this.fighters) {
          if (unit.alive && Math.hypot(unit.x - x, unit.y - y) <= behavior.radius) this.hitUnit(unit, damage);
        }
        bomb.takeDamage(bomb.hp);
        this.callbacks.onEnemyKilled(bomb);
      },
    });
  }

  private announceEnrage(boss: Enemy, isLast: boolean): void {
    boss.enrage();
    const size = boss.archetype.radius;
    this.vfx.glow(boss.x, boss.y, size * 4, 0xef4444, 520);
    this.vfx.ring(boss.x, boss.y, size * 4, 0xf97316, 560);
    this.vfx.ring(boss.x, boss.y, size * 2.8, 0xfbbf24, 520, 140);
    this.vfx.burst(boss.x, boss.y, [0xef4444, 0xf97316, 0xfbbf24], 30, { speed: 300, lifeMs: 700, scale: 1.4 });
    EventBus.emit('fx:shake', { strength: 'heavy' });
    sfx('enrage', boss.x);
    EventBus.emit('world:toast', {
      text: t(isLast ? 'combat.bossLastPhase' : 'combat.bossEnraged', { name: t(boss.archetype.nameKey) }),
      tone: 'warning',
    });
  }

  /** A mimic borrows the next skill of the Commander, and says which one. */
  private unmask(boss: Enemy, ability: BossAbility): Exclude<BossAbility, { kind: 'mimic' }> {
    if (ability.kind !== 'mimic') return ability;
    const { skillId, ability: move } = mirrorMove(this.callbacks.commanderSkills(), boss.mimicked, MIRROR_CONFIG);
    boss.mimicked += 1;
    boss.callOut(t('combat.bossMimic', { skill: t(SKILL_MAP[skillId]!.nameKey) }), MIRROR_CONFIG.tint);
    this.vfx.ring(boss.x, boss.y, boss.archetype.radius * 3, hexColor(MIRROR_CONFIG.tint), 480);
    return move as Exclude<BossAbility, { kind: 'mimic' }>;
  }

  /** Every move is announced first; stunning the boss before it lands cancels it. */
  private startBossMove(boss: Enemy, ability: Exclude<BossAbility, { kind: 'mimic' }>, commander: Commander): void {
    const move = { broken: false };
    if (!this.villain) this.parry.open({ foe: boss, move }, ability.telegraphSec);
    // Asked right before each blow of the move, so this is also where the blow gets its name.
    const canAct = () => {
      this.blame = { nameKey: boss.archetype.nameKey, move: ability.kind };
      return this.activeCampId !== null && !move.broken && boss.alive && boss.stunRemainingSec <= 0;
    };
    boss.playRoar();
    sfx('roar', boss.x);

    if (ability.kind === 'charge') {
      const { villain } = this;
      const goal = villain ? { x: boss.x + Math.cos(villain.angle) * ability.length, y: boss.y + Math.sin(villain.angle) * ability.length } : commander;
      const lane = this.buildChargeLane(boss, goal, ability.length, ability.width);
      this.warn(t('combat.bossCharge'));
      this.telegraphs.spawnLaneTelegraph(lane, ability.telegraphSec, () => {
        if (!canAct()) return;
        sfx('rush', boss.x);
        boss.dashTo(
          lane.x + Math.cos(lane.angle) * lane.length,
          lane.y + Math.sin(lane.angle) * lane.length,
          CHARGE_DASH_SEC,
        );
        const damage = Math.round(boss.atk * ability.damageMult);
        if (isInsideLane(commander, lane)) this.hitCommander(damage, true);
        else commander.showDodgeText();
        for (const unit of this.fighters) {
          if (unit.alive && isInsideLane(unit, lane)) this.hitUnit(unit, damage);
        }
      });
      return;
    }

    if (ability.kind === 'row_strike') {
      this.startRowStrike(boss, ability, commander, canAct);
      return;
    }

    if (ability.kind === 'eruption') {
      this.erupt(boss, ability, commander, canAct);
      return;
    }

    if (ability.kind === 'whirlpool') {
      this.whirl(boss, ability, commander, canAct);
      return;
    }

    if (ability.kind === 'sweep') {
      this.sweep(boss, ability, commander, canAct);
      return;
    }

    if (ability.kind === 'chase') {
      this.warn(t('combat.bossChase'));
      for (let step = 0; step < ability.count; step += 1) {
        this.later(step * ability.gapSec, () => {
          if (canAct()) this.strikeSpot(boss, commander, ability, canAct);
        });
      }
      return;
    }

    if (ability.kind === 'mend') {
      this.warn(t('combat.bossMend'));
      this.vfx.rise(boss.x, boss.y + boss.archetype.radius, boss.archetype.radius, [0x86efac, 0xd9f99d], 18);
      this.later(ability.telegraphSec, () => {
        if (!canAct()) return;
        boss.mend((boss.maxHp * ability.healPct) / 100);
        this.vfx.ring(boss.x, boss.y, boss.archetype.radius * 3.4, 0x86efac, 480);
      });
      return;
    }

    if (ability.kind === 'refuge') {
      this.offerRefuge(boss, ability, commander, canAct);
      return;
    }

    if (ability.kind === 'bullet_ring') this.warn(t('combat.bossRing'));
    this.telegraphs.spawnEnemyTelegraph({
      x: boss.x,
      y: boss.y,
      radius: boss.archetype.radius + 14,
      durationSec: ability.telegraphSec,
      onDetonate: () => {
        if (!canAct()) return;
        if (ability.kind === 'summon') this.summonMinions(boss, ability);
        else {
          for (let wave = 0; wave < ability.waves; wave += 1) {
            this.later(wave * ability.waveGapSec, () => {
              if (boss.alive) this.fireBulletRing(boss, ability, wave);
            });
          }
        }
      },
    });
  }

  /** Marks the ground under the Commander and a few fighters; what still stands there when it bursts gets hurt. */
  private erupt(
    boss: Enemy,
    ability: Extract<BossAbility, { kind: 'eruption' }>,
    commander: Commander,
    canAct: () => boolean,
  ): void {
    this.warn(t('combat.bossEruption'));
    const others = this.fighters.filter((unit) => unit.alive).sort(() => Math.random() - 0.5);
    const spots: Array<{ x: number; y: number }> = [];
    for (const { x, y } of [commander, ...others]) {
      if (spots.length >= ability.count) break;
      if (spots.every((spot) => Math.hypot(spot.x - x, spot.y - y) > ability.radius * 1.3)) spots.push({ x, y });
    }
    const damage = Math.round(boss.atk * ability.damageMult);
    for (const { x, y } of spots) {
      this.telegraphs.spawnEnemyTelegraph({
        x,
        y,
        radius: ability.radius,
        durationSec: ability.telegraphSec,
        onDetonate: () => {
          if (!canAct()) return;
          const isHit = (who: { x: number; y: number }) => Math.hypot(who.x - x, who.y - y) <= ability.radius;
          this.vfx.sporeBlast(x, y, ability.radius, 0xff5a1f);
          this.callbacks.addLavaPool(x, y, ability.radius, ability.poolSec);
          if (isHit(commander)) this.hitCommander(damage, true);
          for (const unit of this.fighters) if (unit.alive && isHit(unit)) this.hitUnit(unit, damage);
        },
      });
    }
  }

  /** Opens beside the Commander, who has to walk against the pull until it bursts. */
  private whirl(boss: Enemy, ability: Extract<BossAbility, { kind: 'whirlpool' }>, commander: Commander, canAct: () => boolean): void {
    this.warn(t('combat.bossWhirlpool'));
    const { radius, telegraphSec } = ability;
    const away = Math.random() * Math.PI * 2;
    const x = Phaser.Math.Clamp(commander.x + Math.cos(away) * radius * 0.5, radius, this.mapWidth - radius);
    const y = Phaser.Math.Clamp(commander.y + Math.sin(away) * radius * 0.5, radius, this.mapHeight - radius);
    const pool = { ...ability, x, y, leftSec: telegraphSec, canAct };
    this.whirlpools.push(pool);
    sfx('splash', x);
    this.vfx.whirlpool(x, y, radius, telegraphSec);
    this.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius,
      durationSec: telegraphSec,
      onDetonate: () => {
        if (!canAct()) return;
        const damage = Math.round(boss.atk * ability.damageMult);
        const isHit = (who: { x: number; y: number }) => Math.hypot(who.x - x, who.y - y) <= radius;
        this.vfx.sporeBlast(x, y, radius, 0x4db9c9);
        sfx('splash', x);
        if (isHit(commander)) this.hitCommander(damage, true);
        else commander.showDodgeText();
        for (const unit of this.fighters) if (unit.alive && isHit(unit)) this.hitUnit(unit, damage);
      },
    });
  }

  private updateWhirlpools(dtSec: number, commander: Commander): void {
    for (const pool of this.whirlpools) {
      pool.leftSec -= dtSec;
      if (!pool.canAct()) pool.leftSec = 0;
      const away = Math.hypot(commander.x - pool.x, commander.y - pool.y);
      if (pool.leftSec <= 0 || !commander.alive || away > pool.reach) continue;
      const { x, y } = pullToward(commander, pool, pool.pullPxPerSec, dtSec);
      commander.container.setPosition(x, y);
    }
    this.whirlpools = this.whirlpools.filter(({ leftSec }) => leftSec > 0);
  }

  /** Where the fight is. */
  get middle(): { x: number; y: number } {
    return { x: this.arenaCenterX, y: this.arenaCenterY };
  }

  /** One strike where the Commander stands right now. */
  private strikeSpot(boss: Enemy, commander: Commander, { radius, telegraphSec, damageMult }: { radius: number; telegraphSec: number; damageMult: number }, canAct: () => boolean): void {
    const { x, y } = commander;
    this.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius,
      durationSec: telegraphSec,
      onDetonate: () => {
        if (!canAct()) return;
        const damage = Math.round(boss.atk * damageMult);
        const isHit = (who: { x: number; y: number }) => Math.hypot(who.x - x, who.y - y) <= radius;
        this.vfx.sporeBlast(x, y, radius, hexColor(boss.archetype.color));
        if (isHit(commander)) this.hitCommander(damage, true);
        else if (Math.hypot(commander.x - x, commander.y - y) <= radius + 55) commander.showDodgeText();
        for (const unit of this.fighters) if (unit.alive && isHit(unit)) this.hitUnit(unit, damage);
      },
    });
  }

  private sweep(boss: Enemy, ability: Extract<BossAbility, { kind: 'sweep' }>, commander: Commander, canAct: () => boolean): void {
    this.warn(t('combat.bossSweep'));
    const { x, y } = boss;
    const angles = sweepAngles(Math.atan2(commander.y - y, commander.x - x), ability.arcDeg, ability.beams);
    if (Math.random() < 0.5) angles.reverse();
    const damage = Math.round(boss.atk * ability.damageMult);
    const color = hexColor(boss.archetype.color);
    // Each fighter is hit by the beam once.
    const hit = new Set<unknown>();
    angles.forEach((angle, i) =>
      this.later(i * ability.stepSec, () => {
        if (!canAct()) return;
        const lane: Lane = { x, y, angle, length: ability.length, width: ability.width };
        this.telegraphs.spawnLaneTelegraph(lane, ability.telegraphSec, () => {
          if (!canAct()) return;
          sfx('beam', x);
          this.vfx.beam({ x, y }, { x: x + Math.cos(angle) * lane.length, y: y + Math.sin(angle) * lane.length }, ability.width * 0.7, color);
          if (!hit.has(commander) && isInsideLane(commander, lane)) {
            hit.add(commander);
            this.hitCommander(damage, true);
          }
          for (const unit of this.fighters) {
            if (!unit.alive || hit.has(unit) || !isInsideLane(unit, lane)) continue;
            hit.add(unit);
            this.hitUnit(unit, damage);
          }
        });
      }),
    );
  }

  /** The Commander has to reach the light before the storm breaks. */
  private offerRefuge(boss: Enemy, ability: Extract<BossAbility, { kind: 'refuge' }>, commander: Commander, canAct: () => boolean): void {
    this.warn(t('combat.bossRefuge'));
    const { radius, distance, telegraphSec } = ability;
    const inside = (value: number, size: number) => Phaser.Math.Clamp(value, radius + 20, size - radius - 20);
    const spots = ringAngles(8, 0).map((angle) => ({
      x: inside(commander.x + Math.cos(angle) * distance, this.mapWidth),
      y: inside(commander.y + Math.sin(angle) * distance, this.mapHeight),
    }));
    // Not under the boss, and far enough to be worth the walk.
    const fair = spots.filter((spot) => Math.hypot(spot.x - boss.x, spot.y - boss.y) > boss.archetype.radius + radius && Math.hypot(spot.x - commander.x, spot.y - commander.y) > distance * 0.6);
    const { x, y } = Phaser.Utils.Array.GetRandom(fair.length > 0 ? fair : spots);
    this.vfx.refuge(x, y, radius, telegraphSec);
    this.later(telegraphSec, () => {
      if (!canAct()) return;
      EventBus.emit('fx:shake', { strength: 'heavy' });
      sfx('ultStorm', boss.x);
      this.vfx.ring(boss.x, boss.y, 460, hexColor(boss.archetype.color), 520);
      this.vfx.ring(boss.x, boss.y, 320, 0xffffff, 420, 80);
      if (Math.hypot(commander.x - x, commander.y - y) <= radius) commander.showDodgeText();
      else this.hitCommander(Math.round(boss.atk * ability.damageMult), true);
    });
  }

  private startRowStrike(
    boss: Enemy,
    ability: Extract<BossAbility, { kind: 'row_strike' }>,
    commander: Commander,
    canAct: () => boolean,
  ): void {
    const rowYs = Array.from(
      { length: COMBAT_GRID_ROWS },
      (_, row) => computeGridSlotPosition(this.arenaCenterX, this.arenaCenterY, 'player', 0, row).y,
    );
    const row = pickCrowdedRow(this.squad.filter((unit) => unit.alive), rowYs, DEFAULT_CELL_H);
    const width = COMBAT_GRID_COLS * DEFAULT_CELL_W;
    const lane: Lane = {
      x: this.arenaCenterX - width / 2,
      y: rowYs[Math.max(0, row)]!,
      angle: 0,
      length: width,
      width: DEFAULT_CELL_H,
    };
    this.warn(t('combat.bossRow'));
    this.telegraphs.spawnLaneTelegraph(lane, ability.telegraphSec, () => {
      if (!canAct()) return;
      boss.playAttack();
      const damage = Math.round(boss.atk * ability.damageMult);
      for (let col = 0; col < COMBAT_GRID_COLS; col += 1) {
        this.vfx.slamImpact(lane.x + (col + 0.5) * DEFAULT_CELL_W, lane.y, DEFAULT_CELL_H * 0.6);
      }
      if (isInsideLane(commander, lane)) this.hitCommander(damage, true);
      for (const unit of this.fighters) {
        if (unit.alive && isInsideLane(unit, lane)) this.hitUnit(unit, damage);
      }
    });
  }

  private warn(text: string): void {
    if (this.villain) return;
    sfx('warn');
    EventBus.emit('world:toast', { text, tone: 'warning' });
  }

  private buildChargeLane(
    boss: Enemy,
    commander: { x: number; y: number },
    maxLength: number,
    width: number,
  ): Lane {
    const angle = Math.atan2(commander.y - boss.y, commander.x - boss.x);
    const margin = boss.archetype.radius + 10;
    const room = (from: number, dir: number, size: number) =>
      Math.abs(dir) < 0.001
        ? maxLength
        : ((dir > 0 ? size - margin : margin) - from) / dir;
    const length = Math.min(
      maxLength,
      room(boss.x, Math.cos(angle), this.mapWidth),
      room(boss.y, Math.sin(angle), this.mapHeight),
    );
    return { x: boss.x, y: boss.y, angle, length: Math.max(0, length), width };
  }

  /** Half beaten, the boss hides behind its guards: they have to fall first. */
  private callGuards(boss: Enemy): void {
    if (!this.wardPlan || this.villain) return;
    const { guards: ids } = this.wardPlan;
    const guards = ids.flatMap((id, i) => {
      const x = Phaser.Math.Clamp(boss.x + (i - (ids.length - 1) / 2) * 74, 40, this.mapWidth - 40);
      return this.callbacks.spawnMinion(id, x, boss.y + 58) ?? [];
    });
    this.enemies.push(...guards);
    for (const { x, y } of guards) this.vfx.runeCircle(x, y + 10, 46, 0xfbbf24, 800);
    this.ward = { boss, guards, sec: 0, brokenSec: null, glowIn: 0 };
    this.warn(t('ward.up', { name: t(boss.archetype.nameKey) }));
  }

  private updateWard(dtSec: number): void {
    const { ward, wardPlan } = this;
    if (!ward || !wardPlan) return;
    const { config } = wardPlan;
    const { boss } = ward;
    const guards = ward.guards.filter(({ alive }) => alive);
    ward.sec += dtSec;
    if (ward.brokenSec !== null) ward.brokenSec += dtSec;
    else if (guards.length === 0 && ward.sec <= config.maxSec && boss.alive) {
      ward.brokenSec = 0;
      boss.applyStun(config.stunSec);
      this.vfx.burst(boss.x, boss.y, [0xfbbf24, 0xfef3c7], 26, { speed: 280, lifeMs: 620, scale: 1.3 });
      this.vfx.ring(boss.x, boss.y, boss.archetype.radius * 3.4, 0xfef3c7, 480);
      sfx('enrage', boss.x);
      EventBus.emit('world:toast', { text: t('ward.down', { name: t(boss.archetype.nameKey) }), tone: 'loot' });
    }
    boss.wardPct = wardPct({ ...ward, guards: guards.length }, config);
    if (boss.wardPct <= 0) return;
    ward.glowIn -= dtSec;
    if (ward.glowIn > 0) return;
    ward.glowIn = WARD_GLOW_SEC;
    this.vfx.ring(boss.x, boss.y, boss.archetype.radius * 2.4, 0xfbbf24, 620);
    boss.callOut(t('ward.cut'), '#fde68a');
  }

  private summonMinions(boss: Enemy, ability: Extract<BossAbility, { kind: 'summon' }>): void {
    const alive = this.getAliveEnemies().filter((enemy) => !enemy.isBoss).length;
    const count = Math.min(ability.count, ability.maxAlive - alive);
    if (count <= 0) return;
    this.warn(t('combat.bossSummon', { name: t(boss.archetype.nameKey) }));
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = Phaser.Math.Clamp(boss.x + side * (70 + i * 14), 40, this.mapWidth - 40);
      const minion = this.callbacks.spawnMinion(ability.archetypeId, x, boss.y + 20);
      if (!minion) continue;
      this.enemies.push(minion);
      this.vfx.runeCircle(minion.x, minion.y + 10, 40, 0xc084fc, 700);
      this.vfx.rise(minion.x, minion.y + 10, 24, [0xa855f7, 0xe9d5ff], 10);
    }
  }

  private fireBulletRing(
    boss: Enemy,
    ability: Extract<BossAbility, { kind: 'bullet_ring' }>,
    wave: number,
  ): void {
    this.vfx.ring(boss.x, boss.y, boss.archetype.radius * 2.6, 0xfb7185, 320);
    for (const angle of ringAngles(ability.bullets, wave)) {
      const size = ability.bulletRadius;
      const glow = this.scene.add
        .image(-size * 0.4, 0, 'fx_glow')
        .setDisplaySize(size * 6.5, size * 4.2)
        .setTint(0xf43f5e)
        .setBlendMode(Phaser.BlendModes.ADD);
      // The solid core is exactly the size that hurts.
      const core = this.scene.add.circle(0, 0, size, 0xfb7185, 1);
      core.setStrokeStyle(2, 0xfff1f2, 0.95);
      const sprite = this.scene.add
        .container(boss.x, boss.y, [glow, core])
        .setRotation(angle)
        .setDepth(60);
      this.bullets.push({
        sprite,
        vx: Math.cos(angle) * ability.speed,
        vy: Math.sin(angle) * ability.speed,
        radius: ability.bulletRadius,
        damage: Math.round(boss.atk * ability.damageMult),
        nameKey: boss.archetype.nameKey,
        lifeSec: ability.range / ability.speed,
      });
    }
  }

  private updateScheduled(dtSec: number): void {
    const waiting = this.scheduled;
    this.scheduled = [];
    for (const event of waiting) {
      event.delaySec -= dtSec;
      // Firing can schedule more, which lands in the fresh list.
      if (event.delaySec <= 0) event.fire();
      else this.scheduled.push(event);
    }
  }

  /** Ring bullets fly through units and only threaten the Commander. */
  private updateBullets(dtSec: number, commander: Commander): void {
    this.bullets = this.bullets.filter((bullet) => {
      bullet.sprite.x += bullet.vx * dtSec;
      bullet.sprite.y += bullet.vy * dtSec;
      bullet.lifeSec -= dtSec;
      const distance = Math.hypot(commander.x - bullet.sprite.x, commander.y - bullet.sprite.y);
      const hit = commander.alive && distance <= bullet.radius + COMMANDER_HIT_RADIUS;
      if (hit) {
        this.blame = { nameKey: bullet.nameKey, move: 'bullet_ring' };
        this.hitCommander(bullet.damage, false);
      }
      if (!hit && bullet.lifeSec > 0) return true;
      bullet.sprite.destroy();
      return false;
    });
  }

  private hitUnit(unit: AutoUnit, rawDamage: number): void {
    const damage = computeMitigatedDamage(
      rawDamage,
      unit.effectiveStats.def,
      unit.effectiveStats.damageReductionPct,
    );
    this.damageUnit(unit, damage, true);
  }

  private triggerEnemySlam(enemy: Enemy, commander: Commander, at: { x: number; y: number } = commander): void {
    const cfg = enemy.bossConfig;
    if (!cfg) return;
    const { x: slamX, y: slamY } = at;
    const rawDamage = Math.round(enemy.atk * cfg.slamDamageMult);
    const move = { broken: false };
    if (!this.villain) this.parry.open({ foe: enemy, move }, cfg.slamTelegraphSec);

    this.telegraphs.spawnEnemyTelegraph({
      x: slamX,
      y: slamY,
      radius: cfg.slamRadius,
      durationSec: cfg.slamTelegraphSec,
      isCancelled: () => move.broken,
      onDetonate: () => {
        if (!this.activeCampId) return;
        this.blame = { nameKey: enemy.archetype.nameKey, move: 'slam' };
        if (enemy.alive) enemy.playAttack();
        const cmdDist = Math.hypot(commander.x - slamX, commander.y - slamY);
        if (cmdDist <= cfg.slamRadius) {
          this.hitCommander(rawDamage, true);
        } else if (cmdDist <= cfg.slamRadius + 55) {
          commander.showDodgeText();
        }

        for (const unit of this.fighters) {
          if (!unit.alive) continue;
          if (Math.hypot(unit.x - slamX, unit.y - slamY) <= cfg.slamRadius) {
            this.hitUnit(unit, rawDamage);
          }
        }
      },
    });
  }

  /** More foes join the fight. */
  reinforce(enemies: readonly Enemy[]): void {
    if (this.activeCampId) this.enemies.push(...enemies);
  }

  /** A fallen foe blows up a moment later. */
  burstLater({ x, y, atk, mutation, archetype }: Enemy): void {
    const { commander } = this;
    if (!mutation?.burst || !commander || !this.activeCampId) return;
    const { radius, fuseSec, damageMult } = mutation.burst;
    sfx('warn');
    this.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius,
      durationSec: fuseSec,
      isCancelled: () => !this.activeCampId,
      onDetonate: () => {
        this.blame = { nameKey: archetype.nameKey, move: 'burst' };
        const damage = Math.round(atk * damageMult);
        this.vfx.sporeBlast(x, y, radius, hexColor(mutation.color));
        const distance = Math.hypot(commander.x - x, commander.y - y);
        if (distance <= radius) this.hitCommander(damage, true);
        else if (distance <= radius + 55) commander.showDodgeText();
        for (const unit of this.fighters) {
          if (unit.alive && Math.hypot(unit.x - x, unit.y - y) <= radius) this.hitUnit(unit, damage);
        }
      },
    });
  }

  private findNearestEnemy(x: number, y: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Infinity;
    for (const enemy of this.enemies) {
      if (!enemy.alive || enemy.isVeiled) continue;
      const dist = Math.hypot(enemy.x - x, enemy.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = enemy;
      }
    }
    return best;
  }

  private findNearestAliveUnit(x: number, y: number): AutoUnit | null {
    let best: AutoUnit | null = null;
    let bestDist = Infinity;
    for (const unit of this.fighters) {
      if (!unit.alive) continue;
      const dist = Math.hypot(unit.x - x, unit.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = unit;
      }
    }
    return best;
  }

  private finishCombat(campId: string, victory: boolean, isBoss: boolean): void {
    this.slayer = victory ? null : this.findSlayer();
    this.creditCommander('taken', (this.commander?.damageTaken ?? 0) - this.commanderHurtBefore);
    EventBus.emit('combat:report', {
      report: this.tally.report({
        isBoss,
        victory,
        seconds: this.fightSec,
        firstFallSec: this.firstFallSec,
        enemyIds: [...new Set(this.enemies.map(({ archetype }) => archetype.id))],
        enemyHpPct: Math.round((100 * sumOf(this.enemies, ({ alive, hp }) => (alive ? hp : 0))) / Math.max(1, sumOf(this.enemies, ({ maxHp }) => maxHp))),
      }),
      ...(!victory && { replay: this.recorder.finish(this.fightSec, this.actors()) }),
    });
    this.clearVisuals();
    this.commander?.dropShield();
    const squadSize = this.squad.length;
    const fallen = this.squad.filter((unit) => !unit.alive).length;
    const standing = this.squad.filter((unit) => unit.alive).map(({ instance }) => instance.instanceId);
    for (const unit of this.squad) {
      unit.closeFight();
      unit.setHasteAura(false);
    }
    this.activeCampId = null;
    this.activeIsBoss = false;
    this.squad = [];
    this.enemies = [];

    EventBus.emit('combat:status', {
      active: false,
      campId: null,
      isBoss: false,
      enemiesAlive: 0,
      enemiesTotal: 0,
    });
    EventBus.emit('combat:ended', { campId, victory, isBoss, fallen, squadSize, standing });
    this.callbacks.onCombatEnded(campId, victory, isBoss);
  }

  private emitStatus(): void {
    const coming = this.siege?.groups.reduce((sum, group) => sum + group.size, 0) ?? 0;
    const boss = this.enemies.find((e) => e.isBoss);
    EventBus.emit('combat:status', {
      active: this.activeCampId !== null,
      campId: this.activeCampId,
      isBoss: this.activeIsBoss,
      enemiesAlive: this.getAliveEnemies().length + coming,
      enemiesTotal: this.enemies.length + coming,
      bossHp: boss ? boss.hp : undefined,
      bossMaxHp: boss ? boss.maxHp : undefined,
      secondsLeft: this.limitSec === undefined ? undefined : Math.max(0, Math.ceil(this.limitSec - this.fightSec)),
    });
  }

  private clearVisuals(): void {
    this.gridGraphics?.destroy();
    this.gridGraphics = null;
    this.chains?.destroy();
    this.chains = null;
    this.parry.reset();
    this.parryRings?.destroy();
    this.parryRings = null;
    for (const proj of this.projectiles) {
      proj.destroy();
    }
    this.projectiles = [];
    for (const bullet of this.bullets) {
      bullet.sprite.destroy();
    }
    this.bullets = [];
    this.scheduled = [];
    this.dismissHelpers(() => true);
    this.telegraphs.clear();
    this.siege = null;
  }

  clear(): void {
    this.clearVisuals();
    this.activeCampId = null;
    this.activeIsBoss = false;
    this.squad = [];
    this.enemies = [];
  }

  destroy(): void {
    this.clear();
  }
}
