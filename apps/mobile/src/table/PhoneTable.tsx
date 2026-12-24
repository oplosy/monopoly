import type { Intent } from '@deal-city/engine';
import { opponentsInOrder } from '@deal-city/table-ui/game';
import type { CSSProperties } from 'react';
import type { MatchUpdate, SendResult } from '../match/types';
import { TEXT } from '../text';
import { Hand } from './Hand';
import { useScreen } from './measure';
import { MyGroups } from './MyGroups';
import { Opponent } from './Opponent';
import { SideColumn } from './SideColumn';
import { tableSizes } from './sizes';
import './table.css';

interface Props {
  update: MatchUpdate;
  onSend(intent: Intent): Promise<SendResult>;
  onNewGame(bots: 1 | 2): void;
}

/** The whole table on one landscape phone screen. */
export function PhoneTable({ update }: Props) {
  const { view, seats } = update;
  const screen = useScreen();
  const sizes = tableSizes(screen.width, screen.height);
  const seatOf = (id: string) => seats.find((s) => s.playerId === id)!;
  const me = view.players.find((p) => p.id === view.me)!;
  const active = view.winner ? null : view.turn.playerId;
  const vars = {
    '--k': sizes.scale, '--hand': `${sizes.hand}px`, '--mine': `${sizes.mine}px`, '--theirs': `${sizes.theirs}px`,
  } as CSSProperties;
  return (
    <main className="phone-table" style={vars}>
      <header className="top">
        <button type="button" className="menu" aria-label={TEXT.menu}>
          <i aria-hidden="true" />
        </button>
        {opponentsInOrder(view).map((p) => (
          <Opponent key={p.id} player={p} seat={seatOf(p.id)} active={p.id === active} />
        ))}
      </header>
      <p className="narrator" role="status">
        {active === view.me ? TEXT.yourTurn : active ? TEXT.theirTurn(seatOf(active).name) : ''}
      </p>
      <MyGroups groups={me.groups} cardW={sizes.mine} />
      <Hand cards={view.hand} cardW={sizes.hand} />
      <SideColumn
        deckCount={view.deckCount}
        discard={view.discard}
        bank={me.bank}
        myTurn={active === view.me && view.turn.phase === 'play'}
        playsLeft={view.turn.playsLeft}
      />
    </main>
  );
}
