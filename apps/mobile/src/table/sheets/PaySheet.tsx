import { autoPayment, payableAssets, totalValue, validatePayment, type GameView, type Intent } from '@deal-city/engine';
import { colorOf, describeAction, meAsPlayer, type Names } from '@deal-city/table-ui/game';
import { useStaged } from '@deal-city/table-ui/motion';
import { useKeyedSelection } from '@deal-city/table-ui/play';
import type { ReactNode } from 'react';
import { TEXT } from '../../words';
import { CardRow } from './CardsSheet';
import { Sheet } from './Sheet';

interface Props {
  view: GameView;
  amount: number;
  name: Names;
  hint?: ReactNode;
  onSend(intent: Intent): void;
}

/** What I owe, and everything I can pay it with. The engine's own choice is picked to begin with. */
export function PaySheet({ view, amount, name, hint, onSend }: Props) {
  const busy = useStaged((s) => s.busy);
  const me = meAsPlayer(view);
  const pending = view.pending!;
  // Keyed by the action: another player paying must not undo my picks.
  const [picked, setPicked] = useKeyedSelection(`${pending.actorId}:${pending.cardIds.join(',')}`, () => autoPayment(me, amount));
  const assets = payableAssets(me);
  const total = totalValue(picked);
  const problem = validatePayment(me, picked, amount);
  const everything = assets.every((id) => picked.includes(id));
  const note =
    problem === 'hotelFirst' ? TEXT.hotelFirst
    : problem ? TEXT.tooLittle(amount)
    : total > amount ? TEXT.tooMuch(total - amount)
    : describeAction(view, name);
  return (
    <Sheet label={TEXT.owe(name(pending.actorId), amount)} className="cards-sheet">
      <p className="sheet-title">{TEXT.owe(name(pending.actorId), amount)}</p>
      <CardRow
        cards={assets.map((id) => ({
          id,
          color: colorOf(me, id),
          picked: picked.includes(id),
          onPick: () => setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])),
        }))}
      />
      {hint}
      <p>{note}</p>
      <button type="button" className="choice primary" disabled={busy || problem !== null} onClick={() => onSend({ type: 'pay', cards: [...picked] })}>
        {everything && total < amount ? TEXT.payAll : TEXT.pay(total)}
      </button>
    </Sheet>
  );
}
