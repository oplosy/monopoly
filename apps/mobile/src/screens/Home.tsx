import { setMotion, useMotionSetting } from '@deal-city/table-ui/motion';
import { useState } from 'react';
import { Sheet } from '../table/sheets/Sheet';
import { TEXT } from '../words';
import './screens.css';

export type Notice = 'unreadable' | 'newer' | 'calm';

interface Props {
  canContinue: boolean;
  notice: Notice | null;
  onContinue(): void;
  onPlay(): void;
  onHowTo(): void;
  onSettings(): void;
}

export function Home({ canContinue, notice, onContinue, onPlay, onHowTo, onSettings }: Props) {
  const [asking, setAsking] = useState(false);
  const moving = useMotionSetting() === 'on';
  const t = TEXT.screens;
  const note = notice === 'calm' && moving ? null : notice;
  return (
    <main className="screen home">
      <h1>{TEXT.title}</h1>
      <nav>
        {canContinue && (
          <button type="button" className="choice primary" onClick={onContinue}>
            {t.continue}
          </button>
        )}
        <button type="button" className={canContinue ? 'choice' : 'choice primary'} onClick={() => (canContinue ? setAsking(true) : onPlay())}>
          {t.play}
        </button>
        <div className="pair">
          <button type="button" className="choice quiet" onClick={onHowTo}>
            {t.howTo}
          </button>
          <button type="button" className="choice quiet" onClick={onSettings}>
            {t.settings}
          </button>
        </div>
      </nav>
      {note && (
        <p className="notice" role="status">
          {t.notice[note]}
          {note === 'calm' && (
            <button type="button" className="option" onClick={() => setMotion('on')}>
              {t.turnOn}
            </button>
          )}
        </p>
      )}
      {asking && (
        <Sheet label={TEXT.newGame} onClose={() => setAsking(false)} className="menu-sheet">
          <p className="sheet-title">{TEXT.newGameAsk}</p>
          <button type="button" className="choice primary" onClick={onPlay}>
            {TEXT.startNewGame}
          </button>
          <button type="button" className="choice" onClick={() => setAsking(false)}>
            {TEXT.cancel}
          </button>
        </Sheet>
      )}
    </main>
  );
}
