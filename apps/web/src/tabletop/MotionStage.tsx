import { useMemo, type ReactNode } from 'react';
import { StageHost, type StageSource } from '@deal-city/table-ui/motion';
import { useGameStoreApi } from '../store/context';

/** The animation host at the web table: it plays the store's game payloads. */
export function MotionStage({ children }: { children: ReactNode }) {
  const store = useGameStoreApi();
  const source = useMemo<StageSource>(
    () => ({
      get: () => store.getState().game,
      subscribe: (listener) =>
        store.subscribe((s, prev) => {
          if (s.game !== prev.game) listener();
        }),
    }),
    [store],
  );
  return <StageHost source={source}>{children}</StageHost>;
}
