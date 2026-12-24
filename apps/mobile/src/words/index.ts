import { setWords, type Words } from '@deal-city/table-ui/words';
import * as en from './en';
import * as tr from './tr';

export type Language = 'en' | 'tr';
export type Text = typeof en.text;

/** The phone screens' sentences, and the shared table's words, in each language. */
export const LANGUAGES: Record<Language, { text: Text; words: Words }> = {
  en: { text: en.text, words: en.words },
  tr: { text: tr.text, words: tr.words },
};

/** The sentences in use. Read it while rendering or handling an event, never while a module loads. */
export let TEXT: Text = en.text;

export function setLanguage(language: Language): void {
  TEXT = LANGUAGES[language].text;
  setWords(LANGUAGES[language].words);
  document.documentElement.lang = language;
}

/** Turkish on a Turkish phone, English on any other. */
export const phoneLanguage = (tag: string): Language => (/^tr\b/i.test(tag) ? 'tr' : 'en');
