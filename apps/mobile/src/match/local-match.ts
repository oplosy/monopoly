import { chooseIntent } from '@deal-city/bot';
import {
  applyIntent, autoIntent, createGame, viewFor, waitingOn,
  type ApplyResult, type GameEvent, type GameState, type Intent,
} from '@deal-city/engine';
import type { Match, MatchSeat, MatchUpdate, SavedMatch } from './types';

/** A bot's shortest pause before a move, and how much longer it may take. */
const THINK_MS = 1000;
const THINK_EXTRA_MS = 1000;

export interface LocalMatch extends Match {
  /** The app went to the background: bots stop until `resume`. */
  pause(): void;
  resume(): void;
}

export interface LocalMatchOptions {
  from: { seats: MatchSeat[]; seed: number | readonly number[] } | SavedMatch;
  /** Called when a new game is dealt and after every move; null once the game is over. */
  onSave?(save: SavedMatch | null): void;
  /** Resolves when the screen has finished animating. */
  whenIdle?(): Promise<void>;
  /** Multiplies the bots' pauses; browser checks play faster. */
  pace?: number;
  /** A number in [0, 1), as Math.random. */
  random?(): number;
}

/**
 * A match played on this device: it owns the full state and plays the server's part. The screen only
 * gets the human player's view, and a bot only its own.
 */
export function createLocalMatch({ from, onSave, whenIdle = async () => undefined, pace = 1, random = Math.random }: LocalMatchOptions): LocalMatch {
  const { seats } = from;
  const humans = seats.filter((s) => !s.bot);
  if (humans.length !== 1) throw new Error('a local match needs exactly one human seat');
  const me = humans[0]!.playerId;
  const listeners = new Set<(update: MatchUpdate) => void>();
  let state: GameState = 'state' in from ? from.state : createGame(seats.map((s) => s.playerId), from.seed).state;
  let paused = false;
  let left = false;
  /** Updates the listeners have not heard yet, and whether they are being told. */
  const news: MatchUpdate[] = [];
  let telling = false;
  /** The bot move being waited for. Replacing it calls the move off. */
  let thinking: object | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const update = (events: GameEvent[]): MatchUpdate => ({ view: viewFor(state, me), events, seats });
  const save = () => onSave?.(state.winner ? null : { format: 1, seats, state });
  const waitingBot = () => waitingOn(state).find((id) => id !== me);

  function stopThinking(): void {
    clearTimeout(timer);
    thinking = null;
  }

  async function think(): Promise<void> {
    if (paused || left || thinking || !waitingBot()) return;
    const turn = {};
    thinking = turn;
    await whenIdle().catch(() => undefined);
    if (thinking !== turn) return;
    timer = setTimeout(() => {
      thinking = null;
      // The human may have moved meanwhile, so the bot decides from the state as it is now.
      const id = waitingBot();
      if (id) botMove(id);
      else void think();
    }, pace * (THINK_MS + THINK_EXTRA_MS * random()));
  }

  function botMove(id: string): void {
    let result: ApplyResult | undefined;
    try {
      result = applyIntent(state, id, chooseIntent(viewFor(state, id), random));
    } catch (err) {
      console.error(`bot ${id} failed to choose a move`, err);
    }
    // A bot must never hold the game up: the engine's own default is always legal.
    if (!result?.ok) result = applyIntent(state, id, autoIntent(state, id)!);
    if (result.ok) accept(result);
  }

  /** Delivers updates in order, even when a listener answers one with another move, or leaves. */
  function tell(): void {
    if (telling) return;
    telling = true;
    for (let next = news.shift(); next; next = news.shift()) {
      const current = next;
      for (const listener of [...listeners]) {
        if (!left) safely('showing a move', () => listener(current));
      }
    }
    telling = false;
  }

  function accept(result: Extract<ApplyResult, { ok: true }>): void {
    state = result.state;
    // A new move on screen: a bot already thinking starts over, so its move does not overlap this one.
    stopThinking();
    void think();
    safely('saving', save);
    news.push(update(result.events));
    tell();
  }

  if (!('state' in from)) safely('saving', save);
  void think();

  return {
    current: () => update([]),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    async send(intent: Intent) {
      if (left) return { ok: false, error: 'notPlaying' };
      const result = applyIntent(state, me, intent);
      if (!result.ok) return result;
      accept(result);
      return { ok: true };
    },
    pause() {
      paused = true;
      stopThinking();
    },
    resume() {
      paused = false;
      void think();
    },
    leave() {
      left = true;
      stopThinking();
      listeners.clear();
    },
  };
}

/** The move already counts: a failure around it is logged and must not stop the match. */
function safely(what: string, run: () => void): void {
  try {
    run();
  } catch (err) {
    console.error(`${what} failed`, err);
  }
}

/** A seed no one can guess: 8 crypto-random 32-bit words. */
export function randomSeed(): number[] {
  return [...crypto.getRandomValues(new Uint32Array(8))];
}
