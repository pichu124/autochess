import Phaser from 'phaser';
import { aimOf, bossMult, isGone, isJointWin, NO_MATE, NOT_DOWN, stepDown, whenFalling, type CoopMate, type DownState } from '../../core/coop';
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
const CALM = '#7dd3fc';
const ALARM = '#fb7185';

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
  private fightSec = 0;
  private down: DownState = NOT_DOWN;
  /** How long this side has stood next to the fallen friend; only to show it. */
  private helpingSec = 0;
  private aim: CoopRun['side'] | undefined;
  private readonly leader: Figure;
  private readonly bar: Phaser.GameObjects.Rectangle;
  private readonly name: Phaser.GameObjects.Text;
  /** Around whoever lies on the ground: stand in here to help. */
  private readonly helpRing: Phaser.GameObjects.Arc;
  private readonly waiting: Phaser.GameObjects.Text;
  private readonly mark: Phaser.GameObjects.Text;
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
    const write = (text: string, color: string, fontSize: string) =>
      scene.add
        .text(0, -52, text, { fontFamily: 'Be Vietnam Pro, sans-serif', fontSize, fontStyle: 'bold', align: 'center', color, stroke: '#0b101d', strokeThickness: 3, resolution: TEXT_RESOLUTION })
        .setOrigin(0.5);
    this.name = write(t('coop.mate'), CALM, '11px');
    this.waiting = write('', ALARM, '13px').setDepth(37).setVisible(false);
    this.mark = write(`▼\n${t('coop.aimed')}`, ALARM, '11px').setDepth(37).setVisible(false);
    this.helpRing = scene.add.circle(0, 0, COOP_CONFIG.reach, 0xfb7185, 0.12).setStrokeStyle(3, 0xfb7185, 0.8).setDepth(12).setVisible(false);
    const back = scene.add.rectangle(0, -40, BAR_WIDTH + 2, 6, 0x0f172a, 0.9);
    this.bar = scene.add.rectangle(-BAR_WIDTH / 2, -40, BAR_WIDTH, 4, 0x38bdf8).setOrigin(0, 0.5);
    this.sign = scene.add.container(0, 0, [this.name, back, this.bar]).setDepth(36);
    this.sign.setVisible(false);
    this.off = EventBus.on('coop:heard', ({ mate }) => {
      this.mate = mate;
    });
  }

  get dealt(): number {
    return this.mine;
  }

  update(dtSec: number): void {
    if (this.world.isFighting()) this.fightSec += dtSec;
    this.shareWounds();
    this.follow(dtSec);
    this.chooseAim();
    this.waitForHelp(dtSec);
    this.helpFriend(dtSec);
    const now = performance.now();
    if (now - this.sentAt >= COOP_CONFIG.pulseMs) this.tell(false);
    // On the way to the boss a slow phone may still be loading.
    const gone = this.world.isFighting() && isGone(this.mate, Date.now(), COOP_CONFIG);
    if (gone !== this.wasGone) EventBus.emit('world:toast', { text: t(gone ? 'coop.gone' : 'coop.back'), tone: gone ? 'warning' : 'loot' });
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
      ...(this.run.side === 'host' && this.aim && { aim: this.aim }),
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

  private get hasFriend(): boolean {
    const { pulse } = this.mate;
    return pulse !== null && !pulse.done && !isGone(this.mate, Date.now(), COOP_CONFIG);
  }

  /** Somebody who is only cut off may be back in time. */
  private get hasHope(): boolean {
    const { pulse } = this.mate;
    return pulse !== null && !pulse.done && pulse.hpPct > 0;
  }

  private get friendStands(): boolean {
    return this.hasFriend && this.mate.pulse!.hpPct > 0;
  }

  private nearFriend(): boolean {
    const { x, y } = this.leader.box;
    return Math.hypot(this.world.commander.x - x, this.world.commander.y - y) <= COOP_CONFIG.reach;
  }

  /** The host's phone says whom the boss is after; the guest's follows. */
  private chooseAim(): void {
    const { commander, boss, isFighting } = this.world;
    const foe = boss();
    if (!foe?.alive || !isFighting()) return void this.mark.setVisible(false);
    const { side } = this.run;
    const aim = side === 'host' ? aimOf(this.fightSec, { host: commander.alive, guest: this.friendStands }, COOP_CONFIG) : this.hasFriend ? this.mate.pulse!.aim : side;
    if (aim !== this.aim) {
      this.aim = aim;
      foe.setMight(bossMult(side, aim, COOP_CONFIG));
      if (aim === side && this.friendStands) foe.callOut(t('coop.aimed.you'), ALARM);
    }
    const spot = aim === side ? commander : this.leader.box;
    this.mark.setVisible(aim !== undefined && this.friendStands && commander.alive).setPosition(spot.x, spot.y - 76);
  }

  /** Whether the fight goes on although the Commander of this side is down. */
  mayRise(): boolean {
    if (this.down.leftSec === null) {
      const down = whenFalling(this.down, this.hasHope, COOP_CONFIG);
      if (!down) return false;
      this.down = down;
      EventBus.emit('world:toast', { text: t('coop.down'), tone: 'warning' });
      this.tell(false);
    }
    return this.down.leftSec! > 0 && this.hasHope;
  }

  private waitForHelp(dtSec: number): void {
    const { commander } = this.world;
    const isDown = this.down.leftSec !== null && !commander.alive;
    this.waiting.setVisible(isDown);
    if (!isDown) return;
    this.down = stepDown(this.down, dtSec, this.friendStands && this.nearFriend(), COOP_CONFIG);
    this.waiting.setPosition(commander.x, commander.y - 62).setText(t(this.down.helpedSec > 0 ? 'coop.down.helped' : 'coop.down.wait', { sec: Math.ceil(this.down.leftSec ?? 0) }));
    if (!this.down.isUp) return;
    commander.rise(COOP_CONFIG.upPct);
    this.waiting.setVisible(false);
    EventBus.emit('world:toast', { text: t('coop.up'), tone: 'loot' });
    this.tell(false);
  }

  private helpFriend(dtSec: number): void {
    const { commander, isFighting } = this.world;
    const isNeeded = this.hasFriend && !this.friendStands && commander.alive && isFighting();
    this.helpRing.setVisible(isNeeded).setPosition(this.leader.box.x, this.leader.box.y);
    this.name.setText(t(isNeeded ? 'coop.help' : 'coop.mate')).setColor(isNeeded ? ALARM : CALM);
    this.helpingSec = isNeeded && this.nearFriend() ? this.helpingSec + dtSec : 0;
    if (isNeeded) this.bar.width = BAR_WIDTH * Math.min(1, this.helpingSec / COOP_CONFIG.helpSec);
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
    if (stands === !this.fallen.has(index)) return;
    if (stands) {
      this.fallen.delete(index);
      rig.play('cheer');
      return void box.setAlpha(MATE_ALPHA);
    }
    this.fallen.add(index);
    rig.play('fall');
    box.setAlpha(MATE_ALPHA / 2);
  }

  destroy(): void {
    this.off();
  }
}
