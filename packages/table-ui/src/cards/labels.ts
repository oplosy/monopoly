import { getCard, type Color } from '@deal-city/engine';
import { WORDS, colorNames, propertyName } from '../words';

/** Accessible name for a card, used as aria-label and <title>. A wildcard also names its current color. */
export function cardLabel(id: string, activeColor?: Color): string {
  const card = getCard(id);
  const words = WORDS.card;
  switch (card.type) {
    case 'money':
      return words.moneyLabel(card.value);
    case 'property':
      return words.propertyLabel(propertyName(id), WORDS.colors[card.color].name, card.value);
    case 'wild': {
      const base = words.wildLabel(card.any ? null : colorNames(card.colors), card.value);
      return activeColor ? words.currently(base, WORDS.colors[activeColor].name) : base;
    }
    case 'rent':
      return words.rentLabel(card.any ? null : colorNames(card.colors), card.value);
    case 'action':
      return words.actionLabel(WORDS.actions[card.action].name, card.value);
  }
}
