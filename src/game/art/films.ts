import type { FilmClips } from '../../core/film';

/**
 * Moving characters: every pose rendered from the 3D model in `art/blender/` (`build.py --film`), packed on one sheet
 * per star level. A character without a film moves as a jointed puppet instead.
 */
const sheets = import.meta.glob<string>('./baked/films/*.webp', { query: '?url', import: 'default', eager: true });
const films = import.meta.glob<BakedFilm>('./baked/films/*.json', { import: 'default', eager: true });

export interface BakedFilm {
  /** Side of the picture in drawing units; the character stands in the middle 128 of it. */
  box: number;
  /** The same side in pixels. */
  cell: number;
  clips: FilmClips;
  /** By star: x, y, w, h on the sheet, then left and top inside the full picture. */
  frames: Record<string, Array<[number, number, number, number, number, number]>>;
}

const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
const urls = new Map(Object.entries(sheets).map(([path, url]) => [nameOf(path), url]));

export const BAKED_FILMS: Readonly<Record<string, BakedFilm>> = Object.fromEntries(
  Object.entries(films).map(([path, film]) => [nameOf(path), film]),
);

/** Where all of them are. */
export const FILM_URLS: readonly string[] = [...urls.values()];

export function filmUrl(key: string, star: number): string | null {
  return urls.get(`${key}_${star}`) ?? null;
}
