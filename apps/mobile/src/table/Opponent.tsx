import { totalValue, type PropertyGroup, type PublicPlayer } from '@deal-city/engine';
import { Avatar } from '@deal-city/table-ui/avatars';
import { useCountShift, useLanded } from '@deal-city/table-ui/motion';
import { targetKey, type Aim } from '@deal-city/table-ui/play';
import type { MatchSeat } from '../match/types';
import { TEXT } from '../words';
import { groupTargets } from './aim';
import { GroupTile } from './GroupTile';
import { zoneClass, type DragState } from './hand-drag';
import { byColor } from './order';
import { BankSpots, Spot } from './PhoneStage';

interface Props {
  player: PublicPlayer;
  seat: MatchSeat;
  active: boolean;
  aim: Aim | null;
  drag: DragState | null;
  onOpen(): void;
  onGroup(group: PropertyGroup): void;
}

/** An opponent: who they are, what they hold, and their groups. */
export function Opponent({ player, seat, active, aim, drag, onOpen, onGroup }: Props) {
  const bank = totalValue(player.bank);
  // What is shown follows the cards: they count once they land.
  const inHand = Math.max(0, player.handCount + useCountShift(`hand:${player.id}`));
  const banked = totalValue(useLanded(player.bank));
  const pick = aim?.choices.get(targetKey('player', player.id));
  return (
    <section
      className={`opponent${active ? ' is-active' : ''}${zoneClass(drag, `player:${player.id}`)}`}
      data-drop={`player:${player.id}`}
      aria-label={TEXT.whose(seat.name)}
    >
      <button type="button" className={pick ? 'chip is-target' : 'chip'} onClick={pick ?? onOpen} aria-label={TEXT.opponent(seat.name, player.handCount, bank)}>
        <Avatar index={seat.avatar} className="chip-avatar" />
        <span className="chip-name">{seat.name}</span>
        <span className="chip-facts">{`${TEXT.handCount(inHand)} · ${TEXT.money(banked)}`}</span>
        <Spot at={`hand:${player.id}`} />
        <Spot at={`seat:${player.id}`} />
        <BankSpots player={player.id} cards={player.bank} />
      </button>
      <div className="tiles">
        {byColor(player.groups).map((g) => (
          <GroupTile key={g.id} group={g} whose={TEXT.whose(seat.name)} tone={groupTargets(aim, g).tone} onTap={() => onGroup(g)} />
        ))}
        <Spot at={`tableau:${player.id}`} />
        {player.groups.length === 0 && <p className="empty">{TEXT.noProperties}</p>}
      </div>
    </section>
  );
}
