import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.autochess.explorer',
  appName: 'Cờ Tự Động: Thám Hiểm',
  webDir: 'dist',
  android: {
    backgroundColor: '#0b101d',
  },
  plugins: {
    SystemBars: {
      style: 'DARK',
    },
  },
};

export default config;
