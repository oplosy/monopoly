import { CardFace, cardLabel } from '@deal-city/table-ui/cards';
import type { TableInteraction } from '@deal-city/table-ui/play';
import { TEXT } from '../text';
import { useWidth } from './measure';
import { rowStep } from './sizes';

interface Props {
  cards: readonly string[];
  cardW: number;
  me: string;
  /** What each card looks like and does now (the web table's own rules). */
  interaction: TableInteraction;
}

/** My hand along the bottom edge. Each card keeps a strip wide enough for a thumb. */
export function Hand({ cards, cardW, me, interaction }: Props) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(cards.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={scrolls ? 'hand is-scrolling' : 'hand'} aria-label={TEXT.yourHand}>
      {cards.map((id, i) => {
        const { tone, pressed, onActivate } = interaction.card('hand', id, me);
        return (
          <button
            key={id}
            type="button"
            className={`hand-card tone-${tone}`}
            data-card={id}
            aria-label={cardLabel(id)}
            aria-pressed={pressed}
            style={{ marginLeft: i === 0 ? 0 : step - cardW }}
            onClick={onActivate}
          >
            <CardFace id={id} className="card" />
          </button>
        );
      })}
      {cards.length === 0 && <p className="empty">{TEXT.emptyHand}</p>}
    </section>
  );
}
