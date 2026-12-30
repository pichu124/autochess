/** What the site says it holds: one entry per file, so the app fetches only those that changed. */
export interface Release {
  /** Seconds since 1970 of the commit it was built from; a later build is a newer one. */
  build: number;
  /** The oldest installed app this build can run in. */
  needs: number;
  /** `late` files are fetched one by one when the app came without them. */
  files: Array<{ name: string; hash: string; late?: boolean }>;
}

export interface RunningApp {
  /** The build of the game now running. */
  build: number;
  /** The build the installed app came with. */
  native: number;
  /** A build that failed to start, or 0. */
  skip: number;
}

/** Null unless the list is complete enough to install. */
export function readRelease(value: unknown): Release | null {
  const { build, needs, files } = (value ?? {}) as Partial<Record<keyof Release, unknown>>;
  if (!Number.isInteger(build) || !Number.isInteger(needs) || !Array.isArray(files)) return null;
  const read: Release['files'] = [];
  for (const file of files as unknown[]) {
    const { name, hash, late } = (file ?? {}) as Record<string, unknown>;
    if (typeof name !== 'string' || name === '' || name.startsWith('/') || name.split('/').includes('..')) return null;
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) return null;
    read.push({ name, hash, ...(late === true && { late }) });
  }
  if (!read.some(({ name }) => name === 'index.html')) return null;
  return { build: build as number, needs: needs as number, files: read };
}

export function decideUpdate({ build, needs }: Pick<Release, 'build' | 'needs'>, app: RunningApp): 'none' | 'download' | 'app' {
  if (build <= app.build || build === app.skip) return 'none';
  return needs > app.native ? 'app' : 'download';
}

/** The downloaded build to open instead of the running one, or null. */
export function pickBundle(
  bundles: ReadonlyArray<{ id: string; version: string; status: string }>,
  { build, skip, open }: Pick<RunningApp, 'build' | 'skip'> & { open?: string },
): string | null {
  let best: { id: string; build: number } | null = null;
  for (const { id, version, status } of bundles) {
    const found = Number(version);
    if (id === open || (status !== 'pending' && status !== 'success')) continue;
    if (found > build && found !== skip && found > (best?.build ?? 0)) best = { id, build: found };
  }
  return best?.id ?? null;
}

/** The list in the form the updater plugin takes, on wish without the late files. */
export function toManifest({ build, files }: Release, url: string, withoutLate = false): Array<{ file_name: string; file_hash: string; download_url: string }> {
  return files.filter(({ late }) => !late || !withoutLate).map(({ name, hash }) => ({
    file_name: name,
    file_hash: hash,
    download_url: `${url}${name.split('/').map(encodeURIComponent).join('/')}?v=${build}`,
  }));
}
