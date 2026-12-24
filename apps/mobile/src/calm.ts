import { MOTION_KEY, setMotion } from '@deal-city/table-ui/motion';

/**
 * On the first launch, animations start off when the phone asks for less motion (Android also does in battery saver).
 * True when that just happened, so the app can say so: it must never look like the animations are missing.
 */
export function followPhoneMotion(): boolean {
  try {
    if (localStorage.getItem(MOTION_KEY) !== null) return false;
  } catch {
    return false;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) setMotion('off');
  return calm;
}
