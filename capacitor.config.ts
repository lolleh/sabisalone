import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lolleh.sabisalone',
  appName: 'SabiSalone',
  webDir: 'dist',
  server: {
    url: 'https://sabisalone.lollehvambaa.workers.dev'
  }
};

export default config;
