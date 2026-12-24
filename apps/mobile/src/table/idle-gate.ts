import type { Stage } from '@deal-city/table-ui/motion';

export interface IdleGate {
  /** The stage bots wait for; the returned function lets them go when the table leaves. */
  attach(stage: Stage): () => void;
  /** Resolves once no card is flying. Without a stage, at once. */
  whenIdle(): Promise<void>;
}

/** Lets the match's bots wait for the animations, which start and stop with the table on screen. */
export function createIdleGate(): IdleGate {
  let stage: Stage | null = null;
  const waiting = new Set<() => void>();
  const release = () => {
    for (const go of waiting) go();
    waiting.clear();
  };
  return {
    attach(next) {
      stage = next;
      const unsubscribe = next.subscribe(() => {
        if (!next.getState().busy) release();
      });
      return () => {
        unsubscribe();
        if (stage === next) stage = null;
        release();
      };
    },
    async whenIdle() {
      // The match asks just before it tells the screen of a move: look once the screen has heard.
      await Promise.resolve();
      if (stage?.getState().busy) await new Promise<void>((go) => waiting.add(go));
    },
  };
}
