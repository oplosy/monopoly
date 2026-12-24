import { AudioProvider, browserAudioDeps, createAudioManager } from '@deal-city/table-ui/audio';
import type { LogEntry } from '@deal-city/table-ui/play';
import { useEffect, useState } from 'react';
import { createLocalMatch, randomSeed, type LocalMatch, type LocalMatchOptions } from './match/local-match';
import type { MatchSeat, SavedMatch } from './match/types';
import { createIdleGate, type IdleGate } from './table/idle-gate';
import { PhoneStage } from './table/PhoneStage';
import { PhoneTable } from './table/PhoneTable';
import { NewGameButtons } from './table/sheets/MenuSheet';
import { TEXT } from './words';

const SEATS: MatchSeat[] = [
  { playerId: 'me', name: 'You', avatar: 0, bot: false },
  { playerId: 'bora', name: 'Bora', avatar: 1, bot: true },
  { playerId: 'cleo', name: 'Cleo', avatar: 2, bot: true },
];
const LOG_LIMIT = 60;

interface Playing {
  /** A new match gets a new table: nothing opened or picked in the last one carries over. */
  id: number;
  match: LocalMatch;
  gate: IdleGate;
}
let nextId = 0;

export interface AppProps {
  /** A match to open at once, instead of the start screen. */
  open?: SavedMatch;
  /** Fixed deals and faster bots, for browser checks. */
  seed?: number;
  pace?: number;
}

export function App({ open, seed, pace }: AppProps) {
  const start = (from: LocalMatchOptions['from']): Playing => {
    const gate = createIdleGate();
    return { id: nextId++, gate, match: createLocalMatch({ from, pace, whenIdle: gate.whenIdle }) };
  };
  const [playing, setPlaying] = useState<Playing | null>(() => (open ? start(open) : null));
  const [audio] = useState(() => createAudioManager({ ...browserAudioDeps(), ambienceUrl: null }));
  const newGame = (bots: 1 | 2) => {
    playing?.match.leave();
    goFullScreen();
    setPlaying(start({ seats: SEATS.slice(0, 1 + bots), seed: seed ?? randomSeed() }));
  };
  return (
    <AudioProvider manager={audio}>
      <p className="turn-phone">{TEXT.turnPhone}</p>
      {playing ? <MatchTable key={playing.id} {...playing} onNewGame={newGame} /> : <Start onNewGame={newGame} />}
    </AudioProvider>
  );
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

function MatchTable({ match, gate, onNewGame }: Playing & { onNewGame(bots: 1 | 2): void }) {
  const [log, setLog] = useState<LogEntry[]>([]);
  useEffect(
    () =>
      match.subscribe(({ events }) =>
        setLog((shown) => {
          let id = shown.at(-1)?.id ?? 0;
          // Whose turn it is stands on the table itself.
          const fresh = events.filter((e) => e.type !== 'turnStarted').map((event) => ({ id: ++id, event }));
          return [...shown, ...fresh].slice(-LOG_LIMIT);
        }),
      ),
    [match],
  );
  useEffect(() => {
    const onVisibility = () => (document.hidden ? match.pause() : match.resume());
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [match]);
  return (
    <PhoneStage match={match} gate={gate}>
      <PhoneTable seats={match.current().seats} log={log} onSend={match.send} onNewGame={onNewGame} />
    </PhoneStage>
  );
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
