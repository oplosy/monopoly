import { afterEach, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { legalIntentsForView, viewFor, type Color } from '@deal-city/engine';
import { makeState, step } from '@deal-city/engine/testing';
import { CardFace, cardLabel } from '@deal-city/table-ui/cards';
import { actionTitle, cardName, describeAction, describeEvent, playBlocker, playOptions } from '@deal-city/table-ui/game';
import { EN, setWords, upper, type Words } from '@deal-city/table-ui/words';

/** Another language for a test: every word marked, every sentence kept with its arguments. */
function marked<T>(value: T, key = ''): T {
  if (typeof value === 'string') return (key === 'locale' ? 'tr' : `~${value}`) as T;
  if (typeof value === 'function') return ((...args: unknown[]) => `~${(value as (...a: unknown[]) => string)(...args)}`) as T;
  if (Array.isArray(value)) return value.map((v) => marked(v)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, marked(v, k)])) as T;
  return value;
}
const OTHER: Words = marked(EN);
const name = (id: string) => id;

afterEach(() => setWords(EN));

describe('the dictionary', () => {
  it('names cards, moves and events in the language in use', () => {
    const state = makeState({ players: [{ id: 'me', hand: ['act-debtCollector-1', 'act-passGo-1'] }, { id: 'bora', bank: ['money-5-1'] }] });
    const view = viewFor(state, 'me');
    const legal = legalIntentsForView(view);
    const asked = viewFor(step(state, 'me', { type: 'playDebtCollector', card: 'act-debtCollector-1', target: 'bora' }), 'bora');
    setWords(OTHER);
    expect(cardName('act-dealBreaker-1')).toBe('~Deal Breaker');
    expect(cardName('prop-red-3')).toBe('~Brick Market');
    expect(cardName('wild-red-yellow-1')).toBe('~a ~Red/~Yellow wildcard');
    expect(describeEvent({ type: 'drew', playerId: 'bora', count: 2 } as never, name)).toBe('~bora drew 2 cards');
    expect(playOptions(legal, 'act-passGo-1')[0]!.label).toBe('~Payday: draw 2 cards');
    expect(playBlocker(asked, [])).toBe("~It's not your turn.");
    expect(describeAction(asked, name)).toBe('~me wants 5M (Debt Collector)');
    expect(actionTitle('rent')).toBe('~Rent');
    expect(cardLabel('wild-red-yellow-1', 'red' as Color)).toBe('~~Property wildcard, ~Red or ~Yellow, worth 3M, currently ~Red');
  });

  it.each([
    ['money-5-1', ['~DEAL CITY BANK']],
    ['prop-red-1', ['~DISTRICT DEED', '~FULL SET', '~2 cards', '~RD', 'set of 3']],
    ['wild-red-yellow-1', ['~RED', '~YELLOW', '~WILD']],
    ['wild-any-1', ['~PROPERTY WILD', '~Any color', '~ANY', '~No cash']],
    ['rent-any-1', ['~RENT', '~One player']],
    ['act-passGo-1', ['~PAYDAY', '~Draw 2']],
  ])('draws %s with them', (id, words) => {
    setWords(OTHER);
    const html = renderToStaticMarkup(<CardFace id={id} />);
    for (const word of words) expect(html).toContain(word);
  });

  it('upper-cases as the language does', () => {
    setWords({ ...EN, locale: 'tr' });
    expect(upper('Çifte Kira')).toBe('ÇİFTE KİRA');
  });
});
