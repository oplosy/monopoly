import { TEXT } from '../../text';
import { Sheet } from './Sheet';

/** The two ways to start a game; shared by the start screen and the menu. */
export function NewGameButtons({ onNewGame }: { onNewGame(bots: 1 | 2): void }) {
  return (
    <>
      {([1, 2] as const).map((n) => (
        <button key={n} type="button" className="choice primary" onClick={() => onNewGame(n)}>
          {TEXT.opponents(n)}
        </button>
      ))}
    </>
  );
}

export function MenuSheet({ onNewGame, onClose }: { onNewGame(bots: 1 | 2): void; onClose(): void }) {
  return (
    <Sheet label={TEXT.menu} onClose={onClose} className="menu-sheet">
      <p className="sheet-title">{TEXT.newGame}</p>
      <NewGameButtons onNewGame={onNewGame} />
      <button type="button" className="choice quiet" onClick={onClose}>
        {TEXT.keepPlaying}
      </button>
    </Sheet>
  );
}
