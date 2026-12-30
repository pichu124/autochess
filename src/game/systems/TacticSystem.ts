import Phaser from 'phaser';
import { hiddenIn, tacticDamage } from '../../core/tactics';
import type { TacticKind, TacticSpot } from '../../core/types';
import { TACTICS_CONFIG, t } from '../../data';
import { EventBus } from '../EventBus';
import { sfx } from '../sfx';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import type { AoETelegraphSystem } from './AoETelegraphSystem';
import type { VfxSystem } from './VfxSystem';

const { keg: KEG, thicket: THICKET, tower: TOWER, tipReach } = TACTICS_CONFIG;
const LOOKS: Record<TacticKind, { key: string; size: number; color: number }> = {
  keg: { key: 'tactic_keg', size: 50, color: 0xff7a45 },
  thicket: { key: 'tactic_thicket', size: 118, color: 0x4ade80 },
  tower: { key: 'tactic_tower', size: 98, color: 0x67e8f9 },
};
const DEPTH = 24;

interface Thing {
  spot: TacticSpot;
  image: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  /** Kegs that went off, towers that were taken. */
  used: boolean;
  /** Seconds spent taking the tower or lying in wait. */
  progress: number;
  /** Seconds to the next shot of a tower. */
  shotIn: number;
}

export interface TacticHost {
  scene: Phaser.Scene;
  vfx: VfxSystem;
  telegraphs: AoETelegraphSystem;
  commander: () => Commander;
  /** Enemies that take part in the fight now. */
  foes: () => Enemy[];
  isFighting: () => boolean;
  isExplored: (x: number, y: number) => boolean;
  /** Damage in the Commander's name. */
  strike: (enemy: Enemy, damage: number) => void;
  /** The Commander jumps out of hiding: the fight begins with the enemy off guard. */
  ambush: (campId: string) => void;
  store: (usedIds: string[]) => void;
  /** Sets the ground on fire. */
  ignite: (x: number, y: number, radius: number) => void;
}

/** Powder kegs, hiding places and old towers. */
export class TacticSystem {
  private readonly things: Thing[];
  private shots: Projectile[] = [];
  private readonly told = new Set<TacticKind>();
  private readonly bar: Phaser.GameObjects.Graphics;

  constructor(
    private readonly host: TacticHost,
    private readonly spots: readonly TacticSpot[],
    used: readonly string[],
  ) {
    this.things = spots.map((spot) => {
      const { key, size, color } = LOOKS[spot.kind];
      const radius = { keg: KEG.reach, thicket: THICKET.radius, tower: TOWER.reach }[spot.kind];
      const thing: Thing = {
        spot,
        ring: host.scene.add.circle(spot.x, spot.y, radius, color, 0.08).setDepth(9).setStrokeStyle(2, color, 0.45),
        // They stand on their spot.
        image: host.scene.add.image(spot.x, spot.y + size * 0.16, key).setOrigin(0.5, 0.72).setDisplaySize(size, size).setDepth(DEPTH),
        used: false,
        progress: 0,
        shotIn: 0,
      };
      return thing;
    });
    for (const thing of this.things) if (used.includes(thing.spot.id)) this.showUsed(thing);
    this.bar = host.scene.add.graphics().setDepth(60);
    this.showExplored();
  }

  private showUsed(thing: Thing): void {
    thing.used = true;
    if (thing.spot.kind === 'keg') {
      thing.image.setVisible(false);
      thing.ring.setVisible(false);
    } else thing.image.setTexture('tactic_tower_lit').setDisplaySize(LOOKS.tower.size, LOOKS.tower.size);
  }

  private use(thing: Thing): void {
    this.showUsed(thing);
    this.host.store(this.things.filter(({ used }) => used).map(({ spot }) => spot.id));
  }

  /** Between the waves of a siege someone brings new powder. */
  restock(): void {
    for (const thing of this.things) {
      if (thing.spot.kind !== 'keg') continue;
      thing.used = false;
      thing.image.setVisible(true);
      thing.ring.setVisible(true);
    }
  }

  showExplored(): void {
    for (const { spot, image, ring, used } of this.things) {
      const seen = this.host.isExplored(spot.x, spot.y) && !(used && spot.kind === 'keg');
      image.setVisible(seen);
      ring.setVisible(seen);
    }
  }

  /** True while the Commander hides from this camp. */
  hides(campId: string): boolean {
    return hiddenIn(this.host.commander(), campId, this.spots, TACTICS_CONFIG) !== null;
  }

  /** A blast sets off the kegs it reaches. */
  blast(x: number, y: number, radius: number): void {
    for (const thing of this.things) {
      if (thing.spot.kind === 'keg' && Math.hypot(thing.spot.x - x, thing.spot.y - y) <= radius + 20) this.light(thing, KEG.chainFuseSec);
    }
  }

  private light(thing: Thing, fuseSec: number): void {
    if (thing.used) return;
    this.use(thing);
    const { x, y } = thing.spot;
    // It still stands there until it goes off.
    thing.image.setVisible(true);
    this.host.vfx.burst(x, y - 30, [0xffe08a, 0xff7a45], 8, { speed: 90, lifeMs: 420 });
    this.host.telegraphs.spawnEnemyTelegraph({
      x,
      y,
      radius: KEG.radius,
      durationSec: fuseSec,
      onDetonate: () => {
        thing.image.setVisible(false);
        const { vfx, commander } = this.host;
        vfx.slamImpact(x, y, KEG.radius);
        vfx.puff(x, y, KEG.radius * 2.1, 0xff7a45, 460);
        vfx.burst(x, y, [0xffe08a, 0xff7a45, 0xef4444], 16, { speed: 260, lifeMs: 460 });
        sfx('boom');
        EventBus.emit('fx:shake', { strength: 'medium' });
        for (const enemy of this.host.foes()) {
          if (Math.hypot(enemy.x - x, enemy.y - y) <= KEG.radius + enemy.archetype.radius * 0.5) this.host.strike(enemy, tacticDamage(enemy, KEG));
        }
        if (Math.hypot(commander().x - x, commander().y - y) <= KEG.radius) commander().payHp(KEG.commanderPct);
        this.blast(x, y, KEG.radius);
        this.host.ignite(x, y, KEG.radius * 0.8);
      },
    });
  }

  update(dtSec: number): void {
    const commander = this.host.commander();
    const fighting = this.host.isFighting();
    this.bar.clear();
    for (const thing of this.things) {
      const { spot } = thing;
      const away = Math.hypot(commander.x - spot.x, commander.y - spot.y);
      if (away < tipReach && !this.told.has(spot.kind) && !thing.used) {
        this.told.add(spot.kind);
        EventBus.emit('world:toast', { text: t(`tactic.${spot.kind}.tip`), tone: 'info' });
      }
      if (spot.kind === 'keg' && fighting && away <= KEG.reach) this.light(thing, KEG.fuseSec);
      if (spot.kind === 'thicket') this.lieInWait(thing, away <= THICKET.radius && !fighting, dtSec);
      if (spot.kind === 'tower') this.runTower(thing, away <= TOWER.reach, fighting, dtSec);
    }
    this.shots = this.shots.filter((shot) => {
      const isDone = shot.update(dtSec);
      if (isDone) shot.destroy();
      return !isDone;
    });
  }

  private showProgress({ spot }: Thing, share: number): void {
    const { color } = LOOKS[spot.kind];
    this.bar.lineStyle(5, 0x0f172a, 0.8).strokeCircle(spot.x, spot.y - 12, 34);
    this.bar.lineStyle(5, color, 1).beginPath();
    this.bar.arc(spot.x, spot.y - 12, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, share)).strokePath();
  }

  private lieInWait(thing: Thing, isInside: boolean, dtSec: number): void {
    thing.image.setAlpha(isInside ? 0.6 : 1).setDepth(isInside ? 40 : DEPTH);
    if (!isInside || thing.used) {
      thing.progress = 0;
      return;
    }
    thing.progress += dtSec;
    this.showProgress(thing, thing.progress / THICKET.waitSec);
    if (thing.progress < THICKET.waitSec) return;
    thing.progress = 0;
    this.host.ambush(thing.spot.campId);
  }

  private runTower(thing: Thing, isNear: boolean, fighting: boolean, dtSec: number): void {
    const { spot } = thing;
    if (!thing.used) {
      thing.progress = isNear ? thing.progress + dtSec : 0;
      if (isNear) this.showProgress(thing, thing.progress / TOWER.captureSec);
      if (thing.progress < TOWER.captureSec) return;
      this.use(thing);
      this.host.vfx.ring(spot.x, spot.y, 90, LOOKS.tower.color, 520);
      this.host.vfx.rise(spot.x, spot.y - 20, 34, [0x67e8f9, 0xffffff], 14);
      sfx('order');
      EventBus.emit('world:toast', { text: t('tactic.tower.taken'), tone: 'heal' });
      return;
    }
    thing.shotIn -= dtSec;
    if (!fighting || thing.shotIn > 0) return;
    const target = this.host
      .foes()
      .map((enemy) => ({ enemy, away: Math.hypot(enemy.x - spot.x, enemy.y - spot.y) }))
      .filter(({ away }) => away <= TOWER.range)
      .sort((a, b) => a.away - b.away)[0]?.enemy;
    if (!target) return;
    thing.shotIn = TOWER.everySec;
    this.shots.push(
      new Projectile(this.host.scene, this.host.vfx, {
        startX: spot.x,
        startY: spot.y - 62,
        target,
        color: LOOKS.tower.color,
        speed: 560,
        radius: 6,
        onHit: () => {
          if (target.alive) this.host.strike(target, tacticDamage(target, TOWER));
        },
      }),
    );
  }
}
