import Phaser from 'phaser';
import { isGone, isJointWin, NO_MATE, type CoopMate } from '../../core/coop';
import type { CoopRun } from '../../core/types';
import { COMMANDERS, COOP_CONFIG, t, UNIT_MAP, VFX_CONFIG } from '../../data';
import { commanderOf } from '../../core/commanders';
import type { AutoUnit } from '../entities/AutoUnit';
import { getStarSpriteSize } from '../entities/AutoUnit';
import { CharacterRig } from '../entities/CharacterRig';
import type { Commander } from '../entities/Commander';
import type { Enemy } from '../entities/Enemy';
import { EventBus } from '../EventBus';
import { TEXT_RESOLUTION } from '../renderScale';

const MATE_ALPHA = 0.72;
/** Share of the way to the newest place covered in a second, for smooth steps between the news. */
const CATCH_UP = 9;
const BOSS_SLACK = 14;
const BAR_WIDTH = 44;

/** The rig moves its own view, so its place on the map is that of the box around it. */
interface Figure {
  rig: CharacterRig;
  box: Phaser.GameObjects.Container;
}

interface CoopWorld {
  commander: Commander;
  squad: () => readonly AutoUnit[];
  boss: () => Enemy | null;
  isFighting: () => boolean;
  /** The last blow was the friend's. */
  finishBoss: () => void;
}

/** Shows the friend and shares the wounds of the boss with them. */
export class CoopSystem {
  private mate: CoopMate = NO_MATE;
  private mine = 0;
  private bossHp: number;
  private sentAt = 0;
  private count = 0;
  private wasGone = false;
  private readonly leader: Figure;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly sign: Phaser.GameObjects.Container;
  private readonly heroes: Figure[];
  private readonly fallen = new Set<number>();
  private readonly off: () => void;

  constructor(
    scene: Phaser.Scene,
    private readonly run: CoopRun,
    private readonly world: CoopWorld,
  ) {
    this.bossHp = run.hp;
    const figure = (rig: CharacterRig): Figure => ({ rig, box: scene.add.container(0, 0, [rig.view]).setDepth(30).setAlpha(MATE_ALPHA).setVisible(false) });
    this.leader = figure(new CharacterRig(scene, commanderOf(run.mate.commander, COMMANDERS).textureKey, VFX_CONFIG.sprites.commander));
    this.heroes = run.mate.army.map(({ id, star }) => figure(new CharacterRig(scene, UNIT_MAP[id]!.visual.textureKey, getStarSpriteSize(star), star)));
    const name = scene.add
      .text(0, -52, t('coop.mate'), { fontFamily: 'Be Vietnam Pro, sans-serif', fontSize: '11px', fontStyle: 'bold', color: '#7dd3fc', stroke: '#0b101d', strokeThickness: 3, resolution: TEXT_RESOLUTION })
      .setOrigin(0.5);
    const back = scene.add.rectangle(0, -40, BAR_WIDTH + 2, 6, 0x0f172a, 0.9);
    this.bar = scene.add.rectangle(-BAR_WIDTH / 2, -40, BAR_WIDTH, 4, 0x38bdf8).setOrigin(0, 0.5);
    this.sign = scene.add.container(0, 0, [name, back, this.bar]).setDepth(36);
    this.sign.setVisible(false);
    this.off = EventBus.on('coop:heard', ({ mate }) => {
      this.mate = mate;
    });
  }

  get dealt(): number {
    return this.mine;
  }

  update(dtSec: number): void {
    this.shareWounds();
    this.follow(dtSec);
    const now = performance.now();
    if (now - this.sentAt >= COOP_CONFIG.pulseMs) this.tell(false);
    const gone = isGone(this.mate, Date.now(), COOP_CONFIG);
    if (gone && !this.wasGone) EventBus.emit('world:toast', { text: t('coop.gone'), tone: 'warning' });
    this.wasGone = gone;
  }

  /** How this side is doing. */
  tell(done: boolean): void {
    this.sentAt = performance.now();
    this.count += 1;
    const { commander, squad, boss } = this.world;
    const foe = boss();
    EventBus.emit('coop:pulse', {
      kind: 'pulse',
      n: this.count,
      x: Math.round(commander.x),
      y: Math.round(commander.y),
      hpPct: Math.round((100 * commander.hp) / commander.maxHp),
      dealt: Math.round(this.mine),
      boss: [Math.round(foe?.x ?? 0), Math.round(foe?.y ?? 0)],
      units: squad().map(({ x, y, alive }) => [Math.round(x), Math.round(y), alive ? 1 : 0]),
      done,
    });
  }

  /** Counts the blows of this side and takes off what the friend has done. */
  shareWounds(): void {
    const boss = this.world.boss();
    if (!boss) return;
    this.mine += Math.max(0, this.bossHp - boss.hp);
    const theirs = this.mate.pulse?.dealt ?? 0;
    if (boss.alive) {
      if (isJointWin(this.mine, theirs, this.run.hp) && this.world.isFighting()) this.world.finishBoss();
      else boss.setHp(Math.max(1, this.run.hp - this.mine - theirs));
    }
    this.bossHp = boss.hp;
  }

  private follow(dtSec: number): void {
    const { pulse } = this.mate;
    if (!pulse) return;
    const step = Math.min(1, dtSec * CATCH_UP);
    const place = ({ box }: Figure, x: number, y: number) => {
      if (!box.visible) box.setVisible(true).setPosition(x, y);
      box.setPosition(box.x + (x - box.x) * step, box.y + (y - box.y) * step);
    };
    place(this.leader, pulse.x, pulse.y);
    this.sign.setVisible(true).setPosition(this.leader.box.x, this.leader.box.y);
    this.bar.width = (BAR_WIDTH * Math.max(0, Math.min(100, pulse.hpPct))) / 100;
    this.fall(this.leader, -1, pulse.hpPct > 0);
    this.heroes.forEach((hero, i) => {
      const at = pulse.units[i];
      if (!at) return;
      place(hero, at[0], at[1]);
      this.fall(hero, i, at[2] === 1);
    });
    const boss = this.world.boss();
    if (this.run.side === 'host' || !boss?.alive || !this.world.isFighting() || pulse.done || isGone(this.mate, Date.now(), COOP_CONFIG)) return;
    const [x, y] = pulse.boss;
    if (Math.hypot(x - boss.x, y - boss.y) < BOSS_SLACK) return;
    boss.container.setPosition(boss.x + (x - boss.x) * step, boss.y + (y - boss.y) * step);
  }

  private fall({ rig, box }: Figure, index: number, stands: boolean): void {
    if (stands || this.fallen.has(index)) return;
    this.fallen.add(index);
    rig.play('fall');
    box.setAlpha(MATE_ALPHA / 2);
  }

  destroy(): void {
    this.off();
  }
}
