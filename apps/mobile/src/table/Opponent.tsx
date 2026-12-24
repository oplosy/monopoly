import { totalValue, type PropertyGroup, type PublicPlayer } from '@deal-city/engine';
import { Avatar } from '@deal-city/table-ui/avatars';
import { targetKey, type Aim } from '@deal-city/table-ui/play';
import type { MatchSeat } from '../match/types';
import { TEXT } from '../text';
import { groupTargets } from './aim';
import { GroupTile } from './GroupTile';
import { byColor } from './order';

interface Props {
  player: PublicPlayer;
  seat: MatchSeat;
  active: boolean;
  aim: Aim | null;
  onOpen(): void;
  onGroup(group: PropertyGroup): void;
}

/** An opponent: who they are, what they hold, and their groups. */
export function Opponent({ player, seat, active, aim, onOpen, onGroup }: Props) {
  const bank = totalValue(player.bank);
  const pick = aim?.choices.get(targetKey('player', player.id));
  return (
    <section className={active ? 'opponent is-active' : 'opponent'} aria-label={TEXT.whose(seat.name)}>
      <button type="button" className={pick ? 'chip is-target' : 'chip'} onClick={pick ?? onOpen} aria-label={TEXT.opponent(seat.name, player.handCount, bank)}>
        <Avatar index={seat.avatar} className="chip-avatar" />
        <span className="chip-name">{seat.name}</span>
        <span className="chip-facts">{`${TEXT.handCount(player.handCount)} · ${TEXT.money(bank)}`}</span>
      </button>
      <div className="tiles">
        {byColor(player.groups).map((g) => (
          <GroupTile key={g.id} group={g} whose={TEXT.whose(seat.name)} tone={groupTargets(aim, g).tone} onTap={() => onGroup(g)} />
        ))}
        {player.groups.length === 0 && <p className="empty">{TEXT.noProperties}</p>}
      </div>
    </section>
  );
}
