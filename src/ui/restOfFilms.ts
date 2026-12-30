import { Capacitor } from '@capacitor/core';
import { mayFetchRest } from '../core/pictures';
import { PICTURE_CONFIG } from '../data';
import { keepAllFilms } from '../game/art/remoteFilms';
import { useGameStore } from './store/useGameStore';

interface Line {
  saveData?: boolean;
  type?: string;
}

function mayFetch(): boolean {
  const { saveData = false, type } = (navigator as Navigator & { connection?: Line }).connection ?? {};
  return mayFetchRest({
    hasCleared: useGameStore.getState().saveState.highestStageCleared > 0,
    isInstalled: window.matchMedia('(display-mode: standalone)').matches,
    saveData,
    line: type,
  });
}

/** Once somebody stays, fetches the films they have not seen yet, so the game is whole without a connection too. */
export function bindRestOfFilms(): void {
  if (!import.meta.env.PROD) return;
  setTimeout(() => {
    if (!mayFetch()) return;
    if (Capacitor.isNativePlatform()) {
      keepAllFilms().catch((error: unknown) => console.warn('Some films are still missing', error));
      return;
    }
    navigator.serviceWorker?.controller?.postMessage('keepRest');
  }, PICTURE_CONFIG.restAfterSec * 1000);
}
