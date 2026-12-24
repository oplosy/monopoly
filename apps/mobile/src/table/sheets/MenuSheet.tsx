import { Switches } from '../../screens/Switches';
import { TEXT } from '../../words';
import { Sheet } from './Sheet';

export function MenuSheet({ onHome, onClose }: { onHome(): void; onClose(): void }) {
  return (
    <Sheet label={TEXT.menu} onClose={onClose} className="menu-sheet">
      <button type="button" className="choice primary" onClick={onClose}>
        {TEXT.keepPlaying}
      </button>
      <Switches />
      <button type="button" className="choice" onClick={onHome}>
        {TEXT.screens.home}
      </button>
      <p>{TEXT.screens.isSaved}</p>
    </Sheet>
  );
}
