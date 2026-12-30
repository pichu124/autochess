import type { AchievementDefinition, ClothColor, OutfitDefinition, OutfitDye, SaveState } from './types';

/** Below the first it is metal, hair or fur; above the second surely cloth. */
const CLOTH_SATURATION = [0.12, 0.3] as const;
/** The dark outline stays dark. */
const OUTLINE_LIGHTNESS = [0.07, 0.13] as const;
/** White fur and hair with a tint of the cloth's shade stay white. */
const FUR_LIGHTNESS = [0.74, 0.86] as const;
/** Degrees past the edge of the cloth colour over which the dye fades out, so edges do not fray. */
const HUE_FADE = 14;

const ramp = (value: number, [from, to]: readonly [number, number]) => Math.max(0, Math.min(1, (value - from) / (to - from)));

/** Outfits of a season are kept in a list of their own. */
export const isSeasonOutfit = (outfitId: string): boolean => outfitId.startsWith('season_');

/** Bought with gems. */
export const isShopOutfit = (outfitId: string): boolean => outfitId.startsWith('shop_');

/** An outfit belongs to the achievement that gives it; the ones nobody gives are free. */
export function isOutfitUnlocked(
  outfitId: string,
  { achievements: claimed, seasonOutfits, market }: SaveState,
  achievements: readonly AchievementDefinition[],
): boolean {
  if (isSeasonOutfit(outfitId)) return seasonOutfits.includes(outfitId);
  if (isShopOutfit(outfitId)) return market.outfits.includes(outfitId);
  const source = achievements.find((entry) => entry.outfitId === outfitId);
  return !source || claimed.includes(source.id);
}

export function chooseOutfit(
  saveState: SaveState,
  commanderId: string,
  outfitId: string,
  achievements: readonly AchievementDefinition[],
): SaveState {
  if (!isOutfitUnlocked(outfitId, saveState, achievements)) return saveState;
  return { ...saveState, outfits: { ...saveState.outfits, [commanderId]: outfitId } };
}

export function outfitOf(
  { outfits: worn }: Pick<SaveState, 'outfits'>,
  commanderId: string,
  outfits: readonly OutfitDefinition[],
): OutfitDefinition {
  return outfits.find((outfit) => outfit.id === worn[commanderId]) ?? outfits[0]!;
}

function toRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [channel(0), channel(8), channel(4)];
}

/** Gives the cloth in a picture (RGBA) another colour and leaves the rest as it is. */
export function dye(pixels: Uint8ClampedArray, cloth: ClothColor, { hue, saturation, lightness }: OutfitDye): void {
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue;
    const r = pixels[i]! / 255;
    const g = pixels[i + 1]! / 255;
    const b = pixels[i + 2]! / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const span = max - min;
    const light = (max + min) / 2;
    if (span === 0) continue;
    const sat = span / (1 - Math.abs(2 * light - 1));
    const sector = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
    const away = Math.abs(((sector * 60 - cloth.hue + 540) % 360) - 180);
    const share =
      ramp(sat, CLOTH_SATURATION) *
      ramp(light, OUTLINE_LIGHTNESS) *
      (1 - ramp(light, FUR_LIGHTNESS)) *
      (1 - ramp(away, [cloth.range, cloth.range + HUE_FADE]));
    if (share <= 0) continue;
    toRgb(hue, Math.min(1, sat * saturation), Math.min(0.96, light * lightness)).forEach((dyed, channel) => {
      pixels[i + channel] = pixels[i + channel]! * (1 - share) + dyed * share;
    });
  }
}
