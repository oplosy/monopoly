import { useAudio, useAudioSettings } from '@deal-city/table-ui/audio';
import { setMotion, useMotionSetting } from '@deal-city/table-ui/motion';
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
  const audio = useAudio();
  const { volume, muted } = useAudioSettings();
  const moving = useMotionSetting() === 'on';
  return (
    <Sheet label={TEXT.menu} onClose={onClose} className="menu-sheet">
      <p className="sheet-title">{TEXT.newGame}</p>
      <div className="pair">
        <NewGameButtons onNewGame={onNewGame} />
      </div>
      <div className="pair">
        <Switch label={TEXT.sound} on={!muted && volume > 0} onToggle={() => audio?.toggleMute()} />
        <Switch label={TEXT.animations} on={moving} onToggle={() => setMotion(moving ? 'off' : 'on')} />
      </div>
      <button type="button" className="choice quiet" onClick={onClose}>
        {TEXT.keepPlaying}
      </button>
    </Sheet>
  );
}

function Switch({ label, on, onToggle }: { label: string; on: boolean; onToggle(): void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="choice switch" onClick={onToggle}>
      {label}
      <i aria-hidden="true" />
    </button>
  );
}
