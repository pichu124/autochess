import type { BoneName, StarLevel } from '../../core/types';

/**
 * Hand-written SVG art, keyed by file name = texture key.
 * To replace a drawing, overwrite its file. Characters face right.
 *
 * Characters are split into parts so they can move. Directly under <svg>, each part is
 * `<g data-bone="head" data-pivot="64,62">`, in drawing order; the pivot is the joint it turns on.
 * `<g data-star="2">` inside a part only shows from that star level up.
 * A drawing without parts still works; it just moves as one piece.
 */
const files = import.meta.glob<string>('./*.svg', { query: '?raw', import: 'default', eager: true });

export const SPRITE_ART: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.slice(2, -4), svg.trim()]),
);

export interface RigLayer {
  bone: BoneName;
  pivotX: number;
  pivotY: number;
  /** The part's SVG, without its surroundings. */
  svg: string;
}

interface RigArt {
  viewBox: number;
  /** Attributes of the <svg> element that parts inherit, such as the outline. */
  attributes: string;
  defs: string;
  layers: RigLayer[];
}

const NO_RIG: RigArt = { viewBox: 128, attributes: '', defs: '', layers: [] };
const PART = /<g data-bone="(\w+)" data-pivot="([\d.]+),([\d.]+)">/g;
const rigCache = new Map<string, RigArt>();

/** Splits a character drawing into its parts. No parts means it moves as one piece. */
export function rigLayers(key: string): RigArt {
  const cached = rigCache.get(key);
  if (cached) return cached;
  const svg = SPRITE_ART[key] ?? '';
  const parts = [...svg.matchAll(PART)];
  const first = parts[0];
  let art = NO_RIG;
  if (first) {
    const head = svg.slice(0, first.index);
    art = {
      viewBox: Number(/viewBox="0 0 ([\d.]+)/.exec(head)?.[1] ?? 128),
      attributes: (/<svg ([^>]*)>/.exec(head)?.[1] ?? '').replace(/\b(xmlns|viewBox)="[^"]*"/g, '').trim(),
      defs: /<defs>[\s\S]*<\/defs>/.exec(head)?.[0] ?? '',
      layers: parts.map((part, i) => ({
        bone: part[1] as BoneName,
        pivotX: Number(part[2]),
        pivotY: Number(part[3]),
        svg: svg.slice(part.index, parts[i + 1]?.index ?? svg.lastIndexOf('</svg>')),
      })),
    };
  }
  rigCache.set(key, art);
  return art;
}

/** Removes ornaments the star level has not earned. */
function forStar(svg: string, star: StarLevel): string {
  return svg.replace(/<g data-star="(\d)"[\s\S]*?<\/g>/g, (group, level) => (Number(level) <= star ? group : ''));
}

function toDataUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Image URL for the drawing at the given pixel size, or null when there is none. */
export function artDataUrl(key: string, width: number, height: number, star: StarLevel = 1): string | null {
  const svg = SPRITE_ART[key];
  if (!svg) return null;
  return toDataUrl(forStar(svg, star).replace('<svg ', `<svg width="${width}" height="${height}" `));
}

/** Empty edge around each part on a sheet, in drawing units, so neighbours never bleed in. */
export const RIG_PADDING = 6;
const SHEET_COLUMNS = 4;

export interface RigSheet {
  svg: string;
  width: number;
  height: number;
  frames: Array<{ x: number; y: number }>;
}

/** All parts of a character side by side in one picture, one `cell`-pixel square each. */
export function rigSheetSvg(key: string, star: StarLevel, cell: number): RigSheet | null {
  const { layers, viewBox, attributes, defs } = rigLayers(key);
  if (layers.length === 0) return null;
  const rows = 2 ** Math.ceil(Math.log2(Math.ceil(layers.length / SHEET_COLUMNS)));
  const width = SHEET_COLUMNS * cell;
  const height = rows * cell;
  const frames = layers.map((_, i) => ({ x: (i % SHEET_COLUMNS) * cell, y: Math.floor(i / SHEET_COLUMNS) * cell }));
  const box = `${-RIG_PADDING} ${-RIG_PADDING} ${viewBox + RIG_PADDING * 2} ${viewBox + RIG_PADDING * 2}`;
  const cells = layers.map(
    (layer, i) =>
      `<svg x="${frames[i]!.x}" y="${frames[i]!.y}" width="${cell}" height="${cell}" viewBox="${box}">${forStar(layer.svg, star)}</svg>`,
  );
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ${attributes}>${defs}${cells.join('')}</svg>`,
    width,
    height,
    frames,
  };
}

export function rigSheetUrl(sheet: RigSheet): string {
  return toDataUrl(sheet.svg);
}
