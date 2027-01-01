import Phaser from 'phaser';
import { edgePoint, guideMarks, type Mark } from '../../core/landmarks';
import type { MarkKind } from '../../core/types';
import { LANDMARK_CONFIG } from '../../data';
import { hexColor } from './VfxSystem';

/** Right above the fog of war. */
const ABOVE_FOG = 61;
const LAIR_DEPTH = 9;
const SMOKE = 3;
const SMOKE_RISE = 70;

/** A place on the map; `icon` shows at the edge of the view while the place is out of sight. */
export interface Place extends Mark {
  icon: string;
}

interface Beacon {
  place: Place;
  glow: Phaser.GameObjects.Image;
  /** What tells the kinds apart without colour: a pillar, smoke or a spark. */
  shape: Phaser.GameObjects.Image[];
  shown: number;
}

interface EdgeLight {
  glow: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
}

export interface LandmarkView {
  from: { x: number; y: number };
  /** Off in a fight. */
  isOn: boolean;
  isGone: (place: Place) => boolean;
  isExplored: (x: number, y: number) => boolean;
  /** Points at the nearest camp and nothing else. */
  toCamp: boolean;
}

/** Lights that show through the fog where there is something to go to. */
export class LandmarkSystem {
  private readonly scene: Phaser.Scene;
  private readonly beacons: Beacon[];
  private readonly edges: EdgeLight[];
  private readonly lairShade: Phaser.GameObjects.Image;
  private time = 0;
  private edgeShown = 0;

  constructor(scene: Phaser.Scene, places: readonly Place[], lair: { key: string; color: string }) {
    this.scene = scene;
    const boss = places.find(({ kind }) => kind === 'boss')!;
    const { lairSize, edgeSize, edgeIcon } = LANDMARK_CONFIG;
    const standing = (depth: number) => scene.add.image(boss.x, boss.y + 10, lair.key).setOrigin(0.5, 0.92).setDisplaySize(lairSize, lairSize).setDepth(depth);
    standing(LAIR_DEPTH);
    this.beacons = places.map((place) => this.addBeacon(place, place.kind === 'boss' ? lair.color : LANDMARK_CONFIG.looks[place.kind].color));
    this.lairShade = standing(ABOVE_FOG + 0.1).setTintFill(0x10182a);
    this.edges = [0, 1, 2].map(() => ({
      glow: scene.add.image(0, 0, 'fx_glow').setDisplaySize(edgeSize, edgeSize).setBlendMode(Phaser.BlendModes.ADD).setDepth(ABOVE_FOG + 1),
      icon: scene.add.image(0, 0, 'fx_glow').setDisplaySize(edgeIcon, edgeIcon).setDepth(ABOVE_FOG + 1.1),
    }));
  }

  private addBeacon(place: Place, color: string): Beacon {
    const { glow } = LANDMARK_CONFIG.looks[place.kind];
    const light = (key: string) => this.scene.add.image(place.x, place.y, key).setTint(hexColor(color)).setBlendMode(Phaser.BlendModes.ADD).setDepth(ABOVE_FOG);
    const shape: Record<MarkKind, () => Phaser.GameObjects.Image[]> = {
      boss: () => [],
      camp: () => Array.from({ length: SMOKE }, () => light('fx_glow')),
      shrine: () => [light('beam_common').setOrigin(0.5, 1).setDisplaySize(26, 120)],
      chest: () => [light('fx_glow').setDisplaySize(6, 46), light('fx_glow').setDisplaySize(46, 6)],
      event: () => [light('fx_circle').setDisplaySize(54, 54)],
    };
    return { place, glow: light('fx_glow').setDisplaySize(glow, glow), shape: shape[place.kind](), shown: 0 };
  }

  /** The boss shows itself: nothing may stand before its face, and the clock of the map stands still by then. */
  unveilLair(): void {
    const lair = this.beacons.find(({ place }) => place.kind === 'boss');
    if (!lair || lair.shown === 0) return;
    lair.shown = 0;
    this.scene.tweens.add({ targets: [this.lairShade, lair.glow], alpha: 0, duration: 250, onComplete: () => [this.lairShade, lair.glow].forEach((part) => part.setVisible(false)) });
  }

  update(dtSec: number, { from, isOn, isGone, isExplored, toCamp }: LandmarkView): void {
    this.time += dtSec;
    const step = dtSec * 2.5;
    for (const beacon of this.beacons) {
      const { place, glow, shape } = beacon;
      const { reach } = LANDMARK_CONFIG.looks[place.kind];
      const distance = Math.hypot(place.x - from.x, place.y - from.y);
      const isLit = isOn && distance < reach && !isGone(place) && !isExplored(place.x, place.y);
      beacon.shown = Phaser.Math.Clamp(beacon.shown + (isLit ? step : -step), 0, 1);
      const isDrawn = beacon.shown > 0;
      glow.setVisible(isDrawn);
      for (const part of shape) part.setVisible(isDrawn);
      if (place.kind === 'boss') this.lairShade.setVisible(isDrawn).setAlpha(beacon.shown * 0.9);
      if (!isDrawn) continue;
      const pulse = 0.5 + Math.sin(this.time * 1.8 + place.x) * 0.12;
      glow.setAlpha(beacon.shown * pulse);
      this.moveShape(beacon, pulse);
    }
    this.updateEdges(step, { from, isOn, isGone, toCamp });
  }

  private moveShape({ place, shape, shown }: Beacon, pulse: number): void {
    shape.forEach((part, i) => {
      if (place.kind === 'camp') {
        const age = (this.time * 0.35 + i / SMOKE + place.x) % 1;
        const size = 26 + age * 44;
        part.setPosition(place.x + Math.sin(age * 5 + i) * 9, place.y - age * SMOKE_RISE).setDisplaySize(size, size).setAlpha(shown * 0.55 * Math.sin(age * Math.PI));
      } else if (place.kind === 'event') part.setAlpha(shown * pulse).setRotation(this.time * 0.6);
      else if (place.kind === 'chest') part.setAlpha(shown * Math.max(0, Math.sin(this.time * 2.4 + place.y)));
      else part.setAlpha(shown * (pulse + 0.15));
    });
  }

  private updateEdges(step: number, { from, isOn, isGone, toCamp }: Omit<LandmarkView, 'isExplored'>): void {
    this.edgeShown = Phaser.Math.Clamp(this.edgeShown + (isOn ? step : -step), 0, 1);
    const { edgeInset, edgeFadePx, edgeIcon, edgeCalled, calledTop, edgeLair, edgeSize, looks } = LANDMARK_CONFIG;
    const { worldView } = this.scene.cameras.main;
    const guides = this.edgeShown > 0 ? guideMarks(from, this.beacons.map(({ place }) => place).filter((place) => !isGone(place) && (!toCamp || place.kind === 'camp'))) : [];
    this.edges.forEach(({ glow, icon }, i) => {
      const place = guides[i] as Place | undefined;
      const at = place && edgePoint(worldView, toCamp ? { ...edgeInset, top: calledTop } : edgeInset, place);
      glow.setVisible(Boolean(at));
      icon.setVisible(Boolean(at));
      if (!place || !at) return;
      const near = 1 - Math.min(1, Math.hypot(place.x - from.x, place.y - from.y) / edgeFadePx);
      // The lair looms larger the closer it gets.
      const size = toCamp ? edgeCalled * (1 + Math.sin(this.time * 5) * 0.12) : place.kind === 'boss' ? edgeIcon + near ** 2 * edgeLair : edgeIcon;
      const alpha = this.edgeShown * (toCamp ? 1 : 0.45 + near * 0.45);
      glow.setPosition(at.x, at.y).setTint(hexColor(looks[place.kind].color)).setAlpha(alpha * (0.85 + Math.sin(this.time * 2.2 + i) * 0.15));
      icon.setTexture(place.icon).setPosition(at.x, at.y).setAlpha(alpha);
      icon.setScale(size / Math.max(icon.width, icon.height));
      glow.setDisplaySize(edgeSize + (size - edgeIcon) * 2, edgeSize + (size - edgeIcon) * 2);
    });
  }
}
