import { CardFace, cardLabel } from '@deal-city/table-ui/cards';
import { TEXT } from '../text';
import { useWidth } from './measure';
import { rowStep } from './sizes';

/** My hand along the bottom edge. Each card keeps a strip wide enough for a thumb. */
export function Hand({ cards, cardW }: { cards: readonly string[]; cardW: number }) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(cards.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={scrolls ? 'hand is-scrolling' : 'hand'} aria-label={TEXT.yourHand}>
      {cards.map((id, i) => (
        <button key={id} type="button" className="hand-card" data-card={id} aria-label={cardLabel(id)} style={{ marginLeft: i === 0 ? 0 : step - cardW }}>
          <CardFace id={id} className="card" />
        </button>
      ))}
      {cards.length === 0 && <p className="empty">{TEXT.emptyHand}</p>}
    </section>
  );
}
