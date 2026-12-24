import { useEffect, useState } from 'react';
import { createLocalMatch, randomSeed, type LocalMatch } from './match/local-match';
import type { MatchSeat, SavedMatch } from './match/types';
import { PhoneTable } from './table/PhoneTable';
import { TEXT } from './text';

const SEATS: MatchSeat[] = [
  { playerId: 'me', name: 'You', avatar: 0, bot: false },
  { playerId: 'bora', name: 'Bora', avatar: 1, bot: true },
  { playerId: 'cleo', name: 'Cleo', avatar: 2, bot: true },
];

export interface AppProps {
  /** A match to open at once, instead of a new game. */
  open?: SavedMatch;
}

export function App({ open }: AppProps) {
  const [match, setMatch] = useState(() => createLocalMatch({ from: open ?? { seats: SEATS.slice(0, 2), seed: randomSeed() } }));
  const newGame = (bots: 1 | 2) => {
    match.leave();
    setMatch(createLocalMatch({ from: { seats: SEATS.slice(0, 1 + bots), seed: randomSeed() } }));
  };
  return (
    <>
      <p className="turn-phone">{TEXT.turnPhone}</p>
      <MatchTable match={match} onNewGame={newGame} />
    </>
  );
}

function MatchTable({ match, onNewGame }: { match: LocalMatch; onNewGame(bots: 1 | 2): void }) {
  const [update, setUpdate] = useState(() => match.current());
  useEffect(() => {
    setUpdate(match.current());
    return match.subscribe(setUpdate);
  }, [match]);
  return <PhoneTable update={update} onSend={match.send} onNewGame={onNewGame} />;
}
