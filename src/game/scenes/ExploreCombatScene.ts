import Phaser from 'phaser';
import { addRunExp } from '../../core/progression';
import { rollLootDrop } from '../../core/equipment';
import { createInitialShop } from '../../core/shop';
import { calculateSynergies, computeUnitEffectiveStats } from '../../core/synergy';
import type {
  CampDefinition,
  ChestDefinition,
  RunState,
  ShrineDefinition,
  StageDefinition,
  UnitInstance,
} from '../../core/types';
import {
  ENEMY_MAP,
  ITEM_RARITIES,
  ITEM_TEMPLATE_MAP,
  ITEM_TEMPLATES,
  PROGRESSION_CONFIG,
  SHOP_CONFIG,
  STAGE_MAP,
  STAR_SCALING,
  SYNERGIES,
  UNIT_MAP,
  UNITS,
  t,
} from '../../data';
import { EventBus } from '../EventBus';
import { AutoUnit } from '../entities/AutoUnit';
import { Commander } from '../entities/Commander';
import { LootDrop } from '../entities/LootDrop';
import { FogOfWarSystem } from '../systems/FogOfWarSystem';
import { VirtualJoystick } from '../systems/VirtualJoystick';

interface CampRuntime {
  def: CampDefinition;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  enemies: Array<{
    sprite: Phaser.GameObjects.Image;
    homeX: number;
    homeY: number;
    phase: number;
  }>;
  inAggro: boolean;
}

interface ChestRuntime {
  def: ChestDefinition;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Arc;
  opened: boolean;
  lockedWarnCooldown: number;
}

interface ShrineRuntime {
  def: ShrineDefinition;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  cooldownGraphics: Phaser.GameObjects.Graphics;
  remainingCooldown: number;
  warnCooldown: number;
}

interface BossRuntime {
  container: Phaser.GameObjects.Container;
  dangerRing: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  aggroRadius: number;
  name: string;
  inZone: boolean;
}

interface SceneInitData {
  stageId?: string;
}

export class ExploreCombatScene extends Phaser.Scene {
  private stage!: StageDefinition;
  private runState!: RunState;
  private commander!: Commander;
  private squad: AutoUnit[] = [];
  private fog!: FogOfWarSystem;
  private joystick!: VirtualJoystick;
  private camps: CampRuntime[] = [];
  private chests: ChestRuntime[] = [];
  private shrines: ShrineRuntime[] = [];
  private bossZone!: BossRuntime;
  private lootDrops: LootDrop[] = [];
  private unsubscribers: Array<() => void> = [];

  private nextItemId = 1;
  private telemetryTimer = 0;
  private worldTime = 0;

  constructor() {
    super('ExploreCombatScene');
  }

  init(data: SceneInitData): void {
    const requestedId = data.stageId ?? 'stage_1';
    this.stage = STAGE_MAP[requestedId] ?? STAGE_MAP['stage_1']!;
  }

  create(): void {
    this.camps = [];
    this.chests = [];
    this.shrines = [];
    this.squad = [];
    this.lootDrops = [];
    this.unsubscribers = [];
    this.telemetryTimer = 0;
    this.worldTime = 0;

    this.cameras.main.setBounds(0, 0, this.stage.mapWidth, this.stage.mapHeight);

    this.drawBiomeTerrain();
    this.initRunState();

    // Create entities
    this.commander = new Commander(this, this.stage.spawnPoint.x, this.stage.spawnPoint.y);
    this.spawnStarterSquad();
    this.spawnCamps();
    this.spawnChests();
    this.spawnShrines();
    this.spawnBossZone();

    // Fog of War & Input systems
    this.fog = new FogOfWarSystem(
      this,
      this.stage.mapWidth,
      this.stage.mapHeight,
      this.stage.tileSize,
      4.8,
    );
    this.fog.update(this.commander.x, this.commander.y);
    this.updatePropVisibility();

    this.joystick = new VirtualJoystick(this);

    this.cameras.main.startFollow(this.commander.container, true, 0.12, 0.12);

    // EventBus bindings
    this.unsubscribers.push(
      EventBus.on('game:resetStage', ({ stageId }) => {
        this.scene.restart({ stageId });
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.emitRunState();
    this.emitTelemetry(null, false);
    EventBus.emit('game:ready', { stageId: this.stage.id });
  }

  private initRunState(): void {
    const starterRoster: UnitInstance[] = [
      { instanceId: 'starter_1', definitionId: 'iron_vanguard', star: 1, deployed: true, gridCol: 1, gridRow: 0 },
      { instanceId: 'starter_2', definitionId: 'bark_guardian', star: 1, deployed: true, gridCol: 2, gridRow: 0 },
      { instanceId: 'starter_3', definitionId: 'forest_ranger', star: 1, deployed: true, gridCol: 1, gridRow: 2 },
    ];

    this.runState = {
      stageId: this.stage.id,
      gold: 10,
      runLevel: 1,
      runExp: 0,
      maxSquadSlots: PROGRESSION_CONFIG.startingMaxSquadSlots,
      roster: starterRoster,
      shop: createInitialShop(1, UNITS, SHOP_CONFIG),
      skillLevels: {
        rally_heal: 1,
        attack_order: 1,
        loot_vortex: 1,
        meteor_strike: 1,
      },
      squadBuffs: {},
      draftPickCounts: {},
      clearedCampIds: [],
      openedChestIds: [],
      bossDefeated: false,
    };
  }

  private spawnStarterSquad(): void {
    const offsets: Array<{ x: number; y: number }> = [
      { x: -38, y: -38 }, // tank left-front
      { x: 38, y: -38 },  // tank right-front
      { x: 0, y: 46 },    // ranger rear
    ];

    const synergies = calculateSynergies(this.runState.roster, UNIT_MAP, SYNERGIES);

    this.runState.roster.forEach((inst, idx) => {
      const def = UNIT_MAP[inst.definitionId];
      if (!def) return;
      const offset = offsets[idx] ?? { x: (idx - 1) * 40, y: 40 };
      const stats = computeUnitEffectiveStats({
        unit: inst,
        unitDef: def,
        starScaling: STAR_SCALING,
        synergyStatuses: synergies,
        synergyDefs: SYNERGIES,
        runBuffModifiers: this.runState.squadBuffs,
      });

      const unitEntity = new AutoUnit(
        this,
        inst,
        def,
        this.commander.x,
        this.commander.y,
        offset.x,
        offset.y,
        stats.hp,
      );
      this.squad.push(unitEntity);
    });
  }

  private drawBiomeTerrain(): void {
    const { mapWidth, mapHeight, tileSize, themeColor, spawnPoint, camps, shrines, boss } = this.stage;
    const g = this.add.graphics().setDepth(0);

    // Base biome floor
    g.fillStyle(Phaser.Display.Color.HexStringToColor(themeColor).color, 1);
    g.fillRect(0, 0, mapWidth, mapHeight);

    // Subtle tile checkerboard
    const altColor = this.stage.id === 'stage_1' ? 0x173427 : 0x2f2720;
    g.fillStyle(altColor, 0.55);
    for (let y = 0; y < mapHeight; y += tileSize) {
      for (let x = 0; x < mapWidth; x += tileSize) {
        if (((x / tileSize) + (y / tileSize)) % 2 === 0) {
          g.fillRect(x, y, tileSize, tileSize);
        }
      }
    }

    // Winding dirt path connecting spawn -> camps -> shrines -> boss
    g.lineStyle(54, this.stage.id === 'stage_1' ? 0x3f3224 : 0x453a30, 0.45);
    g.beginPath();
    g.moveTo(spawnPoint.x, spawnPoint.y);
    const orderedStops = [...camps, ...shrines].sort((a, b) => b.y - a.y);
    for (const stop of orderedStops) {
      g.lineTo(stop.x, stop.y);
    }
    g.lineTo(boss.x, boss.y);
    g.strokePath();

    // Inner brighter trail highlight
    g.lineStyle(22, this.stage.id === 'stage_1' ? 0x5c4732 : 0x5e4f41, 0.35);
    g.strokePath();

    // Decorative edge canopy trees / stones
    const treeColor = this.stage.id === 'stage_1' ? 0x0d1f17 : 0x1d1712;
    const leafColor = this.stage.id === 'stage_1' ? 0x1b4332 : 0x3a2e25;
    for (let i = 0; i < 48; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const px = side === 1 ? 36 + ((i * 37) % 120) : mapWidth - 36 - ((i * 41) % 120);
      const py = 60 + ((i * 97) % (mapHeight - 120));
      g.fillStyle(treeColor, 0.9);
      g.fillCircle(px, py + 6, 26);
      g.fillStyle(leafColor, 0.85);
      g.fillCircle(px, py, 21);
    }

    // Border frame
    g.lineStyle(8, 0x0a0f1a, 0.95);
    g.strokeRect(4, 4, mapWidth - 8, mapHeight - 8);
  }

  private spawnCamps(): void {
    this.stage.camps.forEach((def, index) => {
      const ring = this.add
        .circle(def.x, def.y, def.aggroRadius, 0xef4444, 0.05)
        .setDepth(8);
      ring.setStrokeStyle(2, 0xf87171, 0.32);

      const label = this.add
        .text(def.x, def.y - def.aggroRadius + 18, t('world.camp.label', { num: index + 1 }), {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fca5a5',
          stroke: '#090d16',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(26);

      const enemies: CampRuntime['enemies'] = [];
      let spawnIdx = 0;
      for (const group of def.enemies) {
        const arch = ENEMY_MAP[group.archetypeId];
        if (!arch) continue;
        for (let i = 0; i < group.count; i += 1) {
          const angle = spawnIdx * 2.1;
          const dist = 28 + (spawnIdx % 2) * 18;
          const ex = def.x + Math.cos(angle) * dist;
          const ey = def.y + Math.sin(angle) * dist;
          const sprite = this.add
            .image(ex, ey, `enemy_${arch.id}`)
            .setDisplaySize(arch.radius * 2, arch.radius * 2)
            .setDepth(25);
          enemies.push({
            sprite,
            homeX: ex,
            homeY: ey,
            phase: spawnIdx * 1.4,
          });
          spawnIdx += 1;
        }
      }

      this.camps.push({
        def,
        ring,
        label,
        enemies,
        inAggro: false,
      });
    });
  }

  private spawnChests(): void {
    for (const def of this.stage.chests) {
      const glow = this.add
        .circle(def.x, def.y, 26, def.locked ? 0x94a3b8 : 0xfbbf24, 0.16)
        .setDepth(12);
      const texKey = def.locked ? 'world_chest_locked' : 'world_chest_closed';
      const sprite = this.add.image(def.x, def.y, texKey).setDisplaySize(38, 38).setDepth(24);

      this.chests.push({
        def,
        sprite,
        glow,
        opened: false,
        lockedWarnCooldown: 0,
      });
    }
  }

  private spawnShrines(): void {
    for (const def of this.stage.shrines) {
      const ring = this.add
        .circle(def.x, def.y, 44, 0x10b981, 0.12)
        .setDepth(10);
      ring.setStrokeStyle(2, 0x34d399, 0.65);

      const sprite = this.add.image(def.x, def.y, 'world_shrine').setDisplaySize(46, 46).setDepth(24);
      const cooldownGraphics = this.add.graphics().setDepth(25);

      this.shrines.push({
        def,
        sprite,
        ring,
        cooldownGraphics,
        remainingCooldown: 0,
        warnCooldown: 0,
      });
    }
  }

  private spawnBossZone(): void {
    const bossDef = this.stage.boss;
    const arch = ENEMY_MAP[bossDef.archetypeId];
    const dangerRing = this.add
      .circle(bossDef.x, bossDef.y, bossDef.aggroRadius, 0xdc2626, 0.08)
      .setDepth(8);
    dangerRing.setStrokeStyle(3, 0xef4444, 0.6);

    const sprite = this.add
      .image(0, 0, `enemy_${bossDef.archetypeId}`)
      .setDisplaySize((arch?.radius ?? 38) * 2.2, (arch?.radius ?? 38) * 2.2);

    const badge = this.add
      .text(0, -(arch?.radius ?? 38) - 24, `${t('world.boss.label')}: ${arch ? t(arch.nameKey) : bossDef.id}`, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#7f1d1d',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5);

    const container = this.add.container(bossDef.x, bossDef.y, [sprite, badge]).setDepth(28);

    this.bossZone = {
      container,
      dangerRing,
      x: bossDef.x,
      y: bossDef.y,
      aggroRadius: bossDef.aggroRadius,
      name: arch ? t(arch.nameKey) : bossDef.id,
      inZone: false,
    };
  }

  update(_time: number, deltaMs: number): void {
    const dtSec = Math.min(0.05, deltaMs / 1000);
    this.worldTime += dtSec;

    // Move commander & following squad
    const inputDir = this.joystick.getDirection();
    this.commander.update(dtSec, inputDir, this.stage.mapWidth, this.stage.mapHeight);

    for (const unit of this.squad) {
      unit.updateFollow(dtSec, this.commander.x, this.commander.y, this.stage.mapWidth, this.stage.mapHeight);
    }

    // Fog of War reveal
    const prevPct = this.fog.getExploredPercent();
    const newPct = this.fog.update(this.commander.x, this.commander.y);
    if (newPct !== prevPct) {
      this.updatePropVisibility();
    }

    // Patrol & aggro checks
    let nearbyCampId: string | null = null;
    for (const camp of this.camps) {
      for (const e of camp.enemies) {
        e.sprite.x = e.homeX + Math.cos(this.worldTime * 1.1 + e.phase) * 9;
        e.sprite.y = e.homeY + Math.sin(this.worldTime * 0.9 + e.phase) * 6;
      }

      const dist = Math.hypot(this.commander.x - camp.def.x, this.commander.y - camp.def.y);
      const inside = dist <= camp.def.aggroRadius;
      if (inside) {
        nearbyCampId = camp.def.id;
      }
      if (inside !== camp.inAggro) {
        camp.inAggro = inside;
        camp.ring.setFillStyle(0xef4444, inside ? 0.16 : 0.05);
        camp.ring.setStrokeStyle(inside ? 3 : 2, inside ? 0xfca5a5 : 0xf87171, inside ? 0.85 : 0.32);
      }
    }

    // Boss zone pulse & proximity
    const bossDist = Math.hypot(this.commander.x - this.bossZone.x, this.commander.y - this.bossZone.y);
    const inBossZone = bossDist <= this.bossZone.aggroRadius;
    this.bossZone.inZone = inBossZone;
    this.bossZone.dangerRing.setAlpha(0.65 + Math.sin(this.worldTime * 3) * 0.25);

    // Chests interaction
    this.updateChests(dtSec);

    // Shrines interaction
    this.updateShrines(dtSec);

    // Magnetic loot drops
    this.updateLootDrops(dtSec);

    // Throttled telemetry to React HUD
    this.telemetryTimer += dtSec;
    if (this.telemetryTimer >= 0.12) {
      this.telemetryTimer = 0;
      this.emitTelemetry(nearbyCampId, inBossZone);
    }
  }

  private updateChests(dtSec: number): void {
    for (const chest of this.chests) {
      if (chest.opened) continue;
      chest.lockedWarnCooldown = Math.max(0, chest.lockedWarnCooldown - dtSec);
      chest.glow.setScale(1 + Math.sin(this.worldTime * 3.2) * 0.1);

      const dist = Math.hypot(this.commander.x - chest.def.x, this.commander.y - chest.def.y);
      if (dist > 44) continue;

      if (chest.def.locked) {
        if (chest.lockedWarnCooldown <= 0) {
          chest.lockedWarnCooldown = 3.5;
          EventBus.emit('world:toast', {
            text: t('world.chest.locked'),
            tone: 'warning',
          });
        }
        continue;
      }

      chest.opened = true;
      chest.sprite.setTexture('world_chest_open');
      chest.glow.setVisible(false);

      this.runState = {
        ...this.runState,
        openedChestIds: [...this.runState.openedChestIds, chest.def.id],
      };

      // Particle burst
      const burst = this.add.particles(chest.def.x, chest.def.y, 'particle_dot', {
        speed: { min: 40, max: 130 },
        lifespan: 450,
        scale: { start: 0.9, end: 0 },
        tint: [0xfde047, 0xf59e0b, 0x38bdf8],
        quantity: 14,
        emitting: false,
      });
      burst.setDepth(50);
      burst.explode(14);
      this.time.delayedCall(500, () => burst.destroy());

      // Spawn physical ground loot drops for magnetic pickup
      this.lootDrops.push(
        new LootDrop(this, { kind: 'gold', x: chest.def.x, y: chest.def.y, amount: chest.def.gold }),
        new LootDrop(this, { kind: 'exp', x: chest.def.x, y: chest.def.y, amount: chest.def.exp }),
      );

      let rolledItem;
      if (chest.def.guaranteedItem) {
        rolledItem = rollLootDrop(
          this.stage.index,
          ITEM_TEMPLATES,
          ITEM_RARITIES,
          () => `item_${this.stage.id}_${this.nextItemId++}`,
        );
        this.lootDrops.push(
          new LootDrop(this, {
            kind: 'item',
            x: chest.def.x,
            y: chest.def.y,
            item: rolledItem,
          }),
        );
      }

      EventBus.emit('world:chestOpened', {
        chestId: chest.def.id,
        gold: chest.def.gold,
        exp: chest.def.exp,
        item: rolledItem,
      });
      EventBus.emit('world:toast', {
        text: t('world.chest.opened', { gold: chest.def.gold, exp: chest.def.exp }),
        tone: 'loot',
      });
      this.emitRunState();
    }
  }

  private updateShrines(dtSec: number): void {
    for (const shrine of this.shrines) {
      shrine.warnCooldown = Math.max(0, shrine.warnCooldown - dtSec);
      if (shrine.remainingCooldown > 0) {
        shrine.remainingCooldown = Math.max(0, shrine.remainingCooldown - dtSec);
        shrine.sprite.setAlpha(0.5);
        shrine.ring.setAlpha(0.25);

        shrine.cooldownGraphics.clear();
        const progress = 1 - shrine.remainingCooldown / shrine.def.cooldownSec;
        shrine.cooldownGraphics.lineStyle(3, 0x34d399, 0.85);
        shrine.cooldownGraphics.beginPath();
        shrine.cooldownGraphics.arc(
          shrine.def.x,
          shrine.def.y,
          28,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * progress,
          false,
        );
        shrine.cooldownGraphics.strokePath();
      } else {
        shrine.sprite.setAlpha(1);
        shrine.ring.setAlpha(0.6 + Math.sin(this.worldTime * 3) * 0.25);
        shrine.cooldownGraphics.clear();
      }

      const dist = Math.hypot(this.commander.x - shrine.def.x, this.commander.y - shrine.def.y);
      if (dist > 48) continue;

      if (shrine.remainingCooldown > 0) {
        if (shrine.warnCooldown <= 0) {
          shrine.warnCooldown = 3.0;
          EventBus.emit('world:toast', {
            text: t('world.shrine.cooling', { sec: Math.ceil(shrine.remainingCooldown) }),
            tone: 'info',
          });
        }
        continue;
      }

      shrine.remainingCooldown = shrine.def.cooldownSec;
      const healAmount = Math.round((this.commander.maxHp * shrine.def.healPct) / 100);
      this.commander.heal(healAmount);
      for (const unit of this.squad) {
        unit.heal((unit.maxHp * shrine.def.healPct) / 100);
      }

      // Expanding green pulse VFX
      const pulse = this.add
        .image(shrine.def.x, shrine.def.y, 'particle_ring')
        .setTint(0x34d399)
        .setScale(0.5)
        .setAlpha(0.95)
        .setDepth(45);
      this.tweens.add({
        targets: pulse,
        scale: 3.0,
        alpha: 0,
        duration: 600,
        ease: 'Cubic.easeOut',
        onComplete: () => pulse.destroy(),
      });

      EventBus.emit('world:shrineUsed', { shrineId: shrine.def.id, healAmount });
      EventBus.emit('world:toast', {
        text: t('world.shrine.healed', { hp: healAmount }),
        tone: 'heal',
      });
    }
  }

  private updateLootDrops(dtSec: number): void {
    const remaining: LootDrop[] = [];
    let stateDirty = false;

    for (const drop of this.lootDrops) {
      const picked = drop.update(
        dtSec,
        this.commander.x,
        this.commander.y,
        this.commander.magnetRadius,
      );

      if (!picked) {
        remaining.push(drop);
        continue;
      }

      if (drop.kind === 'gold') {
        this.runState = { ...this.runState, gold: this.runState.gold + drop.amount };
        EventBus.emit('loot:pickedUp', { gold: drop.amount, exp: 0 });
        stateDirty = true;
      } else if (drop.kind === 'exp') {
        const expRes = addRunExp(
          this.runState.runLevel,
          this.runState.runExp,
          drop.amount,
          PROGRESSION_CONFIG,
        );
        this.runState = {
          ...this.runState,
          runLevel: expRes.level,
          runExp: expRes.exp,
        };
        EventBus.emit('loot:pickedUp', { gold: 0, exp: drop.amount });
        stateDirty = true;
      } else if (drop.kind === 'item' && drop.item) {
        const tpl = ITEM_TEMPLATE_MAP[drop.item.templateId];
        const rarityInfo = ITEM_RARITIES[drop.item.rarity];
        EventBus.emit('loot:pickedUp', { gold: 0, exp: 0, item: drop.item });
        EventBus.emit('world:toast', {
          text: t('world.loot.item', {
            rarity: t(rarityInfo.nameKey),
            name: tpl ? t(tpl.nameKey) : drop.item.templateId,
          }),
          tone: 'loot',
        });
      }

      drop.destroy();
    }

    this.lootDrops = remaining;
    if (stateDirty) {
      this.emitRunState();
    }
  }

  private updatePropVisibility(): void {
    for (const camp of this.camps) {
      const explored = this.fog.isExplored(camp.def.x, camp.def.y);
      const visible = this.fog.isVisible(camp.def.x, camp.def.y);
      camp.ring.setVisible(explored);
      camp.label.setVisible(explored);
      for (const e of camp.enemies) {
        e.sprite.setVisible(explored);
        e.sprite.setAlpha(visible ? 1 : 0.45);
      }
    }

    for (const chest of this.chests) {
      chest.sprite.setVisible(this.fog.isExplored(chest.def.x, chest.def.y));
      chest.glow.setVisible(!chest.opened && this.fog.isExplored(chest.def.x, chest.def.y));
    }

    for (const shrine of this.shrines) {
      const explored = this.fog.isExplored(shrine.def.x, shrine.def.y);
      shrine.sprite.setVisible(explored);
      shrine.ring.setVisible(explored);
    }

    const bossExplored = this.fog.isExplored(this.bossZone.x, this.bossZone.y);
    this.bossZone.container.setVisible(bossExplored);
    this.bossZone.dangerRing.setVisible(bossExplored);
  }

  private emitRunState(): void {
    const synergies = calculateSynergies(this.runState.roster, UNIT_MAP, SYNERGIES);
    EventBus.emit('run:stateChanged', { runState: this.runState, synergies });
  }

  private emitTelemetry(nearbyCampId: string | null, nearbyIsBoss: boolean): void {
    EventBus.emit('exploration:telemetry', {
      commanderX: Math.round(this.commander.x),
      commanderY: Math.round(this.commander.y),
      commanderHp: this.commander.hp,
      commanderMaxHp: this.commander.maxHp,
      fogExploredPct: this.fog.getExploredPercent(),
      nearbyCampId,
      nearbyIsBoss,
      clearedChests: this.runState.openedChestIds.length,
      totalChests: this.stage.chests.length,
      totalCamps: this.stage.camps.length,
    });
  }

  private cleanup(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    this.joystick?.destroy();
    this.fog?.destroy();
    this.commander?.destroy();
    for (const unit of this.squad) {
      unit.destroy();
    }
    this.squad = [];
    for (const drop of this.lootDrops) {
      drop.destroy();
    }
    this.lootDrops = [];
  }
}
