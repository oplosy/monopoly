import { afterEach, expect, it, vi } from 'vitest';

const debugging = async () => (await import('../capacitor.config')).default.android?.webContentsDebuggingEnabled;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('lets a computer look inside the app only in a check build', async () => {
  vi.stubEnv('CHECK_BUILD', '');
  expect(await debugging()).toBe(false);
  vi.resetModules();
  vi.stubEnv('CHECK_BUILD', '1');
  expect(await debugging()).toBe(true);
});
