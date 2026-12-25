import type Phaser from 'phaser';
import { pickRenderScale } from '../core/display';

export const GAME_WIDTH = 540;
export const GAME_HEIGHT = 960;
/** World labels are drawn at this density, so they stay crisp when zoomed. */
export const TEXT_RESOLUTION = 2;

/** Set once this device proved too slow for a sharp picture; lasts until the page is reloaded. */
let tooSlow = false;
let current = 1;

/** How many canvas pixels make one world pixel. */
export function getRenderScale(): number {
  return current;
}

export function chooseRenderScale(parent: HTMLElement | null, sharp: boolean): number {
  current = pickRenderScale({
    cssWidth: parent?.clientWidth ?? 0,
    pixelRatio: window.devicePixelRatio,
    sharp: sharp && !tooSlow,
  });
  return current;
}

/** Resizes the running game's canvas; scenes follow through their camera zoom. */
export function applyRenderScale(game: Phaser.Game, sharp: boolean): void {
  const before = current;
  const scale = chooseRenderScale(game.canvas.parentElement, sharp);
  if (scale !== before) game.scale.setGameSize(GAME_WIDTH * scale, GAME_HEIGHT * scale);
}

/** Drops to the base resolution on a device that cannot keep up. */
export function giveUpSharpness(game: Phaser.Game): void {
  tooSlow = true;
  applyRenderScale(game, false);
}
