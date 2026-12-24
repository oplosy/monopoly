import { TEXT, type Language } from '../words';
import { HintsAgain, type HintsAgainProps } from './HintsAgain';
import { Screen } from './Screen';
import { Switches } from './Switches';

const LANGUAGES: [Language, string][] = [['tr', 'Türkçe'], ['en', 'English']];

interface Props extends HintsAgainProps {
  language: Language;
  onLanguage(language: Language): void;
  onBack(): void;
}

export function Settings({ language, onLanguage, onBack, ...hints }: Props) {
  return (
    <Screen title={TEXT.screens.settings} onBack={onBack}>
      <div className="settings">
        <fieldset>
          <legend>{TEXT.screens.language}</legend>
          {LANGUAGES.map(([id, name]) => (
            <button key={id} type="button" lang={id} className="option" aria-pressed={language === id} onClick={() => onLanguage(id)}>
              {name}
            </button>
          ))}
        </fieldset>
        <Switches />
        <HintsAgain {...hints} />
      </div>
    </Screen>
  );
}
