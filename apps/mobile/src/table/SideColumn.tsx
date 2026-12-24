import { PLAYS_PER_TURN, totalValue } from '@deal-city/engine';
import { CardBack, CardFace } from '@deal-city/table-ui/cards';
import { CountUp, useAnchor, useCountShift, useLanded } from '@deal-city/table-ui/motion';
import { TEXT } from '../words';
import { zoneClass, type DragState } from './hand-drag';
import { BankSpots } from './PhoneStage';

/** This many discards may be in the air at once, with a landed one showing under them. */
const PILE_LOOK = 8;

interface Props {
  me: string;
  deckCount: number;
  discard: readonly string[];
  bank: readonly string[];
  myTurn: boolean;
  playsLeft: number;
  drag: DragState | null;
  onBank(): void;
  /** The large button: End turn, or Discard while I hold too many cards. */
  action: { label: string; disabled: boolean; run(): void };
}

/** The right edge: the piles, my bank, and what is left of my turn. */
export function SideColumn({ me, deckCount, discard, bank, myTurn, playsLeft, drag, onBank, action }: Props) {
  const top = useLanded(discard.slice(-PILE_LOOK)).at(-1);
  const total = totalValue(bank);
  const banked = totalValue(useLanded(bank));
  const inDeck = deckCount + useCountShift('deck');
  const deckSpot = useAnchor<HTMLDivElement>('deck');
  const discardSpot = useAnchor<HTMLDivElement>('discard');
  return (
    <aside className={`side${zoneClass(drag, 'bank')}`} data-drop="bank">
      <div className="piles">
        <div ref={deckSpot} className="pile" role="img" aria-label={TEXT.deck(deckCount)}>
          {inDeck > 0 && <CardBack className="card" />}
          <b aria-hidden="true">{inDeck}</b>
        </div>
        <div ref={discardSpot} className="pile">{top && <CardFace id={top} className="card" />}</div>
      </div>
      <button type="button" className="bank" aria-label={TEXT.yourBank(total)} onClick={onBank}>
        <span>{TEXT.bank}</span>
        <b>
          <CountUp value={banked} suffix="M" />
        </b>
        <BankSpots player={me} cards={bank} />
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
