import { App as Phone } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { goBack } from './back';

/** True in the installed app, false in a browser. */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

/** Android's back goes one step back in the game. With nowhere left to go the app is put away, not closed. */
export function connectBack(): void {
  if (!isNativeApp()) return;
  void Phone.addListener('backButton', () => {
    if (!goBack()) void Phone.minimizeApp();
  });
}

/** Tells when the player leaves the game and when they are back. Returns the way to stop listening. */
export function followPresence(onChange: (here: boolean) => void): () => void {
  let active = true;
  let was = true;
  const tell = () => {
    const here = active && !document.hidden;
    if (here === was) return;
    was = here;
    onChange(here);
  };
  document.addEventListener('visibilitychange', tell);
  // Some phones keep a page "visible" behind another app; there the app itself knows better.
  const phone = isNativeApp()
    ? Phone.addListener('appStateChange', ({ isActive }) => {
        active = isActive;
        tell();
      })
    : null;
  return () => {
    document.removeEventListener('visibilitychange', tell);
    void phone?.then((listener) => listener.remove());
  };
}
