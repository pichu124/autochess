import Phaser from 'phaser';
import type { Facing } from '../../core/facing';
import { filmFrame, type FilmAction, type FilmClips } from '../../core/film';
import { BONES, poseRig, type PlayingClip, type RigPose } from '../../core/rigPose';
import type { BoneName, RigClipId, RigClipKey, RigProfile, StarLevel } from '../../core/types';
import { RIG_CONFIG } from '../../data';
import { RIG_PADDING } from '../art';
import { BAKED_FILMS } from '../art/films';
import { plainKey, rigShape, rigTextureKey, wantArt } from '../textures/artTextures';
import { borrowFilm, filmTextureKey } from '../textures/filmTextures';

/** Scene event that moves every character forward by the given seconds. Stops while the game is paused. */
export const RIG_TICK = 'rig:tick';

const DEFAULT_PROFILE: RigProfile = { gait: 'walk', attack: 'swing' };
/** Parts carried by the body: when it leans, they go along. */
const ON_BODY = new Set<BoneName>(['head', 'jaw', 'armB', 'armF', 'cloak', 'wingB', 'wingF', 'tail', 'orb']);
/** World pixels per second that count as a full stride. */
const FULL_STRIDE_SPEED = 90;
/** Faster than anyone walks: placed there, not walked. */
const TELEPORT_SPEED = 2500;
/** A one-piece picture breaks into this many pieces each way. */
const CUTS = 3;
/** A raised weapon is lowered again if the blow does not come. */
const WINDUP_HOLD_SEC = 0.35;

interface RigPart {
  image: Phaser.GameObjects.Image;
  bone: BoneName;
  /** Joint position, measured from the middle of the drawing. */
  x: number;
  y: number;
}

interface PlayingState extends PlayingClip {
  clip: FilmAction | 'hurt';
  durationSec: number;
  /** How long the last pose is kept. */
  holdSec: number;
  loop: boolean;
}

/** A character: filmed in every pose if there is a film of it, otherwise made of separately moving parts. Put `view` in a container; the pose takes care of itself. */
export class CharacterRig {
  readonly view: Phaser.GameObjects.Container;
  /** Shift in world pixels on top of the pose, for lunges. */
  readonly offset = { x: 0, y: 0 };
  size: number;
  private readonly scene: Phaser.Scene;
  private readonly key: string;
  private readonly profile: RigProfile;
  private readonly timeOffset = Math.random() * 10;
  private parts: RigPart[] = [];
  /** Set while the film is showing. */
  private film: FilmClips | null = null;
  private returnFilm: (() => void) | null = null;
  private look = '';
  /** Colour put on it, which a new picture must take over. */
  private tint: { color: number; fill: boolean } | null = null;
  private viewBox = 128;
  private facing: Facing = 1;
  private action: PlayingState | null = null;
  private hurt: PlayingState | null = null;
  private pose: RigPose;
  private walk = 0;
  private stepPhase = Math.random() * 6;
  private timeSec = 0;
  private lastX = Number.NaN;
  private lastY = Number.NaN;

  constructor(scene: Phaser.Scene, key: string, size: number, star: StarLevel = 1) {
    this.scene = scene;
    this.key = key;
    this.size = size;
    this.profile = RIG_CONFIG.profiles[plainKey(key)] ?? DEFAULT_PROFILE;
    this.view = scene.add.container(0, 0);
    this.pose = poseRig(this.profile, { timeSec: this.timeOffset, walk: 0, stepPhase: 0, clips: [] });
    this.setLook(size, star);
    scene.events.on(RIG_TICK, this.tick, this);
    this.view.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.events.off(RIG_TICK, this.tick, this);
      this.returnFilm?.();
      this.returnFilm = null;
    });
  }

  /** Changes the size and the star ornaments. */
  setLook(size: number, star: StarLevel): void {
    this.size = size;
    const look = `${this.key} ${star}`;
    if (look === this.look) return;
    this.look = look;
    const returnOld = this.returnFilm;
    this.film = null;
    this.build(star);
    this.returnFilm = borrowFilm(this.scene, this.key, star, () => this.showFilm(star));
    returnOld?.();
  }

  /** Puts the parts together. When their picture is still on its way, nobody is seen until it is there. */
  private build(star: StarLevel): void {
    this.view.removeAll(true);
    const sheet = rigTextureKey(this.key, star);
    const shape = rigShape(this.scene, sheet);
    if (shape) {
      const { layers, viewBox } = shape;
      this.viewBox = viewBox;
      const box = viewBox + RIG_PADDING * 2;
      this.parts = layers.map(({ bone, pivotX, pivotY }, i) => {
        const image = this.scene.add
          .image(0, 0, sheet, i)
          .setOrigin((pivotX + RIG_PADDING) / box, (pivotY + RIG_PADDING) / box)
          .setDisplaySize(box, box);
        return { image, bone, x: pivotX - viewBox / 2, y: pivotY - viewBox / 2 };
      });
    } else {
      // One-piece art: move it as a body standing on its feet.
      this.viewBox = 128;
      const image = this.scene.add.image(0, 0, plainKey(this.key)).setOrigin(0.5, 0.92).setDisplaySize(128, 128);
      this.parts = [{ image, bone: 'body', x: 0, y: 128 * 0.42 }];
      const { look } = this;
      const coming = wantArt(this.scene, rigTextureKey(plainKey(this.key), star));
      image.setVisible(!coming);
      void coming?.then(() => {
        if (this.view.active && this.look === look && !this.film) this.build(star);
      });
    }
    this.view.add(this.parts.map((part) => part.image));
    if (this.tint?.fill) this.setTintFill(this.tint.color);
    else if (this.tint) this.setTint(this.tint.color);
    this.apply();
  }

  private showFilm(star: StarLevel): void {
    if (!this.view.active) return;
    const film = BAKED_FILMS[this.key]!;
    this.view.removeAll(true);
    this.viewBox = 128;
    this.film = film.clips;
    const image = this.scene.add.image(0, 0, filmTextureKey(this.key, star), this.filmFrame()).setScale(film.box / film.cell);
    this.parts = [{ image, bone: 'body', x: 0, y: 0 }];
    this.view.add(image);
    if (this.tint?.fill) image.setTintFill(this.tint.color);
    else if (this.tint) image.setTint(this.tint.color);
    this.apply();
  }

  private filmFrame(): number {
    const { action, hurt } = this;
    return filmFrame(this.film!, {
      timeSec: this.timeSec + this.timeOffset,
      walk: this.walk,
      stepPhase: this.stepPhase,
      action: action && { clip: action.clip as FilmAction, progress: action.progress },
      hurt,
    });
  }

  face(facing: Facing): void {
    this.facing = facing;
  }

  /** Pulls back, ready to strike. */
  windUp(): void {
    if (this.action && this.action.progress < 0.6) return;
    this.start('windup', RIG_CONFIG.attacks[this.profile.attack].windup, RIG_CONFIG.windupSec, WINDUP_HOLD_SEC);
  }

  strike(): void {
    this.start('strike', RIG_CONFIG.attacks[this.profile.attack].strike, RIG_CONFIG.strikeSec);
  }

  play(id: Exclude<RigClipId, 'hurt'>, loop = false): void {
    const clip = RIG_CONFIG.clips[id];
    this.start(id, clip.keys, clip.durationSec, id === 'fall' ? Infinity : 0, loop);
  }

  /** Flinches without breaking off what it is doing. */
  flinch(): void {
    if (this.hurt && this.hurt.progress < 0.5) return;
    const { keys, durationSec } = RIG_CONFIG.clips.hurt;
    this.hurt = { clip: 'hurt', keys, durationSec, progress: 0, holdSec: 0, loop: false };
  }

  /** Back to standing. */
  relax(): void {
    this.action = null;
  }

  setTint(color: number): void {
    this.tint = { color, fill: false };
    for (const { image } of this.parts) image.setTint(color);
  }

  setTintFill(color: number): void {
    this.tint = { color, fill: true };
    for (const { image } of this.parts) image.setTintFill(color);
  }

  clearTint(): void {
    this.tint = null;
    for (const { image } of this.parts) image.clearTint();
  }

  /** A still, single-coloured copy of the current pose, standing at `x`, `y` in the world. */
  ghost(x: number, y: number, color: number): Phaser.GameObjects.Container {
    const copies = this.parts.map(({ image }) =>
      this.scene.add
        .image(image.x, image.y, image.texture.key, image.frame.name)
        .setOrigin(image.originX, image.originY)
        .setScale(image.scaleX, image.scaleY)
        .setRotation(image.rotation)
        .setTintFill(color),
    );
    return this.scene.add
      .container(x + this.view.x, y + this.view.y, copies)
      .setScale(this.view.scaleX, this.view.scaleY)
      .setRotation(this.view.rotation);
  }

  /** What is left when it flies apart: its own limbs, or its picture cut in pieces. Placed in the world, still in one shape. */
  pieces(): Phaser.GameObjects.Image[] {
    const matrix = this.view.getWorldTransformMatrix();
    const place = (image: Phaser.GameObjects.Image, x: number, y: number, from: Phaser.GameObjects.Image) => {
      const at = matrix.transformPoint(x, y);
      return image
        .setPosition(at.x, at.y)
        .setScale(from.scaleX * this.view.scaleX, from.scaleY * this.view.scaleY)
        .setRotation(from.rotation * Math.sign(this.view.scaleX) + this.view.rotation);
    };
    if (this.parts.length > 1) {
      return this.parts.map(({ image }) => {
        const copy = this.scene.add.image(0, 0, image.texture.key, image.frame.name).setOrigin(image.originX, image.originY);
        return place(copy, image.x, image.y, image);
      });
    }
    const { image } = this.parts[0]!;
    const { realWidth: w, realHeight: h } = image.frame;
    return Array.from({ length: CUTS * CUTS }, (_, i) => {
      const [left, top] = [((i % CUTS) * w) / CUTS, (Math.floor(i / CUTS) * h) / CUTS];
      const [midX, midY] = [(left + w / CUTS / 2) / w, (top + h / CUTS / 2) / h];
      const copy = this.scene.add
        .image(0, 0, image.texture.key, image.frame.name)
        .setOrigin(midX, midY)
        .setCrop(left, top, w / CUTS, h / CUTS);
      return place(copy, image.x + (midX - image.originX) * image.displayWidth, image.y + (midY - image.originY) * image.displayHeight, image);
    });
  }

  private start(clip: FilmAction, keys: readonly RigClipKey[], durationSec: number, holdSec = 0, loop = false): void {
    this.action = { clip, keys, durationSec, progress: 0, holdSec, loop };
  }

  private advance(clip: PlayingState | null, dtSec: number): PlayingState | null {
    if (!clip) return null;
    clip.progress += dtSec / clip.durationSec;
    if (clip.progress < 1) return clip;
    if (clip.loop) clip.progress %= 1;
    else if ((clip.progress - 1) * clip.durationSec >= clip.holdSec) return null;
    return clip;
  }

  private tick(dtSec: number): void {
    if (dtSec <= 0) return;
    this.timeSec += dtSec;
    this.action = this.advance(this.action, dtSec);
    this.hurt = this.advance(this.hurt, dtSec);

    // Walking follows from the character having moved, whatever moved it.
    const { x, y } = this.view.parentContainer ?? this.view;
    const moved = Math.hypot(x - this.lastX, y - this.lastY);
    this.lastX = x;
    this.lastY = y;
    const speed = Number.isFinite(moved) && moved / dtSec < TELEPORT_SPEED ? moved / dtSec : 0;
    const stride = Phaser.Math.Clamp((speed - 6) / (FULL_STRIDE_SPEED - 6), 0, 1);
    this.walk += (stride - this.walk) * (1 - Math.exp(-14 * dtSec));
    this.stepPhase += dtSec * (5 + 7 * this.walk);

    if (this.film) {
      this.apply();
      return;
    }
    const target = poseRig(this.profile, {
      timeSec: this.timeSec + this.timeOffset,
      walk: this.walk,
      stepPhase: this.stepPhase,
      clips: [this.action, this.hurt].filter((clip) => clip !== null),
    });
    const follow = 1 - Math.exp(-RIG_CONFIG.smoothing * dtSec);
    const { root, bones } = this.pose;
    for (const field of ['x', 'y', 'rot', 'sx', 'sy'] as const) {
      root[field] += (target.root[field] - root[field]) * follow;
    }
    for (const bone of BONES) {
      for (const field of ['x', 'y', 'rot'] as const) {
        bones[bone][field] += (target.bones[bone][field] - bones[bone][field]) * follow;
      }
    }
    this.apply();
  }

  private apply(): void {
    if (this.film) {
      // The film has the pose in it; it only needs putting in place.
      const unit = this.size / this.viewBox;
      this.parts[0]!.image.setFrame(this.filmFrame(), false, false);
      this.view.setScale(unit * this.facing, unit).setRotation(0).setPosition(this.offset.x, this.offset.y);
      return;
    }
    const { root, bones } = this.pose;
    const unit = this.size / this.viewBox;
    const scaleX = unit * (1 + root.sx) * this.facing;
    const scaleY = unit * (1 + root.sy);
    const angle = Phaser.Math.DegToRad(root.rot) * this.facing;
    // Turn and stretch around the feet, so they stay on the ground.
    const feetY = this.viewBox * 0.42;
    this.view.setScale(scaleX, scaleY).setRotation(angle);
    this.view.setPosition(
      root.x * unit * this.facing + Math.sin(angle) * feetY * scaleY + this.offset.x,
      (root.y + feetY) * unit - Math.cos(angle) * feetY * scaleY + this.offset.y,
    );

    const body = this.parts.find((part) => part.bone === 'body');
    const bodyAngle = Phaser.Math.DegToRad(bones.body.rot);
    const cos = Math.cos(bodyAngle);
    const sin = Math.sin(bodyAngle);
    for (const { image, bone, x, y } of this.parts) {
      const own = bones[bone];
      let px = x + own.x;
      let py = y + own.y;
      let rotation = Phaser.Math.DegToRad(own.rot);
      if (bone === 'jaw') {
        px += bones.head.x;
        py += bones.head.y;
        rotation += Phaser.Math.DegToRad(bones.head.rot);
      }
      if (body && ON_BODY.has(bone)) {
        const dx = px - body.x;
        const dy = py - body.y;
        px = body.x + dx * cos - dy * sin + bones.body.x;
        py = body.y + dx * sin + dy * cos + bones.body.y;
        rotation += bodyAngle;
      }
      image.setPosition(px, py).setRotation(rotation);
    }
  }
}
