import type { GameEvent, GameState, GameView, Intent } from '@deal-city/engine';

export interface MatchSeat {
  playerId: string;
  name: string;
  avatar: number;
  bot: boolean;
}

export interface MatchUpdate {
  /** What the human player may see. */
  view: GameView;
  /** What led to this view; empty when it is only being read. */
  events: GameEvent[];
  seats: MatchSeat[];
}

export type SendResult = { ok: true } | { ok: false; error: string };

/** What a screen needs from any match; an online one can implement it later. */
export interface Match {
  current(): MatchUpdate;
  subscribe(listener: (update: MatchUpdate) => void): () => void;
  send(intent: Intent): Promise<SendResult>;
  /** Ends this session at the table. A saved game stays saved. */
  leave(): void;
}

/** Everything needed to continue a match on this device. */
export interface SavedMatch {
  format: 1;
  seats: MatchSeat[];
  state: GameState;
}
