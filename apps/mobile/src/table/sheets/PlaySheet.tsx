import { bestRent, COLORS, type Color, type GameView, type Intent, type IntentOf } from '@deal-city/engine';
import { CardFace, inkOn } from '@deal-city/table-ui/cards';
import {
  cardName, findRent, maxDoubles, meAsPlayer, playBlocker, rentColors, rentTargets, type Names, type PlayKind, type PlayOption,
} from '@deal-city/table-ui/game';
import { useStaged } from '@deal-city/table-ui/motion';
import { startOption, type FlowActions } from '@deal-city/table-ui/play';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { WORDS } from '@deal-city/table-ui/words';
import { TEXT } from '../../words';
import { Sheet } from './Sheet';

interface Props extends FlowActions {
  card: string;
  options: readonly PlayOption[];
  view: GameView;
  name: Names;
  /** Open this option's own question at once: a drop already chose the kind of play. */
  initialOpen?: PlayKind | null;
  hint?: ReactNode;
  onClose(): void;
}

/** A hand card, large, beside everything it can do. */
export function PlaySheet({ card, options, view, name, initialOpen = null, hint, onClose, send, aimAt }: Props) {
  const [open, setOpen] = useState<PlayKind | null>(initialOpen);
  const opened = options.find((o) => o.kind === open);
  const busy = useStaged((s) => s.busy);
  const reason = playBlocker(view, options);
  // A drop opened its question directly: going back leaves the card.
  const back = initialOpen ? onClose : () => setOpen(null);
  return (
    <Sheet label={TEXT.play(cardName(card))} onClose={onClose} className="play-sheet">
      <CardFace id={card} className="card big-card" />
      <fieldset className="choices" disabled={busy}>
        {!opened && hint}
        {reason && <p>{reason}</p>}
        {!reason && opened?.kind === 'property' && <ColorSteps intents={opened.intents as IntentOf<'playProperty'>[]} onSend={send} onBack={back} />}
        {!reason && opened?.kind === 'rent' && <RentSteps intents={opened.intents as IntentOf<'playRent'>[]} view={view} name={name} onSend={send} onBack={back} />}
        {!reason &&
          !opened &&
          options.map((o, i) => (
            <button
              key={o.kind}
              type="button"
              className={i === 0 ? 'choice primary' : 'choice'}
              onClick={() => {
                if (!startOption(o, { send, aimAt })) setOpen(o.kind);
              }}
            >
              {o.label}
            </button>
          ))}
      </fieldset>
    </Sheet>
  );
}

const paint = (color: Color) => ({ background: COLORS[color].hex, color: inkOn(COLORS[color].hex) }) as CSSProperties;

function ColorSteps({ intents, onSend, onBack }: { intents: readonly IntentOf<'playProperty'>[]; onSend(intent: Intent): void; onBack(): void }) {
  return (
    <>
      <p>{TEXT.chooseColor}</p>
      <div className="chips">
        {intents.map((i) => (
          <button key={i.color} type="button" className="color" style={paint(i.color)} onClick={() => onSend(i)}>
            {WORDS.colors[i.color].name}
          </button>
        ))}
      </div>
      <button type="button" className="choice quiet" onClick={onBack}>
        {TEXT.back}
      </button>
    </>
  );
}

interface RentProps {
  intents: readonly IntentOf<'playRent'>[];
  view: GameView;
  name: Names;
  onSend(intent: Intent): void;
  onBack(): void;
}

function RentSteps({ intents, view, name, onSend, onBack }: RentProps) {
  const me = meAsPlayer(view);
  // The color that brings in the most comes first and is already picked.
  const colors = rentColors(intents).sort((a, b) => bestRent(me, b) - bestRent(me, a));
  const [pickedColor, setColor] = useState<Color>(colors[0]!);
  const [pickedTarget, setTarget] = useState<string>();
  const [pickedDoubles, setDoubles] = useState(0);
  const color = colors.includes(pickedColor) ? pickedColor : colors[0]!;
  const targets = rentTargets(intents, color);
  const target = targets.find((t) => t === pickedTarget) ?? targets[0];
  const max = maxDoubles(intents, color);
  const doubles = Math.min(pickedDoubles, max);
  const rent = findRent(intents, { color, target, doubles });
  return (
    <>
      <div className="question">
        <p>{TEXT.rentColor}</p>
        <div className="chips">
        {colors.map((c) => (
          <button key={c} type="button" className="color" aria-pressed={c === color} style={paint(c)} onClick={() => setColor(c)}>
            {`${WORDS.colors[c].name} ${TEXT.money(bestRent(me, c))}`}
          </button>
        ))}
      </div>
      </div>
      {targets.length > 1 && (
        <div className="question">
          <p>{TEXT.whoPays}</p>
          <div className="chips">
            {targets.map((t) => (
              <button key={t} type="button" className="option" aria-pressed={t === target} onClick={() => setTarget(t)}>
                {name(t)}
              </button>
            ))}
          </div>
        </div>
      )}
      {max > 0 && (
        <div className="question">
          <p>{TEXT.double}</p>
          <div className="chips">
            {Array.from({ length: max + 1 }, (_, n) => (
              <button key={n} type="button" className="option" aria-pressed={n === doubles} onClick={() => setDoubles(n)}>
                {n === 0 ? TEXT.noDouble : `×${2 ** n}`}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="answers">
        <button type="button" className="choice quiet" onClick={onBack}>
          {TEXT.back}
        </button>
        <button type="button" className="choice primary" disabled={!rent} onClick={() => rent && onSend(rent)}>
          {TEXT.charge(bestRent(me, color) * 2 ** doubles)}
        </button>
      </div>
    </>
  );
}
