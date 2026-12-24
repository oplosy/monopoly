import { CardFace } from '@deal-city/table-ui/cards';
import { WORDS } from '@deal-city/table-ui/words';
import type { ActionKind } from '@deal-city/engine';
import { TEXT } from '../words';
import { HintsAgain, type HintsAgainProps } from './HintsAgain';
import { Screen } from './Screen';

/** The rules on one page. */
export function HowTo({ onBack, ...hints }: HintsAgainProps & { onBack(): void }) {
  return (
    <Screen title={TEXT.screens.howTo} onBack={onBack}>
      <div className="rules">
        {TEXT.rules.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <ul>
          {(Object.keys(WORDS.actions) as ActionKind[]).map((kind) => (
            <li key={kind}>
              <CardFace id={`act-${kind}-1`} />
              <p>
                <b>{WORDS.actions[kind].name}</b>
                {WORDS.actions[kind].text}
              </p>
            </li>
          ))}
        </ul>
        <HintsAgain {...hints} />
      </div>
    </Screen>
  );
}
