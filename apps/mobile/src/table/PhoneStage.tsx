import { StageHost, useAnchor, useStage, type StageSource } from '@deal-city/table-ui/motion';
import type { GameStatePayload } from '@deal-city/protocol';
import { useCallback, useEffect, useState, type ReactNode, type RefCallback } from 'react';
import type { LocalMatch } from '../match/local-match';
import type { MatchUpdate } from '../match/types';
import type { IdleGate } from './idle-gate';

/** Nobody is on a clock on the phone. */
const payload = ({ view, events }: Pick<MatchUpdate, 'view' | 'events'>): GameStatePayload => ({
  view,
  events,
  deadlines: { turnEndsAt: null, responseEndsAt: {}, turnMs: 0, responseMs: 0 },
});

function sourceOf(match: LocalMatch): StageSource {
  let game = payload(match.current());
  return {
    get() {
      const { view } = match.current();
      // A move nobody was listening for: show the table as it is now.
      if (view.version !== game.view.version) game = payload({ view, events: [] });
      return game;
    },
    subscribe: (listener) =>
      match.subscribe((update) => {
        game = payload(update);
        listener();
      }),
  };
}

/** Animates and sounds the match's moves around the table inside it, and holds the bots meanwhile. */
export function PhoneStage({ match, gate, children }: { match: LocalMatch; gate: IdleGate; children: ReactNode }) {
  const [source] = useState(() => sourceOf(match));
  return (
    <StageHost source={source}>
      <HoldBots gate={gate} />
      {children}
    </StageHost>
  );
}

function HoldBots({ gate }: { gate: IdleGate }) {
  const stage = useStage();
  useEffect(() => gate.attach(stage), [gate, stage]);
  return null;
}

/** An unseen card-shaped place for flights to start and land: a pile's cards have no element of their own. */
export function Spot({ at, className = 'spot' }: { at: string; className?: string }) {
  return <i ref={useAnchor<HTMLElement>(at)} className={className} aria-hidden="true" />;
}

/** One element that is two places at once. */
export function useAnchors<T extends HTMLElement>(first: string, second: string): RefCallback<T> {
  const a = useAnchor<T>(first);
  const b = useAnchor<T>(second);
  return useCallback(
    (el: T | null) => {
      const leaveA = a(el);
      const leaveB = b(el);
      return () => {
        leaveA?.();
        leaveB?.();
      };
    },
    [a, b],
  );
}

/** A bank, and each card in it: a card paid out must leave from here, not from where it was last seen. */
export function BankSpots({ player, cards }: { player: string; cards: readonly string[] }) {
  return (
    <>
      <Spot at={`bank:${player}`} className="spot in-bank" />
      {cards.map((id) => (
        <Spot key={id} at={`card:${id}`} className="spot in-bank" />
      ))}
    </>
  );
}
