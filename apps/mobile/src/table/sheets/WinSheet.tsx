import { isComplete, type GameView } from '@deal-city/engine';
import type { Names } from '@deal-city/table-ui/game';
import { Avatar } from '@deal-city/table-ui/avatars';
import { TEXT } from '../../words';
import { CardRow } from './CardsSheet';
import { Sheet } from './Sheet';

interface Props {
  view: GameView;
  winner: string;
  name: Names;
  avatar: number;
  onAgain(): void;
  onHome(): void;
}

/** Who won, and with which sets. */
export function WinSheet({ view, winner, name, avatar, onAgain, onHome }: Props) {
  const title = winner === view.me ? TEXT.youWin : TEXT.wins(name(winner));
  const sets = view.players.find((p) => p.id === winner)!.groups.filter(isComplete);
  return (
    <Sheet label={title} className="cards-sheet">
      <p className="sheet-title">
        <Avatar index={avatar} className="chip-avatar" /> {title}
      </p>
      <CardRow cards={sets.flatMap((g) => g.cards.map((id) => ({ id, color: g.color })))} />
      <div className="pair">
        <button type="button" className="choice" onClick={onHome}>
          {TEXT.screens.home}
        </button>
        <button type="button" className="choice primary" onClick={onAgain}>
          {TEXT.playAgain}
        </button>
      </div>
    </Sheet>
  );
}
