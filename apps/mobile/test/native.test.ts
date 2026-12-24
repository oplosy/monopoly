// @vitest-environment jsdom
import { Capacitor } from '@capacitor/core';
import { beforeEach, expect, it, vi } from 'vitest';
import { connectBack, followPresence } from '../src/native';
import { goBack } from '../src/back';

const phone = vi.hoisted(() => ({
  heard: new Map<string, (event: unknown) => void>(),
  minimizeApp: vi.fn(async () => undefined),
}));
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: async (name: string, run: (event: unknown) => void) => {
      phone.heard.set(name, run);
      return { remove: async () => void phone.heard.delete(name) };
    },
    minimizeApp: phone.minimizeApp,
  },
}));
vi.mock('../src/back', () => ({ goBack: vi.fn() }));

const hide = (hidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  document.dispatchEvent(new Event('visibilitychange'));
};
const active = (isActive: boolean) => phone.heard.get('appStateChange')!({ isActive });

beforeEach(() => {
  phone.heard.clear();
  phone.minimizeApp.mockClear();
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
});

it('puts the app away only when back has nothing left to do', () => {
  connectBack();
  vi.mocked(goBack).mockReturnValueOnce(true).mockReturnValueOnce(false);
  phone.heard.get('backButton')!({});
  expect(phone.minimizeApp).not.toHaveBeenCalled();
  phone.heard.get('backButton')!({});
  expect(phone.minimizeApp).toHaveBeenCalledOnce();
});

it('is present only while the page shows and the app is active', async () => {
  const seen: boolean[] = [];
  const stop = followPresence((here) => seen.push(here));
  active(false);
  hide(true);
  // The two signals come back in either order.
  active(true);
  hide(false);
  expect(seen).toEqual([false, true]);
  stop();
  await Promise.resolve();
  hide(true);
  expect(seen).toHaveLength(2);
  expect(phone.heard.size).toBe(0);
});
