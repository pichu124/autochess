import type { BoneName, StarLevel } from '../../core/types';

/**
 * Pictures rendered from the 3D models in `art/blender/`. They replace the SVG drawing with the same key;
 * the SVG stays as the spare for when a picture cannot be loaded.
 */
const pictures = import.meta.glob<string>('./baked/*.webp', { query: '?url', import: 'default', eager: true });
const rigs = import.meta.glob<BakedRig>('./baked/*.json', { import: 'default', eager: true });

export interface BakedRig {
  /** Size of the drawing box, in the same units as the SVG art. */
  viewBox: number;
  /** Pixels along one side of a part on the sheet. */
  cell: number;
  stars: number[];
  /** Parts in drawing order, which is also their order on the sheet. */
  layers: Array<{ bone: BoneName; pivotX: number; pivotY: number }>;
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));

const urls = new Map(Object.entries(pictures).map(([path, url]) => [nameOf(path), url]));

export const BAKED_RIGS: Readonly<Record<string, BakedRig>> = Object.fromEntries(
  Object.entries(rigs).map(([path, rig]) => [nameOf(path), rig]),
);

/** A still picture, such as a plant or a ground tile. */
export function bakedUrl(name: string): string | null {
  return urls.get(name) ?? null;
}

/** All parts of a character, side by side. */
export function bakedSheetUrl(key: string, star: StarLevel | number): string | null {
  return bakedUrl(`${key}_${star}`);
}

/** The whole character standing still, for menus. */
export function bakedPortraitUrl(key: string, star: StarLevel | number): string | null {
  return bakedUrl(`${key}_${star}_portrait`) ?? bakedUrl(`${key}_1_portrait`);
}
