import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UPDATE_CONFIG } from '../data';
import { FILM_URLS } from '../game/art/films';
import { hasAllFilms, keepAllFilms } from '../game/art/remoteFilms';

/** A phone with an app that came with some of the films, and the site it was built from. */
function phone(came: readonly string[]) {
  const shelf = new Map<string, Response>();
  const asked: string[] = [];
  vi.stubGlobal('caches', {
    open: async () => ({
      match: async (url: string) => shelf.get(url)?.clone(),
      put: async (url: string, response: Response) => void shelf.set(url, response),
      keys: async () => [...shelf.keys()].map((url) => ({ url })),
      delete: async (url: string) => shelf.delete(url),
    }),
  });
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.startsWith(UPDATE_CONFIG.url)) {
      asked.push(url);
      return new Response('film', { headers: { 'content-type': 'image/webp' } });
    }
    // The web view answers with the page itself for files it does not have.
    return new Response('x', { headers: { 'content-type': came.includes(url) ? 'image/webp' : 'text/html' } });
  });
  return { shelf, asked };
}

describe('the films the app came without', () => {
  beforeEach(() => expect(FILM_URLS.length).toBeGreaterThan(20));
  afterEach(() => vi.unstubAllGlobals());

  it('are noticed', async () => {
    phone(FILM_URLS);
    expect(await hasAllFilms()).toBe(true);
    phone(FILM_URLS.slice(1));
    expect(await hasAllFilms()).toBe(false);
  });

  it('are fetched once and kept, and those of an older build are dropped', async () => {
    const { shelf, asked } = phone(FILM_URLS.slice(3));
    shelf.set(`${UPDATE_CONFIG.url}assets/old.webp`, new Response('old'));
    await keepAllFilms();
    await keepAllFilms();
    expect(asked).toHaveLength(3);
    expect(shelf.size).toBe(3);
  });
});
