import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.github.oplosy.deedcards',
  appName: 'Deed Rush',
  webDir: 'dist',
  backgroundColor: '#0b2147',
  // A check build may be looked into from a computer. A store build never sets CHECK_BUILD.
  android: { webContentsDebuggingEnabled: process.env.CHECK_BUILD === '1' },
  plugins: {
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover', hidden: true },
  },
};

export default config;
