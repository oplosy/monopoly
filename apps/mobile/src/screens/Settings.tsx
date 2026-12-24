import { TEXT, type Language } from '../words';
import { PRIVACY } from '../words/privacy';
import { HintsAgain, type HintsAgainProps } from './HintsAgain';
import { Screen } from './Screen';
import { Switches } from './Switches';

const LANGUAGES: [Language, string][] = [['tr', 'Türkçe'], ['en', 'English']];

interface Props extends HintsAgainProps {
  language: Language;
  onLanguage(language: Language): void;
  onPrivacy(): void;
  onBack(): void;
}

export function Settings({ language, onLanguage, onPrivacy, onBack, ...hints }: Props) {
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
        <div className="pair">
          <HintsAgain {...hints} />
          <button type="button" className="choice" onClick={onPrivacy}>
            {PRIVACY[language].title}
          </button>
        </div>
      </div>
    </Screen>
  );
}
