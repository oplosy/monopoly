import type { GameView, Intent, IntentOf } from '@deal-city/engine';
import { CardFace } from '@deal-city/table-ui/cards';
import { ACTION_TITLES, describeAction, type Names } from '@deal-city/table-ui/game';
import { TEXT } from '../../text';
import { Sheet } from './Sheet';

interface Props {
  view: GameView;
  legal: readonly Intent[];
  name: Names;
  /** Players who cancelled my action; empty when the action is aimed at me. */
  cancelledBy: readonly string[];
  onSend(intent: Intent): void;
}

const isNo = (i: Intent): i is IntentOf<'respondJustSayNo'> => i.type === 'respondJustSayNo';
const isYes = (i: Intent): i is IntentOf<'acceptAction'> => i.type === 'acceptAction';

/** An action waiting for my answer. It stays until I give one. */
export function ActionSheet({ view, legal, name, cancelledBy, onSend }: Props) {
  const pending = view.pending!;
  const against = cancelledBy[0];
  const mine = <T extends { targetPlayer?: string }>(i: T) => against === undefined || i.targetPlayer === against;
  const no = legal.filter(isNo).find(mine);
  const yes = legal.filter(isYes).find(mine);
  const sentence = against === undefined ? describeAction(view, name) : TEXT.saidNo(name(against), ACTION_TITLES[pending.kind]);
  return (
    <Sheet label={sentence} className="play-sheet">
      <CardFace id={pending.targetCard ?? pending.cardIds[0]!} className="card big-card" />
      <div className="choices">
        <p className="sheet-title">{sentence}</p>
        {no && (
          <button type="button" className="choice primary" onClick={() => onSend(no)}>
            {TEXT.justSayNo}
          </button>
        )}
        {yes && (
          <button type="button" className={no ? 'choice' : 'choice primary'} onClick={() => onSend(yes)}>
            {against === undefined ? TEXT.accept : TEXT.letGo}
          </button>
        )}
      </div>
    </Sheet>
  );
}
