import { describe, expect, it } from 'vitest';
import { decideUpdate, pickBundle, readRelease, toManifest } from '../core/update';

const HASH = 'a'.repeat(64);
const release = { build: 200, needs: 50, files: [{ name: 'index.html', hash: HASH }, { name: 'assets/a b.js', hash: HASH }] };
const app = { build: 100, native: 60, skip: 0 };

describe('reading what the site offers', () => {
  it('takes a complete list', () => {
    expect(readRelease(JSON.parse(JSON.stringify(release)))).toEqual(release);
  });

  it('refuses anything that could install a broken game', () => {
    const bad: unknown[] = [
      null,
      'text',
      { ...release, build: '200' },
      { ...release, build: Number.NaN },
      { ...release, needs: undefined },
      { ...release, files: [] },
      { ...release, files: [{ name: 'assets/a.js', hash: HASH }] },
      { ...release, files: [...release.files, { name: '../x', hash: HASH }] },
      { ...release, files: [...release.files, { name: '/x', hash: HASH }] },
      { ...release, files: [...release.files, { name: 'x', hash: 'short' }] },
      { ...release, files: [null] },
    ];
    for (const value of bad) expect(readRelease(value)).toBeNull();
  });
});

describe('deciding what to do with it', () => {
  it('downloads only a newer build', () => {
    expect(decideUpdate(release, app)).toBe('download');
    expect(decideUpdate(release, { ...app, build: 200 })).toBe('none');
    expect(decideUpdate(release, { ...app, build: 300 })).toBe('none');
  });

  it('asks for a new app when the installed one is too old for it', () => {
    expect(decideUpdate(release, { ...app, native: 49 })).toBe('app');
  });

  it('does not try again a build that failed to start', () => {
    expect(decideUpdate(release, { ...app, skip: 200 })).toBe('none');
    expect(decideUpdate({ ...release, build: 201 }, { ...app, skip: 200 })).toBe('download');
  });
});

describe('opening a downloaded build', () => {
  const bundle = (id: string, version: string, status: string) => ({ id, version, status });

  it('takes the newest complete one that is newer than the game now running', () => {
    const bundles = [bundle('old', '90', 'success'), bundle('b', '150', 'pending'), bundle('c', '180', 'pending')];
    expect(pickBundle(bundles, app)).toBe('c');
    expect(pickBundle(bundles, { ...app, build: 180 })).toBeNull();
  });

  it('leaves alone what is unfinished, failed or not ours', () => {
    const bundles = [bundle('a', '150', 'downloading'), bundle('b', '160', 'error'), bundle('c', 'builtin', 'success'), bundle('d', '170', 'pending')];
    expect(pickBundle(bundles, { ...app, skip: 170 })).toBeNull();
  });
});

it('never opens the build that is already open, or the game would reload for ever', () => {
  expect(pickBundle([{ id: 'c', version: '180', status: 'success' }], { ...app, open: 'c' })).toBeNull();
});

it('leaves out films when they are fetched one by one', () => {
  const file = { name: 'assets/film.webp', hash: HASH, late: true };
  const read = readRelease({ ...release, files: [...release.files, file] })!;
  expect(toManifest(read, 'https://example.com/').map(({ file_name }) => file_name)).toContain(file.name);
  expect(toManifest(read, 'https://example.com/', true).map(({ file_name }) => file_name)).toEqual(['index.html', 'assets/a b.js']);
});

it('points every file at the site, past old copies in caches', () => {
  expect(toManifest(release, 'https://example.com/game/')).toEqual([
    { file_name: 'index.html', file_hash: HASH, download_url: 'https://example.com/game/index.html?v=200' },
    { file_name: 'assets/a b.js', file_hash: HASH, download_url: 'https://example.com/game/assets/a%20b.js?v=200' },
  ]);
});
