import Phaser from 'phaser';
import { FrameGuard } from '../../core/display';
import { bestMime, type Clip, clipVerdict, isBetterClip, isNearEnd, newClip, seeMoment, tickClip } from '../../core/moments';
import type { Moment } from '../../core/types';
import { ENEMY_MAP, MOMENTS_CONFIG, STAGE_MAP, t } from '../../data';
import { EventBus } from '../EventBus';
import { audioOut, currentAudio } from './audioOut';

const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';

/** What a moment is called, on the video and next to it. */
export const momentText = ({ kind, name }: Moment): string => t(`moment.${kind}`, { name: name ?? '' });

/**
 * Films the fights of a run and keeps only the best ten seconds or so, in memory. The picture is a small copy of the
 * game with its name on it; nothing leaves the device unless the player sends it.
 */
export class MomentRecorder {
  private readonly canvas = document.createElement('canvas');
  private readonly pen = this.canvas.getContext('2d', { alpha: false });
  private readonly mime = typeof MediaRecorder === 'undefined' ? null : bestMime(MOMENTS_CONFIG.types, (type) => MediaRecorder.isTypeSupported(type));
  private stream: MediaStream | null = null;
  private ear: { node: MediaStreamAudioDestinationNode; from: GainNode } | null = null;
  private film: { recorder: MediaRecorder; clip: Clip } | null = null;
  private best: { score: number; blob: Blob; moment: Moment } | null = null;
  private wanted = true;
  private tooSlow = false;
  private guard = new FrameGuard(MOMENTS_CONFIG.minFps, 4000);
  private inFight = false;
  private paused = false;
  private sawEnd = false;
  /** How long the filming goes on after a fight. */
  private restSec = 0;
  private lastAt = 0;
  private drawnAt = 0;
  private place = '';
  /** Clips of a run that was left behind no longer count. */
  private run = 0;
  private readonly unsubscribers: Array<() => void>;

  constructor(private readonly game: Phaser.Game) {
    game.events.on(Phaser.Core.Events.POST_RENDER, this.onFrame, this);
    this.unsubscribers = [
      EventBus.on('save:updated', ({ saveState: { settings } }) => {
        this.wanted = settings.clips && !settings.saver;
        if (!this.wanted) this.drop();
      }),
      EventBus.on('game:pauseChanged', ({ paused }) => this.pause(paused)),
      EventBus.on('game:resetStage', ({ stageId }) => {
        this.drop();
        this.run += 1;
        this.best = null;
        this.inFight = false;
        this.place = t(STAGE_MAP[stageId]?.nameKey ?? '');
      }),
      EventBus.on('combat:started', () => {
        this.inFight = true;
        this.sawEnd = false;
        // What went on after the fight before is over now.
        this.finish();
        this.begin();
      }),
      EventBus.on('combat:ended', () => {
        this.inFight = false;
        this.restSec = MOMENTS_CONFIG.tailSec;
      }),
      EventBus.on('combat:status', (status) => {
        if (status.active && isNearEnd(status, MOMENTS_CONFIG)) this.filmTheEnd();
      }),
      EventBus.on('villain:status', ({ squadAlive, commanderPct }) => {
        if (squadAlive <= 1 || commanderPct <= 2 * MOMENTS_CONFIG.nearEndPct) this.filmTheEnd();
      }),
      EventBus.on('foe:defeated', ({ archetypeId }) => {
        const foe = ENEMY_MAP[archetypeId];
        this.see(foe?.role === 'boss' ? { kind: 'boss', name: t(foe.nameKey) } : { kind: 'kill' });
      }),
      EventBus.on('duo:cast', ({ duoId }) => this.see({ kind: 'duo', name: t(`duo.${duoId}.name`) })),
      EventBus.on('reaction:made', () => this.see({ kind: 'reaction' })),
      EventBus.on('moment:seen', (moment) => this.see(moment)),
      EventBus.on('run:ended', () => {
        this.inFight = false;
        this.finish();
        if (!this.film) this.tell();
      }),
    ];
  }

  destroy(): void {
    this.drop();
    this.game.events.off(Phaser.Core.Events.POST_RENDER, this.onFrame, this);
    for (const off of this.unsubscribers) off();
  }

  private see(moment: Moment): void {
    if (this.film) this.film.clip = seeMoment(this.film.clip, moment, MOMENTS_CONFIG);
  }

  private pause(paused: boolean): void {
    this.paused = paused;
    const recorder = this.film?.recorder;
    if (paused && recorder?.state === 'recording') recorder.pause();
    else if (!paused && recorder?.state === 'paused') recorder.resume();
  }

  /** A new clip for the last blows, once in every fight. */
  private filmTheEnd(): void {
    if (!this.inFight || this.sawEnd) return;
    this.sawEnd = true;
    this.finish();
    this.begin(true);
  }

  private begin(isLast = false): void {
    if (this.film || !this.wanted || this.tooSlow || !this.mime || !this.pen) return;
    const { canvas, game } = this;
    if (!this.stream) {
      canvas.width = MOMENTS_CONFIG.width;
      // Video encoders want even sizes.
      canvas.height = Math.round((MOMENTS_CONFIG.width * game.canvas.height) / game.canvas.width / 2) * 2;
      this.stream = canvas.captureStream(MOMENTS_CONFIG.fps);
    }
    try {
      this.listen();
      const recorder = new MediaRecorder(this.stream, { mimeType: this.mime, videoBitsPerSecond: MOMENTS_CONFIG.bitsPerSecond });
      recorder.start();
      this.film = { recorder, clip: newClip(isLast) };
      this.drawnAt = 0;
      if (this.paused) recorder.pause();
    } catch {
      // A device that cannot film simply has no video to show.
      this.tooSlow = true;
      this.film = null;
    }
  }

  /** The sound joins once there is any. */
  private listen(): void {
    const audio = currentAudio();
    if (this.ear || !audio || !this.stream) return;
    const from = audioOut(audio);
    const node = audio.createMediaStreamDestination();
    from.connect(node);
    this.ear = { node, from };
    for (const track of node.stream.getAudioTracks()) this.stream.addTrack(track);
  }

  private onFrame(): void {
    const now = performance.now();
    const ms = Math.min(200, now - this.lastAt);
    this.lastAt = now;
    const { film } = this;
    if (!film || this.paused) return;
    if (this.guard.push(ms)) {
      this.tooSlow = true;
      this.drop();
      return;
    }
    film.clip = tickClip(film.clip, ms / 1000);
    if (now - this.drawnAt >= 1000 / MOMENTS_CONFIG.fps - 4) {
      this.drawnAt = now;
      this.draw(film.clip);
    }
    if (!this.inFight) {
      this.restSec -= ms / 1000;
      if (this.restSec <= 0) this.finish();
      return;
    }
    const verdict = clipVerdict(film.clip, MOMENTS_CONFIG);
    if (verdict === 'go') return;
    if (verdict === 'keep') this.finish();
    else this.drop();
    this.begin();
  }

  /** Right after the game was drawn, while its picture can still be read. */
  private draw({ top }: Clip): void {
    const { pen, canvas } = this;
    if (!pen) return;
    const { width, height } = canvas;
    pen.drawImage(this.game.canvas, 0, 0, width, height);
    const write = (text: string, y: number, px: number, color: string) => {
      pen.font = `800 ${px}px ${FONT}`;
      pen.textAlign = 'center';
      pen.lineJoin = 'round';
      pen.lineWidth = px / 4;
      pen.strokeStyle = '#0b1020';
      pen.strokeText(text, width / 2, y, width - 40);
      pen.fillStyle = color;
      pen.fillText(text, width / 2, y, width - 40);
    };
    write(t('app.title'), 44, 26, '#fde68a');
    if (this.place) write(this.place, 74, 17, '#e2e8f0');
    if (top) write(momentText(top), height - 44, 30, '#ffffff');
  }

  private drop(): void {
    const { film } = this;
    this.film = null;
    if (film && film.recorder.state !== 'inactive') film.recorder.stop();
  }

  private finish(): void {
    const { film, run } = this;
    this.film = null;
    if (!film || film.recorder.state === 'inactive') return;
    const { recorder, clip } = film;
    if (clip.top && isBetterClip(clip, this.best?.score ?? null)) {
      const { score, top } = clip;
      recorder.addEventListener(
        'dataavailable',
        ({ data }) => {
          if (run !== this.run || data.size === 0 || (this.best && this.best.score > score)) return;
          this.best = { score, blob: data, moment: top };
          this.tell();
        },
        { once: true },
      );
    }
    recorder.stop();
  }

  private tell(): void {
    if (this.best) EventBus.emit('clip:ready', { blob: this.best.blob, text: momentText(this.best.moment) });
  }
}
