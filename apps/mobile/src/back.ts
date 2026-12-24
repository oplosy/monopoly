import { useEffect, useRef } from 'react';

const handlers: (() => void)[] = [];

/** While `active`, going back does this instead of what was there before it. */
export function useBack(handler: () => void, active = true): void {
  const latest = useRef(handler);
  useEffect(() => void (latest.current = handler));
  useEffect(() => {
    if (!active) return;
    const run = () => latest.current();
    handlers.push(run);
    return () => void handlers.splice(handlers.indexOf(run), 1);
  }, [active]);
}

/** One step back. False when there is nowhere to go, so the app itself may close. */
export function goBack(): boolean {
  const handler = handlers.at(-1);
  handler?.();
  return handler !== undefined;
}
