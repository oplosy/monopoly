import { Avatar, CHARACTERS } from '@deal-city/table-ui/avatars';
import { WORDS } from '@deal-city/table-ui/words';
import { useState } from 'react';
import { NAME_MAX, cleanName, type Settings } from '../store';
import { TEXT } from '../words';
import { Screen } from './Screen';

interface Props {
  settings: Settings;
  onStart(bots: 1 | 2, me: Pick<Settings, 'name' | 'character'>): void;
  onBack(): void;
}

export function NewGame({ settings, onStart, onBack }: Props) {
  const [bots, setBots] = useState<1 | 2>(1);
  const [name, setName] = useState(settings.name);
  const [character, setCharacter] = useState(settings.character);
  const t = TEXT.screens;
  return (
    <Screen title={TEXT.newGame} onBack={onBack}>
      <div className="who">
        <label>
          {t.yourName}
          <input type="text" value={name} maxLength={NAME_MAX} placeholder={t.you} autoComplete="off" spellCheck={false} onChange={(e) => setName(e.target.value)} />
        </label>
        <fieldset>
          <legend>{t.opponents}</legend>
          {([1, 2] as const).map((n) => (
            <button key={n} type="button" className="option" aria-pressed={bots === n} onClick={() => setBots(n)}>
              {n}
            </button>
          ))}
        </fieldset>
        <button type="button" className="choice primary" onClick={() => onStart(bots, { name: cleanName(name), character })}>
          {t.start}
        </button>
      </div>
      <fieldset className="characters">
        <legend>{t.yourCharacter}</legend>
        {CHARACTERS.map((c, i) => (
          <button key={c.name} type="button" aria-label={WORDS.characters[i]} aria-pressed={character === i} onClick={() => setCharacter(i)}>
            <Avatar index={i} />
          </button>
        ))}
      </fieldset>
    </Screen>
  );
}
