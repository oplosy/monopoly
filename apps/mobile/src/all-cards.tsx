import { CARDS } from '@deal-city/engine';
import { CardBack, CardFace } from '@deal-city/table-ui/cards';

/** Every card at its drawn size, for the scenes build: checks measure its words here. */
export function AllCards() {
  return (
    <main style={{ height: '100dvh', overflow: 'auto', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {CARDS.map((c) => (
        <div key={c.id} data-card={c.id} style={{ width: 250 }}>
          <CardFace id={c.id} />
        </div>
      ))}
      <div data-card="back" style={{ width: 250 }}>
        <CardBack />
      </div>
    </main>
  );
}
