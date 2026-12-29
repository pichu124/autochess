import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.autochess.explorer',
  appName: 'Cờ Tự Động: Thám Hiểm',
  webDir: 'dist',
  android: {
    backgroundColor: '#0b101d',
  },
  plugins: {
    // Only the game itself asks this plugin for anything; it reports to no one.
    CapacitorUpdater: {
      autoUpdate: 'off',
      updateUrl: '',
      statsUrl: '',
      channelUrl: '',
      appReadyTimeout: 30_000,
      stripShakeMenu: true,
    },
    SystemBars: {
      style: 'DARK',
    },
  },
};

export default config;
