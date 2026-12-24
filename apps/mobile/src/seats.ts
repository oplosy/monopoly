import { CHARACTERS } from '@deal-city/table-ui/avatars';
import type { MatchSeat } from './match/types';
import type { Settings } from './store';
import { TEXT } from './words';

const BOT_IDS = ['bora', 'cleo'];
/** One more name than there are bots, for a player who is called like one. */
const BOT_NAMES = ['Bora', 'Cleo', 'Deniz'];

/** Me and my opponents. No two share a name or a character. */
export function newSeats(bots: 1 | 2, me: Pick<Settings, 'name' | 'character'>): MatchSeat[] {
  const names = BOT_NAMES.filter((n) => n.toLowerCase() !== me.name.toLowerCase());
  const characters = CHARACTERS.map((_, i) => i).filter((i) => i > 0 && i !== me.character);
  return [
    { playerId: 'me', name: me.name, avatar: me.character, bot: false },
    ...BOT_IDS.slice(0, bots).map((playerId, i) => ({ playerId, name: names[i]!, avatar: characters[i]!, bot: true })),
  ];
}

/** The seats as shown: a player who chose no name is "You". */
export const shownSeats = (seats: readonly MatchSeat[]): MatchSeat[] => seats.map((s) => (s.name ? s : { ...s, name: TEXT.screens.you }));
