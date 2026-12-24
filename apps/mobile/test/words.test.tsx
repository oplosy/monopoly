// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CARDS } from '@deal-city/engine';
import { CardBack, NAME_WRAP, RULE_WRAP, TITLE_WRAP, wrapLines } from '@deal-city/table-ui/cards';
import { WORDS, colorNames, setWords, EN as WEB, upper } from '@deal-city/table-ui/words';
import { LANGUAGES, TEXT, phoneLanguage, setLanguage, type Language } from '../src/words';
import { button, openScene } from './dom';

afterEach(() => {
  setLanguage('en');
  setWords(WEB);
});

/** Every path in a dictionary with the text behind it; functions are asked with plain arguments. */
function entries(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'function') return ['Ada', null].flatMap((first) => safe(value as (...a: unknown[]) => string, first, path)).filter(([, text]) => text !== null);
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => entries(v, `${path}.${k}`));
  return typeof value === 'string' ? [[path, value]] : [];
}
function safe(fn: (...a: unknown[]) => string, first: unknown, path: string): [string, string][] {
  try {
    return [[path, fn(first, 2, 3, 4, 5)]];
  } catch {
    // Takes a list of colours instead of a name.
    return [[path, fn(first === null ? null : ['Ada'], 2, 3, 4, 5)]];
  }
}
const BORROWED = /[Mm]onopoly|[Hh]asbro|Deal Breaker|Just Say No|Sly Deal|Forced Deal|Debt Collector|[Bb]irthday|Double The Rent/;
const NAME = { en: 'Deed Rush', tr: 'Tapu Kapmaca' };

describe.each<Language>(['en', 'tr'])('%s', (language) => {
  it('has every word, and none of another game', () => {
    const own = entries(LANGUAGES[language]);
    const keys = (all: typeof own) => [...new Set(all.map(([path]) => path))].sort();
    expect(keys(own)).toEqual(keys(entries(LANGUAGES.en)));
    expect(own.filter(([, text]) => !text.trim())).toEqual([]);
    expect(own.filter(([, text]) => BORROWED.test(text) || /deal city/i.test(text))).toEqual([]);
  });

  it('carries its own name, also on the back of a card', () => {
    setLanguage(language);
    expect(TEXT.title).toBe(NAME[language]);
    const { container } = render(<CardBack />);
    expect([...container.querySelectorAll('text')].map((t) => t.textContent)).toEqual(upper(NAME[language]).split(' '));
  });

  it('reads well about a player called "You"', () => {
    for (const line of Object.values(LANGUAGES[language].words.log) as (string | ((...parts: unknown[]) => string))[]) {
      if (typeof line === 'function') expect(line('You', 'You', 'You', 'You')).not.toContain("You's");
    }
  });

  it('fits every card', () => {
    setLanguage(language);
    const fits = (text: string, budget: number, lines: number) => {
      const wrapped = wrapLines(text, budget);
      expect(wrapped.length, text).toBeLessThanOrEqual(lines);
      for (const line of wrapped) expect(line.length, line).toBeLessThanOrEqual(budget);
    };
    for (const names of Object.values(WORDS.properties)) for (const name of names) fits(name, NAME_WRAP, 2);
    for (const { name, text } of Object.values(WORDS.actions)) {
      fits(upper(name), TITLE_WRAP, 2);
      fits(text, RULE_WRAP, 4);
    }
    for (const c of CARDS) if (c.type === 'rent') fits(WORDS.card.rentRule(c.any ? null : colorNames(c.colors)), RULE_WRAP, 4);
  });
});

it('plays in Turkish', async () => {
  setLanguage('tr');
  await openScene('attacked');
  expect(button('Olmaz!')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Turu bitir', hidden: true })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe('tr');
});

it("starts in the phone's language when it has it", () => {
  expect(['tr', 'tr-TR', 'en-GB', 'de-DE', ''].map(phoneLanguage)).toEqual(['tr', 'tr', 'en', 'en', 'en']);
});
