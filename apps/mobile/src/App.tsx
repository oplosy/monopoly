import { AudioProvider, browserAudioDeps, createAudioManager } from '@deal-city/table-ui/audio';
import type { LogEntry } from '@deal-city/table-ui/play';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { followPhoneMotion } from './calm';
import { createLocalMatch, randomSeed, type LocalMatch, type LocalMatchOptions } from './match/local-match';
import type { SavedMatch } from './match/types';
import { followPresence, isNativeApp } from './native';
import { Home, type Notice } from './screens/Home';
import { HowTo } from './screens/HowTo';
import { NewGame } from './screens/NewGame';
import { Privacy } from './screens/Privacy';
import { Settings as SettingsScreen } from './screens/Settings';
import { HINT_IDS, type HintId } from './hints';
import { newSeats, shownSeats } from './seats';
import { DEFAULTS, type Settings, type Store } from './store';
import { createIdleGate, type IdleGate } from './table/idle-gate';
import { PhoneStage } from './table/PhoneStage';
import { PhoneTable, type PhoneTableProps } from './table/PhoneTable';
import { TEXT, phoneLanguage, setLanguage, type Language } from './words';

const LOG_LIMIT = 60;

interface Playing {
  /** A new match gets a new table: nothing opened or picked in the last one carries over. */
  id: number;
  match: LocalMatch;
  gate: IdleGate;
  bots: 1 | 2;
}
type Place = { at: 'home' | 'new' | 'howTo' | 'settings' | 'privacy' } | { at: 'table'; playing: Playing };
let nextId = 0;

export interface AppProps {
  /** Where games and settings are kept. */
  store?: Store;
  /** A ready-made table to open at once. It is never saved. */
  open?: SavedMatch;
  /** The phone's own language. */
  language?: Language;
  /** Fixed deals and faster bots, for browser checks. */
  seed?: number;
  pace?: number;
}

export function App({ store, open, language = phoneLanguage(navigator.language), seed, pace }: AppProps) {
  const start = (from: LocalMatchOptions['from'], onSave?: LocalMatchOptions['onSave']): Place => {
    const gate = createIdleGate();
    const match = createLocalMatch({ from, pace, onSave, whenIdle: gate.whenIdle });
    return { at: 'table', playing: { id: nextId++, gate, match, bots: from.seats.length === 3 ? 2 : 1 } };
  };
  const [place, setPlace] = useState<Place>(() => (open ? start(open) : { at: 'home' }));
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [saved, setSaved] = useState<SavedMatch | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [ready, setReady] = useState(open !== undefined || store === undefined);
  const [audio] = useState(() => createAudioManager({ ...browserAudioDeps(), ambienceUrl: null }));

  useEffect(() => {
    if (open || !store) return;
    let gone = false;
    if (followPhoneMotion()) setNotice('calm');
    void store.load().then((loaded) => {
      if (gone) return;
      setLanguage(loaded.settings.language ?? language);
      setSettings(loaded.settings);
      if (loaded.saved?.ok) setSaved(loaded.saved.save);
      else if (loaded.saved) {
        setNotice(loaded.saved.reason);
        store.saveMatch(null);
      }
      setReady(true);
    });
    return () => void (gone = true);
  }, [open, store, language]);

  const change = (next: Settings) => {
    setSettings(next);
    store?.saveSettings(next);
  };
  const play = (from: LocalMatchOptions['from']) => {
    if (place.at === 'table') place.playing.match.leave();
    goFullScreen();
    setNotice(null);
    setPlace(
      start(from, (save) => {
        setSaved(save);
        store?.saveMatch(save);
      }),
    );
  };
  const newGame = (bots: 1 | 2, me: Pick<Settings, 'name' | 'character'>) => play({ seats: newSeats(bots, me), seed: seed ?? randomSeed() });
  const home = () => {
    if (place.at === 'table') place.playing.match.leave();
    setPlace({ at: 'home' });
  };

  const seeHints = (ids: readonly HintId[]) => change({ ...settings, hints: HINT_IDS.filter((id) => ids.includes(id) || settings.hints.includes(id)) });
  const hintsAgain = { anySeen: settings.hints.length > 0, onReset: () => change({ ...settings, hints: [] }) };

  // Nothing to show until the saved game and the language are known.
  let screen: ReactNode = null;
  if (ready && place.at === 'table') {
    const { playing } = place;
    screen = <MatchTable key={playing.id} {...playing} hints={open ? undefined : { seen: settings.hints, onSeen: seeHints }} onAgain={() => newGame(playing.bots, settings)} onHome={home} />;
  } else if (ready && place.at === 'new') {
    screen = (
      <NewGame
        settings={settings}
        onBack={home}
        onStart={(bots, me) => {
          change({ ...settings, ...me });
          newGame(bots, me);
        }}
      />
    );
  } else if (ready && place.at === 'howTo') {
    screen = <HowTo {...hintsAgain} onBack={home} />;
  } else if (ready && place.at === 'settings') {
    screen = (
      <SettingsScreen
        language={settings.language ?? language}
        {...hintsAgain}
        onPrivacy={() => setPlace({ at: 'privacy' })}
        onBack={home}
        onLanguage={(next) => {
          setLanguage(next);
          change({ ...settings, language: next });
        }}
      />
    );
  } else if (ready && place.at === 'privacy') {
    screen = <Privacy language={settings.language ?? language} onBack={() => setPlace({ at: 'settings' })} />;
  } else if (ready) {
    screen = (
      <Home
        canContinue={saved !== null}
        notice={notice}
        onContinue={() => saved && play(saved)}
        onPlay={() => setPlace({ at: 'new' })}
        onHowTo={() => setPlace({ at: 'howTo' })}
        onSettings={() => setPlace({ at: 'settings' })}
      />
    );
  }
  return (
    <AudioProvider manager={audio}>
      <p className="turn-phone">{TEXT.turnPhone}</p>
      {screen}
    </AudioProvider>
  );
}

function MatchTable({ match, gate, ...rest }: Playing & Pick<PhoneTableProps, 'hints' | 'onAgain' | 'onHome'>) {
  const [log, setLog] = useState<LogEntry[]>([]);
  const seats = useMemo(() => shownSeats(match.current().seats), [match]);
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
  useEffect(() => followPresence((here) => (here ? match.resume() : match.pause())), [match]);
  return (
    <PhoneStage match={match} gate={gate}>
      <PhoneTable seats={seats} log={log} onSend={match.send} hints={rest.hints} onAgain={rest.onAgain} onHome={rest.onHome} />
    </PhoneStage>
  );
}

/** The installed app is always full screen. This hides a phone browser's bars and holds it sideways, where the browser lets a page do so. */
function goFullScreen(): void {
  if (isNativeApp() || !matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
  const orientation = screen.orientation as ScreenOrientation & { lock?(to: string): Promise<void> };
  void document.documentElement
    .requestFullscreen?.({ navigationUI: 'hide' })
    .then(() => orientation.lock?.('landscape'))
    .catch(() => undefined);
}
