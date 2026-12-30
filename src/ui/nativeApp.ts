import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { planReminder } from './reminder';
import { useGameStore } from './store/useGameStore';

/** Hooks up the Android back button and app lifecycle. Does nothing on the web. */
export function bindNativeApp(): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined;

  void planReminder(true);
  const listeners = [
    NativeApp.addListener('backButton', () => {
      if (!useGameStore.getState().handleBack()) void NativeApp.minimizeApp();
    }),
    NativeApp.addListener('appStateChange', ({ isActive }) => {
      useGameStore.getState().setAppActive(isActive);
      void planReminder(isActive);
    }),
  ];

  return () => {
    for (const listener of listeners) void listener.then((handle) => handle.remove());
  };
}
