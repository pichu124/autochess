import type Phaser from 'phaser';
import type { StarLevel } from '../../core/types';
import { BAKED_FILMS, filmUrl } from '../art/films';
import { loadFilm } from '../art/remoteFilms';

/** Films nobody shows are kept up to this many in total, in case they are wanted again. */
const KEPT = 16;

interface Loaded {
  users: number;
  lastUsed: number;
  ready: Promise<boolean>;
}

/** Films of one game, by texture key. They are big, so only those on screen are in memory. */
const shelves = new WeakMap<Phaser.Textures.TextureManager, Map<string, Loaded>>();
let clock = 0;

function shelfOf(scene: Phaser.Scene): Map<string, Loaded> {
  let shelf = shelves.get(scene.textures);
  if (!shelf) shelves.set(scene.textures, (shelf = new Map()));
  return shelf;
}

export function filmTextureKey(key: string, star: StarLevel): string {
  return `film_${key}_${star}`;
}

async function load(scene: Phaser.Scene, key: string, star: StarLevel, url: string): Promise<boolean> {
  try {
    const image = await loadFilm(url);
    const film = BAKED_FILMS[key]!;
    const texture = scene.textures.addImage(filmTextureKey(key, star), image);
    if (!texture) return false;
    film.frames[star]!.forEach(([x, y, w, h, left, top], i) => {
      texture.add(i, 0, x, y, w, h)?.setTrim(film.cell, film.cell, left, top, w, h);
    });
    return true;
  } catch (error) {
    console.warn(`Film of ${key} could not be loaded`, error);
    return false;
  }
}

/** Puts away the films that have gone unused for longest. */
function tidy(scene: Phaser.Scene, shelf: Map<string, Loaded>): void {
  const idle = [...shelf].filter(([, film]) => film.users === 0).sort(([, a], [, b]) => a.lastUsed - b.lastUsed);
  for (const [texture] of idle.slice(0, Math.max(0, shelf.size - KEPT))) {
    shelf.delete(texture);
    if (scene.textures.exists(texture)) scene.textures.remove(texture);
  }
}

/** Asks for a film. `ready` hears once it can be shown. Returns what to call when it is no longer needed, or null when there is no film. */
export function borrowFilm(scene: Phaser.Scene, key: string, star: StarLevel, ready: () => void): (() => void) | null {
  const url = filmUrl(key, star);
  if (!BAKED_FILMS[key]?.frames[star] || !url) return null;
  const shelf = shelfOf(scene);
  const name = filmTextureKey(key, star);
  let film = shelf.get(name);
  if (!film) shelf.set(name, (film = { users: 0, lastUsed: 0, ready: load(scene, key, star, url) }));
  const mine = film;
  mine.users += 1;
  let wanted = true;
  void mine.ready.then((loaded) => {
    if (loaded && wanted) ready();
  });
  return () => {
    if (!wanted) return;
    wanted = false;
    mine.users -= 1;
    mine.lastUsed = clock += 1;
    void mine.ready.then(() => tidy(scene, shelf));
  };
}
