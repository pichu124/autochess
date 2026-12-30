import Phaser from 'phaser';
import { lanternLook, orbLook, Trail } from '../../core/diegetic';
import type { ActiveSkillDefinition } from '../../core/types';
import { DIEGETIC_CONFIG } from '../../data';
import type { Commander } from '../entities/Commander';
import { look } from '../look';
import { hexColor } from './VfxSystem';

const { lantern: LANTERN, orbs: ORBS, wagon: WAGON } = DIEGETIC_CONFIG;
const LANTERN_KEY = 'hud_lantern';
const FLAME_KEY = 'hud_lantern_light';
const ORB_KEY = 'hud_orb';
const BEHIND = 34.5;
const FRONT = 35.5;

function drawTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(LANTERN_KEY)) return;
  const make = (key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
    const texture = scene.textures.createCanvas(key, width, height)!;
    paint(texture.getContext());
    texture.refresh();
  };
  make(LANTERN_KEY, 48, 72, (ctx) => {
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(24, 15, 9, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#7a4a21';
    const box = (x: number, y: number, w: number, h: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();
    };
    box(9, 15, 30, 10);
    box(9, 57, 30, 10);
    ctx.beginPath();
    ctx.moveTo(12, 25);
    ctx.lineTo(12, 57);
    ctx.moveTo(36, 25);
    ctx.lineTo(36, 57);
    ctx.stroke();
  });
  make(FLAME_KEY, 48, 72, (ctx) => {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(13, 25, 22, 32);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(24, 43, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  make(ORB_KEY, 48, 48, (ctx) => {
    const shade = ctx.createRadialGradient(18, 16, 2, 24, 24, 20);
    shade.addColorStop(0, '#ffffff');
    shade.addColorStop(0.45, '#d9d9d9');
    shade.addColorStop(1, '#8c8c8c');
    ctx.fillStyle = shade;
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(24, 24, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}

interface Orb {
  skill: ActiveSkillDefinition;
  ball: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  wasReady: boolean;
}

export interface DiegeticHost {
  scene: Phaser.Scene;
  commander: Commander;
  skills: readonly ActiveSkillDefinition[];
  /** Seconds left and seconds in all. */
  cooldown: (skill: ActiveSkillDefinition) => { left: number; total: number };
  onReady: (x: number, y: number, color: number) => void;
  hasShop: boolean;
}

/** What the numbers of the screen say, told by things in the world: a lantern, orbs and a merchant's wagon. */
export class DiegeticSystem {
  private readonly host: DiegeticHost;
  private readonly lantern: Phaser.GameObjects.Image;
  private readonly flame: Phaser.GameObjects.Image;
  private readonly light: Phaser.GameObjects.Image;
  private readonly orbs: Orb[];
  private readonly wagon: Phaser.GameObjects.Image | null;
  private readonly trail: Trail;
  private time = 0;

  constructor(host: DiegeticHost) {
    const { scene, commander, skills, hasShop } = host;
    this.host = host;
    drawTextures(scene);
    const { x, y } = commander;
    this.light = scene.add.image(x, y, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(BEHIND - 0.2);
    this.flame = scene.add.image(x, y, FLAME_KEY).setDisplaySize(20, 30).setDepth(FRONT);
    this.lantern = scene.add.image(x, y, LANTERN_KEY).setDisplaySize(20, 30).setDepth(FRONT + 0.05);
    this.orbs = skills.map((skill) => ({
      skill,
      glow: scene.add.image(x, y, 'fx_glow').setTint(hexColor(skill.color)).setBlendMode(Phaser.BlendModes.ADD),
      ball: scene.add.image(x, y, ORB_KEY).setTint(hexColor(skill.color)),
      wasReady: true,
    }));
    this.trail = new Trail({ x, y: y + WAGON.gapPx }, WAGON.gapPx, WAGON.stepPx);
    this.wagon = hasShop ? scene.add.image(x, y + WAGON.gapPx, 'event_merchant_returns').setOrigin(0.5, 0.8).setDisplaySize(WAGON.size, WAGON.size).setDepth(23) : null;
  }

  /** Whether a tap means the merchant. */
  isWagonAt(x: number, y: number): boolean {
    const { wagon } = this;
    return wagon !== null && wagon.visible && Math.hypot(wagon.x - x, wagon.y - 20 - y) <= WAGON.tapPx;
  }

  update(dtSec: number, isFighting: boolean): void {
    this.time += dtSec;
    const { commander, cooldown, onReady } = this.host;
    const { x, y, alive } = commander;
    this.updateLantern(x, y, (commander.hp / Math.max(1, commander.maxHp)) * 100, alive);

    this.orbs.forEach((orb, i) => {
      const { left, total } = cooldown(orb.skill);
      const { isReady, size, alpha } = orbLook(left, total, ORBS);
      const angle = (this.time / ORBS.turnSec + i / this.orbs.length) * Math.PI * 2;
      const [ox, oy] = [x + Math.cos(angle) * ORBS.radius, y + 4 + Math.sin(angle) * ORBS.radius * ORBS.squash];
      // Half of the way they are behind the Commander.
      const depth = Math.sin(angle) < 0 ? BEHIND : FRONT + 0.1;
      const beat = isReady ? 1 + Math.sin(this.time * 4 + i * 1.7) * 0.07 : 1;
      orb.ball.setPosition(ox, oy).setDisplaySize(ORBS.size * size * beat, ORBS.size * size * beat).setAlpha(alive ? alpha : 0).setDepth(depth);
      orb.glow.setPosition(ox, oy).setDisplaySize(40 * beat, 40 * beat).setAlpha(alive && isReady ? 0.6 : 0).setDepth(depth - 0.05);
      if (isReady && !orb.wasReady && alive) onReady(ox, oy, hexColor(orb.skill.color));
      orb.wasReady = isReady;
    });

    if (!this.wagon) return;
    // The merchant waits at a safe distance while there is a fight.
    if (isFighting) {
      this.wagon.setAlpha(0.55);
      return;
    }
    this.trail.push({ x, y });
    const { x: toX, y: toY } = this.trail.end;
    const [dx, dy] = [toX - this.wagon.x, toY - this.wagon.y];
    const ease = 1 - Math.exp(-7 * dtSec);
    const isRolling = Math.hypot(dx, dy) > 3;
    if (Math.abs(dx) > 4) this.wagon.setFlipX(dx > 0);
    this.wagon
      .setPosition(this.wagon.x + dx * ease, this.wagon.y + dy * ease)
      .setAngle(isRolling ? Math.sin(this.time * 14) * 2.2 : 0)
      .setAlpha(1);
  }

  private updateLantern(x: number, y: number, hpPct: number, alive: boolean): void {
    const { color, glowPx, glowAlpha, isWeak } = lanternLook(hpPct, LANTERN);
    const tint = hexColor(color);
    const flicker = isWeak && !look().calm ? 0.7 + Math.sin(this.time * 17) * Math.sin(this.time * 7.3) * 0.3 : 1 + Math.sin(this.time * 3) * 0.04;
    const sway = Math.sin(this.time * 2.6) * 0.12;
    const [lx, ly] = [x - 25, y - 8];
    this.lantern.setPosition(lx, ly).setRotation(sway).setAlpha(alive ? 1 : 0.5);
    this.flame.setPosition(lx, ly).setRotation(sway).setTint(tint).setAlpha(alive ? 0.45 + 0.55 * Math.max(0.35, hpPct / 100) * flicker : 0);
    this.light.setPosition(lx, ly).setTint(tint).setDisplaySize(glowPx * flicker, glowPx * flicker).setAlpha(alive ? glowAlpha * flicker : 0);
  }
}
