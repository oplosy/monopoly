import { getCard, type Color } from '@deal-city/engine';
import { EN } from './en';
import type { Words } from './types';

export { EN } from './en';
export type { Words } from './types';

/** The words in use. Read it while rendering or handling an event, never while a module loads. */
export let WORDS: Words = EN;

export function setWords(words: Words): void {
  WORDS = words;
}

/** Upper case in the current language. */
export const upper = (text: string): string => text.toLocaleUpperCase(WORDS.locale);

export const colorNames = (colors: readonly Color[]): string[] => colors.map((c) => WORDS.colors[c].name);

/** The name on a property card; its id ends in its place among its colour's properties. */
export function propertyName(id: string): string {
  const card = getCard(id);
  if (card.type !== 'property') throw new Error(`${id} is not a property`);
  return WORDS.properties[card.color][Number(id.slice(id.lastIndexOf('-') + 1)) - 1]!;
}
