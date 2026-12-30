import Phaser from 'phaser';
import { fleeStep, type Runner } from '../../core/surprises';
import { SURPRISE_CONFIG } from '../../data';

const ABOVE_FOG = 61;
const SIZE = 40;
const GOLD = 0xfde047;

export interface RunnerHost {
  scene: Phaser.Scene;
  room: { width: number; height: number; margin: number };
  zones: () => Array<{ x: number; y: number; radius: number }>;
  coin: (x: number, y: number) => void;
  caught: (x: number, y: number) => void;
  gone: (x: number, y: number) => void;
}

/** A chest on the run: it loses coins on the way and is gone after a while. */
export class RunnerSystem {
  private readonly host: RunnerHost;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly body: Phaser.GameObjects.Image;
  private at: Runner;
  private sec = 0;
  private coinIn: number;

  constructor(host: RunnerHost, from: { x: number; y: number }) {
    const { scene, room, zones } = host;
    const { startPx, coinEverySec } = SURPRISE_CONFIG.runner;
    this.host = host;
    this.coinIn = coinEverySec;
    // Walks to its starting place as if it were chased there.
    this.at = { ...from, angle: Math.random() * Math.PI * 2 };
    for (let walked = 0; walked < startPx; walked += 10) this.at = fleeStep(this.at, from, zones(), room, 10, 1);
    this.glow = scene.add.image(0, 0, 'fx_glow').setDisplaySize(110, 110).setTint(GOLD).setBlendMode(Phaser.BlendModes.ADD).setDepth(ABOVE_FOG);
    this.body = scene.add.image(0, 0, 'world_chest_closed').setOrigin(0.5, 0.9).setDepth(ABOVE_FOG + 0.1);
    this.draw();
  }

  /** False once it is caught or gone. */
  update(dtSec: number, hunter: { x: number; y: number }): boolean {
    const { runner } = SURPRISE_CONFIG;
    this.sec += dtSec;
    this.at = fleeStep(this.at, hunter, this.host.zones(), this.host.room, runner.speed, dtSec);
    const { x, y } = this.at;
    if (Math.hypot(x - hunter.x, y - hunter.y) < runner.catchPx) {
      this.host.caught(x, y);
      this.destroy();
      return false;
    }
    if (this.sec >= runner.sec) {
      this.host.gone(x, y);
      this.destroy();
      return false;
    }
    this.coinIn -= dtSec;
    if (this.coinIn <= 0) {
      this.coinIn += runner.coinEverySec;
      this.host.coin(x, y);
    }
    this.draw();
    return true;
  }

  private draw(): void {
    const hop = Math.abs(Math.sin(this.sec * 11));
    const { x, y, angle } = this.at;
    const fades = Math.min(1, (SURPRISE_CONFIG.runner.sec - this.sec) / 2);
    this.body
      .setPosition(x, y - hop * 16)
      .setDisplaySize(SIZE * (1.12 - hop * 0.16), SIZE * (0.88 + hop * 0.2))
      .setRotation(Math.cos(angle) * 0.18)
      .setAlpha(0.35 + fades * 0.65);
    this.glow.setPosition(x, y - 14).setAlpha(fades * (0.4 + hop * 0.2));
  }

  destroy(): void {
    this.body.destroy();
    this.glow.destroy();
  }
}
