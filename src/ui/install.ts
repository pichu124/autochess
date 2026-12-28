import { Capacitor } from '@capacitor/core';
import { create } from 'zustand';
import { t } from '../data';
import { useGameStore } from './store/useGameStore';

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

const isApple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () =>
  window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

interface InstallState {
  /** The browser's own dialog, once it allows installing. */
  prompt: InstallPrompt | null;
  /** iPhones have no dialog, only a menu entry to point at. */
  manual: boolean;
  install: () => void;
}

export const useInstall = create<InstallState>((set, get) => ({
  prompt: null,
  manual: false,
  install: () => {
    const { prompt } = get();
    if (!prompt) {
      useGameStore.getState().pushToast(t('install.apple'), 'info');
      return;
    }
    // A prompt works only once.
    set({ prompt: null });
    void prompt.prompt();
  },
}));

/** Makes the web version installable and playable offline. The Android app has its files with it already. */
export function bindInstall(): void {
  if (Capacitor.isNativePlatform() || !import.meta.env.PROD || window.top !== window.self) return;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    useInstall.setState({ prompt: event as InstallPrompt });
  });
  window.addEventListener('appinstalled', () => useInstall.setState({ prompt: null, manual: false }));
  if (isApple() && !isInstalled()) useInstall.setState({ manual: true });
  navigator.serviceWorker?.register('./sw.js').catch((error: unknown) => {
    console.warn('Offline play is not available', error);
  });
}
