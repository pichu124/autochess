import type { ComfortColors, GameSettings } from '../core/types';
import { COMFORT_CONFIG } from '../data';

type Palette = Record<keyof ComfortColors, number>;

interface Look {
  colors: Palette;
  /** Fewer and softer flashes of light. */
  calm: boolean;
  clear: boolean;
  /** Fewer sparks and nothing that moves over the whole screen. */
  light: boolean;
}

const numbers = (colors: ComfortColors) =>
  Object.fromEntries(Object.entries(colors).map(([key, hex]) => [key, parseInt(hex.slice(1), 16)])) as Palette;

const PALETTES = { normal: numbers(COMFORT_CONFIG.colors.normal), clear: numbers(COMFORT_CONFIG.colors.clear) };

let current: Look = { colors: PALETTES.normal, calm: false, clear: false, light: false };
/** Set once this device proved too slow for everything; lasts until the page is reloaded. */
let tooSlow = false;

/** How things are drawn for this player. */
export const look = (): Look => current;

/** Takes over the player's settings; true when something changed. */
export function setLook({ clear, calm, saver }: Pick<GameSettings, 'clear' | 'calm' | 'saver'>): boolean {
  const light = saver || tooSlow;
  if (clear === current.clear && calm === current.calm && light === current.light) return false;
  current = { colors: clear ? PALETTES.clear : PALETTES.normal, calm, clear, light };
  return true;
}

export function giveUpEffects(): void {
  tooSlow = true;
  current = { ...current, light: true };
}
