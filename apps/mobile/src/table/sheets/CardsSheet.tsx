import type { Color, PropertyGroup } from '@deal-city/engine';
import { CardFace, cardLabel } from '@deal-city/table-ui/cards';
import type { CSSProperties, ReactNode } from 'react';
import { TEXT } from '../../words';
import { Sheet } from './Sheet';

export interface ShownCard {
  id: string;
  color?: Color;
  /** What tapping the card does. */
  onPick?(): void;
  picked?: boolean;
}

export const cardsOf = (group: PropertyGroup): ShownCard[] => [
  ...group.cards.map((id) => ({ id, color: group.color })),
  ...[group.house, group.hotel].flatMap((id) => (id ? [{ id }] : [])),
];

/** Cards side by side, large enough to read; the row scrolls when there are many. */
export function CardRow({ cards }: { cards: readonly ShownCard[] }) {
  return (
    <div className="card-row" style={{ '--n': cards.length } as CSSProperties}>
      {cards.map((c) => {
        const face = <CardFace id={c.id} activeColor={c.color} className="card" />;
        return (
          <div key={c.id} className="shown-card">
            {c.onPick ? (
              <button type="button" aria-label={cardLabel(c.id, c.color)} aria-pressed={c.picked} onClick={c.onPick}>
                {face}
              </button>
            ) : (
              face
            )}
          </div>
        );
      })}
    </div>
  );
}

interface Props {
  label: string;
  note?: string;
  cards: readonly ShownCard[];
  onClose(): void;
  /** More to do with the cards, under them. */
  children?: ReactNode;
}

/** Some cards to read, or to pick one from. */
export function CardsSheet({ label, note, cards, onClose, children }: Props) {
  return (
    <Sheet label={label} onClose={onClose} className={children ? 'cards-sheet has-moves' : 'cards-sheet'}>
      <p className="sheet-title">{label}</p>
      <CardRow cards={cards} />
      {children}
      {note && <p>{note}</p>}
      <button type="button" className="choice quiet" onClick={onClose}>
        {TEXT.close}
      </button>
    </Sheet>
  );
}
