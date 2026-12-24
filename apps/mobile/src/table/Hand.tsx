import { CardFace, cardLabel } from '@deal-city/table-ui/cards';
import { useAnchor, useHidden } from '@deal-city/table-ui/motion';
import type { CardInteraction, TableInteraction } from '@deal-city/table-ui/play';
import { TEXT } from '../words';
import type { HandDrag } from './hand-drag';
import { useWidth } from './measure';
import { Spot } from './PhoneStage';
import { rowStep } from './sizes';

interface Props {
  cards: readonly string[];
  cardW: number;
  me: string;
  /** What each card looks like and does now (the web table's own rules). */
  interaction: TableInteraction;
  drag: HandDrag;
}

/** My hand along the bottom edge. Each card keeps a strip wide enough for a thumb. */
export function Hand({ cards, cardW, me, interaction, drag }: Props) {
  const [ref, room] = useWidth<HTMLElement>();
  const { step, scrolls } = rowStep(cards.length, cardW, room, { gap: 6, minStrip: 44 });
  return (
    <section ref={ref} className={scrolls ? 'hand is-scrolling' : 'hand'} aria-label={TEXT.yourHand}>
      {cards.map((id, i) => (
        <HandCard key={id} id={id} gap={i === 0 ? 0 : step - cardW} look={interaction.card('hand', id, me)} drag={drag} />
      ))}
      <Spot at={`hand:${me}`} />
      {cards.length === 0 && <p className="empty">{TEXT.emptyHand}</p>}
    </section>
  );
}

function HandCard({ id, gap, look, drag }: { id: string; gap: number; look: CardInteraction; drag: HandDrag }) {
  const ref = useAnchor<HTMLButtonElement>(`card:${id}`);
  const hidden = useHidden(`card:${id}`);
  return (
    <button
      ref={ref}
      type="button"
      className={`hand-card tone-${look.tone}${drag.state?.card === id ? ' is-dragged' : ''}`}
      data-card={id}
      aria-label={cardLabel(id)}
      aria-pressed={look.pressed}
      style={{ marginLeft: gap, visibility: hidden ? 'hidden' : undefined }}
      onPointerDown={(e) => drag.press(id, e)}
      onClick={(e) => {
        if (!drag.isDragClick(e)) look.onActivate?.();
      }}
    >
      <CardFace id={id} className="card" />
    </button>
  );
}
