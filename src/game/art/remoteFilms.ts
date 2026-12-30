import { Capacitor } from '@capacitor/core';
import { UPDATE_CONFIG } from '../../data';
import { FILM_URLS } from './films';

/** The Android app comes with a few films only. It fetches the others from the site and keeps them. */
const SHELF = 'autochess-films';

async function decode(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

const nameOf = (url: string) => url.slice(url.lastIndexOf('/') + 1);
const siteUrl = (url: string) => `${UPDATE_CONFIG.url}assets/${nameOf(url)}`;

async function isOnDevice(url: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    return response.ok && response.headers.get('content-type')?.startsWith('image/') === true;
  } catch {
    return false;
  }
}

async function fromSite(url: string): Promise<Response> {
  const shelf = await caches.open(SHELF);
  const kept = await shelf.match(siteUrl(url));
  if (kept) return kept;
  const fresh = await fetch(siteUrl(url));
  if (!fresh.ok) throw new Error(`${nameOf(url)}: ${fresh.status}`);
  await shelf.put(siteUrl(url), fresh.clone());
  return fresh;
}

export async function loadFilm(url: string): Promise<HTMLImageElement> {
  if (!Capacitor.isNativePlatform() || (await isOnDevice(url))) return decode(url);
  const local = URL.createObjectURL(await (await fromSite(url)).blob());
  try {
    return await decode(local);
  } finally {
    URL.revokeObjectURL(local);
  }
}

export async function hasAllFilms(): Promise<boolean> {
  const found = await Promise.all(FILM_URLS.map(isOnDevice));
  return found.every(Boolean);
}

/** Fetches the films the app came without, one after the other, and drops those of older builds. */
export async function keepAllFilms(): Promise<void> {
  const shelf = await caches.open(SHELF);
  const wanted = new Set(FILM_URLS.map(siteUrl));
  for (const { url } of await shelf.keys()) if (!wanted.has(url)) await shelf.delete(url);
  for (const url of FILM_URLS) if (!(await isOnDevice(url))) await fromSite(url);
}
