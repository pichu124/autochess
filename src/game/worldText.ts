import type Phaser from 'phaser';
import { TEXT_RESOLUTION } from './renderScale';

/** The same as the interface, see index.css. */
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
/** 360 css pixels show 540 world pixels, so this is the smallest that stays 11 css pixels high there. */
const SMALLEST = 17;
/** Sizes are given as in the interface, where the same words would be this much smaller. */
const GROWTH = 1.3;

/** How words on the map look: one font, one outline, and never too small for a phone. */
export function worldText(sizePx: number, color: string, more: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    resolution: TEXT_RESOLUTION,
    fontFamily: FONT,
    fontSize: `${Math.max(SMALLEST, Math.round(sizePx * GROWTH))}px`,
    fontStyle: 'bold',
    align: 'center',
    color,
    stroke: '#090d16',
    strokeThickness: 4,
    ...more,
  };
}
