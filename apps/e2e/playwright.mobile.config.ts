import { defineConfig } from '@playwright/test';

const PORT = 3200;

/** The phone app, built with its test scenes, in a touch browser the size of a phone. */
export default defineConfig({
  testDir: './mobile',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  },
  // Frames are measured last and alone: other browsers at work would slow them.
  projects: [
    { name: 'table', testIgnore: 'motion.spec.ts', use: { channel: 'chrome' } },
    { name: 'frames', testMatch: 'motion.spec.ts', dependencies: ['table'], use: { channel: 'chrome' } },
    // Apple's browser engine, which the iPhone app runs in. Only GitHub's Mac has it installed.
    ...(process.env.WEBKIT ? [{ name: 'webkit', testIgnore: 'motion.spec.ts', use: { browserName: 'webkit' as const } }] : []),
  ],
  webServer: {
    command: `pnpm --filter @deal-city/mobile exec vite build --mode scenes && pnpm --filter @deal-city/mobile exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
