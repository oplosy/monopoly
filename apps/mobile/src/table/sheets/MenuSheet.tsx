import { useAudio, useAudioSettings } from '@deal-city/table-ui/audio';
import { setMotion, useMotionSetting } from '@deal-city/table-ui/motion';
import { useState } from 'react';
import { TEXT } from '../../words';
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
  const [asked, setAsked] = useState<1 | 2 | null>(null);
  if (asked) {
    return (
      <Sheet key="ask" label={TEXT.newGame} onClose={onClose} className="menu-sheet">
        <p className="sheet-title">{TEXT.newGameAsk}</p>
        <button type="button" className="choice primary" onClick={() => onNewGame(asked)}>
          {TEXT.startNewGame}
        </button>
        <button type="button" className="choice" onClick={onClose}>
          {TEXT.keepPlaying}
        </button>
      </Sheet>
    );
  }
  return (
    <Sheet label={TEXT.menu} onClose={onClose} className="menu-sheet">
      <p className="sheet-title">{TEXT.newGame}</p>
      <div className="pair">
        <NewGameButtons onNewGame={setAsked} />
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
