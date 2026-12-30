import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { create } from 'zustand';
import { decideUpdate, pickBundle, readRelease, toManifest } from '../core/update';
import { t, UPDATE_CONFIG } from '../data';
import { hasAllFilms } from '../game/art/remoteFilms';
import { useGameStore } from './store/useGameStore';

const FAILED_KEY = 'autochess_failed_build_v1';
const CHECK_EVERY_MS = 10 * 60_000;
const START_LIMIT_MS = 3_000;

interface UpdateState {
  /** `ready`: downloaded, opens with the next start. `app`: needs a newer app than the installed one. */
  status: 'idle' | 'ready' | 'app';
  bundleId: string | null;
  openNow: () => void;
}

/** The module, not the plugin itself: a promise would take the plugin for another promise and call its `then`. */
const updater = () => import('@capgo/capacitor-updater');
const failedBuild = () => Number(localStorage.getItem(FAILED_KEY)) || 0;

export const useUpdate = create<UpdateState>((set, get) => ({
  status: 'idle',
  bundleId: null,
  openNow: () => {
    const { bundleId } = get();
    if (!bundleId) return;
    void updater()
      .then(({ CapacitorUpdater }) => CapacitorUpdater.set({ id: bundleId }))
      .catch(() => set({ status: 'idle', bundleId: null }));
  },
}));

/** Before anything is drawn: moves on to a build that an earlier run downloaded. */
export async function openDownloaded(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const find = async () => {
    const { CapacitorUpdater: plugin } = await updater();
    // Told once, after a build did not start and the one before it came back.
    const failed = await plugin.getFailedUpdate();
    if (failed) localStorage.setItem(FAILED_KEY, failed.bundle.version);
    const [{ bundles }, { bundle: open }] = await Promise.all([plugin.list(), plugin.current()]);
    return pickBundle(bundles, { build: __BUILD__, skip: failedBuild(), open: open.id });
  };
  const giveUp = new Promise<null>((resolve) => setTimeout(resolve, START_LIMIT_MS, null));
  try {
    const id = await Promise.race([find(), giveUp]);
    // The page is replaced here; when that fails, the game goes on as it is.
    if (id) await (await updater()).CapacitorUpdater.set({ id });
  } catch (error) {
    console.warn('Could not open the downloaded build', error);
  }
}

async function check(): Promise<void> {
  const response = await fetch(`${UPDATE_CONFIG.url}update.json`, { cache: 'no-store' });
  const release = response.ok ? readRelease(await response.json()) : null;
  if (!release) return;
  const { build } = await NativeApp.getInfo();
  const next = decideUpdate(release, { build: __BUILD__, native: Number(build), skip: failedBuild() });
  if (next === 'none') return;
  if (next === 'app') {
    useUpdate.setState({ status: 'app' });
    return;
  }
  const { CapacitorUpdater: plugin } = await updater();
  const version = String(release.build);
  const { bundles } = await plugin.list();
  const known = bundles.find((bundle) => bundle.version === version && bundle.status === 'pending');
  const { id } =
    // Films that came with the app are taken over; those it came without stay on the site until they are wanted.
    known ??
    (await plugin.download({ url: UPDATE_CONFIG.url, version, manifest: toManifest(release, UPDATE_CONFIG.url, !(await hasAllFilms())) }));
  if (useUpdate.getState().bundleId === id) return;
  useUpdate.setState({ status: 'ready', bundleId: id });
  useGameStore.getState().pushToast(t('update.ready'), 'info');
}

/** Keeps the installed app up to date from the website. The web version does this by itself. */
export function bindUpdate(): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;
  // The game is on screen: this build works, no need to go back to the one before.
  void updater().then(({ CapacitorUpdater }) => CapacitorUpdater.notifyAppReady());

  let checkedAt = -Infinity;
  let isBusy = false;
  const run = () => {
    if (isBusy || document.visibilityState === 'hidden' || Date.now() - checkedAt < CHECK_EVERY_MS) return;
    isBusy = true;
    check()
      .then(() => (checkedAt = Date.now()))
      // Offline, or the site is being replaced: the next return to the game tries again.
      .catch((error: unknown) => console.warn('Could not update', error))
      .finally(() => (isBusy = false));
  };
  run();
  document.addEventListener('visibilitychange', run);
  return () => document.removeEventListener('visibilitychange', run);
}
