import type Phaser from 'phaser';
import { companionLevel, companionStar } from '../../core/companions';
import { type Facing, turnToward } from '../../core/facing';
import { pullToward } from '../../core/tide';
import type { CompanionsSave, StarLevel } from '../../core/types';
import { BOND_CONFIG, COMPANION_CONFIG, UNIT_MAP, t } from '../../data';
import { CharacterRig } from '../entities/CharacterRig';
import { worldText } from '../worldText';
import { dressCharacter, rigTextureKey, wantArt } from '../textures/artTextures';

const DEPTH = 27;
/** Where they walk, seen from the Commander; a tamed foe has the near left side. */
const HEELS = [
  { x: 52, y: 26 },
  { x: -70, y: 52 },
  { x: 70, y: 58 },
];
const FAR_BEHIND_PX = 700;

interface Figure {
  id: string;
  star: StarLevel;
  view: Phaser.GameObjects.Container;
  rig: CharacterRig;
  facing: Facing;
}

/** The companions who walk behind the Commander between fights. */
export class CompanionSystem {
  private figures: Figure[] = [];
  private isGone = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly commander: () => { x: number; y: number },
  ) {
    scene.events.once('shutdown', () => {
      this.isGone = true;
      this.figures = [];
    });
  }

  /** Texture of a companion in its own colours, or in the usual ones while its picture is still loading. */
  lookOf(id: string, star: StarLevel): string {
    const { unitId, dye } = COMPANION_CONFIG.companions.find((one) => one.id === id)!;
    return dressCharacter(this.scene, UNIT_MAP[unitId]!.visual.textureKey, BOND_CONFIG.units[unitId]!.cloth, { id: `companion_${id}`, dye }, star);
  }

  /** Shows whoever walks along now. Those already there stay where they are. */
  show(save: CompanionsSave): void {
    const wanted = save.along.flatMap((id) => {
      const friend = save.known[id];
      const isMade = COMPANION_CONFIG.companions.some((one) => one.id === id);
      return friend && isMade ? [{ id, star: companionStar(companionLevel(friend.exp, COMPANION_CONFIG).level, COMPANION_CONFIG) }] : [];
    });
    const old = this.figures;
    this.figures = wanted.map(({ id, star }, i) => old.find((figure) => figure.id === id && figure.star === star) ?? this.place(id, star, i, old.find((figure) => figure.id === id)?.view));
    for (const figure of old) if (!this.figures.includes(figure)) figure.view.destroy();
  }

  private place(id: string, star: StarLevel, index: number, from?: { x: number; y: number }): Figure {
    const { x, y } = from ?? this.goalOf(index);
    const { size } = COMPANION_CONFIG;
    const rig = new CharacterRig(this.scene, this.lookOf(id, star), size, star);
    const shadow = this.scene.add.ellipse(0, size * 0.42, size * 0.7, 10, 0x000000, 0.35);
    const name = this.scene.add.text(0, -size * 0.62, t(`companion.${id}.name`), worldText(12, '#a7f3d0')).setOrigin(0.5);
    const figure: Figure = { id, star, rig, view: this.scene.add.container(x, y, [shadow, rig.view, name]).setDepth(DEPTH), facing: 1 };
    this.dressLater(figure);
    return figure;
  }

  /** The clothes can only be dyed once the picture is there. */
  private dressLater(figure: Figure): void {
    const { id, star } = figure;
    const { unitId } = COMPANION_CONFIG.companions.find((one) => one.id === id)!;
    void wantArt(this.scene, rigTextureKey(UNIT_MAP[unitId]!.visual.textureKey, star))?.then(() => {
      if (this.isGone || !this.figures.includes(figure)) return;
      figure.rig.view.destroy();
      figure.rig = new CharacterRig(this.scene, this.lookOf(id, star), COMPANION_CONFIG.size, star);
      figure.view.addAt(figure.rig.view, 1);
    });
  }

  private goalOf(index: number): { x: number; y: number } {
    const { x, y } = this.commander();
    const heel = HEELS[index % HEELS.length]!;
    return { x: x + heel.x, y: y + heel.y };
  }

  /** While others fight, their place is taken by the fighters in the arena. */
  update(dtSec: number, isFighting: boolean): void {
    const { x } = this.commander();
    this.figures.forEach((figure, i) => {
      const { view, rig } = figure;
      view.setVisible(!isFighting);
      const goal = this.goalOf(i);
      const away = Math.hypot(goal.x - view.x, goal.y - view.y);
      if (away > FAR_BEHIND_PX) view.setPosition(goal.x, goal.y);
      else view.copyPosition(pullToward(view, goal, 260 * Math.min(2, away / 60), dtSec));
      if (isFighting) return;
      figure.facing = turnToward(figure.facing, x - view.x, 4);
      rig.face(figure.facing);
    });
  }

  cheer(): void {
    for (const { rig } of this.figures) rig.play('cheer');
  }
}
