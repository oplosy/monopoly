import { useCallback, useLayoutEffect, useState, type RefCallback } from 'react';

/** What the table's own padding takes at least, above and below; sizes.ts already counts it. */
const PADDING = 12;

/** The room the table has, followed as it changes: the window, less what a notch or gesture bar takes of its height. */
export function useScreen(): [RefCallback<HTMLElement>, { width: number; height: number }] {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [size, setSize] = useState(read);
  const [inner, setInner] = useState(Infinity);
  useLayoutEffect(() => {
    const onResize = () => setSize(read());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(([entry]) => {
      // Zero while the phone is upright and the table hidden.
      if (entry!.contentRect.height > 0) setInner(entry!.contentRect.height + PADDING);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, { width: size.width, height: Math.min(size.height, inner) }];
}

/** The inner width of the element the ref is given to. */
export function useWidth<T extends HTMLElement>(): [RefCallback<T>, number] {
  const [width, setWidth] = useState(0);
  const ref = useCallback((el: T | null) => {
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, width];
}
