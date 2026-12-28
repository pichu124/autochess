import type Phaser from 'phaser';
import { earlyGold, repairGate, waveWon } from '../../core/siege';
import type { SiegeConfig, SiegeProgress, StageDefinition } from '../../core/types';
import { t } from '../../data';
import { EventBus } from '../EventBus';
import { Gate } from '../entities/Gate';

const STATUS_SEC = 0.25;
const WARN_AT_SEC = 8;
/** The player is told once the gate drops below this. */
const LOW_GATE_PCT = 35;

export interface SiegeHost {
  scene: Phaser.Scene;
  progress: () => SiegeProgress;
  /** Stores where the siege stands, and what is left in the purse if that changed. */
  store: (siege: SiegeProgress, gold?: number) => void;
  gold: () => number;
  /** Waves beaten so far. */
  beaten: () => number;
  isFighting: () => boolean;
  /** The next wave, or the boss after the last one. */
  startWave: () => void;
}

/** Keeps the time between waves, and the gate, in a stage that has to be defended. */
export class SiegeDirector {
  readonly gate: Gate;
  private statusIn = 0;
  private warnedLow = false;

  constructor(
    private readonly host: SiegeHost,
    private readonly stage: StageDefinition,
    private readonly config: SiegeConfig,
    gateHp: number,
  ) {
    const { x, y } = config.gate;
    this.gate = new Gate(host.scene, x, y, gateHp, host.progress().gatePct);
  }

  private get nextName(): string {
    const wave = this.host.beaten() + 1;
    const total = this.stage.camps.length;
    return wave > total ? t('siege.boss') : t('siege.wave', { wave, total });
  }

  update(dtSec: number): void {
    if (this.host.isFighting()) {
      this.watchGate();
    } else {
      const { restSec, gatePct } = this.host.progress();
      const left = Math.max(0, restSec - dtSec);
      this.host.store({ gatePct, restSec: left });
      if (restSec > WARN_AT_SEC && left <= WARN_AT_SEC) EventBus.emit('world:toast', { text: t('siege.soon'), tone: 'warning' });
      if (left === 0) this.start();
    }
    this.statusIn -= dtSec;
    if (this.statusIn <= 0) this.emitStatus();
  }

  callWave(): void {
    if (this.host.isFighting()) return;
    const progress = this.host.progress();
    const bonus = earlyGold(progress, this.config);
    this.host.store({ ...progress, restSec: 0 }, this.host.gold() + bonus);
    this.start();
  }

  repair(): void {
    if (this.host.isFighting()) return;
    const repaired = repairGate(this.host.progress(), this.host.gold(), this.config);
    if (!repaired) return;
    this.host.store(repaired.siege, repaired.gold);
    this.gate.setPct(repaired.siege.gatePct);
    EventBus.emit('sfx:play', { id: 'coin' });
    this.emitStatus();
  }

  waveWon(): void {
    const siege = waveWon({ gatePct: this.gate.pct, restSec: 0 }, this.config);
    this.host.store(siege);
    this.gate.setPct(siege.gatePct);
    this.warnedLow = false;
    EventBus.emit('world:toast', { text: t('siege.won', { pct: this.config.mendPct }), tone: 'heal' });
    this.emitStatus();
  }

  private start(): void {
    EventBus.emit('world:toast', { text: t('siege.start', { name: this.nextName }), tone: 'warning' });
    this.host.startWave();
    this.emitStatus();
  }

  private watchGate(): void {
    if (this.warnedLow || this.gate.pct >= LOW_GATE_PCT) return;
    this.warnedLow = true;
    EventBus.emit('world:toast', { text: t('siege.hit'), tone: 'warning' });
  }

  private emitStatus(): void {
    this.statusIn = STATUS_SEC;
    EventBus.emit('siege:status', {
      wave: this.host.beaten() + 1,
      waves: this.stage.camps.length,
      restSec: this.host.isFighting() ? null : this.host.progress().restSec,
      gatePct: this.gate.pct,
    });
  }
}
