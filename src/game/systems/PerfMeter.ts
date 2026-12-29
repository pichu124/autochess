import Phaser from 'phaser';
import { type PerfFrame, summarizePerf } from '../../core/perf';
import { EventBus } from '../EventBus';

const MEASURE_MS = 30000;
const TELL_EVERY_MS = 1000;

/** Watches the frames for half a minute of play when asked to. */
export class PerfMeter {
  private log: PerfFrame[] | null = null;
  private lastAt = 0;
  private stepAt = 0;
  private drawAt = 0;
  private logicMs = 0;
  private elapsedMs = 0;
  private toldMs = 0;
  private inFight = false;
  private readonly unsubscribers: Array<() => void>;

  constructor(
    private readonly game: Phaser.Game,
    private readonly now: () => number = () => performance.now(),
  ) {
    const { events } = game;
    events.on(Phaser.Core.Events.PRE_STEP, this.onStep, this);
    events.on(Phaser.Core.Events.PRE_RENDER, this.onDraw, this);
    events.on(Phaser.Core.Events.POST_RENDER, this.onDone, this);
    this.unsubscribers = [
      EventBus.on('perf:start', () => this.begin()),
      EventBus.on('combat:started', () => (this.inFight = true)),
      EventBus.on('combat:ended', () => (this.inFight = false)),
      EventBus.on('game:resetStage', () => (this.inFight = false)),
    ];
  }

  destroy(): void {
    const { events } = this.game;
    events.off(Phaser.Core.Events.PRE_STEP, this.onStep, this);
    events.off(Phaser.Core.Events.PRE_RENDER, this.onDraw, this);
    events.off(Phaser.Core.Events.POST_RENDER, this.onDone, this);
    for (const unsubscribe of this.unsubscribers) unsubscribe();
  }

  private begin(): void {
    this.log = [];
    this.lastAt = 0;
    this.elapsedMs = 0;
    this.toldMs = 0;
    EventBus.emit('perf:progress', { secondsLeft: MEASURE_MS / 1000 });
  }

  private onStep(): void {
    this.stepAt = this.now();
  }

  private onDraw(): void {
    this.drawAt = this.now();
    this.logicMs = this.drawAt - this.stepAt;
  }

  private onDone(): void {
    if (!this.log) return;
    const ms = this.lastAt > 0 ? this.stepAt - this.lastAt : 0;
    this.lastAt = this.stepAt;
    if (ms === 0) return;
    this.log.push({ ms, logicMs: this.logicMs, drawMs: this.now() - this.drawAt, inFight: this.inFight });
    this.elapsedMs += ms;
    if (this.elapsedMs >= MEASURE_MS) {
      const report = summarizePerf(this.log);
      this.log = null;
      EventBus.emit('perf:done', { report, device: this.describe() });
    } else if (this.elapsedMs - this.toldMs >= TELL_EVERY_MS) {
      this.toldMs = this.elapsedMs;
      EventBus.emit('perf:progress', { secondsLeft: Math.ceil((MEASURE_MS - this.elapsedMs) / 1000) });
    }
  }

  /** Screen, picture size and graphics chip, for whoever looks into it. */
  private describe(): string {
    const { canvas, renderer } = this.game;
    let chip = 'canvas';
    if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer) {
      const info = renderer.gl.getExtension('WEBGL_debug_renderer_info');
      chip = String(renderer.gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : renderer.gl.RENDERER));
    }
    return `${window.innerWidth}×${window.innerHeight} @${Math.round(window.devicePixelRatio * 100) / 100} · ${canvas.width}×${canvas.height} · ${chip}`;
  }
}
