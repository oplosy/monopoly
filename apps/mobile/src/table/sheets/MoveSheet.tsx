import { getCard, type Intent, type PropertyGroup } from '@deal-city/engine';
import { moveOptions } from '@deal-city/table-ui/game';
import { useStaged } from '@deal-city/table-ui/motion';
import { useState } from 'react';
import { WORDS } from '@deal-city/table-ui/words';
import { TEXT } from '../../words';
import { cardsOf, CardsSheet } from './CardsSheet';

interface Props {
  group: PropertyGroup;
  groups: readonly PropertyGroup[];
  legal: readonly Intent[];
  onSend(intent: Intent): void;
  onClose(): void;
}

/** One of my groups: tap a card to see where it can move. A wildcard is picked first, as it has the most to offer. */
export function MoveSheet({ group, groups, legal, onSend, onClose }: Props) {
  const busy = useStaged((s) => s.busy);
  const movable = group.cards.filter((id) => moveOptions(legal, id, groups).length > 0);
  const [picked, setPicked] = useState(movable.find((id) => getCard(id).type === 'wild') ?? movable[0]);
  const moves = picked ? moveOptions(legal, picked, groups) : [];
  const cards = cardsOf(group).map((c) => (movable.includes(c.id) ? { ...c, picked: c.id === picked, onPick: () => setPicked(c.id) } : c));
  return (
    <CardsSheet label={TEXT.groupName(TEXT.your, WORDS.colors[group.color].name)} note={moves.length > 0 ? TEXT.freeMoves : undefined} cards={cards} onClose={onClose}>
      {moves.length > 0 && (
        <fieldset className="moves" disabled={busy}>
          {moves.map((m) => (
            <button key={`${m.intent.toGroup}-${m.intent.color}`} type="button" className="option" onClick={() => onSend(m.intent)}>
              {m.label}
            </button>
          ))}
        </fieldset>
      )}
    </CardsSheet>
  );
}
