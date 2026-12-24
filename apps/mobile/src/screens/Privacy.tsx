import type { Language } from '../words';
import { CONTACT_EMAIL, PRIVACY, PRIVACY_URL } from '../words/privacy';
import { Screen } from './Screen';

/** Links open in the phone's own browser or mail app. */
export function Privacy({ language, onBack }: { language: Language; onBack(): void }) {
  const { title, updated, paragraphs, contact } = PRIVACY[language];
  return (
    <Screen title={title} onBack={onBack}>
      <div className="policy">
        <p>{updated}</p>
        {paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <p>
          {contact} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
          {PRIVACY_URL}
        </a>
      </div>
    </Screen>
  );
}
