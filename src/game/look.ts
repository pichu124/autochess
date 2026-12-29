import type { ComfortColors, GameSettings } from '../core/types';
import { COMFORT_CONFIG } from '../data';

type Palette = Record<keyof ComfortColors, number>;

interface Look {
  colors: Palette;
  /** Fewer and softer flashes of light. */
  calm: boolean;
  clear: boolean;
}

const numbers = (colors: ComfortColors) =>
  Object.fromEntries(Object.entries(colors).map(([key, hex]) => [key, parseInt(hex.slice(1), 16)])) as Palette;

const PALETTES = { normal: numbers(COMFORT_CONFIG.colors.normal), clear: numbers(COMFORT_CONFIG.colors.clear) };

let current: Look = { colors: PALETTES.normal, calm: false, clear: false };

/** How things are drawn for this player. */
export const look = (): Look => current;

/** Takes over the player's settings; true when something changed. */
export function setLook({ clear, calm }: Pick<GameSettings, 'clear' | 'calm'>): boolean {
  if (clear === current.clear && calm === current.calm) return false;
  current = { colors: clear ? PALETTES.clear : PALETTES.normal, calm, clear };
  return true;
}
