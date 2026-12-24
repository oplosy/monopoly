import type { LogEntry } from '@deal-city/table-ui/play';
import { useEffect, useState } from 'react';
import { createLocalMatch, randomSeed, type LocalMatch } from './match/local-match';
import type { MatchSeat, MatchUpdate, SavedMatch } from './match/types';
import { PhoneTable } from './table/PhoneTable';
import { NewGameButtons } from './table/sheets/MenuSheet';
import { TEXT } from './text';

const SEATS: MatchSeat[] = [
  { playerId: 'me', name: 'You', avatar: 0, bot: false },
  { playerId: 'bora', name: 'Bora', avatar: 1, bot: true },
  { playerId: 'cleo', name: 'Cleo', avatar: 2, bot: true },
];
const LOG_LIMIT = 60;

export interface AppProps {
  /** A match to open at once, instead of the start screen. */
  open?: SavedMatch;
  /** Fixed deals and faster bots, for browser checks. */
  seed?: number;
  pace?: number;
}

export function App({ open, seed, pace }: AppProps) {
  const [match, setMatch] = useState<LocalMatch | null>(() => (open ? createLocalMatch({ from: open, pace }) : null));
  const newGame = (bots: 1 | 2) => {
    match?.leave();
    goFullScreen();
    setMatch(createLocalMatch({ from: { seats: SEATS.slice(0, 1 + bots), seed: seed ?? randomSeed() }, pace }));
  };
  return (
    <>
      <p className="turn-phone">{TEXT.turnPhone}</p>
      {match ? <MatchTable key={matchKey(match)} match={match} onNewGame={newGame} /> : <Start onNewGame={newGame} />}
    </>
  );
}

const keys = new WeakMap<LocalMatch, number>();
let nextKey = 0;
/** A new match gets a new table: nothing opened or picked in the last one carries over. */
function matchKey(match: LocalMatch): number {
  if (!keys.has(match)) keys.set(match, nextKey++);
  return keys.get(match)!;
}

function Start({ onNewGame }: { onNewGame(bots: 1 | 2): void }) {
  return (
    <main className="phone-table start">
      <h1>{TEXT.title}</h1>
      <div className="start-buttons">
        <NewGameButtons onNewGame={onNewGame} />
      </div>
    </main>
  );
}

function MatchTable({ match, onNewGame }: { match: LocalMatch; onNewGame(bots: 1 | 2): void }) {
  const [{ update, log }, setShown] = useState<{ update: MatchUpdate; log: LogEntry[] }>(() => ({ update: match.current(), log: [] }));
  useEffect(
    () =>
      match.subscribe((next) =>
        setShown((shown) => {
          let id = shown.log.at(-1)?.id ?? 0;
          // Whose turn it is stands on the table itself.
          const fresh = next.events.filter((e) => e.type !== 'turnStarted').map((event) => ({ id: ++id, event }));
          return { update: next, log: [...shown.log, ...fresh].slice(-LOG_LIMIT) };
        }),
      ),
    [match],
  );
  useEffect(() => {
    const onVisibility = () => (document.hidden ? match.pause() : match.resume());
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [match]);
  return <PhoneTable update={update} log={log} onSend={match.send} onNewGame={onNewGame} />;
}

/** Hides a phone browser's bars and holds it sideways, where the browser lets a page do so. */
function goFullScreen(): void {
  if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
  const orientation = screen.orientation as ScreenOrientation & { lock?(to: string): Promise<void> };
  void document.documentElement
    .requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => orientation.lock?.('landscape'))
    .catch(() => undefined);
}
