import { totalValue, type PublicPlayer } from '@deal-city/engine';
import { Avatar } from '@deal-city/table-ui/avatars';
import type { MatchSeat } from '../match/types';
import { TEXT } from '../text';
import { byColor } from './order';
import { GroupTile } from './GroupTile';

interface Props {
  player: PublicPlayer;
  seat: MatchSeat;
  active: boolean;
}

/** An opponent: who they are, what they hold, and their groups. */
export function Opponent({ player, seat, active }: Props) {
  const bank = totalValue(player.bank);
  return (
    <section className={active ? 'opponent is-active' : 'opponent'} aria-label={TEXT.whose(seat.name)}>
      <button type="button" className="chip" aria-label={TEXT.opponent(seat.name, player.handCount, bank)}>
        <Avatar index={seat.avatar} className="chip-avatar" />
        <span className="chip-name">{seat.name}</span>
        <span className="chip-facts">{`${TEXT.handCount(player.handCount)} · ${TEXT.money(bank)}`}</span>
      </button>
      <div className="tiles">
        {byColor(player.groups).map((g) => (
          <GroupTile key={g.id} group={g} whose={TEXT.whose(seat.name)} />
        ))}
        {player.groups.length === 0 && <p className="empty">{TEXT.noProperties}</p>}
      </div>
    </section>
  );
}
