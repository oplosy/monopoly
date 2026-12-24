import { rngFromSeed, waitingOn, type GameState } from '@deal-city/engine';
import { randomIntent } from '@deal-city/engine/testing';
import { vi } from 'vitest';
import { createLocalMatch, type LocalMatch, type LocalMatchOptions } from '../src/match/local-match';
import type { MatchSeat, MatchUpdate, SavedMatch } from '../src/match/types';

export const SEATS: MatchSeat[] = [
  { playerId: 'me', name: 'You', avatar: 0, bot: false },
  { playerId: 'bora', name: 'Bora', avatar: 1, bot: true },
  { playerId: 'cleo', name: 'Cleo', avatar: 2, bot: true },
];

export interface Table {
  match: LocalMatch;
  updates: MatchUpdate[];
  saves: (SavedMatch | null)[];
  /** The match's full state, read from its last save. */
  state(): GameState;
}

/** A match with everything it publishes and saves recorded. Needs fake timers. */
export function openTable(from: LocalMatchOptions['from'], options: Partial<LocalMatchOptions> = {}): Table {
  const saves: (SavedMatch | null)[] = [];
  const updates: MatchUpdate[] = [];
  let last = 'state' in from ? from.state : null;
  const match = createLocalMatch({
    random: () => 0.5,
    ...options,
    from,
    onSave: (save) => {
      saves.push(save);
      if (save) last = save.state;
    },
  });
  match.subscribe((u) => updates.push(u));
  return { match, updates, saves, state: () => last! };
}

export const saved = (state: GameState): SavedMatch => ({
  format: 1,
  seats: SEATS.filter((s) => state.players.some((p) => p.id === s.playerId)),
  state,
});

/** Plays on, the human at random, until someone wins; returns the winner. */
export async function playOut(table: Table, seed: number): Promise<string> {
  let rng = rngFromSeed(seed);
  for (let i = 0; i < 3000; i++) {
    const { winner } = table.match.current().view;
    if (winner) return winner;
    if (waitingOn(table.state()).includes('me')) {
      const [intent, next] = randomIntent(table.state(), 'me', rng);
      rng = next;
      const result = await table.match.send(intent);
      if (!result.ok) throw new Error(`${intent.type} was refused: ${result.error}`);
    } else {
      const version = table.match.current().view.version;
      await vi.advanceTimersByTimeAsync(2000);
      if (table.match.current().view.version === version) throw new Error('the match is stuck');
    }
  }
  throw new Error('the match never ended');
}
