import { PLAYS_PER_TURN, totalValue } from '@deal-city/engine';
import { CardBack, CardFace } from '@deal-city/table-ui/cards';
import { TEXT } from '../text';

interface Props {
  deckCount: number;
  discard: readonly string[];
  bank: readonly string[];
  myTurn: boolean;
  playsLeft: number;
  onBank(): void;
  /** The large button: End turn, or Discard while I hold too many cards. */
  action: { label: string; disabled: boolean; run(): void };
}

/** The right edge: the piles, my bank, and what is left of my turn. */
export function SideColumn({ deckCount, discard, bank, myTurn, playsLeft, onBank, action }: Props) {
  const top = discard.at(-1);
  const total = totalValue(bank);
  return (
    <aside className="side">
      <div className="piles">
        <div className="pile" role="img" aria-label={TEXT.deck(deckCount)}>
          {deckCount > 0 && <CardBack className="card" />}
          <b aria-hidden="true">{deckCount}</b>
        </div>
        <div className="pile">{top && <CardFace id={top} className="card" />}</div>
      </div>
      <button type="button" className="bank" aria-label={TEXT.yourBank(total)} onClick={onBank}>
        <span>{TEXT.bank}</span>
        <b>{TEXT.money(total)}</b>
      </button>
      <div className="turn">
        <div className="plays" role="img" aria-label={TEXT.plays(myTurn ? playsLeft : 0)}>
          {Array.from({ length: PLAYS_PER_TURN }, (_, i) => (
            <i key={i} className={myTurn && i < playsLeft ? 'is-left' : undefined} />
          ))}
        </div>
        <button type="button" className="end-turn" disabled={action.disabled} onClick={action.run}>
          {action.label}
        </button>
      </div>
    </aside>
  );
}
