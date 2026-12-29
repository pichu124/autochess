import Phaser from 'phaser';

export interface InputVector {
  x: number;
  y: number;
}

const OUTER_RADIUS = 52;
const THUMB_RADIUS = 22;
const DEADZONE_PX = 8;
const TAP_MS = 350;

export class VirtualJoystick {
  private readonly scene: Phaser.Scene;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly keys: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  } | null;

  private activePointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  /** Another finger that came down while the stick is held. */
  private second: number | null = null;
  private downAt = 0;
  private wasPushed = false;
  private thumbX = 0;
  private thumbY = 0;
  private pointerDir: InputVector = { x: 0, y: 0 };

  private readonly onPointerDownBound: (pointer: Phaser.Input.Pointer) => void;
  private readonly onPointerMoveBound: (pointer: Phaser.Input.Pointer) => void;
  private readonly onPointerUpBound: (pointer: Phaser.Input.Pointer) => void;
  private readonly onWindowBlurBound: () => void;

  /** `onTap` hears of short touches that did not move the stick; `isTaken` keeps a touch for something else. */
  constructor(
    scene: Phaser.Scene,
    private readonly onTap: (pointer: Phaser.Input.Pointer) => void,
    private readonly isTaken: (pointer: Phaser.Input.Pointer) => boolean = () => false,
  ) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setScrollFactor(0).setDepth(100);

    const kb = scene.input.keyboard;
    this.keys = kb
      ? {
          w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
          a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
          s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
          d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
          up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
          down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
          left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
          right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        }
      : null;

    this.onPointerDownBound = (pointer) => this.handlePointerDown(pointer);
    this.onPointerMoveBound = (pointer) => this.handlePointerMove(pointer);
    this.onPointerUpBound = (pointer) => this.handlePointerUp(pointer);
    this.onWindowBlurBound = () => this.resetPointer();

    scene.input.on('pointerdown', this.onPointerDownBound);
    scene.input.on('pointermove', this.onPointerMoveBound);
    scene.input.on('pointerup', this.onPointerUpBound);
    scene.input.on('pointerupoutside', this.onPointerUpBound);
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', this.onWindowBlurBound);
    }
  }

  /** The stick does not scroll but does zoom with the camera, so touches are converted to match. */
  private toStick(pointer: Phaser.Input.Pointer): InputVector {
    const { centerX, centerY, zoom } = this.scene.cameras.main;
    return { x: (pointer.x - centerX) / zoom + centerX, y: (pointer.y - centerY) / zoom + centerY };
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.isTaken(pointer)) return;
    if (this.activePointerId !== null) {
      this.second = pointer.id;
      return;
    }
    const at = this.toStick(pointer);
    this.activePointerId = pointer.id;
    this.downAt = pointer.downTime;
    this.wasPushed = false;
    this.originX = at.x;
    this.originY = at.y;
    this.thumbX = at.x;
    this.thumbY = at.y;
    this.pointerDir = { x: 0, y: 0 };
    this.draw();
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.activePointerId !== pointer.id) return;
    const at = this.toStick(pointer);
    const dx = at.x - this.originX;
    const dy = at.y - this.originY;
    const dist = Math.hypot(dx, dy);

    if (dist < DEADZONE_PX) {
      this.thumbX = at.x;
      this.thumbY = at.y;
      this.pointerDir = { x: 0, y: 0 };
    } else {
      this.wasPushed = true;
      const clamped = Math.min(dist, OUTER_RADIUS);
      const nx = dx / dist;
      const ny = dy / dist;
      this.thumbX = this.originX + nx * clamped;
      this.thumbY = this.originY + ny * clamped;
      const strength = clamped / OUTER_RADIUS;
      this.pointerDir = { x: nx * strength, y: ny * strength };
    }
    this.draw();
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.second === pointer.id && this.activePointerId !== pointer.id) {
      this.second = null;
      if (pointer.upTime - pointer.downTime < TAP_MS && pointer.getDistance() < THUMB_RADIUS) this.onTap(pointer);
      return;
    }
    if (this.activePointerId !== pointer.id) return;
    this.resetPointer();
    if (!this.wasPushed && pointer.upTime - this.downAt < TAP_MS) this.onTap(pointer);
  }

  private resetPointer(): void {
    this.activePointerId = null;
    this.pointerDir = { x: 0, y: 0 };
    this.graphics.clear();
  }

  private draw(): void {
    this.graphics.clear();
    if (this.activePointerId === null) return;

    this.graphics.fillStyle(0x0f172a, 0.35);
    this.graphics.lineStyle(2, 0x94a3b8, 0.55);
    this.graphics.fillCircle(this.originX, this.originY, OUTER_RADIUS);
    this.graphics.strokeCircle(this.originX, this.originY, OUTER_RADIUS);

    this.graphics.fillStyle(0x38bdf8, 0.65);
    this.graphics.lineStyle(2, 0xe0f2fe, 0.9);
    this.graphics.fillCircle(this.thumbX, this.thumbY, THUMB_RADIUS);
    this.graphics.strokeCircle(this.thumbX, this.thumbY, THUMB_RADIUS);
  }

  getDirection(): InputVector {
    let kx = 0;
    let ky = 0;

    if (this.keys) {
      if (this.keys.a.isDown || this.keys.left.isDown) kx -= 1;
      if (this.keys.d.isDown || this.keys.right.isDown) kx += 1;
      if (this.keys.w.isDown || this.keys.up.isDown) ky -= 1;
      if (this.keys.s.isDown || this.keys.down.isDown) ky += 1;
    }

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      return { x: kx / len, y: ky / len };
    }

    return this.pointerDir;
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDownBound);
    this.scene.input.off('pointermove', this.onPointerMoveBound);
    this.scene.input.off('pointerup', this.onPointerUpBound);
    this.scene.input.off('pointerupoutside', this.onPointerUpBound);
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', this.onWindowBlurBound);
    }
    this.graphics.destroy();
  }
}
