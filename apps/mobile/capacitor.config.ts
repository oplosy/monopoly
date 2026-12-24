import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dev.dealcity.preview',
  appName: 'Deal City',
  webDir: 'dist',
  backgroundColor: '#0b2147',
  plugins: {
    SystemBars: { insetsHandling: 'css', initialViewportFitValueHint: 'cover', hidden: true },
  },
};

export default config;
